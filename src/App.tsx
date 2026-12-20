import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Auth } from './pages/Auth';
import { AgriculturalSupplies } from './pages/AgriculturalSupplies';
import { MachineryRental } from './pages/MachineryRental';
import { MachineryMaintenance } from './pages/MachineryMaintenance';
import { PrescriptionFarming } from './pages/PrescriptionFarming';
import { PestControl } from './pages/PestControl';
import { ProductSales } from './pages/ProductSales';
import { ShoppingCart } from './pages/ShoppingCart';
import { Checkout } from './pages/Checkout';
import { Orders } from './pages/Orders';
import { AdminReview } from './pages/AdminReview';
import { AdminOrders } from './pages/AdminOrders';
import { Notifications } from './pages/Notifications';
import { MyRentals } from './pages/MyRentals';
import { AdminRentals } from './pages/AdminRentals';
import { AdminRepairs } from './pages/AdminRepairs';
import { Favorites } from './pages/Favorites';
import { Search } from './pages/Search';

function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <Layout>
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
          </Layout>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}

export default App;
