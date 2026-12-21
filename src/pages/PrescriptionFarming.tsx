import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Loader, Sparkles, MessageCircle } from 'lucide-react';

interface FertilizerPlan {
  baseApplication?: { npk?: string; organic?: string; timing?: string };
  topDressing?: { first?: string; second?: string; third?: string };
  notes?: string;
}

interface IrrigationPlan {
  frequency?: string;
  amount?: string;
  timing?: string;
  method?: string;
  criticalPeriods?: string[];
  notes?: string;
}

interface Prescription {
  id: string;
  crop_type: string;
  field_area: number;
  soil_type: string;
  planting_history: string;
  fertilizer_plan: FertilizerPlan;
  irrigation_plan: IrrigationPlan;
  rotation_suggestions: string;
  created_at: string;
}

export function PrescriptionFarming() {
  const { user } = useAuth();
  const toast = useToast();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    cropType: '',
    fieldArea: '',
    soilType: '',
    plantingHistory: '',
  });

  useEffect(() => {
    if (user) {
      fetchPrescriptions();
    }
  }, [user]);

  const fetchPrescriptions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('farming_prescriptions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPrescriptions(data || []);
    } catch (error) {
      console.error('Error fetching prescriptions:', error);
    }
  };

  const generatePrescription = async () => {
    if (!user) {
      toast.warning('请先登录');
      return;
    }

    if (!formData.cropType || !formData.fieldArea || !formData.soilType) {
      toast.warning('请填写完整信息');
      return;
    }

    const area = parseFloat(formData.fieldArea);
    if (!Number.isFinite(area) || area <= 0) {
      toast.warning('田地面积必须为正数');
      return;
    }

    setLoading(true);

    try {
      // 调用 Edge Function 由真实大模型生成方案，不再使用前端写死的假数据
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-prescription`;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.warning('请先登录');
        setLoading(false);
        return;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cropType: formData.cropType,
          fieldArea: area,
          soilType: formData.soilType,
          plantingHistory: formData.plantingHistory,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || '生成方案失败');
      }

      const { error } = await supabase.from('farming_prescriptions').insert({
        user_id: user.id,
        crop_type: formData.cropType,
        field_area: area,
        soil_type: formData.soilType,
        planting_history: formData.plantingHistory,
        fertilizer_plan: result.plan.fertilizer_plan,
        irrigation_plan: result.plan.irrigation_plan,
        rotation_suggestions: result.plan.rotation_suggestions,
      });

      if (error) throw error;

      toast.success('方案生成成功！');
      setShowForm(false);
      setFormData({ cropType: '', fieldArea: '', soilType: '', plantingHistory: '' });
      fetchPrescriptions();
    } catch (error: unknown) {
      toast.error('生成失败：' + (getErrorMessage(error)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">作业处方</h1>
        <p className="text-gray-600">智能生成科学施肥、灌溉、轮作方案</p>
      </div>

      <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg shadow-md p-6 text-white">
        <div className="flex items-center mb-4">
          <Sparkles className="h-6 w-6 mr-2" />
          <h2 className="text-xl font-bold">AI智能方案</h2>
        </div>
        <p className="mb-4">
          基于您的田地信息和种植历史，我们的AI系统将为您生成专业的农业作业方案，帮助您科学种植，提高产量。
        </p>
        <button
          onClick={() => setShowForm(true)}
          className="bg-white text-purple-600 font-medium px-6 py-2 rounded-md hover:bg-gray-100 transition-colors"
        >
          生成新方案
        </button>
      </div>

      {prescriptions.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-gray-800">我的方案</h2>
          {prescriptions.map((prescription) => (
            <div key={prescription.id} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">
                    {prescription.crop_type} 种植方案
                  </h3>
                  <p className="text-sm text-gray-500">
                    生成时间：{new Date(prescription.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm">
                  {prescription.field_area} 亩
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-700 mb-2 flex items-center">
                    <span className="text-green-600 mr-2">🌱</span>
                    精准施肥方案
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                    <div>
                      <p className="font-medium text-gray-700">基肥施用：</p>
                      <p className="text-gray-600">- {prescription.fertilizer_plan?.baseApplication?.npk}</p>
                      <p className="text-gray-600">- {prescription.fertilizer_plan?.baseApplication?.organic}</p>
                      <p className="text-gray-600">- 施用时间：{prescription.fertilizer_plan?.baseApplication?.timing}</p>
                    </div>
                    <div>
                      <p className="font-medium text-gray-700">追肥方案：</p>
                      <p className="text-gray-600">- 第一次：{prescription.fertilizer_plan?.topDressing?.first}</p>
                      <p className="text-gray-600">- 第二次：{prescription.fertilizer_plan?.topDressing?.second}</p>
                      <p className="text-gray-600">- 第三次：{prescription.fertilizer_plan?.topDressing?.third}</p>
                    </div>
                    <p className="text-orange-600 text-xs">{prescription.fertilizer_plan?.notes}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-700 mb-2 flex items-center">
                    <span className="text-blue-600 mr-2">💧</span>
                    节水灌溉方案
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                    <p className="text-gray-600">灌溉频率：{prescription.irrigation_plan?.frequency}</p>
                    <p className="text-gray-600">灌溉量：{prescription.irrigation_plan?.amount}</p>
                    <p className="text-gray-600">最佳时间：{prescription.irrigation_plan?.timing}</p>
                    <p className="text-gray-600">推荐方式：{prescription.irrigation_plan?.method}</p>
                    <div>
                      <p className="font-medium text-gray-700">关键灌溉期：</p>
                      <p className="text-gray-600">
                        {prescription.irrigation_plan?.criticalPeriods?.join('、')}
                      </p>
                    </div>
                    <p className="text-orange-600 text-xs">{prescription.irrigation_plan?.notes}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-700 mb-2 flex items-center">
                    <span className="text-purple-600 mr-2">🔄</span>
                    轮作休耕建议
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-gray-600 text-sm whitespace-pre-line">
                      {prescription.rotation_suggestions}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t">
                <button className="flex items-center text-blue-600 hover:text-blue-700 text-sm">
                  <MessageCircle className="h-4 w-4 mr-1" />
                  咨询专家
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowForm(false)}
        >
          <div
            className="bg-white rounded-lg max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-800">填写田地信息</h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  种植作物类型
                </label>
                <select
                  value={formData.cropType}
                  onChange={(e) => setFormData({ ...formData, cropType: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">请选择作物</option>
                  <option value="水稻">水稻</option>
                  <option value="小麦">小麦</option>
                  <option value="玉米">玉米</option>
                  <option value="大豆">大豆</option>
                  <option value="蔬菜">蔬菜</option>
                  <option value="果树">果树</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  田地面积（亩）
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.fieldArea}
                  onChange={(e) => setFormData({ ...formData, fieldArea: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md"
                  placeholder="请输入面积"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  土壤类型
                </label>
                <select
                  value={formData.soilType}
                  onChange={(e) => setFormData({ ...formData, soilType: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">请选择土壤类型</option>
                  <option value="沙土">沙土</option>
                  <option value="壤土">壤土</option>
                  <option value="黏土">黏土</option>
                  <option value="砂壤土">砂壤土</option>
                  <option value="黏壤土">黏壤土</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  种植历史（选填）
                </label>
                <textarea
                  value={formData.plantingHistory}
                  onChange={(e) => setFormData({ ...formData, plantingHistory: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md"
                  rows={3}
                  placeholder="请简述近3年种植过的作物..."
                />
              </div>

              <button
                onClick={generatePrescription}
                disabled={loading}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-medium py-3 rounded-md transition-colors flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader className="h-5 w-5 mr-2 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5 mr-2" />
                    生成方案
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
