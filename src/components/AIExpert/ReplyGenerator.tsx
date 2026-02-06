import React, { useState } from 'react';
import { Sparkles, Copy, Edit, Send, Loader2, AlertCircle, Check, Star } from 'lucide-react';
import { apiFetch } from '../../services/api';

interface Message {
  session: string;
  sender: string;
  content: string;
  is_self: boolean;
  time: string;
}

interface ReplyVersion {
  version: string;
  content: string;
  style: string;
}

interface ReplyGeneratorProps {
  currentSession: string | null;
  messages: Message[];
  onReplySelect?: (content: string) => void;
}

export const ReplyGenerator: React.FC<ReplyGeneratorProps> = ({
  currentSession,
  messages,
  onReplySelect
}) => {
  const [replies, setReplies] = useState<ReplyVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ total_tokens: number; cost: number } | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedContent, setEditedContent] = useState<string>('');

  const handleGenerate = async () => {
    if (!currentSession || messages.length === 0) {
      setError('请先选择一个会话');
      return;
    }

    setLoading(true);
    setError(null);
    setReplies([]);

    try {
      // 获取最后一条客户消息
      const customerMessages = messages.filter(msg => !msg.is_self);
      if (customerMessages.length === 0) {
        setError('没有客户消息');
        setLoading(false);
        return;
      }

      const lastCustomerMessage = customerMessages[customerMessages.length - 1];

      // 准备会话历史（最近10条消息）
      const conversationHistory = messages.slice(-10).map(msg => ({
        role: msg.is_self ? 'assistant' : 'user',
        content: msg.content
      }));

      const response = await apiFetch('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          session_id: currentSession,
          customer_message: lastCustomerMessage.content,
          conversation_history: conversationHistory
        })
      });

      const data = await response.json();

      if (data.success && data.suggestions) {
        // 转换后端返回的格式为前端期望的格式
        const formattedReplies: ReplyVersion[] = [
          {
            version: '版本1',
            content: data.suggestions.aggressive,
            style: '进取型'
          },
          {
            version: '版本2',
            content: data.suggestions.conservative,
            style: '保守型'
          },
          {
            version: '版本3',
            content: data.suggestions.professional,
            style: '专业型'
          }
        ];

        setReplies(formattedReplies);
        setStats({
          total_tokens: data.tokens_used || 0,
          cost: data.cost || 0
        });
      } else {
        setError(data.error || '生成失败');
      }
    } catch (err) {
      console.error('Generate error:', err);
      setError('网络连接失败，请检查后端服务器');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (content: string, index: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000); // 2秒后隐藏提示
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleEdit = (index: number, content: string) => {
    setEditingIndex(index);
    setEditedContent(content);
  };

  const handleSaveEdit = (index: number) => {
    const updatedReplies = [...replies];
    updatedReplies[index].content = editedContent;
    setReplies(updatedReplies);
    setEditingIndex(null);
    setEditedContent('');
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditedContent('');
  };

  const handleSend = async (content: string) => {
    if (!currentSession) return;

    try {
      const response = await apiFetch('/api/send', {
        method: 'POST',
        body: JSON.stringify({
          who: currentSession,
          message: content
        })
      });

      const data = await response.json();
      if (data.status === 'success') {
        // 发送成功，可以显示提示
        if (onReplySelect) {
          onReplySelect(content);
        }
      } else {
        // 改进错误处理：支持多种错误格式
        const errorMsg = data.message || data.error || '发送失败';
        alert('发送失败：' + errorMsg);
      }
    } catch (err) {
      console.error('Send error:', err);
      alert('发送失败，请检查网络连接');
    }
  };

  const handleFavorite = async (reply: ReplyVersion) => {
    try {
      // 获取最后一条客户消息作为问题
      const customerMessages = messages.filter(msg => !msg.is_self);
      const lastCustomerMessage = customerMessages[customerMessages.length - 1];

      const response = await apiFetch('/api/ai/favorites', {
        method: 'POST',
        body: JSON.stringify({
          question_type: '客户咨询',
          customer_question: lastCustomerMessage?.content || '',
          reply_text: reply.content,
          tags: [reply.style, currentSession || '']
        })
      });

      const data = await response.json();
      if (data.success) {
        alert('收藏成功！');
      } else {
        alert('收藏失败：' + data.error);
      }
    } catch (err) {
      console.error('Favorite error:', err);
      alert('收藏失败，请检查网络连接');
    }
  };

  const getStyleIcon = (style: string) => {
    switch (style) {
      case '进取型':
        return '🚀';
      case '保守型':
        return '🛡️';
      case '专业型':
        return '💼';
      default:
        return '📝';
    }
  };

  return (
    <div className="space-y-5">
      {/* 生成按钮 */}
      <button
        onClick={handleGenerate}
        disabled={loading || !currentSession}
        className="group relative w-full overflow-hidden py-3.5 bg-slate-900 text-white rounded-xl font-bold transition-all hover:shadow-xl hover:shadow-slate-800/30 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
      >
        <div className="relative z-10 flex items-center justify-center gap-2">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
              <span className="text-slate-300">生成中...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-yellow-400 group-hover:scale-110 transition-transform" />
              <span>生成回复</span>
            </>
          )}
        </div>
        {/* Shine effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out" />
      </button>

      {/* 错误提示 */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-bold text-rose-800">生成失败</p>
            <p className="mt-1 text-rose-600">{error}</p>
          </div>
        </div>
      )}

      {/* 回复列表 */}
      {replies.length > 0 && (
        <div className="space-y-4">
          {replies.map((reply, index) => (
            <div
              key={index}
              className="group relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:border-indigo-100 overflow-hidden"
            >
              {/* Selection Indicator Line */}
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-transparent group-hover:bg-indigo-500 transition-colors"></div>

              <div className="px-5 pt-4 pb-2 flex items-center justify-between">
                <div className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  reply.style === '进取型' ? 'bg-orange-50 text-orange-600 border border-orange-100' :
                  reply.style === '保守型' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                  'bg-purple-50 text-purple-600 border border-purple-100'
                }`}>
                  <span>{getStyleIcon(reply.style)}</span>
                  {reply.style}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-medium">{reply.version}</span>
                  <button
                    onClick={() => handleFavorite(reply)}
                    className="p-1.5 hover:bg-amber-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    title="收藏话术"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  </button>
                </div>
              </div>

              <div className="px-5 pb-4">
                {/* 编辑模式 */}
                {editingIndex === index ? (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      className="w-full p-4 bg-slate-50 border border-indigo-200 rounded-xl text-sm resize-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none min-h-[100px] font-medium text-slate-700"
                      rows={4}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSaveEdit(index)}
                        className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        保存修改
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="flex-1 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-700 leading-7 mb-4 whitespace-pre-wrap">
                    {reply.content}
                  </p>
                )}

                {/* 操作按钮 */}
                {editingIndex !== index && (
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 transform translate-y-2 group-hover:translate-y-0">
                    <button
                      onClick={() => handleCopy(reply.content, index)}
                      className="flex-1 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-white hover:border-slate-300 hover:shadow-sm transition-all flex items-center justify-center gap-1.5"
                    >
                      {copiedIndex === index ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-600">已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>复制</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleEdit(index, reply.content)}
                      className="py-2.5 px-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-white hover:border-slate-300 hover:shadow-sm transition-all flex items-center justify-center gap-1.5"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>编辑</span>
                    </button>
                    <button
                      onClick={() => handleSend(reply.content)}
                      className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-black transition-all flex items-center justify-center gap-1.5 shadow-md hover:shadow-xl hover:-translate-y-0.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>发送</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 统计信息 */}
      {stats && (
        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 rounded-xl border border-slate-100 text-[10px] font-medium text-slate-400">
          <span>令牌数: <span className="text-slate-600 font-bold">{stats.total_tokens}</span></span>
          <span>预估费用: <span className="text-emerald-600 font-bold">¥ {stats.cost.toFixed(4)}</span></span>
        </div>
      )}
    </div>
  );
};

