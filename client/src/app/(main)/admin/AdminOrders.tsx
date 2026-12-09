import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const STATUS_STYLES: Record<string, string> = {
  delivered: 'bg-green-900/60 text-green-300 border-green-700/50',
  pending: 'bg-yellow-900/60 text-yellow-300 border-yellow-700/50',
  cancelled: 'bg-red-900/60 text-red-300 border-red-700/50',
  farmer_accepted: 'bg-blue-900/60 text-blue-300 border-blue-700/50',
  in_transit: 'bg-indigo-900/60 text-indigo-300 border-indigo-700/50',
  picked_up: 'bg-purple-900/60 text-purple-300 border-purple-700/50',
  rider_assigned: 'bg-cyan-900/60 text-cyan-300 border-cyan-700/50',
};

export function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const statusParam = filter !== 'all' ? `&status=${filter}` : '';
        const res = await fetch(`${API}/admin/orders?limit=200${statusParam}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setOrders(data.data);
        }
      } catch (error) {
        console.error('Failed to load orders', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [filter]);

  const filteredOrders = orders.filter(order => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      order._id?.includes(search) ||
      order.customer?.name?.toLowerCase().includes(q) ||
      order.customer?.email?.toLowerCase().includes(q) ||
      order.farmerName?.toLowerCase().includes(q)
    );
  });

  const filterTabs = [
    { key: 'all', label: 'All Orders' },
    { key: 'pending', label: 'Pending' },
    { key: 'delivered', label: 'Delivered' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Orders</h1>
          <p className="text-gray-400 mt-1 text-sm">
            {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''} found
          </p>
        </div>
        {/* Search */}
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search orders, customers, farmers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-72 bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {filterTabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
              filter === tab.key
                ? 'bg-green-600 text-white shadow-lg shadow-green-600/25'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white border border-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-9 h-9 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-gray-800/60 backdrop-blur rounded-2xl overflow-hidden border border-gray-700/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700/50 text-xs uppercase tracking-wide bg-gray-900/40">
                  {['Order ID', 'Customer', 'Farmer', 'Items', 'Amount', 'Payment', 'Status', 'Date'].map(h => (
                    <th key={h} className="px-5 py-4 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(order => (
                  <tr
                    key={order._id}
                    className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-gray-300 font-semibold">
                      #{order._id?.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-white font-medium">{order.customer?.name || 'Guest'}</p>
                      <p className="text-xs text-gray-500">{order.customer?.email || 'N/A'}</p>
                    </td>
                    <td className="px-5 py-4 text-gray-300">{order.farmerName || 'Unknown'}</td>
                    <td className="px-5 py-4 text-gray-400">{order.items?.length || 0} items</td>
                    <td className="px-5 py-4 font-bold text-white">
                      ₹{order.totalAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        order.paymentStatus === 'paid'
                          ? 'bg-green-900/60 text-green-300 border-green-700/50'
                          : 'bg-gray-700 text-gray-300 border-gray-600'
                      }`}>
                        {order.paymentMethod === 'cod' ? 'COD' : 'Online'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${
                        STATUS_STYLES[order.deliveryStatus] || STATUS_STYLES['pending']
                      }`}>
                        {order.deliveryStatus?.replace(/_/g, ' ') || 'pending'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-xs">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center text-gray-500">
                      <p className="text-4xl mb-3">📭</p>
                      <p>{search ? 'No orders match your search' : 'No orders found'}</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
