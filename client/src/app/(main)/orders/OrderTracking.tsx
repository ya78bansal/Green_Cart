import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { GoogleMap, MarkerF, Polyline, useLoadScript } from '@react-google-maps/api';
import { orderService } from '../../../features/cart/services/orderService';
import type { Order } from '../../../types';

/* ─── Constants ────────────────────────────────────────────────────────────── */
const MAPS_LIBRARIES: ('places' | 'geometry')[] = ['places'];
const POLL_INTERVAL_MS = 3000;
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/* ─── Types ─────────────────────────────────────────────────────────────────── */
interface RiderLocation {
  lat: number;
  lng: number;
  progress: number;
  deliveryStatus: string;
  estimatedMinutes: number;
}

/* ─── Progress Steps ─────────────────────────────────────────────────────────── */
const STEPS = [
  { key: 'pending',         label: 'Order Placed',     icon: '📋' },
  { key: 'farmer_accepted', label: 'Farmer Preparing', icon: '🌾' },
  { key: 'rider_assigned',  label: 'Rider Assigned',   icon: '🛵' },
  { key: 'picked_up',       label: 'Picked Up',        icon: '📦' },
  { key: 'delivered',       label: 'Delivered',        icon: '🏠' },
] as const;

const STATUS_ORDER = STEPS.map((s) => s.key);

function getStepIndex(status: string): number {
  const idx = STATUS_ORDER.indexOf(status as (typeof STATUS_ORDER)[number]);
  if (idx === -1) {
    if (status === 'porter_assigned') return 2;
    if (status === 'in_transit')      return 3;
    return 0;
  }
  return idx;
}

/* ─── Map container style ───────────────────────────────────────────────────── */
const mapContainerStyle = { width: '100%', height: '100%' };

