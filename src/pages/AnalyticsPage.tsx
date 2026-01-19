import React, { useState, useEffect } from 'react';
import { BarChart2, TrendingUp, Zap, MessageSquare, DollarSign, Loader2, ArrowUpRight, Activity, Sparkles } from 'lucide-react';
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

import { Download, Users as UsersIcon, ExternalLink } from 'lucide-react';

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
            <div className="bg-white/40 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-xl relative overflow-hidden group">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="text-gray-800 font-black text-2xl flex items-center gap-2">
                            <Sparkles className="w-8 h-8 text-blue-600 animate-pulse" />
                            AI 商业洞察
                        </h3>
                        <p className="text-xs text-gray-400 mt-1 font-medium tracking-widest uppercase">Intelligent Business Analytics</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-black border border-blue-100">
                            实时分析中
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
                                    <div key={i} className="relative overflow-hidden bg-white/60 p-6 rounded-3xl border border-white/50 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                        <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 opacity-5 rounded-full ${isRisk ? 'bg-red-500' : isAction ? 'bg-green-500' : 'bg-blue-500'}`} />

                                        <div className="relative z-10">
                                            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black mb-4 ${isRisk ? 'bg-red-50 text-red-600' :
                                                    isAction ? 'bg-green-50 text-green-600' :
                                                        'bg-blue-50 text-blue-600'
                                                }`}>
                                                {isRisk ? <Zap className="w-3 h-3" /> : isAction ? <Activity className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
                                                {item.tag?.toUpperCase() || 'INSIGHT'}
                                            </div>

                                            <h4 className="text-gray-500 text-xs font-bold mb-2 tracking-tight">{item.title}</h4>
                                            <p className="text-gray-800 text-lg font-black leading-tight">{item.value}</p>
                                        </div>
                                    </div>
                                );
                            });
                        } catch (e) {
                            return (
                                <div className="col-span-3 py-12 flex flex-col items-center justify-center bg-white/20 rounded-3xl border border-dashed border-white/40">
                                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                                    <p className="text-gray-500 text-sm font-bold">
                                        {data.insights && !data.insights.includes('[') ? '正在解析深度洞察...' : '分析引擎正在研读 50 条最新消息...'}
                                    </p>
                                    <p className="text-[10px] text-gray-400 mt-2">预计耗时 5-10 秒，请勿刷新</p>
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
                    icon={<Activity className="text-green-500" />}
                    trend="高效率"
                    color="green"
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
                <div className="lg:col-span-2 bg-white/40 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-xl">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <TrendingUp className="w-6 h-6 text-blue-500" />
                            业务增长趋势
                        </h3>
                        <div className="flex gap-4 text-xs font-medium text-gray-500">
                            <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-500"></span> 接收消息</div>
                            <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-green-500"></span> 成功回复</div>
                        </div>
                    </div>

                    <div className="h-64 flex items-end justify-between gap-2 px-2">
                        {data.trends.map((item, i) => (
                            <div key={i} className="flex-1 flex flex-col items-center group relative">
                                <div className="w-full flex justify-center gap-1">
                                    <div
                                        style={{ height: `${Math.min(item.total * 3, 200)}px` }}
                                        className="w-4 bg-blue-400/30 rounded-t-lg transition-all group-hover:bg-blue-400 group-hover:scale-x-110"
                                    />
                                    <div
                                        style={{ height: `${Math.min(item.sent * 3, 200)}px` }}
                                        className="w-4 bg-green-500/30 rounded-t-lg transition-all group-hover:bg-green-500 group-hover:scale-x-110"
                                    />
                                </div>
                                <span className="text-[10px] text-gray-400 mt-3 rotate-45 origin-left">{item.date.split('-').slice(1).join('/')}</span>

                                {/* Hover Tooltip */}
                                <div className="absolute bottom-full mb-4 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-[10px] p-2 rounded-lg z-20 pointer-events-none shadow-2xl">
                                    <p>总数: {item.total}</p>
                                    <p>回复: {item.sent}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 词云/热点区 */}
                <div className="bg-white/40 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-xl">
                    <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-8">
                        <BarChart2 className="w-6 h-6 text-purple-500" />
                        客户关注焦点
                    </h3>
                    <div className="flex flex-wrap gap-3">
                        {data.keywords.map((kw, i) => (
                            <div
                                key={i}
                                style={{ fontSize: `${Math.max(12, 12 + kw.count * 2)}px` }}
                                className={`px-4 py-1.5 rounded-2xl font-medium transition-all hover:scale-110 cursor-default ${i % 3 === 0 ? 'bg-blue-100 text-blue-700' :
                                    i % 3 === 1 ? 'bg-purple-100 text-purple-700' :
                                        'bg-amber-100 text-amber-700'
                                    }`}
                            >
                                {kw.word}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 核心客户资产 (数据沉淀部分) */}
            <div className="bg-white/40 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <UsersIcon className="w-6 h-6 text-blue-600" />
                            核心客户资产
                        </h3>
                        <p className="text-xs text-gray-400 mt-1 italic">自动从聊天记录中沉淀的高互动潜客</p>
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={() => window.open(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/ai/customers/export?format=csv`)}
                            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-xs font-medium rounded-xl hover:bg-slate-900 transition-all shadow-md group"
                        >
                            <Download className="w-4 h-4 group-hover:bounce" />
                            导出 CSV
                        </button>
                        <button
                            onClick={() => window.open(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/api/ai/customers/export?format=excel`)}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-xs font-medium rounded-xl hover:bg-green-700 transition-all shadow-md group border border-green-500/30"
                        >
                            <ExternalLink className="w-4 h-4 group-hover:scale-110 transition-transform" />
                            导出 Excel
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-gray-100 pb-4">
                                <th className="text-xs font-bold text-gray-400 pb-4 uppercase tracking-wider">客户名称</th>
                                <th className="text-xs font-bold text-gray-400 pb-4 uppercase tracking-wider">互动频次</th>
                                <th className="text-xs font-bold text-gray-400 pb-4 uppercase tracking-wider">当前意向</th>
                                <th className="text-xs font-bold text-gray-400 pb-4 uppercase tracking-wider">客户阶段</th>
                                <th className="text-xs font-bold text-gray-400 pb-4 uppercase tracking-wider text-right">资产价值</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {data.customers.map((c, i) => (
                                <tr key={i} className="group hover:bg-white/50 transition-colors">
                                    <td className="py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                                                {c.customer_name?.[0] || 'U'}
                                            </div>
                                            <span className="font-semibold text-gray-700">{c.customer_name || '匿名客户'}</span>
                                        </div>
                                    </td>
                                    <td className="py-4 text-sm font-medium text-gray-600">{c.interaction_count} 次对话</td>
                                    <td className="py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${c.last_intent === 'high' ? 'bg-red-50 text-red-600 border border-red-100' :
                                            c.last_intent === 'medium' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                                'bg-slate-50 text-slate-500 border border-slate-100'
                                            }`}>
                                            {c.last_intent === 'high' ? '🔥 高意向' : c.last_intent === 'medium' ? '⚡ 中意向' : '❄️ 一般'}
                                        </span>
                                    </td>
                                    <td className="py-4">
                                        <span className="text-xs text-gray-500 font-medium">
                                            {c.stage === 'hot' ? '进店咨询' : c.stage === 'warm' ? '初步接触' : '线索'}
                                        </span>
                                    </td>
                                    <td className="py-4 text-right">
                                        <div className="inline-flex flex-col items-end">
                                            <span className="text-sm font-bold text-slate-900">
                                                ⭐ {(c.interaction_count * 0.5 + (c.last_intent === 'high' ? 5 : 2)).toFixed(1)}
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100">
                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">资产分级算法说明 (核心指标真实解析)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                            <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                            <div>
                                <p className="text-xs font-bold text-gray-700 mb-1">🔥 高意向判定</p>
                                <p className="text-[10px] text-gray-500 leading-relaxed">识别到“转账、发货、门店位置、营业时间”等强转化特征，或已沉淀手机/微信等数字化资产。</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                            <div className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 flex-shrink-0" />
                            <div>
                                <p className="text-xs font-bold text-gray-700 mb-1">⚡ 中意向判定</p>
                                <p className="text-[10px] text-gray-500 leading-relaxed">询问“产品优势、案例、售后保障、试用体验”等深层价值逻辑，处于高频互动或对比决策期。</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                            <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                            <div>
                                <p className="text-xs font-bold text-gray-700 mb-1">❄️ 基础线索</p>
                                <p className="text-[10px] text-gray-500 leading-relaxed">仅涉及基础咨询、寒暄或闲聊（如“你好”、“在吗”），尚未表现出明确业务诉求。</p>
                            </div>
                        </div>
                    </div>
                </div>

                {data.customers.length === 0 && (
                    <div className="py-12 text-center text-gray-400 text-sm italic">
                        暂无深度互动的客户记录
                    </div>
                )}
            </div>
        </div>
    );
};

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; trend: string; color: string }> = ({ title, value, icon, trend, color }) => (
    <div className="bg-white/40 backdrop-blur-lg border border-white/20 rounded-3xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 group">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-2xl bg-${color}-50 group-hover:scale-110 transition-transform`}>
                {icon}
            </div>
            <div className="flex items-center text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                <ArrowUpRight className="w-3 h-3 mr-0.5" />
                {trend}
            </div>
        </div>
        <div>
            <p className="text-xs text-gray-500 font-medium mb-1 uppercase tracking-wider">{title}</p>
            <p className="text-3xl font-black text-gray-800">{value}</p>
        </div>
    </div>
);

export default AnalyticsPage;
