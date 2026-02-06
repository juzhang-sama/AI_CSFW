import React, { useState, useEffect } from 'react';
import { History, Bot, ChevronRight, Calendar, ExternalLink, RefreshCw, Loader2 } from 'lucide-react';
import { apiFetch } from '../../services/api';

interface HistoryItem {
    id: number;
    session_id: string;
    customer_message: string;
    suggestion_aggressive: string;
    suggestion_conservative: string;
    suggestion_professional: string;
    selected_type: string;
    edited_content: string;
    created_at: string;
}

interface ReplyHistorySidebarProps {
    currentSession: string;
    onSelectHistoricalReply?: (content: string) => void;
}

const ReplyHistorySidebar: React.FC<ReplyHistorySidebarProps> = ({ currentSession, onSelectHistoricalReply }) => {
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const fetchHistory = async () => {
        if (!currentSession) return;
        setLoading(true);
        try {
            const response = await apiFetch(`/api/ai/history/${encodeURIComponent(currentSession)}?limit=10`);
            const data = await response.json();
            if (data.success) {
                setHistory(data.history);
            }
        } catch (error) {
            console.error('Failed to fetch history:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [currentSession]);

    if (!currentSession) return null;

    return (
        <div className="flex flex-col h-full bg-slate-50/50 backdrop-blur-xl border-l border-slate-200">
            <div className="p-4 border-b border-slate-100 bg-white/50 flex items-center justify-between sticky top-0 z-10">
                <h3 className="font-black text-slate-800 flex items-center gap-2 text-sm">
                    <div className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">
                        <History className="w-4 h-4" />
                    </div>
                    历史建议记录
                </h3>
                <button
                    onClick={fetchHistory}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                    title="刷新列表"
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-10 gap-3">
                        <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
                        <span className="text-xs text-slate-400 font-medium">加载历史记录...</span>
                    </div>
                ) : history.length === 0 ? (
                    <div className="text-center py-12 px-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <History className="w-6 h-6 text-slate-300" />
                        </div>
                        <p className="text-slate-500 text-xs font-medium">暂无历史建议记录</p>
                        <p className="text-slate-400 text-[10px] mt-1">AI 生成的回复将显示在这里</p>
                    </div>
                ) : (
                    history.map((item) => (
                        <div
                            key={item.id}
                            className={`group rounded-2xl border transition-all duration-300 overflow-hidden ${
                                expandedId === item.id
                                ? 'border-indigo-100 bg-white shadow-lg shadow-indigo-500/10'
                                : 'border-slate-100 bg-white hover:border-indigo-100 hover:shadow-md'
                            }`}
                        >
                            <button
                                onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                                className="w-full p-4 text-left space-y-2 relative"
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                        <Calendar className="w-3 h-3" />
                                        <span>{new Date(item.created_at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <ChevronRight className={`w-3.5 h-3.5 text-slate-300 transition-transform duration-300 ${expandedId === item.id ? 'rotate-90 text-indigo-500' : 'group-hover:text-slate-500'}`} />
                                </div>
                                <div className="text-xs font-bold text-slate-700 line-clamp-2 leading-relaxed">
                                    {item.customer_message}
                                </div>
                            </button>

                            {expandedId === item.id && (
                                <div className="px-4 pb-4 pt-1 animate-in fade-in slide-in-from-top-2 duration-300">
                                    <div className="space-y-3">
                                        <div className="relative">
                                            <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-indigo-100 rounded-full"></div>
                                            <div className="pl-3 space-y-1">
                                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 tracking-wider">
                                                    <Bot className="w-3 h-3" />
                                                    <span>采用的回复</span>
                                                </div>
                                                <div className="p-3 bg-indigo-50/50 rounded-xl text-xs text-slate-600 leading-relaxed border border-indigo-100/50">
                                                    {item.edited_content || (item.selected_type === 'aggressive' ? item.suggestion_aggressive :
                                                        item.selected_type === 'professional' ? item.suggestion_professional :
                                                            item.suggestion_conservative)}
                                                </div>
                                            </div>
                                        </div>

                                        {onSelectHistoricalReply && (
                                            <button
                                                onClick={() => onSelectHistoricalReply(item.edited_content || item.suggestion_professional)}
                                                className="w-full py-2.5 text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-xl hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2 group/btn"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" />
                                                <span>复用此话术</span>
                                                <ChevronRight className="w-3 h-3 opacity-0 group-hover/btn:opacity-100 group-hover/btn:translate-x-0.5 transition-all -ml-2 group-hover/btn:ml-0" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ReplyHistorySidebar;
