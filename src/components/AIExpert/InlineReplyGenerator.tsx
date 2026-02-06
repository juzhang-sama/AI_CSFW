import React, { useState, useEffect } from 'react';
import { Sparkles, Copy, Send, Loader2, AlertCircle, Check, Edit2, Brain, Zap, ChevronDown, ChevronUp, History, Bot } from 'lucide-react';
import ReplyHistorySidebar from './ReplyHistorySidebar';
import { useMessages } from '../../contexts';
import { apiFetch } from '../../services/api';

interface Message {
  session: string;
  sender: string;
  content: string;
  is_self: boolean;
  time: string;
}

interface GeneratedReply {
  content: string;
  style: string;
}

interface AIExpert {
  id: number;
  name: string;
  is_active: number;
  is_default?: number;  // 添加 is_default 属性
}

interface InlineReplyGeneratorProps {
  currentSession: string;
  messages: Message[];
  onReplySelect?: (content: string) => void;
}

// Typing Text Effect Component
const TypingText: React.FC<{ text: string; speed?: number }> = ({ text, speed = 10 }) => {
  const [displayedText, setDisplayedText] = useState('');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setDisplayedText('');
    setIndex(0);
  }, [text]);

  useEffect(() => {
    if (index < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText((prev) => prev + text.charAt(index));
        setIndex((prev) => prev + 1);
      }, speed);
      return () => clearTimeout(timeout);
    }
  }, [index, text, speed]);

  return <span>{displayedText}</span>;
};

