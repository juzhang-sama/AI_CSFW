import React, { useState, useEffect } from 'react';
import { Bot, Sparkles, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { ReplyGenerator } from './ReplyGenerator';
import { apiFetch, getAIExperts } from '../../services/api';

interface Message {
  session: string;
  sender: string;
  content: string;
  is_self: boolean;
  time: string;
}

interface AISidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  currentSession: string | null;
  messages: Message[];
}

export const AISidebar: React.FC<AISidebarProps> = ({
  isOpen,
  onToggle,
  currentSession,
  messages
}) => {
  const [activeConfig, setActiveConfig] = useState<any>(null);
  const [usageStats, setUsageStats] = useState<{ today: number; month: number }>({ today: 0, month: 0 });

  // 加载激活的配置
  useEffect(() => {
    const loadActiveConfig = async () => {
      try {
        const data = await getAIExperts() as { success?: boolean; prompts?: any[] };

        if (data.success && data.prompts) {
          const active = data.prompts.find((p: any) => p.is_active);
          setActiveConfig(active);
        }
      } catch (error) {
        console.error('Failed to load active config:', error);
      }
    };

    loadActiveConfig();
  }, []);

  // 加载使用量统计
  useEffect(() => {
    const loadUsageStats = async () => {
      try {
        const response = await apiFetch('/api/ai/stats/usage');
        const data = await response.json();

        if (data.success && data.stats) {
          // 计算今日和本月费用
          const today = new Date().toISOString().split('T')[0];
          const thisMonth = today.substring(0, 7);

          const todayCost = data.stats
            .filter((s: any) => s.date === today)
            .reduce((sum: number, s: any) => sum + s.total_cost, 0);

          const monthCost = data.stats
            .filter((s: any) => s.date.startsWith(thisMonth))
            .reduce((sum: number, s: any) => sum + s.total_cost, 0);

          setUsageStats({ today: todayCost, month: monthCost });
        }
      } catch (error) {
        console.error('Failed to load usage stats:', error);
      }
    };

    loadUsageStats();

    // 每30秒刷新一次
    const interval = setInterval(loadUsageStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {/* 切换按钮 */}
      <button
        onClick={onToggle}
        className={`absolute top-4 ${isOpen ? 'right-[340px]' : 'right-4'} z-20 p-2.5 bg-white border border-slate-100 rounded-xl shadow-lg hover:bg-slate-50 transition-all duration-300 group`}
        title={isOpen ? '收起 AI 助手' : '展开 AI 助手'}
      >
        {isOpen ? (
          <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-slate-800" />
        ) : (
          <ChevronLeft className="w-5 h-5 text-slate-500 group-hover:text-slate-800" />
        )}
      </button>

      {/* 侧边栏 */}
      <div
        className={`absolute top-0 right-0 h-full bg-white/90 backdrop-blur-xl border-l border-white shadow-2xl transition-all duration-300 ease-out z-10 ${
          isOpen ? 'w-[360px] translate-x-0' : 'w-0 translate-x-full'
        } overflow-hidden`}
      >
        <div className="h-full flex flex-col w-[360px]"> {/* Fixed width container */}
          {/* 头部 */}
          <div className="p-5 border-b border-slate-100/50 bg-white/50 sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl shadow-lg shadow-indigo-500/20">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-slate-800 flex items-center gap-2 text-lg tracking-tight">
                  AI 专家
                  <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400 animate-pulse" />
                </h3>
                <p className="text-xs font-bold text-slate-400 tracking-wider">智能回复助手</p>
              </div>
            </div>
          </div>

          {/* 当前配置 */}
          <div className="p-5 bg-slate-50/50 border-b border-slate-100/50">
            {activeConfig ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider">当前模型</span>
                  <button
                    onClick={() => window.location.href = '/#/ai-expert'}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition-colors px-2 py-1 rounded-lg hover:bg-indigo-50"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    配置
                  </button>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm relative overflow-hidden group hover:border-indigo-200 transition-colors">
                  <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-indigo-50 to-violet-50 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:scale-110 transition-transform"></div>
                  <p className="font-bold text-slate-800 text-sm relative z-10">{activeConfig.name}</p>
                  <div className="mt-3 flex items-center gap-3 text-[10px] font-medium text-slate-500 relative z-10">
                    <span className="flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-md">
                        📚 {activeConfig.knowledge_base?.length || 0} 知识库
                    </span>
                    <span className="flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-md">
                        🚫 {activeConfig.forbidden_words?.length || 0} 过滤词
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 px-4 bg-white rounded-2xl border border-dashed border-slate-200">
                <p className="text-sm font-medium text-slate-500 mb-3">暂无激活的专家</p>
                <button
                  onClick={() => window.location.href = '/#/ai-expert'}
                  className="text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 px-4 py-2 rounded-lg transition-all hover:shadow-lg hover:-translate-y-0.5"
                >
                  立即配置
                </button>
              </div>
            )}
          </div>

          {/* 会话信息 */}
          {currentSession && (
            <div className="px-5 py-3 border-b border-slate-100/50 bg-white/30 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex items-center justify-center text-slate-600 font-black text-sm shadow-inner">
                    {currentSession.slice(0, 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 text-sm truncate">{currentSession}</p>
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5">{messages.length} 条上下文消息</p>
                  </div>
                </div>
            </div>
          )}

          {/* 回复生成区域 */}
          <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50/30">
            {currentSession ? (
                <div className="p-5">
                    <ReplyGenerator
                      currentSession={currentSession}
                      messages={messages}
                      onReplySelect={(content) => {
                        // 将回复内容填充到输入框
                        console.log('选中的回复:', content);
                      }}
                    />
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                        <Bot className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-sm font-medium">选择一个会话开始</p>
                </div>
            )}
          </div>

          {/* 底部统计 */}
          <div className="p-5 border-t border-slate-100 bg-white/80 backdrop-blur-md">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider block mb-1">今日</span>
                  <span className="font-black text-slate-800 text-lg">¥{usageStats.today.toFixed(2)}</span>
              </div>
              <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100">
                  <span className="text-[10px] font-bold text-indigo-400 tracking-wider block mb-1">本月</span>
                  <span className="font-black text-indigo-600 text-lg">¥{usageStats.month.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

