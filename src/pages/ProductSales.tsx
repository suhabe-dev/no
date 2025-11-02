import React, { useState } from 'react';
import { ProductList } from '../components/ProductList';
import { FarmerDashboard } from '../components/FarmerDashboard';
import { PurchaseOrdersList } from '../components/PurchaseOrdersList';
import { ClipboardList } from 'lucide-react';

export function ProductSales() {
  const [viewMode, setViewMode] = useState<'buyer' | 'seller'>('buyer');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedMode, setSelectedMode] = useState('all');
  const [showPurchaseOrders, setShowPurchaseOrders] = useState(false);

  const categories = [
    { id: 'all', label: '全部' },
    { id: '蔬菜', label: '蔬菜' },
    { id: '水果', label: '水果' },
    { id: '粮油', label: '粮油' },
    { id: '茶叶', label: '茶叶' },
    { id: '畜牧', label: '畜牧' },
  ];

  const transactionModes = [
    { id: 'all', label: '全部' },
    { id: 'direct', label: '直接采购' },
    { id: 'bulk', label: '批量订购' },
    { id: 'subscription', label: '订阅配送' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">农产品销售</h1>
        <p className="text-gray-600">连接农户与市场，助力农产品销售</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex flex-wrap gap-3 mb-4">
          <button
            onClick={() => setViewMode('buyer')}
            className={`px-6 py-2 rounded-full font-medium transition-colors ${
              viewMode === 'buyer'
                ? 'bg-teal-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            采购端
          </button>
          <button
            onClick={() => setViewMode('seller')}
            className={`px-6 py-2 rounded-full font-medium transition-colors ${
              viewMode === 'seller'
                ? 'bg-teal-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            农户端
          </button>
        </div>

        {viewMode === 'buyer' && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                产品分类
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-1 rounded-full text-sm transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-teal-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                交易模式
              </label>
              <div className="flex flex-wrap gap-2">
                {transactionModes.map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setSelectedMode(mode.id)}
                    className={`px-4 py-1 rounded-full text-sm transition-colors ${
                      selectedMode === mode.id
                        ? 'bg-teal-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {viewMode === 'buyer' ? (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-800">产品列表</h2>
          </div>
          <ProductList selectedCategory={selectedCategory} selectedMode={selectedMode} />
        </div>
      ) : (
        <div>
          <div className="bg-gradient-to-r from-teal-600 to-cyan-600 rounded-xl shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">农户管理中心</h2>
                <p className="text-teal-50">管理您的产品和订单</p>
              </div>
              <button
                onClick={() => setShowPurchaseOrders(true)}
                className="bg-white text-teal-600 px-6 py-3 rounded-lg font-semibold hover:bg-teal-50 transition-colors shadow-lg flex items-center gap-2"
              >
                <ClipboardList className="h-5 w-5" />
                我要接订单
              </button>
            </div>
          </div>
          <FarmerDashboard />
        </div>
      )}

      {showPurchaseOrders && (
        <PurchaseOrdersList onClose={() => setShowPurchaseOrders(false)} />
      )}

      <div className="text-center space-y-1 text-xs text-gray-500">
        <p>图片为示意，产品细节请参考文字描述</p>
        <p>部分产品和功能请登录后查看使用</p>
      </div>
    </div>
  );
}
