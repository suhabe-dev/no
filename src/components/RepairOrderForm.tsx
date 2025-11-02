import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { AlertTriangle, Upload, X, Loader, Headphones } from 'lucide-react';
import { TechnicalSupportContact } from './TechnicalSupportContact';

interface RepairOrderFormProps {
  onOrderCreated: (orderId: string) => void;
}

export function RepairOrderForm({ onOrderCreated }: RepairOrderFormProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showTechnicalSupport, setShowTechnicalSupport] = useState(false);
  const [formData, setFormData] = useState({
    machineryType: '',
    faultDescription: '',
    urgencyLevel: 'medium',
    location: '',
    contactName: '',
    contactPhone: '',
  });

  const machineryTypes = [
    '拖拉机',
    '收割机',
    '播种机',
    '旋耕机',
    '打捆机',
    '脱粒机',
    '灌溉设备',
    '施肥机',
    '喷药机',
    '其他',
  ];

  const urgencyLevels = [
    { value: 'low', label: '不紧急', color: 'bg-green-100 text-green-800', description: '可安排常规时间' },
    { value: 'medium', label: '一般', color: 'bg-yellow-100 text-yellow-800', description: '希望尽快处理' },
    { value: 'high', label: '紧急', color: 'bg-orange-100 text-orange-800', description: '影响正常作业' },
    { value: 'emergency', label: '特急', color: 'bg-red-100 text-red-800', description: '无法工作，急需修复' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      alert('请先登录');
      return;
    }

    if (!formData.machineryType || !formData.faultDescription || !formData.location || !formData.contactName || !formData.contactPhone) {
      alert('请填写完整信息');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('repair_orders')
        .insert({
          user_id: user.id,
          machinery_type: formData.machineryType,
          fault_description: formData.faultDescription,
          urgency_level: formData.urgencyLevel,
          location: formData.location,
          contact_name: formData.contactName,
          contact_phone: formData.contactPhone,
          status: 'matching',
        })
        .select()
        .single();

      if (error) throw error;

      await supabase.from('repair_progress_updates').insert({
        order_id: data.id,
        status: 'matching',
        message: '系统正在为您匹配附近的维修师傅...',
      });

      setTimeout(async () => {
        const { data: technicians } = await supabase
          .from('technicians')
          .select('*')
          .eq('available', true)
          .limit(1)
          .single();

        if (technicians) {
          const estimatedArrival = new Date();
          estimatedArrival.setMinutes(estimatedArrival.getMinutes() + 30 + Math.floor(Math.random() * 30));

          await supabase
            .from('repair_orders')
            .update({
              status: 'accepted',
              technician_id: technicians.id,
              estimated_arrival: estimatedArrival.toISOString(),
            })
            .eq('id', data.id);

          await supabase.from('repair_progress_updates').insert({
            order_id: data.id,
            status: 'accepted',
            message: `${technicians.name}师傅已接单，预计${estimatedArrival.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}到达`,
          });
        }
      }, 3000);

      alert('维修订单提交成功！');
      onOrderCreated(data.id);

      setFormData({
        machineryType: '',
        faultDescription: '',
        urgencyLevel: 'medium',
        location: '',
        contactName: '',
        contactPhone: '',
      });
    } catch (error: any) {
      alert('提交失败：' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center mb-6">
        <AlertTriangle className="h-6 w-6 text-red-600 mr-2" />
        <h2 className="text-2xl font-bold text-gray-800">故障维修申请</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            农机类型 <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.machineryType}
            onChange={(e) => setFormData({ ...formData, machineryType: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            required
          >
            <option value="">请选择农机类型</option>
            {machineryTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            故障描述 <span className="text-red-500">*</span>
          </label>
          <textarea
            value={formData.faultDescription}
            onChange={(e) => setFormData({ ...formData, faultDescription: e.target.value })}
            placeholder="请详细描述机器故障情况，如：发动机无法启动、异响、漏油等"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            rows={5}
            required
          />
          <p className="text-xs text-gray-500 mt-2 flex items-center">
            <Upload className="h-3 w-3 mr-1" />
            描述越详细，师傅准备越充分，维修效率越高
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            紧急程度 <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {urgencyLevels.map((level) => (
              <button
                key={level.value}
                type="button"
                onClick={() => setFormData({ ...formData, urgencyLevel: level.value })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.urgencyLevel === level.value
                    ? 'border-orange-600 shadow-md'
                    : 'border-gray-200 hover:border-orange-300'
                }`}
              >
                <div className={`text-xs font-medium px-2 py-1 rounded-full ${level.color} mb-2`}>
                  {level.label}
                </div>
                <p className="text-xs text-gray-600">{level.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t pt-6">
          <h3 className="font-semibold text-gray-800 mb-4">联系信息</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                联系人姓名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.contactName}
                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                placeholder="请输入您的姓名"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                联系电话 <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={formData.contactPhone}
                onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                placeholder="请输入您的手机号码"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              农机位置 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="请输入详细地址，如：XX镇XX村XX号农田"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-200 rounded-xl p-6 mb-4">
          <div className="flex items-start gap-4">
            <div className="bg-orange-600 p-3 rounded-full">
              <Headphones className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 mb-2">遇到问题？立即获取帮助</h3>
              <p className="text-sm text-gray-600 mb-4">
                如果您不确定如何描述故障，或需要专业建议，可以直接联系我们的技术人员
              </p>
              <button
                type="button"
                onClick={() => setShowTechnicalSupport(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors shadow-md hover:shadow-lg flex items-center gap-2"
              >
                <Headphones className="h-5 w-5" />
                立即连线技术人员
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="h-5 w-5 animate-spin" />
              提交中...
            </>
          ) : (
            '提交维修申请'
          )}
        </button>
      </form>

      {showTechnicalSupport && (
        <TechnicalSupportContact onClose={() => setShowTechnicalSupport(false)} />
      )}
    </div>
  );
}
