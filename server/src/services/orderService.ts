import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { DeliveryRider } from '../models/DeliveryRider.js';
import { getDirectionsETA } from './directions.service.js';
import {
  buildDeliveryQuote,
  MIN_ORDER_VALUE,
  normalizeCoordinates,
  toGeoPoint,
} from './deliveryService.js';

/** Explicit fee rule per Step 3: free within 7.5 km, ₹50 beyond */
const calcDeliveryFee = (distanceKm: number): number => (distanceKm <= 7.5 ? 0 : 50);

interface CreateOrderData {
  consumerId: string;
  items: { productId: string; quantity: number }[];
  deliveryAddress: string;
  paymentMethod: string;
  customerLocation: { coordinates: [number, number] };
}

const parseDeliveryContact = (deliveryAddress: string) => {
  const lines = deliveryAddress
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const phoneMatch = deliveryAddress.match(/Phone:\s*([+\d\s-]+)/i);

  return {
    name: lines[0] || 'Customer',
    phone: phoneMatch?.[1]?.trim() || '',
  };
};

const buildItemDescription = (items: { productName: string; quantity: number; unit: string }[]) =>
  items.map((item) => `${item.productName} x${item.quantity} ${item.unit}`).join(', ');

export const createOrder = async (data: CreateOrderData) => {
  const { consumerId, items, deliveryAddress, paymentMethod, customerLocation } = data;
  const normalizedCoords = normalizeCoordinates(customerLocation);

  if (!normalizedCoords) {
    throw new Error('Valid customer coordinates are required');
  }

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } });

  if (products.length !== items.length) {
    throw new Error('One or more products not found');
  }

  // Validate stock availability BEFORE creating orders
  for (const item of items) {
    const product = products.find((entry) => entry._id?.toString() === item.productId);
    if (!product) {
      throw new Error(`Product ${item.productId} not found`);
    }
    if (!product.isAvailable) {
      throw new Error(`${product.name} is not available`);
    }
    
    const availableStock = product.quantity ?? 0;
    if (availableStock < item.quantity) {
      throw new Error(
        `Insufficient stock for ${product.name}. Available: ${availableStock} ${product.unit}s, Requested: ${item.quantity}`
      );
    }
  }

  // Group items by farmer
  const itemsByFarmer: Record<string, typeof items> = {};
  for (const item of items) {
    const product = products.find((entry) => entry._id?.toString() === item.productId);
    if (!product) continue;
    const farmerId = product.farmerId.toString();
    if (!itemsByFarmer[farmerId]) itemsByFarmer[farmerId] = [];
    itemsByFarmer[farmerId].push(item);
  }

  const createdOrders = [];
  const rider = await DeliveryRider.findOne({ isAvailable: true });

  for (const [farmerId, farmerItems] of Object.entries(itemsByFarmer)) {
    const orderItems = farmerItems.map((item) => {
      const product = products.find((entry) => entry._id?.toString() === item.productId);
      return {
        productId: item.productId,
        productName: product!.name,
        price: product!.price,
        quantity: item.quantity,
        unit: product!.unit,
      };
    });

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (subtotal < MIN_ORDER_VALUE) {
      throw new Error(`Minimum order ₹${MIN_ORDER_VALUE} required for one of the farmers`);
    }

    const quote = await buildDeliveryQuote(normalizedCoords, farmerItems);
    const estimatedDeliveryTime = new Date(
      Date.now() + Math.max(45, Math.ceil(quote.distanceKm * 12)) * 60 * 1000
    );

    const deliveryFee = calcDeliveryFee(quote.distanceKm);
    const totalAmount = quote.subtotalAmount + deliveryFee;
    const adminCut = totalAmount * 0.015;
    const farmerAmount = totalAmount - adminCut;

    const estimatedMinutes = 20 + Math.floor(Math.random() * 15); // 20-35 min

    const order = await Order.create({
      consumerId,
      customer: consumerId,
      farmerId: quote.farmerId,
      farmer: quote.farmerId,
      farmerName: quote.farmerName,
      farmerAmount,
      adminCut,
      items: orderItems,
      subtotalAmount: quote.subtotalAmount,
      deliveryFee,
      totalAmount,
      distanceKm: quote.distanceKm,
      deliveryDistanceKm: quote.distanceKm,
      farmerLocationLabel: quote.farmerLocation,
      customerLocation: toGeoPoint(normalizedCoords),
      farmerLocation: toGeoPoint(quote.farmerCoordinates),
      minimumOrderMet: quote.minimumOrderMet,
      deliveryStatus: 'pending',
      estimatedDeliveryTime,
      deliveryAddress,
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
      status: 'pending',
      assignedRider: rider?._id,
      riderName: rider?.name,
      riderPhone: rider?.phone,
      riderVehicle: rider?.vehicle,
      riderVehicleNumber: rider?.vehicleNumber,
      riderRating: rider?.rating,
      riderPhoto: rider?.photo,
      estimatedMinutes: estimatedMinutes,
    });
    createdOrders.push(order);
  }

  // Decrease stock for each ordered item
  for (const item of items) {
    const result = await Product.findByIdAndUpdate(
      item.productId,
      { $inc: { quantity: -item.quantity } },
      { new: true }
    );
    if (result && result.quantity <= 0) {
      await Product.findByIdAndUpdate(item.productId, { isAvailable: false });
    }
  }

  return createdOrders;
};

