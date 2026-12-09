import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const STATUS_STYLES: Record<string, string> = {
  paid: 'bg-green-900/60 text-green-300 border-green-700/50',
  rejected: 'bg-red-900/60 text-red-300 border-red-700/50',
  pending: 'bg-yellow-900/60 text-yellow-300 border-yellow-700/50',
};

const STATUS_ICONS: Record<string, string> = {
  paid: '✅',
  rejected: '❌',
  pending: '⏳',
};

export function AdminWithdrawals() {
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchWithdrawals = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/withdrawals`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setWithdrawals(data.data);
      }
    } catch (error) {
      console.error('Failed to load withdrawals', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const handleApprove = async (id: string) => {
    if (!window.confirm('Mark this withdrawal as paid?')) return;
    setActionLoading(id + '_approve');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/withdrawals/${id}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setWithdrawals(prev => prev.map(w =>
          w._id === id ? { ...w, status: 'paid', paidAt: new Date().toISOString() } : w
        ));
      }
    } catch (error) {
      console.error('Failed to approve', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Enter rejection reason:');
    if (reason === null) return;
    setActionLoading(id + '_reject');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/admin/withdrawals/${id}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (data.success) {
        setWithdrawals(prev => prev.map(w =>
          w._id === id ? { ...w, status: 'rejected', rejectedReason: reason } : w
        ));
      }
    } catch (error) {
      console.error('Failed to reject', error);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = withdrawals.filter(w => {
    if (filter === 'all') return true;
    return w.status === filter;
  });

  const pending = withdrawals.filter(w => w.status === 'pending').length;

  const filterTabs = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: `⏳ Pending${pending > 0 ? ` (${pending})` : ''}` },
    { key: 'paid', label: '✅ Paid' },
    { key: 'rejected', label: '❌ Rejected' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Withdrawals</h1>
          <p className="text-gray-400 mt-1 text-sm">
            {filtered.length} request{filtered.length !== 1 ? 's' : ''}
            {pending > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-yellow-900/60 text-yellow-300 text-xs rounded-full border border-yellow-700/50">
                {pending} pending
              </span>
            )}
          </p>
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
                  {['Farmer', 'Amount', 'Payment Details', 'Requested', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-4 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(w => (
                  <tr key={w._id} className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {w.farmerName?.[0]?.toUpperCase() || 'F'}
                        </div>
                        <p className="font-medium text-white">{w.farmerName || 'Unknown'}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-white text-base">₹{w.amount?.toLocaleString('en-IN')}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {w.upiId ? (
                        <div>
                          <span className="text-gray-500">UPI: </span>
                          <span className="text-gray-200 font-mono">{w.upiId}</span>
                        </div>
                      ) : w.accountNumber ? (
                        <div className="space-y-0.5">
                          <div>
                            <span className="text-gray-500">Acc: </span>
                            <span className="text-gray-200 font-mono">{w.accountNumber}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">IFSC: </span>
                            <span className="text-gray-200 font-mono">{w.ifscCode}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-yellow-500 italic">No details added</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-xs">
                      {new Date(w.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_STYLES[w.status] || STATUS_STYLES['pending']}`}>
                        {STATUS_ICONS[w.status]} {w.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {w.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(w._id)}
                            disabled={actionLoading === w._id + '_approve'}
                            className="text-xs px-3 py-1.5 rounded-lg font-medium bg-green-600 hover:bg-green-700 text-white transition-all duration-150 disabled:opacity-50"
                          >
                            {actionLoading === w._id + '_approve' ? '...' : '✓ Approve'}
                          </button>
                          <button
                            onClick={() => handleReject(w._id)}
                            disabled={actionLoading === w._id + '_reject'}
                            className="text-xs px-3 py-1.5 rounded-lg font-medium border border-red-600/50 text-red-400 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all duration-150 disabled:opacity-50"
                          >
                            {actionLoading === w._id + '_reject' ? '...' : '✕ Reject'}
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs text-gray-500 italic">
                          {w.status === 'paid' && w.paidAt
                            ? `Paid ${new Date(w.paidAt).toLocaleDateString('en-IN')}`
                            : w.rejectedReason
                            ? `Reason: ${w.rejectedReason}`
                            : '—'
                          }
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center text-gray-500">
                      <p className="text-4xl mb-3">💸</p>
                      <p>No {filter === 'all' ? '' : filter} withdrawal requests</p>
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
