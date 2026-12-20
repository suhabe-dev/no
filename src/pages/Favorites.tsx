import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { FavoriteButton } from '../components/FavoriteButton';
import {
  Loader, Heart, Sprout, Tractor, Wrench, Package,
  MapPin, ArrowLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FavoriteType } from '../components/FavoriteButton';

type Tab = FavoriteType;

interface FavoriteRow {
  id: string;
  target_type: FavoriteType;
  target_id: string;
  created_at: string;
}

interface Item {
  id: string;
  name: string;
  subtitle: string;
  image: string | null;
  price: number | null;
  route: string;
}

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'supply', label: '农资商品', icon: Sprout },
  { id: 'machinery', label: '农机设备', icon: Tractor },
  { id: 'package', label: '保养套餐', icon: Wrench },
  { id: 'product', label: '农产品', icon: Package },
];

const TABLE_MAP: Record<Tab, { table: string; nameCol: string; subCol: string; imgCol: string | null; priceCol: string | null; route: string }> = {
  supply:    { table: 'agricultural_supplies', nameCol: 'name',           subCol: 'specifications', imgCol: 'image_url',  priceCol: 'price',  route: '/supplies' },
  machinery: { table: 'machinery',             nameCol: 'name',           subCol: 'model',          imgCol: 'image_url',  priceCol: 'daily_rate', route: '/machinery' },
  package:   { table: 'maintenance_packages',  nameCol: 'name',           subCol: 'service_type',   imgCol: null,         priceCol: 'price',  route: '/maintenance' },
  product:   { table: 'products',              nameCol: 'name',           subCol: 'origin',         imgCol: 'image_url',  priceCol: 'price',  route: '/sales' },
};

export function Favorites() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('supply');
  const [favorites, setFavorites] = useState<FavoriteRow[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('favorites')
          .select('id, target_type, target_id, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        if (!cancelled) setFavorites((data || []) as FavoriteRow[]);
      } catch (error) {
        if (!cancelled) {
          console.error('Error fetching favorites:', error);
          toast.error('加载收藏失败');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user, toast]);

  useEffect(() => {
    const ids = favorites.filter((f) => f.target_type === tab).map((f) => f.target_id);
    if (!user) return;
    let cancelled = false;
    if (ids.length === 0) {
      setItems([]);
      return;
    }
    (async () => {
      const cfg = TABLE_MAP[tab];
      const cols = ['id', cfg.nameCol, cfg.subCol, cfg.priceCol, cfg.imgCol].filter(Boolean).join(', ');
      try {
        const { data, error } = await supabase
          .from(cfg.table)
          .select(cols)
          .in('id', ids);
        if (error) throw error;
        const mapped: Item[] = ((data || []) as unknown as Record<string, unknown>[]).map((row) => ({
          id: String(row.id),
          name: String(row[cfg.nameCol] ?? '未命名'),
          subtitle: String(row[cfg.subCol] ?? ''),
          image: cfg.imgCol ? (row[cfg.imgCol] as string | null) : null,
          price: cfg.priceCol ? Number(row[cfg.priceCol] ?? 0) : null,
          route: cfg.route,
        }));
        if (!cancelled) setItems(mapped);
      } catch (error) {
        console.error('Error fetching favorite items:', error);
        if (!cancelled) setItems([]);
      }
    })();
    return () => { cancelled = true; };
  }, [favorites, tab, user]);

  const counts = (t: Tab) => favorites.filter((f) => f.target_type === t).length;

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
        <Heart className="h-12 w-12 text-gray-300" />
        <p className="text-gray-600">请先登录查看收藏</p>
        <button onClick={() => navigate('/auth')} className="px-6 py-2 bg-green-600 text-white rounded-lg">
          去登录
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-200 rounded-lg">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Heart className="h-6 w-6 text-red-500 fill-red-500" />
              我的收藏
            </h1>
            <p className="text-sm text-gray-500 mt-1">收藏喜欢的商品，随时回来查看</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const count = counts(t.id);
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                  tab === t.id
                    ? 'bg-green-600 text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}{count > 0 && <span className="text-xs opacity-75">({count})</span>}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader className="h-8 w-8 animate-spin text-green-600" />
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm py-20 text-center">
            <Heart className="h-14 w-14 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">还没有收藏{TABS.find((t) => t.id === tab)?.label}</p>
            <button
              onClick={() => navigate(TABLE_MAP[tab].route)}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              去逛逛
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(item.route)}
                className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all overflow-hidden border border-gray-100 cursor-pointer"
              >
                <div className="h-40 bg-gradient-to-br from-gray-100 to-gray-200 relative flex items-center justify-center">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    (() => {
                      const Icon = TABS.find((t) => t.id === tab)?.icon || Package;
                      return <Icon className="h-16 w-16 text-gray-300" />;
                    })()
                  )}
                  <div className="absolute top-3 right-3" onClick={(e) => e.stopPropagation()}>
                    <FavoriteButton
                      targetType={tab}
                      targetId={item.id}
                      size="sm"
                      onChange={(fav) => {
                        if (!fav) {
                          setFavorites((prev) => prev.filter((f) => f.target_id !== item.id));
                          setItems((prev) => prev.filter((it) => it.id !== item.id));
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 truncate">{item.name}</h3>
                  <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />{item.subtitle || '—'}
                  </p>
                  {item.price !== null && (
                    <p className="mt-3 text-lg font-bold text-green-600">¥{item.price.toFixed(2)}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
