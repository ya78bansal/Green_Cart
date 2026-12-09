import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const roleColors: Record<string, string> = {
  admin: 'bg-purple-900/60 text-purple-300 border-purple-700/50',
  farmer: 'bg-green-900/60 text-green-300 border-green-700/50',
  consumer: 'bg-blue-900/60 text-blue-300 border-blue-700/50',
};

const roleIcons: Record<string, string> = {
  admin: '👑',
  farmer: '🌾',
  consumer: '🛒',
};

export function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const roleParam = filter !== 'all' ? `?role=${filter}` : '';
      const res = await fetch(`${API}/admin/users${roleParam}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (error) {
      console.error('Failed to load users', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [filter]);

  const toggleStatus = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/users/${id}/toggle-status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.map(u =>
          u._id === id ? { ...u, isActive: !u.isActive } : u
        ));
      }
    } catch (error) {
      console.error('Failed to toggle status', error);
    }
  };

  const filtered = users.filter(u => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

  const filterTabs = [
    { key: 'all', label: 'All Users' },
    { key: 'farmer', label: '🌾 Farmers' },
    { key: 'consumer', label: '🛒 Consumers' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Users</h1>
          <p className="text-gray-400 mt-1 text-sm">
            {filtered.length} user{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-64 bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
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
                  {['User', 'Email', 'Role', 'Joined', 'Status', 'Action'].map(h => (
                    <th key={h} className="px-5 py-4 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(user => (
                  <tr key={user._id} className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {user.name?.[0]?.toUpperCase()}
                        </div>
                        <p className="font-medium text-white">{user.name}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-400">{user.email}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${roleColors[user.role] || 'bg-gray-700 text-gray-300 border-gray-600'}`}>
                        {roleIcons[user.role]} {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-xs">
                      {new Date(user.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        user.isActive !== false
                          ? 'bg-green-900/60 text-green-300 border-green-700/50'
                          : 'bg-red-900/60 text-red-300 border-red-700/50'
                      }`}>
                        {user.isActive !== false ? '● Active' : '○ Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleStatus(user._id)}
                        className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all duration-150 ${
                          user.isActive !== false
                            ? 'bg-red-600/20 text-red-400 border border-red-600/40 hover:bg-red-600 hover:text-white hover:border-red-600'
                            : 'bg-green-600/20 text-green-400 border border-green-600/40 hover:bg-green-600 hover:text-white hover:border-green-600'
                        }`}
                      >
                        {user.isActive !== false ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center text-gray-500">
                      <p className="text-4xl mb-3">👥</p>
                      <p>{search ? 'No users match your search' : 'No users found'}</p>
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
