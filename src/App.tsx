import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';

// 按路由懒加载：除首屏 Home 外，其余页面各自打成独立 chunk，
// 避免 20 个页面全部塞进一个 500KB+ 的主包。
const Auth = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Auth })));
const AgriculturalSupplies = lazy(() => import('./pages/AgriculturalSupplies').then((m) => ({ default: m.AgriculturalSupplies })));
const MachineryRental = lazy(() => import('./pages/MachineryRental').then((m) => ({ default: m.MachineryRental })));
const MachineryMaintenance = lazy(() => import('./pages/MachineryMaintenance').then((m) => ({ default: m.MachineryMaintenance })));
const PrescriptionFarming = lazy(() => import('./pages/PrescriptionFarming').then((m) => ({ default: m.PrescriptionFarming })));
const PestControl = lazy(() => import('./pages/PestControl').then((m) => ({ default: m.PestControl })));
const ProductSales = lazy(() => import('./pages/ProductSales').then((m) => ({ default: m.ProductSales })));
const ShoppingCart = lazy(() => import('./pages/ShoppingCart').then((m) => ({ default: m.ShoppingCart })));
const Checkout = lazy(() => import('./pages/Checkout').then((m) => ({ default: m.Checkout })));
const Orders = lazy(() => import('./pages/Orders').then((m) => ({ default: m.Orders })));
const AdminReview = lazy(() => import('./pages/AdminReview').then((m) => ({ default: m.AdminReview })));
const AdminOrders = lazy(() => import('./pages/AdminOrders').then((m) => ({ default: m.AdminOrders })));
const Notifications = lazy(() => import('./pages/Notifications').then((m) => ({ default: m.Notifications })));
const MyRentals = lazy(() => import('./pages/MyRentals').then((m) => ({ default: m.MyRentals })));
const AdminRentals = lazy(() => import('./pages/AdminRentals').then((m) => ({ default: m.AdminRentals })));
const AdminRepairs = lazy(() => import('./pages/AdminRepairs').then((m) => ({ default: m.AdminRepairs })));
const Favorites = lazy(() => import('./pages/Favorites').then((m) => ({ default: m.Favorites })));
const Search = lazy(() => import('./pages/Search').then((m) => ({ default: m.Search })));

function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-600 mx-auto" />
        <p className="mt-4 text-sm text-gray-500">页面加载中…</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <Layout>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/supplies" element={<AgriculturalSupplies />} />
                <Route path="/machinery" element={<MachineryRental />} />
                <Route path="/maintenance" element={<MachineryMaintenance />} />
                <Route path="/prescription" element={<PrescriptionFarming />} />
                <Route path="/pest-control" element={<PestControl />} />
                <Route path="/sales" element={<ProductSales />} />
                <Route path="/cart" element={<ShoppingCart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/my-rentals" element={<MyRentals />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/search" element={<Search />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/admin" element={<AdminReview />} />
                <Route path="/admin/orders" element={<AdminOrders />} />
                <Route path="/admin/rentals" element={<AdminRentals />} />
                <Route path="/admin/repairs" element={<AdminRepairs />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Layout>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}

export default App;