/* ─── Main Component ─────────────────────────────────────────────────────────── */
export function OrderTracking() {
  // ─────────────────────────────────────────────────────────────────────────────
  // ALL HOOKS FIRST — unconditionally, in the same order on every render
  // No conditional returns until AFTER every hook has been declared
  // ─────────────────────────────────────────────────────────────────────────────

  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  // State
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [riderLoc, setRiderLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const [etaMinutes, setEtaMinutes] = useState<number>(25);
  const [deliveryStatus, setDeliveryStatus] = useState<string>('pending');
  const [showDeliveredModal, setShowDeliveredModal] = useState(false);

  // Refs
  const pollingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollingBackoffRef = useRef<number>(POLL_INTERVAL_MS);

  // Google Maps SDK — always called, every render
  const { isLoaded: mapsLoaded } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '',
    libraries: MAPS_LIBRARIES,
  });

  // Effect: fetch initial order — guard is INSIDE the effect, not before it
  useEffect(() => {
    if (!orderId || orderId === 'undefined' || orderId === 'null') {
      setError('Invalid order ID');
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const data = await orderService.getById(orderId);
        setOrder(data);
        setDeliveryStatus(data.deliveryStatus || 'pending');
        setError(null);
      } catch (err) {
        console.error('Failed to fetch order', err);
        setError('Failed to load order details');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orderId]);

  // Callback: poll rider location
  const pollRiderLocation = useCallback(async () => {
    if (!orderId || orderId === 'undefined' || orderId === 'null') return;
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch(
        `${API}/orders/${orderId}/rider-location`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data: RiderLocation = await res.json();

      // Reset backoff on success
      pollingBackoffRef.current = POLL_INTERVAL_MS;

      if (data.lat && data.lng) {
        setRiderLoc({ lat: data.lat, lng: data.lng });
        setProgress(data.progress);
        setEtaMinutes(data.estimatedMinutes);
      }
      setDeliveryStatus(data.deliveryStatus);

      if (data.deliveryStatus === 'delivered') {
        if (pollingRef.current) clearTimeout(pollingRef.current);
        setShowDeliveredModal(true);
        return; // stop polling
      }
    } catch {
      // Exponential backoff up to 30 s
      pollingBackoffRef.current = Math.min(pollingBackoffRef.current * 1.5, 30000);
    }

    // Schedule next poll
    pollingRef.current = setTimeout(pollRiderLocation, pollingBackoffRef.current);
  }, [orderId]);

  // Effect: start polling — guard is INSIDE the effect body
  useEffect(() => {
    // Guards inside, not outside the effect
    if (!order || deliveryStatus === 'delivered') return;
    if (!orderId || orderId === 'undefined' || orderId === 'null') return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const active = ['rider_assigned', 'porter_assigned', 'picked_up', 'in_transit', 'farmer_accepted'];
    if (!active.includes(deliveryStatus)) return;

    // Reset backoff and start polling
    pollingBackoffRef.current = POLL_INTERVAL_MS;
    if (pollingRef.current) clearTimeout(pollingRef.current);
    pollingRef.current = setTimeout(pollRiderLocation, POLL_INTERVAL_MS);

    return () => {
      if (pollingRef.current) clearTimeout(pollingRef.current);
    };
  }, [order, deliveryStatus, orderId, pollRiderLocation]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Helpers (plain functions — NOT hooks, safe to define anywhere)
  // ─────────────────────────────────────────────────────────────────────────────
  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'pending':         return 'Waiting for farmer to confirm your order...';
      case 'farmer_accepted': return 'Farmer is packing your fresh order 🌾';
      case 'rider_assigned':
      case 'porter_assigned': return `${order?.riderName ?? 'Your rider'} is heading to the farm 🛵`;
      case 'picked_up':       return 'Order picked up! On the way to you 📦';
      case 'in_transit':      return `Almost there! ~${etaMinutes} min away 🛵`;
      case 'delivered':       return 'Delivered! Enjoy your fresh produce 🎉';
      default:                return 'Processing your order...';
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Conditional renders — SAFE here because ALL hooks have already been called
  // ─────────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 text-sm">Loading tracking...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4 gap-4">
        <p className="text-red-400 text-center">{error || 'Order not found'}</p>
        <Link to="/orders" className="text-green-400 hover:underline text-sm">← Back to Orders</Link>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Derived values — safe below the guards since order is guaranteed non-null
  // ─────────────────────────────────────────────────────────────────────────────
  const farmerLat = order.farmerLocation?.coordinates?.[1];
  const farmerLng = order.farmerLocation?.coordinates?.[0];
  const customerLat = order.customerLocation?.coordinates?.[1];
  const customerLng = order.customerLocation?.coordinates?.[0];
  const hasLocations = !!(farmerLat && farmerLng && customerLat && customerLng);

  const currentStepIdx = getStepIndex(deliveryStatus);
  const shortId = (order._id || order.id || '').slice(-8).toUpperCase();

  const mapCenter = riderLoc
    ?? (customerLat && customerLng ? { lat: customerLat, lng: customerLng } : undefined);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">

        {/* ── Header ─────────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-800 hover:bg-gray-700 transition-colors text-gray-300"
          >
            ←
          </button>
          <div>
            <h1 className="text-lg font-bold">Live Tracking</h1>
            <p className="text-xs text-gray-500">Order #{shortId}</p>
          </div>
          <div className="ml-auto">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              deliveryStatus === 'delivered'
                ? 'bg-green-900/50 text-green-400'
                : 'bg-amber-900/40 text-amber-400'
            }`}>
              {deliveryStatus.replace(/_/g, ' ').toUpperCase()}
            </span>
          </div>
        </div>

        {/* ── Live Map ───────────────────────────────────────────────────────── */}
        {hasLocations && (
          <div className="rounded-2xl overflow-hidden h-64 border border-gray-800 shadow-xl">
            {mapsLoaded && mapCenter ? (
              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={mapCenter}
                zoom={13}
                options={{
                  streetViewControl: false,
                  mapTypeControl: false,
                  fullscreenControl: false,
                  zoomControl: true,
                  clickableIcons: false,
                  styles: [
                    { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
                    { elementType: 'labels.text.fill', stylers: [{ color: '#8ec07c' }] },
                    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
                    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f0f1a' }] },
                    { featureType: 'poi', stylers: [{ visibility: 'off' }] },
                  ],
                }}
              >
                {/* 🟢 Farmer pickup marker */}
                <MarkerF
                  position={{ lat: farmerLat!, lng: farmerLng! }}
                  icon={{
                    url: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
                    scaledSize: new window.google.maps.Size(40, 40),
                  }}
                  title="📦 Pickup: Farm"
                />

                {/* 🔴 Customer / destination marker */}
                <MarkerF
                  position={{ lat: customerLat!, lng: customerLng! }}
                  icon={{
                    url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
                    scaledSize: new window.google.maps.Size(40, 40),
                  }}
                  title="🏠 Your Location"
                />

                {/* 🔵 Rider marker — moves every 3 seconds */}
                {riderLoc && (
                  <MarkerF
                    position={riderLoc}
                    icon={{
                      url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
                      scaledSize: new window.google.maps.Size(48, 48),
                    }}
                    title={`🛵 ${order.riderName ?? 'Rider'} — your delivery partner`}
                  />
                )}

                {/* Dashed route line */}
                <Polyline
                  path={[
                    { lat: farmerLat!, lng: farmerLng! },
                    { lat: customerLat!, lng: customerLng! },
                  ]}
                  options={{
                    strokeColor: '#22c55e',
                    strokeOpacity: 0.45,
                    strokeWeight: 3,
                    geodesic: true,
                  }}
                />
              </GoogleMap>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <div className="text-center">
                  <div className="text-3xl mb-2">🗺️</div>
                  <p className="text-gray-500 text-sm">Loading map...</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Progress & ETA Bar ──────────────────────────────────────────────── */}
        {(order.distanceKm || etaMinutes) && (
          <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
            <div className="flex justify-around text-center mb-4">
              <div>
                <p className="text-xl font-bold text-green-400">{order.distanceKm ?? '—'} km</p>
                <p className="text-xs text-gray-500 mt-0.5">Distance</p>
              </div>
              <div className="w-px bg-gray-800" />
              <div>
                <p className="text-xl font-bold text-green-400">{etaMinutes} min</p>
                <p className="text-xs text-gray-500 mt-0.5">ETA</p>
              </div>
              <div className="w-px bg-gray-800" />
              <div>
                <p className="text-xl font-bold text-green-400">{progress}%</p>
                <p className="text-xs text-gray-500 mt-0.5">Progress</p>
              </div>
            </div>
            {/* Progress bar */}
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-600 to-emerald-400 rounded-full transition-all duration-1000"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* ── Rider Card ──────────────────────────────────────────────────────── */}
        {order.riderName && deliveryStatus !== 'pending' && deliveryStatus !== 'farmer_accepted' && (
          <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800 flex items-center gap-4">
            <img
              src={
                order.riderPhoto ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(order.riderName)}`
              }
              alt={order.riderName}
              className="w-14 h-14 rounded-full bg-gray-800 shrink-0 border-2 border-green-500/30"
            />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white truncate">{order.riderName}</p>
              <p className="text-sm text-gray-400 truncate">
                {order.riderVehicle} • {order.riderVehicleNumber}
              </p>
              {order.riderRating && (
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-yellow-400 text-xs">★</span>
                  <span className="text-xs text-gray-400">{order.riderRating.toFixed(1)}</span>
                </div>
              )}
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-green-400">{etaMinutes}</p>
              <p className="text-xs text-gray-500">min away</p>
              {order.riderPhone && (
                <a
                  href={`tel:${order.riderPhone}`}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs text-green-400 hover:text-green-300 transition-colors"
                >
                  📞 Call
                </a>
              )}
            </div>
          </div>
        )}

        {/* ── Status Message ──────────────────────────────────────────────────── */}
        <div className="bg-gradient-to-r from-green-900/40 to-emerald-900/30 border border-green-800/50 rounded-2xl p-4 text-center">
          <p className="text-sm font-medium text-green-100">{getStatusMessage(deliveryStatus)}</p>
        </div>

        {/* ── Progress Stepper ────────────────────────────────────────────────── */}
        <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800 space-y-3">
          {STEPS.map((step, idx) => {
            const isDone    = idx < currentStepIdx;
            const isCurrent = idx === currentStepIdx;
            const isPending = idx > currentStepIdx;

            return (
              <div key={step.key} className="flex items-center gap-3">
                {/* Icon / check circle */}
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0 transition-all duration-500 ${
                  isDone    ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                : isCurrent ? 'bg-green-900/60 border-2 border-green-500 text-green-400'
                : 'bg-gray-800 text-gray-600'
                }`}>
                  {isDone ? '✓' : step.icon}
                </div>

                {/* Label */}
                <div className="flex-1">
                  <p className={`text-sm font-semibold transition-colors ${
                    isCurrent ? 'text-green-400' : isDone ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    {step.label}
                  </p>
                </div>

                {/* Pulse dot for current step */}
                {isCurrent && !isPending && (
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* ── Order Items Summary ─────────────────────────────────────────────── */}
        <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
          <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wide">Order Summary</h3>
          <div className="space-y-1.5">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-gray-300">{item.productName} × {item.quantity} {item.unit}</span>
                <span className="text-gray-400">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-800 mt-3 pt-3 flex justify-between">
            <span className="text-sm text-gray-400">Total</span>
            <span className="font-bold text-white">₹{order.totalAmount.toLocaleString('en-IN')}</span>
          </div>
        </div>

      </div>

      {/* ── Delivered! Celebration Modal ──────────────────────────────────────── */}
      {showDeliveredModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-green-800/50 rounded-3xl p-8 text-center w-full max-w-sm shadow-2xl shadow-green-900/30">
            <div className="text-6xl mb-4 animate-bounce">🎉</div>
            <h2 className="text-2xl font-bold text-white mb-2">Order Delivered!</h2>
            <p className="text-gray-400 text-sm mb-6">
              Enjoy your fresh produce from{' '}
              <span className="text-green-400 font-medium">{order.farmerName ?? 'your farmer'}</span>!
            </p>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/orders')}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-500 text-white py-3.5 rounded-xl font-semibold hover:opacity-90 transition-opacity"
              >
                View Order History
              </button>
              <button
                onClick={() => navigate('/products')}
                className="w-full bg-gray-800 text-gray-300 py-3 rounded-xl font-medium hover:bg-gray-700 transition-colors text-sm"
              >
                Order Again 🛒
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
