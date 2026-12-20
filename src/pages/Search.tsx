import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import {
  Loader, Search as SearchIcon, X, Sprout, Tractor, Wrench, Package, Bug,
  MapPin, ChevronRight, ArrowLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface SearchConfig {
  key: string;
  label: string;
  icon: LucideIcon;
  table: string;
  searchCols: string[];
  nameCol: string;
  subCol: string | null;
  imgCol: string | null;
  priceCol: string | null;
  badgeCol: string | null;
  route: string;
  accent: string;
}

interface ResultItem {
  id: string;
  name: string;
  subtitle: string;
  image: string | null;
  price: number | null;
  badge: string | null;
}

interface Group {
  config: SearchConfig;
  items: ResultItem[];
  error: boolean;
}

const CONFIGS: SearchConfig[] = [
  {
    key: 'supply', label: '农资商品', icon: Sprout, table: 'agricultural_supplies',
    searchCols: ['name', 'description', 'specifications', 'brand', 'supplier'],
    nameCol: 'name', subCol: 'specifications', imgCol: 'image_url', priceCol: 'price',
    badgeCol: null, route: '/supplies', accent: 'bg-green-100 text-green-600',
  },
  {
    key: 'machinery', label: '农机设备', icon: Tractor, table: 'machinery',
    searchCols: ['name', 'model', 'description', 'location'],
    nameCol: 'name', subCol: 'model', imgCol: 'image_url', priceCol: 'daily_rate',
    badgeCol: null, route: '/machinery', accent: 'bg-orange-100 text-orange-600',
  },
  {
    key: 'product', label: '农产品', icon: Package, table: 'products',
    searchCols: ['name', 'origin', 'description', 'category'],
    nameCol: 'name', subCol: 'origin', imgCol: 'image_url', priceCol: 'price',
    badgeCol: null, route: '/sales', accent: 'bg-teal-100 text-teal-600',
  },
  {
    key: 'package', label: '保养套餐', icon: Wrench, table: 'maintenance_packages',
    searchCols: ['name', 'description', 'service_type', 'service_items', 'applicable_scenarios'],
    nameCol: 'name', subCol: 'service_type', imgCol: null, priceCol: 'price',
    badgeCol: null, route: '/maintenance', accent: 'bg-blue-100 text-blue-600',
  },
  {
    key: 'pest', label: '病虫害预警', icon: Bug, table: 'pest_warnings',
    searchCols: ['pest_type', 'crop_type', 'location', 'ai_analysis'],
    nameCol: 'pest_type', subCol: 'crop_type', imgCol: null, priceCol: null,
    badgeCol: 'risk_level', route: '/pest-control', accent: 'bg-red-100 text-red-600',
  },
];

/** 清洗关键词，避免破坏 PostgREST 的 or 过滤语法（逗号/括号/通配符等） */
const cleanKeyword = (s: string) => s.replace(/[%(),.\\]/g, ' ').trim();

export function Search() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [input, setInput] = useState(() => searchParams.get('q') || '');
  const [query, setQuery] = useState(() => (searchParams.get('q') || '').trim());
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);

  // 输入防抖
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  // 关键词同步到 URL，便于分享/刷新
  useEffect(() => {
    setSearchParams(query ? { q: query } : {}, { replace: true });
  }, [query, setSearchParams]);

  useEffect(() => {
    const kw = cleanKeyword(query);
    if (!kw) {
      setGroups([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);

    const searchGroup = async (cfg: SearchConfig): Promise<Group> => {
      try {
        const orExpr = cfg.searchCols.map((c) => `${c}.ilike.%${kw}%`).join(',');
        const cols = Array.from(new Set(
          ['id', cfg.nameCol, cfg.subCol, cfg.imgCol, cfg.priceCol, cfg.badgeCol].filter(Boolean)
        )).join(', ');
        const { data, error } = await supabase
          .from(cfg.table)
          .select(cols)
          .or(orExpr)
          .limit(8);
        if (error) throw error;
        const items: ResultItem[] = ((data || []) as unknown as Record<string, unknown>[]).map((row) => ({
          id: String(row.id),
          name: String(row[cfg.nameCol] ?? '未命名'),
          subtitle: cfg.subCol ? String(row[cfg.subCol] ?? '') : '',
          image: cfg.imgCol ? (row[cfg.imgCol] as string | null) : null,
          price: cfg.priceCol && row[cfg.priceCol] != null ? Number(row[cfg.priceCol]) : null,
          badge: cfg.badgeCol && row[cfg.badgeCol] != null ? String(row[cfg.badgeCol]) : null,
        }));
        return { config: cfg, items, error: false };
      } catch (error) {
        console.error(`搜索 ${cfg.label} 失败:`, error);
        return { config: cfg, items: [], error: true };
      }
    };

    (async () => {
      const results = await Promise.all(CONFIGS.map(searchGroup));
      if (!cancelled) {
        setGroups(results);
        setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [query]);

  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const searching = Boolean(cleanKeyword(query));

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-200 rounded-lg">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <SearchIcon className="h-6 w-6 text-green-600" />
              全站搜索
            </h1>
            <p className="text-sm text-gray-500 mt-1">一个关键词，搜遍农资、农机、农产品、套餐与病虫害预警</p>
          </div>
        </div>

        {/* 搜索框 */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="relative">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="输入名称、型号、产地、作物或病虫害…"
              className="w-full pl-12 pr-12 py-3.5 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-shadow"
            />
            {input && (
              <button
                onClick={() => setInput('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
          {searching && !loading && (
            <p className="text-sm text-gray-500 mt-3">
              找到 <span className="font-semibold text-green-600">{total}</span> 条与「{query}」相关的结果
            </p>
          )}
        </div>

        {/* 无关键词：热门分类快捷入口 */}
        {!searching && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">按分类浏览</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {CONFIGS.map((cfg) => {
                const Icon = cfg.icon;
                return (
                  <button
                    key={cfg.key}
                    onClick={() => navigate(cfg.route)}
                    className="flex flex-col items-center gap-3 p-5 rounded-xl border border-gray-200 hover:border-green-300 hover:shadow-md transition-all hover:-translate-y-0.5"
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${cfg.accent}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-sm font-medium text-gray-700">{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 搜索中 */}
        {loading && (
          <div className="flex justify-center py-20">
            <Loader className="h-8 w-8 animate-spin text-green-600" />
          </div>
        )}

        {/* 搜索结果 */}
        {searching && !loading && (
          total === 0 ? (
            <div className="bg-white rounded-xl shadow-sm py-20 text-center">
              <SearchIcon className="h-14 w-14 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">没有找到与「{query}」相关的结果</p>
              <p className="text-sm text-gray-400 mt-2">换个关键词试试，比如"拖拉机""水稻""化肥"</p>
            </div>
          ) : (
            <div className="space-y-8">
              {groups.filter((g) => g.items.length > 0).map((group) => {
                const Icon = group.config.icon;
                return (
                  <section key={group.config.key}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center ${group.config.accent}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        {group.config.label}
                        <span className="text-sm font-normal text-gray-400">({group.items.length})</span>
                      </h2>
                      <button
                        onClick={() => navigate(group.config.route)}
                        className="text-sm text-green-600 hover:text-green-700 flex items-center gap-1"
                      >
                        查看全部 <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {group.items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => navigate(group.config.route)}
                          className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all overflow-hidden border border-gray-100 text-left hover:-translate-y-0.5"
                        >
                          <div className="h-28 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                            {item.image ? (
                              <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                            ) : (
                              <Icon className="h-10 w-10 text-gray-300" />
                            )}
                          </div>
                          <div className="p-3">
                            <h3 className="font-medium text-gray-900 truncate">{item.name}</h3>
                            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 flex-shrink-0" />{item.subtitle || '—'}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              {item.price !== null ? (
                                <span className="text-base font-bold text-green-600">¥{item.price.toFixed(2)}</span>
                              ) : (
                                <span className="text-xs text-gray-400">查看详情</span>
                              )}
                              {item.badge && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600">{item.badge}</span>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}
