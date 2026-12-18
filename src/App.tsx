import { useState } from 'react';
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

function App() {
  const [currentPage, setCurrentPage] = useState('home');

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home onNavigate={setCurrentPage} />;
      case 'auth':
        return <Auth onNavigate={setCurrentPage} />;
      case 'supplies':
        return <AgriculturalSupplies />;
      case 'machinery':
        return <MachineryRental />;
      case 'maintenance':
        return <MachineryMaintenance />;
      case 'prescription':
        return <PrescriptionFarming />;
      case 'pest-control':
        return <PestControl />;
      case 'sales':
        return <ProductSales />;
      case 'cart':
        return <ShoppingCart />;
      default:
        return <Home onNavigate={setCurrentPage} />;
    }
  };

  return (
    <ToastProvider>
      <AuthProvider>
        <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
          {renderPage()}
        </Layout>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
