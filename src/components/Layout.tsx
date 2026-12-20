import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Sprout, Menu, X, User, LogOut, ShoppingCart, Sparkles, Package, ShieldCheck, ClipboardList, Tractor, Wrench, Heart, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { NotificationBell } from './NotificationBell';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const { user, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/', label: '首页' },
    { path: '/supplies', label: '农资供应' },
    { path: '/machinery', label: '农机租赁' },
    { path: '/maintenance', label: '维护检测' },
    { path: '/prescription', label: '作业处方' },
    { path: '/pest-control', label: '灾虫害预警' },
    { path: '/sales', label: '农产品销售' },
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50 bg-pattern">
      <nav className="glass-effect shadow-lg sticky top-0 z-50 border-b border-green-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center cursor-pointer group" onClick={() => navigate('/')}>
              <div className="relative">
                <Sprout className="h-10 w-10 text-green-600 group-hover:text-green-700 transition-colors" />
                <Sparkles className="h-4 w-4 text-amber-500 absolute -top-1 -right-1 animate-pulse-slow" />
              </div>
              <div className="ml-3">
                <span className="text-2xl font-bold gradient-green text-gradient">农租惠</span>
                <div className="text-xs text-gray-500 font-medium">智慧农业平台</div>
              </div>
            </div>

            <div className="hidden md:flex space-x-2">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    location.pathname === item.path
                      ? 'gradient-green text-white shadow-md'
                      : 'text-gray-700 hover:bg-green-100 hover:text-green-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="hidden md:flex items-center space-x-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = searchKeyword.trim();
                  navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
                  setSearchKeyword('');
                }}
                className="relative"
              >
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="全站搜索…"
                  className="w-44 lg:w-56 pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-shadow"
                />
              </form>
              {user && (
                <>
                  <NotificationBell />
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => navigate('/admin')}
                        className="flex items-center px-4 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition-all hover:scale-105"
                      >
                        <ShieldCheck className="h-5 w-5" />
                        <span className="ml-2 text-sm font-medium">实名审核</span>
                      </button>
                      <button
                        onClick={() => navigate('/admin/orders')}
                        className="flex items-center px-4 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all hover:scale-105"
                      >
                        <ClipboardList className="h-5 w-5" />
                        <span className="ml-2 text-sm font-medium">订单管理</span>
                      </button>
                      <button
                        onClick={() => navigate('/admin/rentals')}
                        className="flex items-center px-4 py-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-all hover:scale-105"
                      >
                        <Tractor className="h-5 w-5" />
                        <span className="ml-2 text-sm font-medium">租赁管理</span>
                      </button>
                      <button
                        onClick={() => navigate('/admin/repairs')}
                        className="flex items-center px-4 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all hover:scale-105"
                      >
                        <Wrench className="h-5 w-5" />
                        <span className="ml-2 text-sm font-medium">维修工单</span>
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => navigate('/orders')}
                    className="flex items-center px-4 py-2 rounded-lg hover:bg-green-100 text-gray-700 transition-all hover:scale-105 relative"
                  >
                    <Package className="h-5 w-5" />
                    <span className="ml-2 text-sm font-medium">我的订单</span>
                  </button>
                  <button
                    onClick={() => navigate('/my-rentals')}
                    className="flex items-center px-4 py-2 rounded-lg hover:bg-green-100 text-gray-700 transition-all hover:scale-105 relative"
                  >
                    <Tractor className="h-5 w-5" />
                    <span className="ml-2 text-sm font-medium">我的租赁</span>
                  </button>
                  <button
                    onClick={() => navigate('/favorites')}
                    className="flex items-center px-4 py-2 rounded-lg hover:bg-green-100 text-gray-700 transition-all hover:scale-105 relative"
                  >
                    <Heart className="h-5 w-5" />
                    <span className="ml-2 text-sm font-medium">我的收藏</span>
                  </button>
                  <button
                    onClick={() => navigate('/cart')}
                    className="flex items-center px-4 py-2 rounded-lg hover:bg-green-100 text-gray-700 transition-all hover:scale-105 relative"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    <span className="ml-2 text-sm font-medium">购物车</span>
                  </button>
                </>
              )}
              {user ? (
                <>
                  <div className="flex items-center px-3 py-2 bg-green-50 rounded-lg border border-green-200">
                    <User className="h-4 w-4 text-green-600 mr-2" />
                    <span className="text-sm text-gray-700 font-medium">{user.email?.split('@')[0]}</span>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="flex items-center px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all hover:scale-105"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    退出
                  </button>
                </>
              ) : (
                <button
                  onClick={() => navigate('/auth')}
                  className="flex items-center px-5 py-2 rounded-lg gradient-blue text-white transition-all hover:scale-105 shadow-md"
                >
                  <User className="h-4 w-4 mr-2" />
                  登录/注册
                </button>
              )}
            </div>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-green-100 transition-colors"
            >
              {menuOpen ? <X className="h-6 w-6 text-gray-700" /> : <Menu className="h-6 w-6 text-gray-700" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-white border-t border-green-100">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    setMenuOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg text-base font-medium transition-all ${
                    location.pathname === item.path
                      ? 'gradient-green text-white shadow-md'
                      : 'text-gray-700 hover:bg-green-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={() => { navigate('/search'); setMenuOpen(false); }}
                className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-green-700 bg-green-50 hover:bg-green-100 flex items-center gap-2"
              >
                <Search className="h-5 w-5" />
                全站搜索
              </button>
              {user && (
                <>
                  <button
                    onClick={() => { navigate('/notifications'); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-gray-700 hover:bg-green-100"
                  >
                    消息通知
                  </button>
                  <button
                    onClick={() => { navigate('/cart'); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-gray-700 hover:bg-green-100"
                  >
                    购物车
                  </button>
                  <button
                    onClick={() => { navigate('/orders'); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-gray-700 hover:bg-green-100"
                  >
                    我的订单
                  </button>
                  <button
                    onClick={() => { navigate('/my-rentals'); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-gray-700 hover:bg-green-100"
                  >
                    我的租赁
                  </button>
                  <button
                    onClick={() => { navigate('/favorites'); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-gray-700 hover:bg-green-100"
                  >
                    我的收藏
                  </button>
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => { navigate('/admin'); setMenuOpen(false); }}
                        className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-amber-700 bg-amber-50 hover:bg-amber-100"
                      >
                        实名审核
                      </button>
                      <button
                        onClick={() => { navigate('/admin/orders'); setMenuOpen(false); }}
                        className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                      >
                        订单管理
                      </button>
                      <button
                        onClick={() => { navigate('/admin/rentals'); setMenuOpen(false); }}
                        className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-orange-700 bg-orange-50 hover:bg-orange-100"
                      >
                        租赁管理
                      </button>
                      <button
                        onClick={() => { navigate('/admin/repairs'); setMenuOpen(false); }}
                        className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
                      >
                        维修工单
                      </button>
                    </>
                  )}
                </>
              )}
              {user ? (
                <button
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-100"
                >
                  退出登录
                </button>
              ) : (
                <button
                  onClick={() => {
                    navigate('/auth');
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-3 rounded-lg text-base font-medium gradient-blue text-white shadow-md"
                >
                  登录/注册
                </button>
              )}
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="glass-effect mt-16 border-t border-green-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center mb-4">
                <Sprout className="h-8 w-8 text-green-600" />
                <span className="ml-2 text-xl font-bold gradient-green text-gradient">农租惠</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                智慧农业平台，为农民提供全方位数字化服务，助力现代农业发展
              </p>
            </div>

            <div>
              <h3 className="font-bold text-gray-800 mb-4">快速链接</h3>
              <div className="space-y-2">
                <button onClick={() => navigate('/supplies')} className="block text-sm text-gray-600 hover:text-green-600 transition-colors">
                  农资供应
                </button>
                <button onClick={() => navigate('/machinery')} className="block text-sm text-gray-600 hover:text-green-600 transition-colors">
                  农机租赁
                </button>
                <button onClick={() => navigate('/pest-control')} className="block text-sm text-gray-600 hover:text-green-600 transition-colors">
                  灾虫害预警
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-gray-800 mb-4">联系我们</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <p>📞 服务热线: 400-123-4567</p>
                <p>📧 邮箱: service@nongzuhui.com</p>
                <p>🕐 工作时间: 24/7 在线服务</p>
              </div>
            </div>
          </div>

          <div className="border-t border-green-100 pt-8 text-center">
            <p className="text-sm text-gray-600">
              © 2025 农租惠农业服务平台 · 智慧农业 · 科技赋能
            </p>
            <p className="text-xs text-gray-500 mt-2">
              让科技为农业插上腾飞的翅膀
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
