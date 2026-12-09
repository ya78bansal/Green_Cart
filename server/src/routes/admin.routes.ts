import express, { Request, Response } from 'express';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { WithdrawalRequest } from '../models/WithdrawalRequest.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(authenticateToken, requireRole(['admin']));

// GET /api/admin/stats
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const [orders, farmers, consumers] = await Promise.all([
      Order.find(),
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'consumer' })
    ]);

    const totalRevenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const totalOrders = orders.length;

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders,
        totalFarmers: farmers,
        totalConsumers: consumers,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch admin stats' });
  }
});

// GET /api/admin/orders
router.get('/orders', async (req: Request, res: Response) => {
  try {
    const { status, page = 1 } = req.query;
    const query = status && status !== 'all' ? { status } : {};
    
    // Pagination can be expanded, returning all for now as requested
    const orders = await Order.find(query)
      .populate('customer', 'name email phone')
      .populate('farmer', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch orders' });
  }
});

// GET /api/admin/users
router.get('/users', async (req: Request, res: Response) => {
  try {
    const { role } = req.query;
    const query = role && role !== 'all' ? { role } : {};
    
    const users = await User.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// PATCH /api/admin/users/:id/toggle-status
router.patch('/users/:id/toggle-status', async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.isActive = !(user as any).isActive;
    await user.save();

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to toggle user status' });
  }
});

// GET /api/admin/products
router.get('/products', async (req: Request, res: Response) => {
  try {
    // We already store farmerName on the product, but can also fetch full details if needed
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
});

// PATCH /api/admin/products/:id/toggle
router.patch('/products/:id/toggle', async (req: Request, res: Response) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    product.isAvailable = !product.isAvailable;
    await product.save();

    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to toggle product status' });
  }
});

// GET /api/admin/withdrawals
router.get('/withdrawals', async (req: Request, res: Response) => {
  try {
    const withdrawals = await WithdrawalRequest.find().sort({ createdAt: -1 });
    res.json({ success: true, data: withdrawals });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch withdrawals' });
  }
});

// PATCH /api/admin/withdrawals/:id/approve
router.patch('/withdrawals/:id/approve', async (req: Request, res: Response) => {
  try {
    const withdrawal = await WithdrawalRequest.findById(req.params.id);
    if (!withdrawal) return res.status(404).json({ success: false, message: 'Withdrawal not found' });

    withdrawal.status = 'paid';
    (withdrawal as any).paidAt = new Date();
    await withdrawal.save();

    res.json({ success: true, data: withdrawal });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to approve withdrawal' });
  }
});

// PATCH /api/admin/withdrawals/:id/reject
router.patch('/withdrawals/:id/reject', async (req: Request, res: Response) => {
  try {
    const withdrawal = await WithdrawalRequest.findById(req.params.id);
    if (!withdrawal) return res.status(404).json({ success: false, message: 'Withdrawal not found' });

    withdrawal.status = 'rejected';
    (withdrawal as any).rejectedReason = req.body.reason || 'Rejected by admin';
    await withdrawal.save();

    res.json({ success: true, data: withdrawal });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reject withdrawal' });
  }
});

export default router;
