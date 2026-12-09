import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface StatsCardProps {
  icon: string;
  label: string;
  value: string | number;
  trend?: string;
  color: 'green' | 'blue' | 'yellow' | 'purple';
}

const colorMap = {
  green: 'bg-green-500/10 border-green-500/20 text-green-400',
  blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  yellow: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400',
  purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
};

const StatCard = ({ icon, label, value, trend, color }: StatsCardProps) => (
  <div className="bg-gray-800/60 backdrop-blur rounded-2xl p-5 border border-gray-700/50 hover:border-gray-600 transition-all duration-200 hover:-translate-y-0.5">
    <div className="flex items-start justify-between mb-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl border ${colorMap[color]}`}>
        {icon}
      </div>
      {trend && (
        <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded-full font-medium">
          {trend}
        </span>
      )}
    </div>
    <p className="text-2xl font-bold text-white mb-1">{value}</p>
    <p className="text-sm text-gray-400">{label}</p>
  </div>
);

const statusColors: Record<string, string> = {
  delivered: 'bg-green-900/60 text-green-300 border-green-700/50',
  pending: 'bg-yellow-900/60 text-yellow-300 border-yellow-700/50',
  cancelled: 'bg-red-900/60 text-red-300 border-red-700/50',
  farmer_accepted: 'bg-blue-900/60 text-blue-300 border-blue-700/50',
  in_transit: 'bg-indigo-900/60 text-indigo-300 border-indigo-700/50',
  picked_up: 'bg-purple-900/60 text-purple-300 border-purple-700/50',
};

export function AdminOverview() {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    totalFarmers: 0,
    totalConsumers: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        const [statsRes, ordersRes] = await Promise.all([
          fetch(`${API}/admin/stats`, { headers }),
          fetch(`${API}/admin/orders?limit=5`, { headers })
        ]);

        const statsData = await statsRes.json();
        const ordersData = await ordersRes.json();

        if (statsData.success) setStats(statsData.data);
        if (ordersData.success) setRecentOrders(ordersData.data.slice(0, 5));
      } catch (error) {
        console.error('Failed to load admin data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-72">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Dashboard Overview</h1>
        <p className="text-gray-400 mt-1">Welcome back! Here's what's happening on GreenCart.</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon="💰"
          label="Total Revenue"
          value={`₹${stats.totalRevenue.toLocaleString('en-IN')}`}
          color="green"
        />
        <StatCard
          icon="📦"
          label="Total Orders"
          value={stats.totalOrders.toLocaleString()}
          color="blue"
        />
        <StatCard
          icon="🌾"
          label="Active Farmers"
          value={stats.totalFarmers.toLocaleString()}
          color="yellow"
        />
        <StatCard
          icon="👥"
          label="Consumers"
          value={stats.totalConsumers.toLocaleString()}
          color="purple"
        />
      </div>

      {/* Recent orders */}
      <div className="bg-gray-800/60 backdrop-blur rounded-2xl border border-gray-700/50 overflow-hidden">
        <div className="p-6 border-b border-gray-700/50 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-white">Recent Orders</h2>
            <p className="text-sm text-gray-400 mt-0.5">Latest 5 orders across all farmers</p>
          </div>
          <Link
            to="/admin/orders"
            className="text-green-400 hover:text-green-300 text-sm font-medium transition-colors flex items-center gap-1"
          >
            View all <span>→</span>
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <p className="text-4xl mb-3">📭</p>
            <p>No orders yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700/50 text-xs uppercase tracking-wide">
                  <th className="p-4 text-left font-medium">Order ID</th>
                  <th className="p-4 text-left font-medium">Customer</th>
                  <th className="p-4 text-left font-medium">Farmer</th>
                  <th className="p-4 text-left font-medium">Amount</th>
                  <th className="p-4 text-left font-medium">Status</th>
                  <th className="p-4 text-left font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map(order => (
                  <tr
                    key={order._id}
                    className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors"
                  >
                    <td className="p-4 font-mono text-xs text-gray-300 font-medium">
                      #{order._id?.slice(-6).toUpperCase()}
                    </td>
                    <td className="p-4">
                      <p className="text-white font-medium">{order.customer?.name || 'Guest'}</p>
                      <p className="text-xs text-gray-500">{order.customer?.email}</p>
                    </td>
                    <td className="p-4 text-gray-300">{order.farmerName || 'N/A'}</td>
                    <td className="p-4 font-semibold text-white">
                      ₹{order.totalAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${statusColors[order.deliveryStatus] || statusColors['pending']}`}>
                        {order.deliveryStatus?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-gray-400 text-xs">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
