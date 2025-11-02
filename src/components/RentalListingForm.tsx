import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { X, Upload, Loader } from 'lucide-react';

interface RentalListingFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function RentalListingForm({ onClose, onSuccess }: RentalListingFormProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    category: 'tillage',
    name: '',
    model: '',
    description: '',
    daily_rate: '',
    monthly_rate: '',
    location: '',
    current_location: '',
    image_url: '',
    requires_operator: false,
    operator_rate: '',
    available_quantity: '1',
    condition: 'good',
    contact_name: '',
    contact_phone: '',
    contact_wechat: '',
    rental_period_start: '',
    rental_period_end: '',
    machinery_status: '',
    required_credit_score: '600',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      alert('请先登录');
      return;
    }

    if (!formData.contact_phone || !formData.rental_period_start || !formData.rental_period_end) {
      alert('请填写必填项：联系电话、可租起始时间、可租结束时间');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from('machinery').insert({
        category: formData.category,
        name: formData.name,
        model: formData.model,
        description: formData.description,
        daily_rate: parseFloat(formData.daily_rate),
        monthly_rate: formData.monthly_rate ? parseFloat(formData.monthly_rate) : null,
        location: formData.location,
        current_location: formData.current_location,
        image_url: formData.image_url || null,
        requires_operator: formData.requires_operator,
        operator_rate: formData.operator_rate ? parseFloat(formData.operator_rate) : 0,
        available_quantity: parseInt(formData.available_quantity),
        condition: formData.condition,
        contact_name: formData.contact_name,
        contact_phone: formData.contact_phone,
        contact_wechat: formData.contact_wechat || null,
        rental_period_start: formData.rental_period_start,
        rental_period_end: formData.rental_period_end,
        machinery_status: formData.machinery_status,
        required_credit_score: parseInt(formData.required_credit_score),
        is_user_posted: true,
        status: 'pending_review',
        owner_id: user.id,
      });

      if (error) throw error;

      alert('发布成功！您的租赁信息正在审核中，审核通过后将展示给其他用户。');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error submitting rental listing:', error);
      alert('发布失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-green-600 to-emerald-600 p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">发布农机租赁信息</h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                农机类别 <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="tillage">耕作机械</option>
                <option value="planting">播种机械</option>
                <option value="harvesting">收获机械</option>
                <option value="irrigation">灌溉设备</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                农机名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="例如：大型拖拉机"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                型号 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="例如：DT-1804"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                日租金（元）<span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.daily_rate}
                onChange={(e) => setFormData({ ...formData, daily_rate: e.target.value })}
                placeholder="例如：800"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                月租金（元）
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.monthly_rate}
                onChange={(e) => setFormData({ ...formData, monthly_rate: e.target.value })}
                placeholder="选填"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                农机状况 <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.condition}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="new">全新</option>
                <option value="excellent">九成新</option>
                <option value="good">八成新</option>
                <option value="fair">七成新</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                可租数量 <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.available_quantity}
                onChange={(e) => setFormData({ ...formData, available_quantity: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                所在地区 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="例如：山东省潍坊市"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                详细位置
              </label>
              <input
                type="text"
                value={formData.current_location}
                onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                placeholder="例如：潍坊市寒亭区农机站"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                可租起始时间 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.rental_period_start}
                onChange={(e) => setFormData({ ...formData, rental_period_start: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                可租结束时间 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.rental_period_end}
                onChange={(e) => setFormData({ ...formData, rental_period_end: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                要求租方"农租分" <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                max="1000"
                value={formData.required_credit_score}
                onChange={(e) => setFormData({ ...formData, required_credit_score: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">设置租方最低农租分要求（0-1000分）</p>
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.requires_operator}
                  onChange={(e) => setFormData({ ...formData, requires_operator: e.target.checked })}
                  className="w-4 h-4 text-green-600 rounded focus:ring-green-500"
                />
                <span className="text-sm font-semibold text-gray-700">配备操作员</span>
              </label>
            </div>

            {formData.requires_operator && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  操作员费用（元/天）
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.operator_rate}
                  onChange={(e) => setFormData({ ...formData, operator_rate: e.target.value })}
                  placeholder="例如：200"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              农机描述
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="简要描述农机的特点、性能等"
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              农机使用状况说明 <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              value={formData.machinery_status}
              onChange={(e) => setFormData({ ...formData, machinery_status: e.target.value })}
              placeholder="详细说明农机的使用年限、维护情况、存在的问题等"
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">联系方式</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  联系人
                </label>
                <input
                  type="text"
                  value={formData.contact_name}
                  onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                  placeholder="您的姓名"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  联系电话 <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.contact_phone}
                  onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                  placeholder="您的手机号"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  微信号
                </label>
                <input
                  type="text"
                  value={formData.contact_wechat}
                  onChange={(e) => setFormData({ ...formData, contact_wechat: e.target.value })}
                  placeholder="选填"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              农机图片链接
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://example.com/image.jpg"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <button
                type="button"
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                上传
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">建议上传清晰的农机照片</p>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="h-5 w-5 animate-spin" />
                  提交中...
                </>
              ) : (
                '提交审核'
              )}
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>温馨提示：</strong>
              提交后将进入审核流程，审核通过后您的农机租赁信息将展示给其他用户。请确保填写真实准确的信息。
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
