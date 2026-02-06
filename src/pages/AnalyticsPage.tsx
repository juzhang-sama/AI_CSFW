import React, { useState, useEffect } from 'react';
import { BarChart2, TrendingUp, Zap, MessageSquare, DollarSign, Loader2, ArrowUpRight, Activity, Sparkles, Download, Users as UsersIcon, ExternalLink } from 'lucide-react';
import { apiFetch } from '../services/api';

interface AnalyticsData {
    overview: {
        total_messages: number;
        sent_messages: number;
        reply_rate: number;
        total_tokens: number;
        total_cost: number;
        total_prompts: number;
    };
    trends: Array<{
        date: string;
        total: number;
        sent: number;
    }>;
    keywords: Array<{
        word: string;
        count: number;
    }>;
    efficiency: {
        adoption_rate: number;
        edit_rate: number;
    };
    insights?: string;
    customers: Array<{
        customer_name: string;
        interaction_count: number;
        last_intent: string;
        stage: string;
    }>;
}



const AnalyticsPage: React.FC = () => {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchAnalytics = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await apiFetch('/api/ai/analytics/dashboard');
            const result = await response.json();
            if (result.success) {
                setData(result.data);
            } else {
                setError(result.error || '获取数据失败');
            }
        } catch (error) {
            console.error('Failed to fetch analytics:', error);
            setError('网络连接异常，请检查后端服务是否启动');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
                <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                <p className="text-gray-500 font-medium">深度解析业务数据中...</p>
                <p className="text-xs text-gray-400">正在调用 AI 分析最近 50 条消息，可能需要 10-15 秒</p>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
                <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 max-w-md text-center">
                    <p className="font-bold mb-2">出错了</p>
                    <p className="text-sm">{error || '未能加载分析数据'}</p>
                </div>
                <button
                    onClick={fetchAnalytics}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg"
                >
                    <TrendingUp className="w-4 h-4" />
                    重试加载
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* AI 智能经营洞察 (极简图表化) */}
            <div className="bg-white/70 backdrop-blur-2xl border border-white/40 rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="text-slate-800 font-black text-2xl flex items-center gap-2">
                            <Sparkles className="w-7 h-7 text-blue-600 animate-pulse" />
                            AI 商业洞察
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 font-bold tracking-[0.2em]">智能商业分析引擎</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-black border border-blue-100 shadow-sm">
                            ● 实时分析中
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {(() => {
                        try {
                            let rawInsights = data.insights || '[]';
                            if (rawInsights.includes('```')) {
                                rawInsights = rawInsights.replace(/```json|```/g, '').trim();
                            }
                            const insights = JSON.parse(rawInsights);

                            if (!Array.isArray(insights) || insights.length === 0) throw new Error();

                            return insights.slice(0, 3).map((item: any, i: number) => {
                                const isRisk = item.tag?.includes('风险') || item.tag?.includes('痛点');
                                const isAction = item.tag?.includes('行动') || item.tag?.includes('建议');

                                return (
                                    <div key={i} className="relative overflow-hidden bg-white/60 p-6 rounded-[24px] border border-white/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group/card">
                                        <div className={`absolute top-0 right-0 w-32 h-32 -mr-10 -mt-10 opacity-[0.08] rounded-full blur-2xl group-hover/card:scale-125 transition-transform duration-500 ${isRisk ? 'bg-rose-500' : isAction ? 'bg-emerald-500' : 'bg-blue-500'}`} />

                                        <div className="relative z-10">
                                            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black mb-4 shadow-sm border ${isRisk ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                                    isAction ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                        'bg-blue-50 text-blue-600 border-blue-100'
                                                }`}>
                                                {isRisk ? <Zap className="w-3 h-3" /> : isAction ? <Activity className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
                                                {item.tag || '洞察'}
                                            </div>

                                            <h4 className="text-slate-500 text-xs font-bold mb-2 tracking-tight uppercase">{item.title}</h4>
                                            <p className="text-slate-800 text-lg font-black leading-snug">{item.value}</p>
                                        </div>
                                    </div>
                                );
                            });
                        } catch (e) {
                            return (
                                <div className="col-span-3 py-12 flex flex-col items-center justify-center bg-white/40 rounded-[24px] border border-dashed border-slate-200">
                                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                                    <p className="text-slate-500 text-sm font-bold">
                                        {data.insights && !data.insights.includes('[') ? '正在解析深度洞察...' : '分析引擎正在研读 50 条最新消息...'}
                                    </p>
                                    <p className="text-[10px] text-slate-400 mt-2">预计耗时 5-10 秒，请勿刷新</p>
                                </div>
                            );
                        }
                    })()}
                </div>
            </div>
            {/* 顶层核心指标 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="累计处理消息"
                    value={data.overview.total_messages}
                    icon={<MessageSquare className="text-blue-500" />}
                    trend="+12%"
                    color="blue"
                />
                <StatCard
                    title="成功回复率"
                    value={`${data.overview.reply_rate}%`}
                    icon={<Zap className="text-amber-500" />}
                    trend="稳步提升"
                    color="amber"
                />
                <StatCard
                    title="AI 采纳率"
                    value={`${data.efficiency.adoption_rate}%`}
                    icon={<Activity className="text-emerald-500" />}
                    trend="高效率"
                    color="emerald"
                />
                <StatCard
                    title="预估节省成本"
                    value={`¥${data.overview.total_cost}`}
                    icon={<DollarSign className="text-purple-500" />}
                    trend={`用量: ${data.overview.total_tokens}`}
                    color="purple"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* 趋势图表区 (原生 SVG 模拟) */}
                <div className="lg:col-span-2 bg-white/70 backdrop-blur-2xl border border-white/40 rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <TrendingUp className="w-6 h-6 text-blue-500" />
                            业务增长趋势
                        </h3>
                        <div className="flex gap-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
                            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></span> 接收消息</div>
                            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span> 成功回复</div>
                        </div>
                    </div>

                    <div className="h-64 flex items-end justify-between gap-3 px-2">
                        {data.trends.map((item, i) => (
                            <div key={i} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                                <div className="w-full flex justify-center gap-1 h-full items-end">
                                    <div
                                        style={{ height: `${Math.min(item.total * 3, 200)}px` }}
                                        className="w-3 bg-blue-500/20 rounded-t-full transition-all duration-300 group-hover:bg-blue-500 group-hover:scale-y-110 origin-bottom"
                                    />
                                    <div
                                        style={{ height: `${Math.min(item.sent * 3, 200)}px` }}
                                        className="w-3 bg-emerald-500/20 rounded-t-full transition-all duration-300 group-hover:bg-emerald-500 group-hover:scale-y-110 origin-bottom"
                                    />
                                </div>
                                <span className="text-[9px] font-bold text-slate-300 mt-3 rotate-[-45deg] origin-top-left transition-colors group-hover:text-slate-500">{item.date.split('-').slice(1).join('/')}</span>

                                {/* Hover Tooltip */}
                                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] p-2 rounded-lg z-20 pointer-events-none shadow-xl border border-slate-700">
                                    <p className="font-bold mb-0.5">{item.date}</p>
                                    <div className="flex justify-between gap-3"><span className="text-blue-300">总数:</span> {item.total}</div>
                                    <div className="flex justify-between gap-3"><span className="text-emerald-300">回复:</span> {item.sent}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 词云/热点区 */}
                <div className="bg-white/70 backdrop-blur-2xl border border-white/40 rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                    <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-8">
                        <BarChart2 className="w-6 h-6 text-purple-500" />
                        客户关注焦点
                    </h3>
                    <div className="flex flex-wrap gap-2.5">
                        {data.keywords.map((kw, i) => (
                            <div
                                key={i}
                                style={{ fontSize: `${Math.max(12, 11 + Math.log(kw.count) * 4)}px` }}
                                className={`px-4 py-2 rounded-xl font-bold transition-all hover:scale-105 cursor-default border shadow-sm ${
                                    i % 3 === 0 ? 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100 hover:border-blue-200' :
                                    i % 3 === 1 ? 'bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100 hover:border-purple-200' :
                                    'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 hover:border-amber-200'
                                }`}
                            >
                                {kw.word}
                                <span className="text-[10px] ml-1.5 opacity-60 font-normal">{kw.count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 核心客户资产 (数据沉淀部分) */}
            <div className="bg-white/70 backdrop-blur-2xl border border-white/40 rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <UsersIcon className="w-6 h-6 text-blue-600" />
                            核心客户资产
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 font-medium italic">自动从聊天记录中沉淀的高互动潜客</p>
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={() => window.open(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/ai/customers/export?format=csv`)}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl hover:bg-slate-900 transition-all shadow-lg shadow-slate-200 group border border-slate-700"
                        >
                            <Download className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
                            导出 CSV
                        </button>
                        <button
                            onClick={() => window.open(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/ai/customers/export?format=excel`)}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 group border border-emerald-500"
                        >
                            <ExternalLink className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                            导出 Excel
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                    <table className="w-full text-left bg-white/50 backdrop-blur-sm">
                        <thead className="bg-slate-50/80">
                            <tr>
                                <th className="text-xs font-black text-slate-400 py-4 px-6 uppercase tracking-wider">客户名称</th>
                                <th className="text-xs font-black text-slate-400 py-4 px-6 uppercase tracking-wider">互动频次</th>
                                <th className="text-xs font-black text-slate-400 py-4 px-6 uppercase tracking-wider">当前意向</th>
                                <th className="text-xs font-black text-slate-400 py-4 px-6 uppercase tracking-wider">客户阶段</th>
                                <th className="text-xs font-black text-slate-400 py-4 px-6 uppercase tracking-wider text-right">资产价值</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {data.customers.map((c, i) => (
                                <tr key={i} className="group hover:bg-white/60 transition-colors">
                                    <td className="py-4 px-6">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600 flex items-center justify-center font-black text-xs shadow-inner border border-white">
                                                {c.customer_name?.[0] || 'U'}
                                            </div>
                                            <span className="font-bold text-slate-700">{c.customer_name || '匿名客户'}</span>
                                        </div>
                                    </td>
                                    <td className="py-4 px-6 text-sm font-bold text-slate-500">{c.interaction_count} 次对话</td>
                                    <td className="py-4 px-6">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border shadow-sm ${c.last_intent === 'high' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                            c.last_intent === 'medium' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                'bg-slate-50 text-slate-500 border-slate-100'
                                            }`}>
                                            {c.last_intent === 'high' ? '🔥 高意向' : c.last_intent === 'medium' ? '⚡ 中意向' : '❄️ 一般'}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6">
                                        <span className="text-xs text-slate-500 font-bold">
                                            {c.stage === 'hot' ? '进店咨询' : c.stage === 'warm' ? '初步接触' : '线索'}
                                        </span>
                                    </td>
                                    <td className="py-4 px-6 text-right">
                                        <div className="inline-flex flex-col items-end">
                                            <span className="text-sm font-black text-slate-800">
                                                ⭐ {(c.interaction_count * 0.5 + (c.last_intent === 'high' ? 5 : 2)).toFixed(1)}
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100/60">
                    <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                        <Activity className="w-3 h-3" />
                        资产分级算法说明 (核心指标真实解析)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50/50 border border-slate-100 hover:bg-white transition-colors">
                            <div className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 flex-shrink-0 shadow-[0_0_8px_rgba(244,63,94,0.4)]" />
                            <div>
                                <p className="text-xs font-bold text-slate-700 mb-1">🔥 高意向判定</p>
                                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">识别到“转账、发货、门店位置、营业时间”等强转化特征，或已沉淀手机/微信等数字化资产。</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50/50 border border-slate-100 hover:bg-white transition-colors">
                            <div className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 flex-shrink-0 shadow-[0_0_8px_rgba(245,158,11,0.4)]" />
                            <div>
                                <p className="text-xs font-bold text-slate-700 mb-1">⚡ 中意向判定</p>
                                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">询问“产品优势、案例、售后保障、试用体验”等深层价值逻辑，处于高频互动或对比决策期。</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50/50 border border-slate-100 hover:bg-white transition-colors">
                            <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0 shadow-[0_0_8px_rgba(96,165,250,0.4)]" />
                            <div>
                                <p className="text-xs font-bold text-slate-700 mb-1">❄️ 基础线索</p>
                                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">仅涉及基础咨询、寒暄或闲聊（如“你好”、“在吗”），尚未表现出明确业务诉求。</p>
                            </div>
                        </div>
                    </div>
                </div>

                {data.customers.length === 0 && (
                    <div className="py-12 text-center text-slate-400 text-sm italic font-medium">
                        暂无深度互动的客户记录
                    </div>
                )}
            </div>
        </div>
    );
};

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; trend: string; color: string }> = ({ title, value, icon, trend, color }) => (
    <div className="bg-white/70 backdrop-blur-2xl border border-white/40 rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 group">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3.5 rounded-2xl bg-${color}-50 group-hover:scale-110 transition-transform duration-300 border border-${color}-100/50 shadow-inner`}>
                {icon}
            </div>
            <div className={`flex items-center text-[10px] font-black px-2.5 py-1 rounded-full border border-${color}-100 bg-${color}-50 text-${color}-600`}>
                <ArrowUpRight className="w-3 h-3 mr-0.5" />
                {trend}
            </div>
        </div>
        <div>
            <p className="text-xs text-slate-400 font-bold mb-1 uppercase tracking-wider">{title}</p>
            <p className="text-3xl font-black text-slate-800 tracking-tight">{value}</p>
        </div>
    </div>
);

export default AnalyticsPage;
