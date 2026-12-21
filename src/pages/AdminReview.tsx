import { useState, useEffect } from 'react';
import { getErrorMessage } from '../lib/error';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  Loader, ShieldCheck, CheckCircle2, XCircle, Clock,
  User, Phone, Calendar, FileImage, ArrowLeft, RefreshCw,
} from 'lucide-react';

type StatusFilter = 'pending' | 'approved' | 'rejected' | 'all';

interface Verification {
  id: string;
  user_id: string;
  id_card_front_url: string | null;
  id_card_back_url: string | null;
  face_image_url: string | null;
  id_card_verified: boolean;
  face_verified: boolean;
  verification_status: string;
  verified_at: string | null;
  verification_notes: string | null;
  created_at: string;
  user: {
    email: string;
    full_name: string;
    phone: string | null;
  } | null;
}

interface SignedImages {
  front?: string;
  back?: string;
  face?: string;
}

const STATUS_META: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  pending: { label: '待审核', className: 'bg-amber-100 text-amber-700', icon: Clock },
  approved: { label: '已通过', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  rejected: { label: '已驳回', className: 'bg-red-100 text-red-700', icon: XCircle },
};

export function AdminReview() {
  const { loading: authLoading, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [records, setRecords] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>('pending');
  const [processing, setProcessing] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [images, setImages] = useState<Record<string, SignedImages>>({});

  useEffect(() => {
    if (!authLoading && isAdmin) {
      fetchRecords();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin, filter]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('credit_verifications')
        .select(`
          id, user_id, id_card_front_url, id_card_back_url, face_image_url,
          id_card_verified, face_verified, verification_status,
          verified_at, verification_notes, created_at,
          user:users(email, full_name, phone)
        `)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('verification_status', filter);
      }

      const { data, error } = await query;
      if (error) throw error;
      const list = (data || []) as unknown as Verification[];
      setRecords(list);

      // 为待审核记录生成证件图临时预览链接（私有 bucket 需签名）
      await loadSignedImages(list.filter((r) => r.verification_status === 'pending'));
    } catch (error) {
      console.error('Error fetching verifications:', error);
      toast.error('加载审核列表失败');
    } finally {
      setLoading(false);
    }
  };

  const loadSignedImages = async (list: Verification[]) => {
    const result: Record<string, SignedImages> = {};
    await Promise.all(
      list.map(async (r) => {
        const sign = async (path: string | null): Promise<string | undefined> => {
          if (!path) return undefined;
          const { data, error } = await supabase.storage
            .from('verification-docs')
            .createSignedUrl(path, 60 * 60);
          if (error) return undefined;
          return data?.signedUrl;
        };
        result[r.id] = {
          front: await sign(r.id_card_front_url),
          back: await sign(r.id_card_back_url),
          face: await sign(r.face_image_url),
        };
      })
    );
    setImages(result);
  };

  const handleReview = async (id: string, decision: 'approved' | 'rejected', notes?: string) => {
    setProcessing(id);
    try {
      const { error } = await supabase.rpc('review_verification', {
        p_verification_id: id,
        p_decision: decision,
        p_notes: notes || null,
      });
      if (error) throw error;

      toast.success(decision === 'approved' ? '已通过认证' : '已驳回认证');
      setRejectingId(null);
      setRejectReason('');
      fetchRecords();
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      toast.error('审核失败：' + message);
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('zh-CN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });

  // 非管理员拦截
  if (!authLoading && !isAdmin) {
    return (
      <div className="bg-white rounded-xl shadow-md p-16 text-center">
        <ShieldCheck className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg mb-2">无访问权限</p>
        <p className="text-gray-400 text-sm mb-5">该页面仅管理员可见</p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-2 rounded-lg gradient-green text-white font-medium transition-all"
        >
          返回首页
        </button>
      </div>
    );
  }

  if (loading || authLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="h-8 w-8 animate-spin text-green-600" />
      </div>
    );
  }

  const filters: { id: StatusFilter; label: string }[] = [
    { id: 'pending', label: '待审核' },
    { id: 'approved', label: '已通过' },
    { id: 'rejected', label: '已驳回' },
    { id: 'all', label: '全部' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-8 text-white">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1 text-green-100 hover:text-white text-sm mb-3 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> 返回首页
        </button>
        <h1 className="text-4xl font-bold mb-3 flex items-center gap-3">
          <ShieldCheck className="h-9 w-9" /> 实名审核管理
        </h1>
        <p className="text-green-50 text-lg">审核用户提交的身份认证材料</p>
      </div>

      {/* 状态筛选 */}
      <div className="bg-white rounded-xl shadow-md p-4 flex flex-wrap items-center gap-3">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-5 py-2 rounded-lg font-medium transition-all ${
              filter === f.id
                ? 'bg-green-600 text-white shadow-md'
                : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          onClick={fetchRecords}
          className="ml-auto flex items-center gap-1 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> 刷新
        </button>
      </div>

      {records.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <CheckCircle2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">
            {filter === 'pending' ? '没有待审核的申请' : '暂无审核记录'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {records.map((r) => {
            const meta = STATUS_META[r.verification_status] || STATUS_META.pending;
            const StatusIcon = meta.icon;
            const imgs = images[r.id] || {};
            return (
              <div key={r.id} className="bg-white rounded-xl shadow-md overflow-hidden">
                {/* 卡片头 */}
                <div className="bg-gray-50 px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-500" />
                      <span className="font-medium text-gray-900">
                        {r.user?.full_name || '未填写姓名'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <span>{r.user?.email || '—'}</span>
                    </div>
                    {r.user?.phone && (
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Phone className="h-4 w-4 text-gray-500" /> {r.user.phone}
                      </div>
                    )}
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Calendar className="h-4 w-4" /> {formatDate(r.created_at)}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${meta.className}`}>
                    <StatusIcon className="h-4 w-4" /> {meta.label}
                  </span>
                </div>

                {/* 证件图 */}
                <div className="px-6 py-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { key: 'front' as const, label: '身份证正面', url: imgs.front, raw: r.id_card_front_url },
                      { key: 'back' as const, label: '身份证反面', url: imgs.back, raw: r.id_card_back_url },
                      { key: 'face' as const, label: '人脸照片', url: imgs.face, raw: r.face_image_url },
                    ].map((img) => (
                      <div key={img.key}>
                        <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
                          <FileImage className="h-4 w-4" /> {img.label}
                        </p>
                        <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
                          {img.url ? (
                            <a href={img.url} target="_blank" rel="noreferrer" className="w-full h-full block">
                              <img src={img.url} alt={img.label} className="w-full h-full object-contain hover:scale-105 transition-transform" />
                            </a>
                          ) : (
                            <span className="text-gray-400 text-sm">无材料</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 审核备注（已审核时显示） */}
                {r.verification_notes && (
                  <div className="px-6 pb-4">
                    <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                      <span className="font-medium">审核备注：</span>{r.verification_notes}
                    </p>
                  </div>
                )}

                {/* 操作区 */}
                {r.verification_status === 'pending' && (
                  <div className="px-6 py-4 bg-gray-50 border-t">
                    {rejectingId === r.id ? (
                      <div className="space-y-3">
                        <textarea
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="请填写驳回原因（必填），如：证件模糊、人像不符"
                          rows={2}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none resize-none"
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleReview(r.id, 'rejected', rejectReason)}
                            disabled={processing === r.id || !rejectReason.trim()}
                            className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium transition-colors"
                          >
                            确认驳回
                          </button>
                          <button
                            onClick={() => { setRejectingId(null); setRejectReason(''); }}
                            className="px-5 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleReview(r.id, 'approved')}
                          disabled={processing === r.id}
                          className="flex items-center gap-1 px-5 py-2 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium transition-colors"
                        >
                          {processing === r.id ? <Loader className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                          通过认证
                        </button>
                        <button
                          onClick={() => { setRejectingId(r.id); setRejectReason(''); }}
                          disabled={processing === r.id}
                          className="flex items-center gap-1 px-5 py-2 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
                        >
                          <XCircle className="h-4 w-4" /> 驳回
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
