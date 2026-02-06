import React, { useState, useEffect } from 'react';
import { Sparkles, Send, Loader2, AlertCircle, Check, Users, RefreshCw, Zap } from 'lucide-react';
import { apiFetch } from '../../services/api';

interface KanbanTask {
    id: number;
    session_id: string;
    customer_name: string;
    raw_message: string;
    ai_reply_options?: {
        professional?: string;
        conservative?: string;
        aggressive?: string;
    };
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'SENT' | 'FAILED';
    error_msg?: string;
    created_at: string;
}

const BatchProcessingKanban: React.FC = () => {
    const [tasks, setTasks] = useState<KanbanTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<number | null>(null);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [isBulkSending, setIsBulkSending] = useState(false);

    const fetchTasks = async () => {
        try {
            const response = await apiFetch('/api/ai/tasks/kanban');
            const data = await response.json();
            if (data.success) {
                setTasks(data.tasks);
            }
        } catch (error) {
            console.error('Failed to fetch kanban tasks:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
        const interval = setInterval(fetchTasks, 5000); // 5秒轮询一次
        return () => clearInterval(interval);
    }, []);

    const handleSend = async (task: KanbanTask) => {
        if (!task.ai_reply_options?.professional) return;

        setProcessingId(task.id);
        try {
            const response = await apiFetch('/api/send', {
                method: 'POST',
                body: JSON.stringify({
                    who: task.customer_name || task.session_id,
                    message: task.ai_reply_options.professional
                })
            });

            const result = await response.json();
            if (result.status === 'success') {
                // 更新后端状态
                await apiFetch(`/api/ai/tasks/${task.id}/status`, {
                    method: 'POST',
                    body: JSON.stringify({ status: 'SENT' })
                });
                fetchTasks();
            } else {
                alert('发送失败: ' + result.message);
            }
        } catch (error) {
            alert('发送出错: ' + error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleBatchSend = async () => {
        const tasksToSend = tasks.filter(t => selectedIds.includes(t.id) && t.status === 'COMPLETED');
        if (tasksToSend.length === 0) return;

        if (!confirm(`确认要批量发送这 ${tasksToSend.length} 条回复吗？`)) return;

        setIsBulkSending(true);
        for (const task of tasksToSend) {
            setProcessingId(task.id);
            try {
                const response = await apiFetch('/api/send', {
                    method: 'POST',
                    body: JSON.stringify({
                        who: task.customer_name || task.session_id,
                        message: task.ai_reply_options!.professional
                    })
                });
                const result = await response.json();
                if (result.status === 'success') {
                    await apiFetch(`/api/ai/tasks/${task.id}/status`, {
                        method: 'POST',
                        body: JSON.stringify({ status: 'SENT' })
                    });
                }
            } catch (error) {
                console.error(`Failed to send task ${task.id}:`, error);
            }
        }
        setIsBulkSending(false);
        setProcessingId(null);
        setSelectedIds([]);
        fetchTasks();
    };

    const toggleSelectAll = () => {
        const readyIds = tasks.filter(t => t.status === 'COMPLETED').map(t => t.id);
        if (selectedIds.length === readyIds.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(readyIds);
        }
    };

    const toggleSelect = (id: number) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const triggerBulkGenerate = async () => {
        setLoading(true);
        try {
            await apiFetch('/api/ai/tasks/bulk-generate', { method: 'POST', body: JSON.stringify({}) });
            fetchTasks();
        } catch (error) {
            console.error('Bulk generation failed:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading && tasks.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                <p className="text-gray-500">正在加载待处理任务...</p>
            </div>
        );
    }

    const pendingTasks = tasks.filter(t => t.status === 'PENDING');
    const readyTasks = tasks.filter(t => t.status === 'COMPLETED');
    const selectedCount = selectedIds.length;

    return (
        <div className="space-y-6 pb-32">
            {/* 顶部统计与操作 */}
            <div className="flex items-center justify-between bg-white/60 backdrop-blur-xl p-6 rounded-2xl border border-white/60 shadow-xl shadow-slate-200/50 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

                <div className="flex items-center gap-12 relative z-10">
                    <div className="flex items-center gap-4">
                        <label className={`flex items-center gap-3 cursor-pointer group ${readyTasks.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}>
                            <div className="relative flex items-center justify-center">
                                <input
                                    type="checkbox"
                                    disabled={readyTasks.length === 0}
                                    checked={readyTasks.length > 0 && selectedIds.length === readyTasks.length}
                                    onChange={toggleSelectAll}
                                    className="peer appearance-none w-6 h-6 border-2 border-slate-300 rounded-lg checked:bg-indigo-600 checked:border-indigo-600 transition-all cursor-pointer disabled:cursor-not-allowed"
                                />
                                <Check className="w-3.5 h-3.5 text-white absolute opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={3} />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 tracking-wider mb-0.5">待处理回复</p>
                                <p className="text-2xl font-black text-slate-800 tracking-tight">{tasks.length}</p>
                            </div>
                        </label>
                    </div>

                    <div className="h-10 w-px bg-slate-200"></div>

                    <div>
                        <p className="text-[10px] font-bold text-slate-400 tracking-wider mb-0.5">待发送</p>
                        <p className="text-2xl font-black text-emerald-600 tracking-tight">{readyTasks.length}</p>
                    </div>
                </div>

                <div className="flex gap-3 relative z-10">
                    <button
                        onClick={triggerBulkGenerate}
                        disabled={pendingTasks.length === 0 || loading}
                        className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all ${pendingTasks.length > 0 && !loading
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                    >
                        {loading && pendingTasks.length > 0 ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Sparkles className="w-4 h-4 fill-current" />
                        )}
                        <span>AI 智能预生成 ({pendingTasks.length})</span>
                    </button>

                    <button
                        onClick={fetchTasks}
                        className="p-3 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm active:scale-95"
                        title="刷新列表"
                    >
                        <RefreshCw className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* 看板网格 */}
            {tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white/40 rounded-[32px] border border-dashed border-slate-300/60">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
                        <Users className="w-10 h-10 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-700 mb-2">暂无待回复消息</h3>
                    <p className="text-slate-400 text-sm">新消息将自动出现在这里</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {tasks.map((task) => (
                        <div
                            key={task.id}
                            className={`group relative overflow-hidden rounded-[24px] border transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 ${task.status === 'COMPLETED'
                                ? selectedIds.includes(task.id)
                                    ? 'bg-indigo-50/80 border-indigo-400 ring-4 ring-indigo-500/10 shadow-xl'
                                    : 'bg-white border-slate-100 hover:border-indigo-200'
                                : 'bg-slate-50/50 border-transparent opacity-80 hover:opacity-100 hover:bg-white'
                                }`}
                        >
                            {/* 选择复选框 */}
                            {task.status === 'COMPLETED' && (
                                <div className="absolute top-5 left-5 z-20">
                                    <div className="relative flex items-center justify-center">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(task.id)}
                                            onChange={() => toggleSelect(task.id)}
                                            className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded-md checked:bg-indigo-600 checked:border-indigo-600 transition-all cursor-pointer bg-white"
                                        />
                                        <Check className="w-3 h-3 text-white absolute opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={3} />
                                    </div>
                                </div>
                            )}

                            <div className="p-6 pt-12 space-y-5">
                                {/* 头部：客户信息 */}
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center text-indigo-700 font-black shadow-inner">
                                            {task.customer_name?.[0] || '?'}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 text-base">{task.customer_name || '未知客户'}</h4>
                                            <p className="text-[10px] font-medium text-slate-400 mt-0.5">{new Date(task.created_at).toLocaleTimeString()}</p>
                                        </div>
                                    </div>
                                    <div className={`px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider ${task.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                                        task.status === 'PROCESSING' ? 'bg-indigo-100 text-indigo-700' :
                                            task.status === 'FAILED' ? 'bg-rose-100 text-rose-700' :
                                                task.status === 'SENT' ? 'bg-slate-100 text-slate-500' :
                                                    'bg-slate-200 text-slate-500'
                                        }`}>
                                        {task.status === 'COMPLETED' ? '就绪' :
                                            task.status === 'PROCESSING' ? '生成中' :
                                                task.status === 'FAILED' ? '失败' :
                                                    task.status === 'SENT' ? '已发送' : '待处理'}
                                    </div>
                                </div>

                                {/* 原始消息 */}
                                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 relative group-hover:bg-slate-50/80 transition-colors">
                                    <div className="absolute left-0 top-4 bottom-4 w-1 bg-slate-200 rounded-r-full"></div>
                                    <p className="text-sm text-slate-600 leading-relaxed pl-2 italic">
                                        "{task.raw_message}"
                                    </p>
                                </div>

                                {/* AI 建议预览 */}
                                {task.ai_reply_options?.professional ? (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-500 uppercase tracking-widest pl-1">
                                            <Zap className="w-3 h-3 fill-current" />
                                            <span>AI 建议回复</span>
                                        </div>
                                        <div className="p-4 bg-indigo-50/50 border border-indigo-100/50 rounded-2xl">
                                            <p className="text-sm text-slate-800 leading-relaxed line-clamp-4 font-medium">
                                                {task.ai_reply_options.professional}
                                            </p>
                                        </div>
                                    </div>
                                ) : task.status === 'FAILED' ? (
                                    <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-2xl border border-rose-100">
                                        <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0" />
                                        <span className="text-xs font-bold text-rose-700">{task.error_msg || '生成失败'}</span>
                                    </div>
                                ) : task.status === 'SENT' ? (
                                    <div className="flex items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-100">
                                        <span className="text-xs font-bold text-slate-400 flex items-center gap-2">
                                            <Check className="w-4 h-4" /> 消息已发送
                                        </span>
                                    </div>
                                ) : (
                                    <div className="h-32 flex flex-col items-center justify-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                        <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
                                        <span className="text-xs font-bold text-slate-400">AI 正在思考...</span>
                                    </div>
                                )}

                                {/* 底部操作 */}
                                {task.status !== 'SENT' && (
                                    <div className="pt-2 flex gap-3">
                                        <button
                                            disabled={task.status !== 'COMPLETED' || processingId === task.id || isBulkSending}
                                            onClick={() => handleSend(task)}
                                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${task.status === 'COMPLETED'
                                                ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 hover:-translate-y-0.5 active:scale-[0.98]'
                                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                                }`}
                                        >
                                    {processingId === task.id && !isBulkSending ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            <span>立即发送</span>
                                        </>
                                    )}
                                        </button>
                                        <button className="p-3 rounded-xl border border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-emerald-500 hover:border-emerald-200 transition-all">
                                            <Check className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* 底部悬浮操作栏 */}
            {selectedCount > 0 && (
                <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-10 fade-in duration-500">
                    <div className="bg-slate-900/90 backdrop-blur-2xl border border-white/10 rounded-[20px] px-8 py-4 shadow-2xl flex items-center gap-8 text-white min-w-[380px] ring-1 ring-black/50">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-500 text-white w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shadow-lg shadow-indigo-500/40 ring-2 ring-indigo-400/50">
                                {selectedCount}
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-bold">已选中</span>
                                <span className="text-[10px] text-slate-400 font-medium">准备处理</span>
                            </div>
                        </div>

                        <div className="h-8 w-px bg-white/10"></div>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleBatchSend}
                                disabled={isBulkSending}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${isBulkSending
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5'
                                    }`}
                            >
                                {isBulkSending ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>发送中...</span>
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-4 h-4 fill-current" />
                                        <span>批量发送</span>
                                    </>
                                )}
                            </button>
                            <button
                                onClick={() => setSelectedIds([])}
                                disabled={isBulkSending}
                                className="w-9 h-9 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all"
                                title="取消选择"
                            >
                                <div className="rotate-45">+</div>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BatchProcessingKanban;