// Thinking Process Component
const ThinkingProcess: React.FC<{ metadata: any }> = ({ metadata }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!metadata) return null;

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50/50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between p-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="p-1 bg-indigo-100 rounded text-indigo-600">
            <Brain className="w-3.5 h-3.5" />
          </div>
          <span>AI 思考过程</span>
        </div>
        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="px-3 pb-3 pt-1 space-y-2 text-xs animate-in slide-in-from-top-1 duration-200">
          <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-indigo-50 shadow-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 shadow-[0_0_5px_rgba(234,179,8,0.5)]"></div>
            <span className="text-slate-500">意图识别:</span>
            <span className="font-bold text-slate-700">{metadata.intent || '咨询'}</span>
          </div>
          <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-indigo-50 shadow-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.5)]"></div>
            <span className="text-slate-500">对话阶段:</span>
            <span className="font-bold text-slate-700">{metadata.conversation_stage || '方案推荐'}</span>
          </div>
          {metadata.objection_type && (
            <div className="flex items-center gap-2 p-2 bg-rose-50 rounded-lg border border-rose-100 text-rose-700">
              <AlertCircle className="w-3 h-3" />
              <span className="font-bold">异议检测: {metadata.objection_type}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const InlineReplyGenerator: React.FC<InlineReplyGeneratorProps> = ({
  currentSession,
  messages,
  onReplySelect
}) => {
  // 获取自动回复配置
  const { autoReplyConfig } = useMessages();
  const isAutoMode = autoReplyConfig.enabled;

  const [, setIsExpanded] = useState(false);
  const [generatedReply, setGeneratedReply] = useState<GeneratedReply | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ total_tokens: number; cost: number } | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [lastSession, setLastSession] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [aiExperts, setAiExperts] = useState<AIExpert[]>([]);
  const [selectedExpertId, setSelectedExpertId] = useState<number | null>(null);

  useEffect(() => {
    const fetchExperts = async () => {
      try {
        const response = await apiFetch('/api/ai/prompts');
        const data = await response.json() as { success?: boolean; prompts?: AIExpert[] };
        const experts = data.prompts || [];
        if (Array.isArray(experts)) {
          setAiExperts(experts);

          // 优先选择默认专家，其次选择激活的专家
          const defaultExpert = experts.find((expert: AIExpert) => expert.is_default === 1);
          const activeExpert = experts.find((expert: AIExpert) => expert.is_active === 1);

          if (defaultExpert) {
            setSelectedExpertId(defaultExpert.id);
          } else if (activeExpert) {
            setSelectedExpertId(activeExpert.id);
          }
        }
      } catch (error) {
        console.error('Failed to load AI experts:', error);
      }
    };
    fetchExperts();
  }, []);

  useEffect(() => {
    if (currentSession !== lastSession) {
      setGeneratedReply(null);
      setError(null);
      setStats(null);
      setIsExpanded(false);
      setLastSession(currentSession);
      setMetadata(null);

      const recoverLastTask = async () => {
        try {
          const response = await apiFetch(`/api/ai/tasks/recent?limit=50`);
          const data = await response.json();
          if (data.success && Array.isArray(data.tasks)) {
            const task = data.tasks.find((t: any) => t.session_id === currentSession);
            if (task && task.ai_reply_content) {
              setGeneratedReply({
                content: task.ai_reply_content,
                style: task.reply_style || '专业型'
              });
              setIsExpanded(true);
              setIsTyping(false);
            }
          }
        } catch (err) {
          console.error('Failed to recover last task:', err);
        }
      };

      if (currentSession) recoverLastTask();
    }
  }, [currentSession, lastSession]);

  const handleGenerate = async () => {
    if (!currentSession) return;
    setLoading(true);
    setError(null);
    try {
      const customerMessages = messages.filter(msg => !msg.is_self);
      const lastCustomerMessage = customerMessages[customerMessages.length - 1];
      if (!lastCustomerMessage) {
        setError('没有找到客户消息');
        setLoading(false);
        return;
      }
      const response = await apiFetch('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          session_id: currentSession,
          customer_message: lastCustomerMessage.content,
          prompt_id: selectedExpertId,
          conversation_history: messages.slice(-10).map(msg => ({
            role: msg.is_self ? 'assistant' : 'user',
            content: msg.content
          }))
        })
      });
      const data = await response.json();
      if (data.success && data.content) {
        // 语气风格映射
        const styleMap: Record<string, string> = {
          'aggressive': '进取型',
          'conservative': '保守型',
          'professional': '专业型'
        };
        setGeneratedReply({
          content: data.content,
          style: styleMap[data.reply_style] || '专业型'
        });
        setMetadata(data.metadata);
        setStats({ total_tokens: data.tokens_used || 0, cost: data.cost || 0 });
        setIsExpanded(true);
        setIsTyping(true);
      } else {
        setError(data.error || '生成失败');
      }
    } catch (err) {
      setError('网络连接失败，请检查后端服务器');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(0);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) { }
  };

  const handleEdit = (content: string) => {
    setIsEditing(true);
    setEditContent(content);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditContent('');
  };

  const handleSend = async (finalContent: string, originalContent?: string) => {
    if (!currentSession) return;
    setIsSending(true);
    try {
      const sendResponse = await apiFetch('/api/send', {
        method: 'POST',
        body: JSON.stringify({ who: currentSession, message: finalContent })
      });
      const sendData = await sendResponse.json();
      if (sendData.status === 'success') {
        if (onReplySelect) onReplySelect(finalContent);
        if (originalContent) {
          const customerMessages = messages.filter(msg => !msg.is_self);
          const lastCustomerMessage = customerMessages[customerMessages.length - 1]?.content || '';
          const action = finalContent === originalContent ? 'ACCEPTED' : 'MODIFIED';
          await apiFetch('/api/ai/feedback', {
            method: 'POST',
            body: JSON.stringify({
              session_id: currentSession,
              user_query: lastCustomerMessage,
              original_reply: originalContent,
              final_reply: finalContent,
              action: action,
              prompt_id: selectedExpertId
            })
          });
        }
        setIsEditing(false);
      } else {
        const errorMsg = sendData.message || sendData.error || '发送失败';
        alert('发送失败：' + errorMsg);
      }
    } catch (err) {
      console.error('Send error:', err);
      alert('发送失败，请检查网络连接');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* 自动模式遮罩层 */}
      {isAutoMode && (
        <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in duration-500">
          <div className="bg-white rounded-2xl p-8 shadow-2xl shadow-blue-500/20 text-center max-w-xs mx-4 border border-blue-100 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-emerald-500"></div>
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 relative">
                <div className="absolute inset-0 rounded-full bg-green-400 opacity-20 animate-ping"></div>
                <Bot className="w-8 h-8 text-green-600" />
            </div>
            <h4 className="font-black text-slate-800 text-lg mb-2">自动托管中</h4>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              AI 正在实时监控并自动回复客户消息，请喝杯咖啡休息一下 ☕
            </p>
            <div className="text-xs text-slate-400 bg-slate-50 rounded-lg p-3 border border-slate-100">
              如需人工干预，请在控制中心关闭自动模式
            </div>
          </div>
        </div>
      )}

      {/* 标题栏 */}
      <div className="px-5 py-4 border-b border-slate-100 bg-white flex items-center justify-between sticky top-0 z-10">
        <div>
           <h3 className="font-black text-slate-800 flex items-center gap-2 text-base">
              <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg shadow-lg shadow-indigo-500/20">
                  <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              智能助手
           </h3>
           <p className="text-[10px] text-slate-400 font-bold tracking-wider mt-0.5 ml-8">AI 回复生成器</p>
        </div>

        <button
            onClick={() => setShowHistory(!showHistory)}
            disabled={isAutoMode}
            className={`p-2 rounded-xl transition-all border ${
                showHistory
                ? 'bg-blue-50 border-blue-200 text-blue-600'
                : 'bg-white border-slate-100 text-slate-400 hover:text-slate-600 hover:border-slate-300'
            } ${isAutoMode ? 'opacity-50 cursor-not-allowed' : ''}`}
            title="查看历史记录"
        >
            <History className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        <div className={`flex flex-col flex-1 transition-all duration-300 ${showHistory ? 'mr-80' : ''}`}>
          {/* AI 专家选择 */}
          <div className="p-5 border-b border-slate-50">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 tracking-wider mb-2.5">
              <Bot className="w-3.5 h-3.5" />
              当前专家
            </label>
            <div className="relative group">
                <select
                value={selectedExpertId || ''}
                onChange={(e) => setSelectedExpertId(Number(e.target.value))}
                className="w-full pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer hover:bg-white hover:shadow-sm"
                >
                <option value="">默认助手 (通用模型)</option>
                {aiExperts.map((expert) => (
                    <option key={expert.id} value={expert.id}>
                    {expert.name} {expert.is_active === 1 ? '✨' : ''}
                    </option>
                ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <ChevronDown className="w-4 h-4" />
                </div>
            </div>
          </div>

          {/* 生成按钮 */}
          <div className="px-5 pb-2">
            <button
              onClick={handleGenerate}
              disabled={loading || !currentSession}
              className="group relative w-full overflow-hidden py-3.5 bg-slate-900 text-white rounded-xl font-bold transition-all hover:shadow-xl hover:shadow-slate-800/30 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
            >
              <div className="relative z-10 flex items-center justify-center space-x-2">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                    <span className="text-slate-300">生成中...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-yellow-400 group-hover:scale-110 transition-transform" />
                    <span>生成回复</span>
                  </>
                )}
              </div>
              {/* Shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out" />
            </button>
          </div>

          {/* 回复内容区域 */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
            <ThinkingProcess metadata={metadata} />

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-rose-800 font-bold">{error}</p>
              </div>
            )}

            {generatedReply && (
              <div className="group relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:border-blue-100 overflow-hidden">
                 {/* Selection Indicator Line */}
                 <div className="absolute left-0 top-0 bottom-0 w-1 bg-transparent group-hover:bg-blue-500 transition-colors"></div>

                <div className="px-5 pt-4 pb-2 flex items-center justify-between">
                   <div className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                       generatedReply.style === '进取型' ? 'bg-orange-50 text-orange-600 border border-orange-100' :
                       generatedReply.style === '保守型' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                       'bg-purple-50 text-purple-600 border border-purple-100'
                   }`}>
                     <div className={`w-1.5 h-1.5 rounded-full ${
                        generatedReply.style === '进取型' ? 'bg-orange-500' :
                        generatedReply.style === '保守型' ? 'bg-blue-500' :
                        'bg-purple-500'
                     }`}></div>
                     {generatedReply.style}
                   </div>

                  {!isEditing && (
                    <button onClick={() => handleEdit(generatedReply.content)} className="p-1.5 rounded-lg text-slate-300 hover:text-blue-600 hover:bg-blue-50 transition-all opacity-0 group-hover:opacity-100" title="编辑内容">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="px-5 pb-4">
                {isEditing ? (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="w-full text-sm p-4 bg-slate-50 border border-blue-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none min-h-[120px] font-medium text-slate-700 resize-none" autoFocus />
                    <div className="flex justify-end space-x-2">
                      <button onClick={cancelEdit} className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">取消</button>
                      <button onClick={() => handleSend(editContent, generatedReply.content)} disabled={isSending} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2 shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 hover:-translate-y-0.5 transition-all">
                        {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>确认发送</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-sm text-slate-700 leading-7 mb-4 whitespace-pre-wrap">
                      {isTyping ? <TypingText text={generatedReply.content} /> : generatedReply.content}
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 transform translate-y-2 group-hover:translate-y-0">
                      <button onClick={() => handleCopy(generatedReply.content)} className="flex-1 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-white hover:border-slate-300 hover:shadow-sm transition-all flex items-center justify-center space-x-2">
                        {copiedIndex === 0 ? <><Check className="w-3.5 h-3.5 text-emerald-500" /><span className="text-emerald-600">已复制</span></> : <><Copy className="w-3.5 h-3.5" /><span>复制</span></>}
                      </button>
                      <button onClick={() => handleSend(generatedReply.content, generatedReply.content)} disabled={isSending} className="flex-1 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-black transition-all flex items-center justify-center space-x-2 shadow-md hover:shadow-xl hover:-translate-y-0.5">
                        {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>直接发送</span>
                      </button>
                    </div>
                  </>
                )}
                </div>
              </div>
            )}

            {stats && (
              <div className="mx-2 mt-4 flex items-center justify-between px-4 py-3 bg-slate-50 rounded-xl border border-slate-100 text-[10px] font-medium text-slate-400">
                <span>令牌数: <span className="text-slate-600">{stats.total_tokens}</span></span>
                <span>预估费用: <span className="text-emerald-600 font-bold">¥ {stats.cost.toFixed(5)}</span></span>
              </div>
            )}

            {!generatedReply && !error && !loading && (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 relative">
                    <div className="absolute inset-0 border border-slate-100 rounded-full scale-125"></div>
                    <Sparkles className="w-8 h-8 text-slate-300" />
                </div>
                <h3 className="text-slate-800 font-bold text-sm mb-2">准备就绪</h3>
                <p className="text-slate-400 text-xs max-w-[200px] leading-relaxed">
                  选择一个 AI 专家并点击生成按钮，获取智能回复建议
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 历史记录侧边栏 */}
        {showHistory && (
          <div className="absolute right-0 top-0 bottom-0 w-80 border-l border-slate-200 bg-white shadow-2xl z-20 animate-in slide-in-from-right duration-300">
            <ReplyHistorySidebar
              currentSession={currentSession}
              onSelectHistoricalReply={(content) => {
                setEditContent(content);
                setIsEditing(true);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
