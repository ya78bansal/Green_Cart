import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function AdminFarmers() {
  const [farmers, setFarmers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchFarmers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/users?role=farmer`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setFarmers(data.data);
      }
    } catch (error) {
      console.error('Failed to load farmers', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmers();
  }, []);

  const toggleStatus = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/users/${id}/toggle-status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setFarmers(prev => prev.map(f =>
          f._id === id ? { ...f, isActive: !f.isActive } : f
        ));
      }
    } catch (error) {
      console.error('Failed to toggle status', error);
    }
  };

  const filtered = farmers.filter(f => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      f.name?.toLowerCase().includes(q) ||
      f.email?.toLowerCase().includes(q) ||
      f.phone?.includes(q)
    );
  });

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Farmers</h1>
          <p className="text-gray-400 mt-1 text-sm">
            {filtered.length} farmer{filtered.length !== 1 ? 's' : ''} registered
          </p>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search farmers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-64 bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
          />
        </div>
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
                  {['Farmer', 'Email', 'Phone', 'Location', 'Joined', 'Status', 'Action'].map(h => (
                    <th key={h} className="px-5 py-4 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(farmer => (
                  <tr key={farmer._id} className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {farmer.name?.[0]?.toUpperCase()}
                        </div>
                        <p className="font-medium text-white">{farmer.name}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-400">{farmer.email}</td>
                    <td className="px-5 py-4 text-gray-400">{farmer.phone || '—'}</td>
                    <td className="px-5 py-4 text-gray-400 text-xs max-w-[160px] truncate">
                      {farmer.address || '—'}
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-xs">
                      {new Date(farmer.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        farmer.isActive !== false
                          ? 'bg-green-900/60 text-green-300 border-green-700/50'
                          : 'bg-red-900/60 text-red-300 border-red-700/50'
                      }`}>
                        {farmer.isActive !== false ? '● Active' : '○ Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleStatus(farmer._id)}
                        className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all duration-150 ${
                          farmer.isActive !== false
                            ? 'bg-red-600/20 text-red-400 border border-red-600/40 hover:bg-red-600 hover:text-white hover:border-red-600'
                            : 'bg-green-600/20 text-green-400 border border-green-600/40 hover:bg-green-600 hover:text-white hover:border-green-600'
                        }`}
                      >
                        {farmer.isActive !== false ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-gray-500">
                      <p className="text-4xl mb-3">🌾</p>
                      <p>{search ? 'No farmers match your search' : 'No farmers registered yet'}</p>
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
