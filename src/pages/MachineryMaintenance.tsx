import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Wrench, Hammer, FileText } from 'lucide-react';
import { MaintenancePackages } from '../components/MaintenancePackages';
import { RepairOrderForm } from '../components/RepairOrderForm';
import { RepairOrderTracking } from '../components/RepairOrderTracking';

type TabType = 'packages' | 'repair' | 'tracking';

export function MachineryMaintenance() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<TabType>('packages');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    const state = location.state as { highlightOrderId?: string; tab?: string } | null;
    if (state?.tab === 'tracking') setActiveTab('tracking');
    if (state?.highlightOrderId) setSelectedOrderId(state.highlightOrderId);
  }, [location.state]);

  const handleOrderCreated = (orderId: string) => {
    setSelectedOrderId(orderId);
    setActiveTab('tracking');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">农机维护检测</h1>
        <p className="text-gray-600">专业维护保养，延长设备使用寿命</p>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('packages')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 font-medium transition-colors ${
              activeTab === 'packages'
                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <Wrench className="h-5 w-5" />
            常规保养套餐
          </button>
          <button
            onClick={() => setActiveTab('repair')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 font-medium transition-colors ${
              activeTab === 'repair'
                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <Hammer className="h-5 w-5" />
            故障维修申请
          </button>
          <button
            onClick={() => setActiveTab('tracking')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 font-medium transition-colors ${
              activeTab === 'tracking'
                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <FileText className="h-5 w-5" />
            订单跟踪
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'packages' && <MaintenancePackages />}
          {activeTab === 'repair' && <RepairOrderForm onOrderCreated={handleOrderCreated} />}
          {activeTab === 'tracking' && <RepairOrderTracking highlightOrderId={selectedOrderId} />}
        </div>
      </div>
    </div>
  );
}
