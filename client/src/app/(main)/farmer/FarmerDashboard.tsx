import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { useAuth } from '../../../features/auth/context/AuthContext';
import { useToast } from '../../../utils/ToastContext';
import { orderService } from '../../../features/cart/services/orderService';
import { productService } from '../../../features/products/services/productService';
import { ProductImage } from '../../../utils/productHelpers';
import type { Order, Product } from '../../../types';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function FarmerDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState({
    totalProducts: 0,
    activeProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tabs & Earnings
  const [activeTab, setActiveTab] = useState('Overview');
  const tabs = ['Overview', 'Orders', 'Products', 'Earnings'];
  
  const [earnings, setEarnings] = useState({ totalEarned: '0.00', totalWithdrawn: '0.00', available: '0.00' });
  const [withdrawalHistory, setWithdrawalHistory] = useState<any[]>([]);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const loadEarnings = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API}/farmers/earnings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setEarnings({
          totalEarned: data.data.totalEarned,
          totalWithdrawn: data.data.totalWithdrawn,
          available: data.data.available
        });
        setWithdrawalHistory(data.data.recentWithdrawals || []);
      }
    } catch (error) {
      console.error('Failed to load earnings', error);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    if (!user) return;
    
    try {
      const [productsData, ordersData] = await Promise.all([
        productService.getByFarmer(user.id),
        orderService.getFarmerOrders(1, 5),
      ]);

      const products = productsData ?? [];
      const orders = ordersData.data ?? [];

      setRecentProducts(products.slice(0, 4));
      setRecentOrders(orders);
      
    
      const activeProducts = products.filter((p) => p.isAvailable).length;
      const pendingOrders = orders.filter((o) => o.status === 'pending').length;
      const totalRevenue = orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (o.totalAmount ?? 0), 0);

      setStats({
        totalProducts: products.length,
        activeProducts,
        totalOrders: ordersData.total ?? orders.length,
        pendingOrders,
        totalRevenue,
      });
    } catch (error) {
      showToast('Failed to load dashboard data', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    fetchDashboardData();
    loadEarnings();
  }, [fetchDashboardData, loadEarnings]);

  if (isLoading) {
    return <LoadingSpinner fullScreen text="Loading dashboard..." />;
  }

  const hasLocation = !!(user?.location?.coordinates?.[0] || user?.location?.coordinates?.[1]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {t('farmer.dashboard.title')}
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {t('farmer.dashboard.welcome', { name: user?.name })}
            </p>
          </div>
          <Link to="/farmer/settings" className="hidden sm:inline-flex px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg font-medium transition-colors">
            ⚙️ Settings
          </Link>
        </div>

        {/* Location Notice */}
        {!hasLocation && (
          <div className="mb-6 flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700">
            <span className="text-lg mt-0.5">⚠️</span>
            <div>
              <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                Action Required: Set Your Farm Location
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                Customers can only find your products and calculate delivery fees if your location is set.
              </p>
            </div>
            <Link to="/farmer/settings" className="ml-auto mt-1 shrink-0 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm">
              Set Now
            </Link>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-200 dark:border-gray-700 mb-8 overflow-x-auto pb-2">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2 px-1 font-medium text-sm border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab
                  ? 'border-green-500 text-green-600 dark:text-green-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card padding="md" className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-800 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('farmer.dashboard.totalProducts')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalProducts}</p>
              </div>
            </div>
          </Card>

          <Card padding="md" className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-800 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('farmer.dashboard.activeProducts')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.activeProducts}</p>
              </div>
            </div>
          </Card>

          <Card padding="md" className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-800 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('farmer.dashboard.pendingOrders')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.pendingOrders}</p>
              </div>
            </div>
          </Card>

          <Card padding="md" className="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-800 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('farmer.dashboard.totalRevenue')}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{stats.totalRevenue.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-4 mb-8">
          <Link to="/farmer/products/add">
            <Button>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {t('farmer.dashboard.addProduct')}
            </Button>
          </Link>
          <Link to="/farmer/products">
            <Button variant="outline">{t('farmer.dashboard.viewAllProducts')}</Button>
          </Link>
          <Link to="/farmer/orders">
            <Button variant="outline">{t('farmer.dashboard.viewOrders')}</Button>
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Recent Orders */}
          <Card padding="md" className="w-full lg:w-1/2">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('farmer.dashboard.recentOrders')}</h2>
              <Link to="/farmer/orders" className="text-green-600 hover:text-green-700 text-sm font-medium">
                {t('farmer.dashboard.viewAll')}
              </Link>
            </div>
            
            {(recentOrders ?? []).length > 0 ? (
              <div className="space-y-3">
                {(recentOrders ?? []).map((order) => (
                  <div
                    key={order.id ?? order.createdAt}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        Order #{(order.id ?? '').slice(-6) || 'N/A'}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        ₹{(order.totalAmount ?? 0).toLocaleString('en-IN')}
                      </p>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        order.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                        order.status === 'shipped' ? 'bg-purple-100 text-purple-700' :
                        order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {order.status ? order.status.charAt(0).toUpperCase() + order.status.slice(1) : 'Unknown'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                {t('farmer.dashboard.noOrders')}
              </p>
            )}
          </Card>

          {/* Recent Products */}
          <Card padding="md" className="w-full lg:w-1/2">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('farmer.dashboard.yourProducts')}</h2>
              <Link to="/farmer/products" className="text-green-600 hover:text-green-700 text-sm font-medium">
                {t('farmer.dashboard.viewAll')}
              </Link>
            </div>
            
            {(recentProducts ?? []).length > 0 ? (
              <div className="space-y-3">
                {(recentProducts ?? []).map((product) => (
                  <div
                    key={product.id ?? product.name}
                    className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                  >
                  <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden flex-shrink-0">
                    <ProductImage
                      product={product}
                      className="w-full h-full object-cover"
                      fallbackSize="sm"
                    />
                  </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {product.name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        ₹{(product.price ?? 0).toLocaleString('en-IN')}/{product.unit} • {product.quantity ?? 0} {t('farmer.dashboard.inStock')}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      product.isAvailable
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {product.isAvailable ? t('farmer.products.active') : t('farmer.products.inactive')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  {t('farmer.dashboard.noProducts')}
                </p>
                <Link to="/farmer/products/add">
                  <Button size="sm">{t('farmer.dashboard.addFirstProduct')}</Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
          </>
        )}

        {activeTab === 'Orders' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 text-center">
            <h2 className="text-xl font-bold mb-4 dark:text-white">Orders List</h2>
            <Link to="/farmer/orders"><Button>Go to Orders Page</Button></Link>
          </div>
        )}

        {activeTab === 'Products' && (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 text-center">
            <h2 className="text-xl font-bold mb-4 dark:text-white">Products Management</h2>
            <Link to="/farmer/products"><Button>Go to Products Page</Button></Link>
          </div>
        )}

        {activeTab === 'Earnings' && (
          <div className="space-y-4">
            {/* Earnings cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-700">
                <p className="text-gray-500 dark:text-gray-400 text-sm">Total Earned</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ₹{earnings.totalEarned}
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-700">
                <p className="text-gray-500 dark:text-gray-400 text-sm">Withdrawn</p>
                <p className="text-2xl font-bold dark:text-white">₹{earnings.totalWithdrawn}</p>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-700">
                <p className="text-gray-500 dark:text-gray-400 text-sm">Available</p>
                <p className="text-2xl font-bold text-green-500">
                  ₹{earnings.available}
                </p>
              </div>
            </div>

            {/* Withdrawal button */}
            <button
              onClick={() => setShowWithdrawModal(true)}
              disabled={parseFloat(earnings.available) <= 0}
              className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50 transition-colors"
            >
              💸 Request Withdrawal
            </button>

            {/* Withdrawal history */}
            <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 mt-6">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <h3 className="font-semibold text-gray-900 dark:text-white">Withdrawal History</h3>
              </div>
              {withdrawalHistory.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400 text-sm p-4">
                  No withdrawals yet
                </p>
              ) : (
                withdrawalHistory.map(w => (
                  <div key={w._id} 
                    className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
                    <div>
                      <p className="font-medium dark:text-white">₹{w.amount}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(w.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium
                      ${w.status === 'paid' 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                        : w.status === 'rejected'
                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'}`}>
                      {w.status === 'paid' ? '✅ Paid' 
                       : w.status === 'rejected' ? '❌ Rejected' 
                       : '⏳ Pending'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm">
            <h3 className="font-bold text-lg mb-1 dark:text-white">Request Withdrawal</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Available: ₹{earnings.available}
            </p>
            <input
              type="number"
              placeholder="Enter amount"
              max={earnings.available}
              value={withdrawAmount}
              onChange={e => setWithdrawAmount(e.target.value)}
              className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 mb-4 text-gray-900 dark:text-white"
            />
            {!(user as any)?.paymentDetails?.upiId && !(user as any)?.paymentDetails?.accountNumber && (
              <p className="text-yellow-600 dark:text-yellow-400 text-xs mb-3">
                ⚠️ Add payment details in Settings first
              </p>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-2 rounded-xl"
              >Cancel</button>
              <button
                onClick={async () => {
                  try {
                    const token = localStorage.getItem('token');
                    const res = await fetch(`${API}/farmers/withdraw`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                      },
                      body: JSON.stringify({ amount: parseFloat(withdrawAmount) })
                    });
                    const data = await res.json();
                    if(data.success) {
                      showToast('Withdrawal submitted', 'success');
                      setShowWithdrawModal(false);
                      setWithdrawAmount('');
                      loadEarnings();
                    } else {
                      showToast(data.message || 'Error', 'error');
                    }
                  } catch (e) {
                    showToast('Failed to submit withdrawal', 'error');
                  }
                }}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-xl"
              >Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
