import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminDashboard } from './app/(main)/admin/AdminDashboard';
import { Cart } from './app/(main)/cart/Cart';
import { Checkout } from './app/(main)/cart/Checkout';
import { FarmerDashboard } from './app/(main)/farmer/FarmerDashboard';
import { FarmerOrders } from './app/(main)/farmer/FarmerOrders';
import { FarmerProducts } from './app/(main)/farmer/FarmerProducts';
import { FarmerSettings } from './app/(main)/farmer/FarmerSettings';
import { Home } from './app/(main)/Home';
import { ProductDetails } from './app/(main)/products/ProductDetails';
import { Products } from './app/(main)/products/Products';
import { OrderTracking } from './app/(main)/orders/OrderTracking';
import { OrderHistory } from './app/(main)/orders/OrderHistory';
import { Login } from './app/authentication/Login';
import { Register } from './app/authentication/Register';
import { Footer } from './components/shared/Footer';
import { Navbar } from './components/shared/Navbar';
import { ProtectedRoute, PublicOnlyRoute } from './components/shared/ProtectedRoute';

function MainLayout() {
  const location = useLocation();
  const shouldShowFooter = !location.pathname.startsWith('/farmer');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />

          {/* Auth Routes - Public Only */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <Register />
              </PublicOnlyRoute>
            }
          />

          {/* Consumer Routes */}
          <Route
            path="/cart"
            element={
              <ProtectedRoute allowedRoles={['consumer', 'admin']}>
                <Cart />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute allowedRoles={['consumer', 'admin']}>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute allowedRoles={['consumer', 'admin']}>
                <OrderHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:orderId/track"
            element={
              <ProtectedRoute allowedRoles={['consumer', 'admin']}>
                <OrderTracking />
              </ProtectedRoute>
            }
          />

          {/* Farmer Routes */}
          <Route
            path="/farmer"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                <FarmerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                <FarmerProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/products/add"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                <FarmerProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/orders"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                <FarmerOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/farmer/settings"
            element={
              <ProtectedRoute allowedRoles={['farmer', 'admin']}>
                <FarmerSettings />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {shouldShowFooter && <Footer />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Admin — completely separate layout, no Navbar/Footer */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* All other routes use main layout with Navbar + Footer */}
        <Route path="/*" element={<MainLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
