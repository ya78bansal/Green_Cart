import { useEffect, useState } from 'react';
import { ProductImage } from '../../../utils/productHelpers';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function AdminProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'listed' | 'unlisted'>('all');

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setProducts(data.data);
      }
    } catch (error) {
      console.error('Failed to load products', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const toggleStatus = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/products/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setProducts(prev => prev.map(p =>
          p._id === id ? { ...p, isAvailable: !p.isAvailable } : p
        ));
      }
    } catch (error) {
      console.error('Failed to toggle status', error);
    }
  };

  const filtered = products.filter(p => {
    const matchesSearch = !search || 
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.farmerName?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = 
      filter === 'all' ? true :
      filter === 'listed' ? p.isAvailable :
      !p.isAvailable;
    return matchesSearch && matchesFilter;
  });

  const filterTabs = [
    { key: 'all' as const, label: 'All Products' },
    { key: 'listed' as const, label: '✅ Listed' },
    { key: 'unlisted' as const, label: '🚫 Unlisted' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Products</h1>
          <p className="text-gray-400 mt-1 text-sm">
            {filtered.length} product{filtered.length !== 1 ? 's' : ''} · {products.filter(p => p.isAvailable).length} listed
          </p>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search products, farmers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-64 bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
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
                  {['Image', 'Product', 'Farmer', 'Category', 'Price', 'Stock', 'Status', 'Action'].map(h => (
                    <th key={h} className="px-5 py-4 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(product => (
                  <tr key={product._id} className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="w-12 h-12 bg-gray-700 rounded-xl overflow-hidden flex-shrink-0 border border-gray-600">
                        <ProductImage
                          product={product}
                          className="w-full h-full object-cover"
                          fallbackSize="sm"
                        />
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium text-white max-w-[140px]">
                      <p className="truncate">{product.name}</p>
                    </td>
                    <td className="px-5 py-4 text-gray-400">{product.farmerName || '—'}</td>
                    <td className="px-5 py-4">
                      <span className="px-2 py-1 rounded-lg bg-gray-700 text-gray-300 text-xs capitalize">
                        {product.category || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-white">
                      ₹{product.price?.toFixed(2)}/{product.unit}
                    </td>
                    <td className="px-5 py-4 text-gray-400">
                      {product.quantity} {product.unit}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        product.isAvailable
                          ? 'bg-green-900/60 text-green-300 border-green-700/50'
                          : 'bg-red-900/60 text-red-300 border-red-700/50'
                      }`}>
                        {product.isAvailable ? '● Listed' : '○ Unlisted'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleStatus(product._id)}
                        className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all duration-150 ${
                          product.isAvailable
                            ? 'bg-red-600/20 text-red-400 border border-red-600/40 hover:bg-red-600 hover:text-white hover:border-red-600'
                            : 'bg-green-600/20 text-green-400 border border-green-600/40 hover:bg-green-600 hover:text-white hover:border-green-600'
                        }`}
                      >
                        {product.isAvailable ? 'Unlist' : 'List'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center text-gray-500">
                      <p className="text-4xl mb-3">🛒</p>
                      <p>{search ? 'No products match your search' : 'No products found'}</p>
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
