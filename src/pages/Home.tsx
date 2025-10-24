import React from 'react';
import { ShoppingBag, Truck, Wrench, FileText, AlertTriangle, Package, Sparkles, Leaf, Zap, Shield, TrendingUp, Award, CreditCard } from 'lucide-react';

interface HomeProps {
  onNavigate: (page: string) => void;
}

export function Home({ onNavigate }: HomeProps) {
  const modules = [
    {
      id: 'supplies',
      title: '农资供应',
      description: '种子、化肥、农药、农具一站式采购',
      icon: ShoppingBag,
      gradient: 'from-emerald-400 to-green-600',
      bgIcon: '🌾',
    },
    {
      id: 'machinery',
      title: '农机租赁',
      description: '多种农机设备租赁，配备专业操作员',
      icon: Truck,
      gradient: 'from-blue-400 to-blue-600',
      bgIcon: '🚜',
    },
    {
      id: 'maintenance',
      title: '农机维护检测',
      description: '保养、维修、零部件更换一站式服务',
      icon: Wrench,
      gradient: 'from-orange-400 to-red-500',
      bgIcon: '🔧',
    },
    {
      id: 'prescription',
      title: '作业处方',
      description: '智能生成施肥、灌溉、轮作方案',
      icon: FileText,
      gradient: 'from-violet-400 to-purple-600',
      bgIcon: '📋',
    },
    {
      id: 'pest-control',
      title: '灾虫害预警防控',
      description: '实时预警，科学防控病虫害',
      icon: AlertTriangle,
      gradient: 'from-red-400 to-rose-600',
      bgIcon: '🐛',
    },
    {
      id: 'sales',
      title: '农产品销售',
      description: '农产品发布、交易、溯源一体化平台',
      icon: Package,
      gradient: 'from-teal-400 to-cyan-600',
      bgIcon: '🥬',
    },
  ];

  const advantages = [
    {
      icon: Leaf,
      title: '智慧农业',
      description: 'AI驱动的智能农业解决方案',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
    },
    {
      icon: Zap,
      title: '快速高效',
      description: '24小时在线服务，及时响应',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
    },
    {
      icon: Sparkles,
      title: '专业团队',
      description: '资深农业专家提供专业指导',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
    },
  ];

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-pattern opacity-50"></div>
        <div className="relative text-center py-16 px-4">
          <div className="inline-block animate-float mb-6">
            <div className="text-8xl">🌱</div>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="gradient-green text-gradient">智慧农业</span>
            <span className="text-gray-800"> · 科技赋能</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
            为农民提供全方位智能化农业服务
            <br />
            从农资采购到产品销售，一站式数字化解决方案
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <button
              onClick={() => onNavigate('supplies')}
              className="px-8 py-4 gradient-green text-white rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-105"
            >
              立即开始 →
            </button>
          </div>
        </div>
      </section>

      <section>
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-800 mb-4 flex items-center justify-center gap-3">
            <Sparkles className="h-10 w-10 text-amber-500" />
            智能服务模块
          </h2>
          <p className="text-lg text-gray-600">AI技术助力现代农业发展</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {modules.map((module) => {
            const Icon = module.icon;
            return (
              <div
                key={module.id}
                onClick={() => onNavigate(module.id)}
                className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 cursor-pointer overflow-hidden card-hover"
              >
                <div className="absolute top-4 right-4 text-6xl opacity-10 group-hover:opacity-20 transition-opacity">
                  {module.bgIcon}
                </div>

                <div className={`bg-gradient-to-br ${module.gradient} p-8 relative`}>
                  <div className="flex justify-between items-start">
                    <Icon className="h-14 w-14 text-white" />
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-full p-2">
                      <Sparkles className="h-5 w-5 text-white" />
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="text-2xl font-bold text-gray-800 mb-3 group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:bg-clip-text group-hover:from-green-600 group-hover:to-blue-600 transition-all">
                    {module.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed mb-4">
                    {module.description}
                  </p>
                  <div className="flex items-center text-blue-600 font-semibold group-hover:translate-x-2 transition-transform">
                    立即体验
                    <span className="ml-2">→</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-3xl">
        <div className="absolute inset-0 gradient-green opacity-10"></div>
        <div className="relative glass-effect rounded-3xl shadow-xl p-12 border border-green-100">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              平台核心优势
            </h2>
            <p className="text-lg text-gray-600">现代科技与传统农业的完美融合</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {advantages.map((advantage, index) => {
              const Icon = advantage.icon;
              return (
                <div
                  key={index}
                  className={`relative group ${advantage.bgColor} border-2 ${advantage.borderColor} rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-2`}
                >
                  <div className={`${advantage.bgColor} rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6 border-2 ${advantage.borderColor} group-hover:scale-110 transition-transform`}>
                    <Icon className={`h-10 w-10 ${advantage.color}`} />
                  </div>
                  <h3 className="font-bold text-2xl mb-3 text-gray-800">
                    {advantage.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {advantage.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-800 mb-4 flex items-center justify-center gap-3">
            <Award className="h-10 w-10 text-blue-600" />
            平台特色
          </h2>
          <p className="text-lg text-gray-600">创新信用体系与金融服务</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-3xl shadow-xl p-8 border-2 border-blue-200 hover:shadow-2xl transition-all">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-blue-600 rounded-full p-4">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-3xl font-bold text-gray-800">"农租分"数据信用体系</h3>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-md">
                <h4 className="text-xl font-bold text-blue-700 mb-4 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  核心功能
                </h4>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-1">•</span>
                    <div>
                      <span className="font-semibold">信息审核与信用标识：</span>
                      <span className="text-gray-600">用户发布信息时，平台审核真实性并嵌入信用标识。农户求租信息标注"农租分"权益（如≥700分"可免押"、≥800分"可享4.5%低息贷款"），农机主出租信息显示"设备信用分"（≥900分置顶推荐）。</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-1">•</span>
                    <div>
                      <span className="font-semibold">智能匹配机制：</span>
                      <span className="text-gray-600">农忙时节，系统采用"多维筛选、信用优先"机制，"农租分≥800分"农户优先匹配"设备信用分≥900分"农机，交易手续费从8%降至5%。闲置农机共享时，双方信用分均≥850分可享"租金分期付"权益。</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-1">•</span>
                    <div>
                      <span className="font-semibold">信用权益：</span>
                      <span className="text-gray-600">"农租分"≥700分可免押金、≥800分可享山东农信"农租贷"（最高10万元0抵押贷款，年利率4.5%）。平台向银行提供"农租分"作为免抵押贷款核心依据；合作保险公司基于农户"农租分"定制差异化保费。</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-1">•</span>
                    <div>
                      <span className="font-semibold">政企协同：</span>
                      <span className="text-gray-600">对接地方农业农村局，申请"农机租赁风险补偿金"（每亩补贴50元），将平台作业数据作为政府补贴发放依据。农户完成指定作业可获50-100元/亩补贴，直接抵扣租金。</span>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md">
                <h4 className="text-xl font-bold text-blue-700 mb-4">计分规则</h4>
                <div className="bg-blue-50 rounded-lg p-4 mb-4">
                  <p className="text-gray-700 font-semibold">所有注册用户初始分 <span className="text-blue-600 text-xl">600分</span>，按平台行为动态调整</p>
                </div>
                <div className="space-y-3 text-sm text-gray-700">
                  <div className="border-l-4 border-emerald-500 pl-3">
                    <p className="font-semibold text-emerald-700">农机租赁（上限30分）</p>
                    <p className="text-gray-600">加分：按时付租（5-10分）、按时还机无损坏（8-12分）、主动购保险（3-5分/次）</p>
                    <p className="text-gray-600">扣分：逾期付租（5-40分）、还机损坏不赔（20-60分）、虚假需求（30-40分/次）</p>
                  </div>
                  <div className="border-l-4 border-green-500 pl-3">
                    <p className="font-semibold text-green-700">农资供应（上限25分）</p>
                    <p className="text-gray-600">加分：按时付货款（3-6分）、批量采购（8-12分/次）、真实质量反馈（5-8分/次）</p>
                    <p className="text-gray-600">扣分：逾期付款（3-25分）、虚假投诉（15-25分/次）、倒卖农资（20-30分/次）</p>
                  </div>
                  <div className="border-l-4 border-orange-500 pl-3">
                    <p className="font-semibold text-orange-700">维护检测（上限20分）</p>
                    <p className="text-gray-600">加分：主动预约服务（4-7分/次）、及时确认（2-4分/次）、推荐他人（3-5分/人）</p>
                    <p className="text-gray-600">扣分：无故取消预约（5-8分/次）、不配合检测（10-15分/次）</p>
                  </div>
                  <div className="border-l-4 border-purple-500 pl-3">
                    <p className="font-semibold text-purple-700">作业处方（上限25分）</p>
                    <p className="text-gray-600">加分：规范完成作业（6-9分）、上传真实数据（3-5分/次）、建议被采纳（8-12分/条）</p>
                    <p className="text-gray-600">扣分：违规作业（10-15分/次）、虚假记录（15-20分/次）</p>
                  </div>
                  <div className="border-l-4 border-red-500 pl-3">
                    <p className="font-semibold text-red-700">灾虫害预警（上限15分）</p>
                    <p className="text-gray-600">加分：24h内查预警（2-4分/次）、按建议防灾（5-8分/次）、分享经验获赞50+（3-6分/次）</p>
                    <p className="text-gray-600">扣分：月度3次+未查预警（3-6分）、传虚假信息（15-25分/次）</p>
                  </div>
                  <div className="border-l-4 border-teal-500 pl-3">
                    <p className="font-semibold text-teal-700">农产品销售（上限30分）</p>
                    <p className="text-gray-600">加分：如实填信息（3-5分/次）、按时发货（4-6分/次）、月度好评率70%+（2-12分）</p>
                    <p className="text-gray-600">扣分：虚假信息（15-25分/次）、逾期发货（5-25分）、不处理投诉（10-15分/次）</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl shadow-xl p-8 border-2 border-amber-200 hover:shadow-2xl transition-all">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-amber-600 rounded-full p-4">
                <CreditCard className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-3xl font-bold text-gray-800">供应链金融服务</h3>
            </div>

            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start gap-3 mb-3">
                  <div className="bg-amber-100 rounded-lg p-2">
                    <span className="text-2xl font-bold text-amber-600">1</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-amber-700 mb-2">应收租金保理</h4>
                    <p className="text-gray-600 leading-relaxed">
                      针对有未收到的租金尾款且急需资金的农机主，通过平台先行代付这笔租金尾款，帮助农机主快速实现资金提前变现，同时能100%保障农机主权益，避免尾款回收风险，解决其短期资金周转难题。
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start gap-3 mb-3">
                  <div className="bg-amber-100 rounded-lg p-2">
                    <span className="text-2xl font-bold text-amber-600">2</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-amber-700 mb-2">农机融资租赁</h4>
                    <p className="text-gray-600 leading-relaxed">
                      面向想长期使用农机且后期希望拥有所有权的农户，农户与平台签订合同后，仅需支付首付就能从平台合作的农机制造商处获得农机长期使用权，后续按合同约定每月向平台缴纳租金，待租金全部付清后，农机所有权便从租赁公司转移给农户，大幅减轻农户一次性购置农机的资金压力。
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start gap-3 mb-3">
                  <div className="bg-amber-100 rounded-lg p-2">
                    <span className="text-2xl font-bold text-amber-600">3</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-amber-700 mb-2">订单农业预付款融资</h4>
                    <p className="text-gray-600 leading-relaxed">
                      服务于接到较大采购合同却因资金不足无法采购农资的农户，农户申请时需同意将订单款项先转入平台账户，合作银行会直接将贷款资金支付给平台上的种子商和农机主，确保资金专款专用，待农户完成生产、交货收款后，平台会自动从订单款项中扣回贷款本金和利息，让农户无需垫资即可顺利履约大订单。
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-all">
                <div className="flex items-start gap-3 mb-3">
                  <div className="bg-amber-100 rounded-lg p-2">
                    <span className="text-2xl font-bold text-amber-600">4</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-amber-700 mb-2">碳积分金融化</h4>
                    <p className="text-gray-600 leading-relaxed">
                      为农户提供碳积分价值转化服务，农户既可用碳积分通过基础模式兑换农资或农机维修服务，也能在金融升级模式下，凭积分兑换贷款利率优惠券、享受"绿色农机"相关贷款优先审批权，且经农户同意后，平台会整合所有用户的碳积分开展碳交易，交易收益将返还给农户，实现碳积分的金融价值最大化。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-gradient-to-br from-green-600 to-blue-600 rounded-3xl shadow-2xl p-12 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 text-8xl">🌾</div>
          <div className="absolute bottom-10 right-10 text-8xl">🚜</div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-9xl opacity-5">
            🌱
          </div>
        </div>

        <div className="relative z-10">
          <h2 className="text-4xl font-bold mb-4">
            开启智慧农业新时代
          </h2>
          <p className="text-xl text-green-50 mb-8 max-w-2xl mx-auto">
            加入我们，让科技为农业插上腾飞的翅膀
          </p>
          <button
            onClick={() => onNavigate('auth')}
            className="px-10 py-4 bg-white text-green-600 rounded-full font-bold text-lg hover:bg-green-50 transition-all hover:scale-105 shadow-lg"
          >
            立即注册，免费体验
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { number: '10000+', label: '服务农户', icon: '👨‍🌾' },
          { number: '500+', label: '农机设备', icon: '🚜' },
          { number: '98%', label: '客户满意度', icon: '⭐' },
          { number: '24/7', label: '在线服务', icon: '🔔' },
        ].map((stat, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl shadow-lg p-8 text-center hover:shadow-xl transition-all hover:-translate-y-1"
          >
            <div className="text-5xl mb-4">{stat.icon}</div>
            <div className="text-3xl font-bold gradient-green text-gradient mb-2">
              {stat.number}
            </div>
            <div className="text-gray-600 font-medium">{stat.label}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