export const getDeliveryQuote = async (
  items: { productId: string; quantity: number }[],
  customerLocation: { coordinates: [number, number] }
) => {
  const normalizedCoords = normalizeCoordinates(customerLocation);

  if (!normalizedCoords) {
    throw new Error('Valid customer coordinates are required');
  }

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } });
  
  if (products.length !== items.length) {
    throw new Error('One or more products not found');
  }

  const itemsByFarmer: Record<string, typeof items> = {};
  for (const item of items) {
    const product = products.find((p) => p._id?.toString() === item.productId);
    if (!product) continue;
    const farmerId = product.farmerId.toString();
    if (!itemsByFarmer[farmerId]) itemsByFarmer[farmerId] = [];
    itemsByFarmer[farmerId].push(item);
  }

  let totalDeliveryFee = 0;
  let totalSubtotal = 0;
  let minOrderMet = true;
  let farmerNames: string[] = [];

  for (const [_, farmerItems] of Object.entries(itemsByFarmer)) {
    const quote = await buildDeliveryQuote(normalizedCoords, farmerItems);
    const fee = calcDeliveryFee(quote.distanceKm);
    totalDeliveryFee += fee;
    totalSubtotal += quote.subtotalAmount;
    if (!quote.minimumOrderMet) minOrderMet = false;
    farmerNames.push(quote.farmerName);
  }

  return {
    farmerId: 'multi',
    farmerName: farmerNames.join(', '),
    farmerLocation: 'Multiple Locations',
    farmerCoordinates: [0, 0], // Not used for multi
    distanceKm: 0,
    deliveryFee: totalDeliveryFee,
    subtotalAmount: totalSubtotal,
    totalAmount: totalSubtotal + totalDeliveryFee,
    minimumOrderMet: minOrderMet,
    withinServiceArea: true,
  };
};

export const getOrdersByConsumer = async (consumerId: string, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    Order.find({ consumerId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments({ consumerId }),
  ]);
  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
};

export const getOrdersByFarmer = async (farmerId: string, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const query = { $or: [{ farmerId }, { farmer: farmerId }] };
  const [data, total] = await Promise.all([
    Order.find(query).populate('customer', 'name email phone').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(query),
  ]);
  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
};

export const getAllOrders = async (page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    Order.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(),
  ]);
  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
};

export const getOrderById = async (id: string) => {
  const order = await Order.findById(id);
  if (!order) throw new Error('Order not found');
  return order;
};

export const updateOrderStatus = async (
  id: string,
  status: string,
  requesterId: string,
  requesterRole: string
) => {
  const order = await Order.findById(id);
  if (!order) throw new Error('Order not found');

  if (requesterRole !== 'admin' && order.farmerId !== requesterId) {
    throw new Error('Not authorized to update this order');
  }

  if (status === 'confirmed') {
    // Farmer accepted the order, trigger simulation start
    order.status = 'confirmed';
    order.deliveryStatus = 'farmer_accepted';
    if (!order.simulationStartTime) {
      order.simulationStartTime = new Date();
    }
    
    await order.save();
    return order;
  }

  if (status === 'shipped') {
    order.status = 'shipped';
    order.deliveryStatus = order.deliveryStatus === 'picked_up' ? 'picked_up' : 'in_transit';
    await order.save();
    return order;
  }

  if (status === 'delivered') {
    order.status = 'delivered';
    order.deliveryStatus = 'delivered';
    await order.save();
    return order;
  }

  if (status === 'cancelled') {
    order.status = 'cancelled';
    await order.save();
    return order;
  }

  order.status = status as any;
  await order.save();
  return order;
};

export const cancelOrder = async (id: string, requesterId: string) => {
  const order = await Order.findById(id);
  if (!order) throw new Error('Order not found');

  if (order.consumerId !== requesterId) {
    throw new Error('Not authorized to cancel this order');
  }

  if (['delivered', 'cancelled'].includes(order.status)) {
    throw new Error(`Cannot cancel an order that is already ${order.status}`);
  }

  order.status = 'cancelled';
  await order.save();
  return order;
};

/**
 * Low-level partial update used by the simulation controller.
 * Bypasses status authorization checks — only used internally.
 */
export const patchOrderFields = async (id: string, fields: Record<string, unknown>) => {
  return Order.findByIdAndUpdate(id, fields, { new: true });
};

