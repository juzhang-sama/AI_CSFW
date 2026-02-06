
import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Bell, RefreshCw, Trash2, Settings as SettingsIcon } from 'lucide-react';
import { InlineReplyGenerator } from './AIExpert/InlineReplyGenerator';
import { useMessages } from '../contexts';
import { AutoReplyControl } from './AutoReplyControl';
import { ToastContainer } from './Toast';

const MessageCenter = () => {
    // 使用全局消息状态
    const {
        sessions,
        activeSessionId,
        setActiveSessionId,
        isConnected,
        isRetrying,
        deleteSession,
        deleteMessage,
        clearUnread,
        autoReplyConfig,
        setAutoReplyConfig,
        toasts,
        closeToast
    } = useMessages();

    const [hoveredMessageIndex, setHoveredMessageIndex] = useState<number | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const sortedSessionIds = Object.keys(sessions).sort((a, b) => {
        return sessions[b].lastTime.localeCompare(sessions[a].lastTime);
    });

    // 选择会话时清除未读数
    const handleSelectSession = (id: string) => {
        setActiveSessionId(id);
        clearUnread(id);
    };

    // 删除单条消息
    const handleDeleteMessage = async (sessionId: string, messageIndex: number) => {
        if (!confirm('确定要删除这条消息吗？')) {
            return;
        }
        deleteMessage(sessionId, messageIndex);
    };

    // 删除整个会话
    const handleDeleteSession = async (sessionId: string) => {
        if (!confirm(`确定要删除与 "${sessionId}" 的所有对话吗？`)) {
            return;
        }

        try {
            await deleteSession(sessionId);
            alert('会话删除成功');
        } catch (error) {
            alert(`删除会话失败: ${error}`);
        }
    };

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [activeSessionId, sessions]);

    const activeSession = activeSessionId ? sessions[activeSessionId] : null;

    return (
        <>
            {/* Toast 通知容器 */}
            <ToastContainer toasts={toasts} onClose={closeToast} />

            {/* 自动回复控制面板 */}
            <div className="mb-4">
                <AutoReplyControl config={autoReplyConfig} onChange={setAutoReplyConfig} />
            </div>

            <div className="bg-white rounded-[24px] shadow-2xl shadow-slate-200/50 border border-slate-200/60 flex h-[650px] overflow-hidden antialiased relative">
            {/* 会话列表（左侧） */}
            <div className="w-80 border-r border-slate-100 flex flex-col bg-slate-50/50 backdrop-blur-xl">
                <div className="p-5 border-b border-slate-100/80 bg-white/50 backdrop-blur-sm flex items-center justify-between sticky top-0 z-10">
                    <h2 className="font-bold text-slate-800 flex items-center gap-2 text-lg">
                        <MessageSquare className="w-5 h-5 text-blue-600" fill="currentColor" fillOpacity={0.2} />
                        会话列表
                    </h2>
                    <div className="flex items-center space-x-2 bg-white px-2 py-1 rounded-full border border-slate-100 shadow-sm">
                        {isRetrying && !isConnected && <RefreshCw className="w-3.5 h-3.5 text-orange-500 animate-spin" />}
                        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-rose-500'} transition-colors duration-500`} />
                        <span className="text-[10px] font-bold text-slate-400 tracking-wider">{isConnected ? '在线' : '离线'}</span>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {sortedSessionIds.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-3 opacity-60">
                            <MessageSquare className="w-12 h-12 stroke-1" />
                            <p className="text-xs font-medium">等待微信同步消息...</p>
                        </div>
                    ) : (
                        <div className="p-3 space-y-1">
                            {sortedSessionIds.map(id => {
                                const session = sessions[id];
                                const isActive = activeSessionId === id;
                                return (
                                    <div
                                        key={id}
                                        onClick={() => handleSelectSession(id)}
                                        className={`p-3 rounded-2xl transition-all duration-200 cursor-pointer group relative overflow-hidden ${
                                            isActive
                                            ? 'bg-white shadow-md shadow-blue-900/5 border border-blue-100'
                                            : 'hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-100'
                                        }`}
                                    >
                                        {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-l-2xl"></div>}

                                        <div className="flex items-start space-x-3.5">
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold shrink-0 transition-all ${
                                                isActive
                                                ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20'
                                                : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600'
                                            }`}>
                                                {id.slice(0, 1).toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0 pt-0.5">
                                                <div className="flex justify-between items-baseline mb-1">
                                                    <h3 className={`text-sm font-bold truncate transition-colors ${isActive ? 'text-slate-900' : 'text-slate-700'}`}>{id}</h3>
                                                    <span className="text-[10px] text-slate-400 font-medium tabular-nums">{session.lastTime.slice(0, 5)}</span>
                                                </div>
                                                <p className={`text-xs truncate transition-colors ${
                                                    isActive ? 'text-blue-600/80 font-medium' : 'text-slate-400'
                                                }`}>
                                                    {session.lastMessage || <span className="italic opacity-50">无消息内容</span>}
                                                </p>
                                            </div>
                                        </div>

                                        {/* 删除按钮 - 悬浮显示 */}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteSession(id);
                                            }}
                                            className="absolute right-2 bottom-2 p-1.5 bg-white/80 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-sm border border-slate-100 hover:border-rose-100 transform translate-x-2 group-hover:translate-x-0"
                                            title="删除会话"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>

                                        {session.unreadCount > 0 && activeSessionId !== id && (
                                            <div className="absolute top-3 right-3 min-w-[18px] h-[18px] bg-rose-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white px-1 shadow-sm ring-2 ring-white">
                                                {session.unreadCount}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* 聊天区域（中间） */}
            <div className="flex-1 flex flex-col bg-[#F8FAFC] relative">
                {/* 背景纹理 */}
                <div className="absolute inset-0 opacity-[0.4] pointer-events-none bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px]"></div>

                {activeSession ? (
                    <>
                        <div className="h-16 px-6 border-b border-slate-200/60 flex items-center justify-between bg-white/80 backdrop-blur-xl sticky top-0 z-20 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)] animate-pulse"></div>
                                <div>
                                    <h3 className="font-bold text-slate-800 text-base">{activeSession.id}</h3>
                                    <p className="text-[10px] text-slate-400 font-medium tracking-wide uppercase">AI 监控中</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors">
                                    <Bell className="w-5 h-5" />
                                </button>
                                <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
                                    <SettingsIcon className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div
                            ref={scrollRef}
                            className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth relative z-10"
                        >
                            {activeSession.messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`flex ${msg.is_self ? 'justify-end' : 'justify-start'} group mb-2 animate-in fade-in slide-in-from-bottom-4 duration-500`}
                                    onMouseEnter={() => setHoveredMessageIndex(idx)}
                                    onMouseLeave={() => setHoveredMessageIndex(null)}
                                >
                                    <div className={`flex flex-col max-w-[75%] ${msg.is_self ? 'items-end' : 'items-start'} relative`}>
                                        {/* 气泡上方信息 */}
                                        <div className="flex items-center gap-2 mb-1 px-1 opacity-60 text-[10px] font-medium text-slate-400">
                                            {!msg.is_self && <span>{msg.sender}</span>}
                                            <span className="font-mono">{msg.time}</span>
                                        </div>

                                        <div className={`relative px-5 py-3.5 shadow-sm text-[14px] leading-relaxed break-words transition-all duration-200 hover:shadow-md ${
                                            msg.is_self
                                            ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-[20px] rounded-tr-sm'
                                            : 'bg-white border border-slate-100 text-slate-800 rounded-[20px] rounded-tl-sm'
                                        }`}>
                                            {msg.content}

                                            {/* 悬浮操作栏 */}
                                            {hoveredMessageIndex === idx && (
                                                <div className={`absolute top-1/2 -translate-y-1/2 ${msg.is_self ? '-left-10' : '-right-10'} p-1`}>
                                                    <button
                                                        onClick={() => handleDeleteMessage(activeSession.id, idx)}
                                                        className="p-1.5 bg-white text-rose-500 rounded-full shadow-md border border-rose-100 hover:bg-rose-50 hover:scale-110 transition-all"
                                                        title="删除消息"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div className="h-4"></div> {/* 底部间距 */}
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-300 space-y-6 relative z-10">
                        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-2 animate-pulse">
                            <MessageSquare className="w-10 h-10 text-slate-300" />
                        </div>
                        <div className="text-center">
                            <p className="text-slate-500 font-bold text-lg mb-1">未选择会话</p>
                            <p className="text-slate-400 text-sm">请从左侧列表选择一个联系人开始查看</p>
                        </div>
                    </div>
                )}
            </div>


            {/* AI 回复生成器 - 固定在右侧 */}
            {activeSession && activeSessionId && (
                <div className="w-80 border-l border-gray-200 bg-gray-50 flex flex-col">
                    <InlineReplyGenerator
                        currentSession={activeSessionId}
                        messages={activeSession.messages}
                    />
                </div>
            )}
        </div>
        </>
    );
};

export default MessageCenter;
