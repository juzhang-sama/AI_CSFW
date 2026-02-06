import React, { useState, useEffect } from 'react';
import { WizardContainer, PromptConfig } from '../components/AIExpert/PromptWizard/WizardContainer';
import { FavoriteReplies } from '../components/AIExpert/FavoriteReplies';
import { KnowledgeBaseManager } from '../components/AIExpert/KnowledgeBaseManager';
import { apiFetch } from '../services/api';
import { Bot, Star, Edit2, Trash2, Plus, Book, FileText, Sparkles, AlertCircle, Layout, Database, ChevronDown, ChevronRight } from 'lucide-react';

interface SavedPrompt extends PromptConfig {
  id: number;
  is_active: boolean;
  is_default?: boolean;
  created_at: string;
}

interface KBDocument {
  id: number;
  file_name: string;
  file_type: string;
  file_size: number;
  bound_prompt_id: number;
  upload_time: string;
  description: string;
}

type TabType = 'configs' | 'favorites' | 'knowledge';

// 辅助函数：转换英文值为中文显示
const getToneStyleLabel = (value: string | undefined): string => {
  const map: Record<string, string> = {
    'professional': '专业正式',
    'friendly': '亲切热情',
    'casual': '轻松口语'
  };
  return value ? (map[value] || value) : '—';
};

const getReplyLengthLabel = (value: string | undefined): string => {
  const map: Record<string, string> = {
    'short': '简短',
    'medium': '适中',
    'long': '详细'
  };
  return value ? (map[value] || value) : '—';
};

const getEmojiUsageLabel = (value: string | undefined): string => {
  const map: Record<string, string> = {
    'none': '不使用',
    'occasional': '偶尔使用',
    'frequent': '经常使用'
  };
  return value ? (map[value] || value) : '—';
};

// 文件类型图标
const getFileIcon = (fileType: string): string => {
  const icons: Record<string, string> = {
    'pdf': '📕',
    'docx': '📘',
    'doc': '📘',
    'txt': '📄',
    'jpg': '🖼️',
    'png': '🖼️',
    'jpeg': '🖼️'
  };
  return icons[fileType.toLowerCase()] || '📎';
};

// 格式化文件大小
const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const AIExpertConfig: React.FC = () => {
  const [showWizard, setShowWizard] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<SavedPrompt | null>(null);
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [promptDocuments, setPromptDocuments] = useState<Record<number, KBDocument[]>>({});
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('configs');
  const [expandedPromptId, setExpandedPromptId] = useState<number | null>(null);

  useEffect(() => {
    loadPrompts();
    checkConnection();
  }, []);

  // 加载每个专家绑定的知识库文件
  const loadPromptDocuments = async (promptId: number) => {
    try {
      const response = await apiFetch(`/api/ai/documents?bound_prompt_id=${promptId}`);
      const data = await response.json();
      if (data.success) {
        setPromptDocuments(prev => ({ ...prev, [promptId]: data.documents }));
      }
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const loadPrompts = async () => {
    try {
      const response = await apiFetch('/api/ai/prompts');
      const data = await response.json() as { success?: boolean; prompts?: SavedPrompt[] };
      if (data.success && data.prompts) {
        setPrompts(data.prompts);
        // 加载每个专家的知识库文件
        data.prompts.forEach((p: SavedPrompt) => loadPromptDocuments(p.id));
      }
    } catch (error) {
      console.error('Failed to load prompts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkConnection = async () => {
    try {
      const response = await apiFetch('/api/ai/config');
      const data = await response.json() as { success?: boolean; config?: { deepseek_api_key?: string } };
      // API Key 被隐藏为 ***xxxx 格式，只要不为空就认为已配置
      if (data.success && data.config && data.config.deepseek_api_key && data.config.deepseek_api_key.length > 0) {
        setIsConnected(true);
      } else {
        setIsConnected(false);
      }
    } catch (error) {
      console.error('Failed to check connection:', error);
      setIsConnected(false);
    }
  };

  const handleSavePrompt = async (config: PromptConfig) => {
    try {
      // 判断是新建还是编辑
      const isEditing = editingPrompt !== null;

      // 1. 如果是新建，先创建基础 Prompt 获取 ID
      let promptId = isEditing ? editingPrompt.id : null;

      if (!isEditing) {
        const createRes = await apiFetch('/api/ai/prompts', {
          method: 'POST',
          body: JSON.stringify(config)
        });
        const createData = await createRes.json();
        if (createData.success) {
          promptId = createData.prompt_id;
        } else {
          alert('创建失败：' + createData.error);
          return;
        }
      }

      // 2. 调用全量更新接口（不管是新建还是编辑，后续流程一致）
      // 这一步会原子化地保存 Prompt、Keywords 和 Preset QA，避免网络延迟导致的冗余
      const response = await apiFetch(`/api/ai/prompts/${promptId}/full-update`, {
        method: 'POST',
        body: JSON.stringify(config)
      });

      const data = await response.json();
      if (data.success) {
        alert(isEditing ? '配置更新成功！' : '配置保存成功！');
        setShowWizard(false);
        setEditingPrompt(null);
        await loadPrompts(); // 刷新列表
      } else {
        alert('保存失败：' + data.error);
      }
    } catch (error) {
      console.error('Failed to save prompt:', error);
      alert('保存失败，请检查网络连接');
    }
  };

  const handleEditPrompt = async (prompt: SavedPrompt) => {
    // 加载关键词和预设问答
    try {
      const [keywordsRes, qaRes] = await Promise.all([
        apiFetch(`/api/ai/keywords?prompt_id=${prompt.id}`),
        apiFetch(`/api/ai/preset-qa?prompt_id=${prompt.id}`)
      ]);

      const keywordsData = await keywordsRes.json();
      const qaData = await qaRes.json();

      // 合并数据（修正字段名：keywords <- rules, preset_qa <- qa_list）
      const fullPrompt = {
        ...prompt,
        keywords: keywordsData.success ? keywordsData.keywords : [], // 关键修复：rules -> keywords
        preset_qa: qaData.success ? qaData.qa_list.map((qa: any) => {
          // 解析 question_pattern：数据库中存储的是 JSON 字符串
          let patterns: string[] = [];
          if (qa.question_pattern) {
            try {
              const parsed = JSON.parse(qa.question_pattern);
              // 确保解析结果是数组
              patterns = Array.isArray(parsed) ? parsed : [qa.question_pattern];
            } catch {
              // 如果不是有效 JSON，当作单个关键词处理
              patterns = [qa.question_pattern];
            }
          }
          return {
            ...qa,
            question_patterns: patterns,
            question_pattern: qa.question_pattern
          };
        }) : []
      };

      setEditingPrompt(fullPrompt);
      setShowWizard(true);
    } catch (error) {
      console.error('Failed to load prompt details:', error);
      alert('加载配置失败');
    }
  };

  const handleDeletePrompt = async (promptId: number) => {
    if (!confirm('确定要删除这个配置吗？')) {
      return;
    }

    try {
      const response = await apiFetch(`/api/ai/prompts/${promptId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (data.success) {
        loadPrompts();
      }
    } catch (error) {
      console.error('Failed to delete prompt:', error);
    }
  };

  const handleSetDefault = async (promptId: number) => {
    try {
      const response = await apiFetch(`/api/ai/prompts/${promptId}/set-default`, {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        // 刷新列表以显示新的默认状态
        loadPrompts();
        alert('已设为默认AI专家');
      } else {
        alert('设置失败：' + (data.error || '未知错误'));
      }
    } catch (error) {
      console.error('Failed to set default prompt:', error);
      alert('设置失败');
    }
  };

  if (showWizard) {
    return (
      <WizardContainer
        initialConfig={editingPrompt || undefined}
        onSave={handleSavePrompt}
        onCancel={() => {
          setShowWizard(false);
          setEditingPrompt(null);
        }}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
            <Bot className="w-10 h-10 text-blue-600" />
            AI 专家配置
          </h1>
          <p className="text-slate-500 mt-2 font-medium">配置 AI 销售助手的行业知识和话术风格，打造您的金牌销售</p>
        </div>
        {/* DeepSeek 连接指示灯 */}
        <div className={`flex items-center gap-3 px-5 py-2.5 rounded-2xl border backdrop-blur-md shadow-sm transition-all ${isConnected
            ? 'bg-emerald-50/50 border-emerald-100 text-emerald-700'
            : 'bg-rose-50/50 border-rose-100 text-rose-700'
          }`}>
          <div className={`w-3 h-3 rounded-full shadow-sm ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          <span className="font-bold text-sm">
            DeepSeek {isConnected ? '已连接' : '未连接'}
          </span>
        </div>
      </div>

      {/* 标签页 */}
      <div className="bg-white/70 backdrop-blur-2xl border border-white/40 rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden min-h-[600px]">
        <div className="border-b border-slate-100/60 p-2 bg-white/40">
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveTab('configs')}
              className={`py-3 px-6 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center gap-2 ${activeTab === 'configs'
                  ? 'bg-white text-blue-600 shadow-md shadow-blue-900/5'
                  : 'text-slate-500 hover:bg-white/50 hover:text-slate-700'
                }`}
            >
              <Layout className="w-4 h-4" />
              我的配置
            </button>
            <button
              onClick={() => setActiveTab('favorites')}
              className={`py-3 px-6 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center gap-2 ${activeTab === 'favorites'
                  ? 'bg-white text-blue-600 shadow-md shadow-blue-900/5'
                  : 'text-slate-500 hover:bg-white/50 hover:text-slate-700'
                }`}
            >
              <Star className="w-4 h-4" />
              收藏话术
            </button>
            <button
              onClick={() => setActiveTab('knowledge')}
              className={`py-3 px-6 rounded-2xl font-bold text-sm transition-all duration-300 flex items-center gap-2 ${activeTab === 'knowledge'
                  ? 'bg-white text-blue-600 shadow-md shadow-blue-900/5'
                  : 'text-slate-500 hover:bg-white/50 hover:text-slate-700'
                }`}
            >
              <Database className="w-4 h-4" />
              知识库管理
            </button>
          </div>
        </div>

        <div className="p-8">
          {activeTab === 'configs' ? (
            <>
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-xl font-bold text-slate-800">配置管理</h2>
                <button
                  onClick={() => setShowWizard(true)}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-blue-500/30 transition-all font-bold text-sm flex items-center gap-2 active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  新建配置
                </button>
              </div>

              {isLoading ? (
                <div className="text-center py-20">
                  <div className="animate-spin rounded-full h-10 w-10 border-[3px] border-blue-500 border-t-transparent mx-auto shadow-lg shadow-blue-500/20"></div>
                  <p className="mt-4 text-slate-500 font-medium">正在加载配置...</p>
                </div>
              ) : prompts.length === 0 ? (
                <div className="text-center py-20 bg-white/40 rounded-[24px] border border-dashed border-slate-200">
                  <Bot className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-bold mb-2">还没有配置 AI 专家</p>
                  <p className="text-sm text-slate-400">点击上方“新建配置”按钮，开始打造您的第一个 AI 销售助手</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {prompts.map((prompt) => {
                    const docs = promptDocuments[prompt.id] || [];
                    const isExpanded = expandedPromptId === prompt.id;

                    return (
                      <div
                        key={prompt.id}
                        className={`group rounded-[24px] border transition-all duration-300 overflow-hidden ${prompt.is_active
                            ? 'border-blue-200 bg-white/80 shadow-lg shadow-blue-900/5'
                            : 'border-white/60 bg-white/40 hover:bg-white/60 hover:shadow-md hover:border-blue-100'
                          }`}
                      >
                        {/* 卡片头部 */}
                        <div className="px-6 py-5">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-4">
                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-inner ${prompt.is_active ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-blue-500/30' : 'bg-slate-100 text-slate-400'
                                }`}>
                                <Bot className="w-6 h-6" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="text-lg font-black text-slate-800 tracking-tight">{prompt.name}</h3>
                                  {prompt.is_active && (
                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200 shadow-sm flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      已激活
                                    </span>
                                  )}
                                  {prompt.is_default && (
                                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200 shadow-sm flex items-center gap-1">
                                      <Star className="w-3 h-3 fill-current" />
                                      默认专家
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-400 mt-1 font-medium">
                                  创建于 {new Date(prompt.created_at).toLocaleDateString('zh-CN')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {!prompt.is_default && (
                                <button
                                  onClick={() => handleSetDefault(prompt.id)}
                                  className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-all"
                                  title="设为默认AI专家"
                                >
                                  <Star className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => handleEditPrompt(prompt)}
                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                                title="编辑配置"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeletePrompt(prompt.id)}
                                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                title="删除配置"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <div className="w-px h-6 bg-slate-200 mx-1" />
                              <button
                                onClick={() => setExpandedPromptId(isExpanded ? null : prompt.id)}
                                className={`p-2 rounded-xl transition-all ${isExpanded ? 'bg-slate-100 text-slate-600 rotate-180' : 'text-slate-400 hover:bg-slate-50'
                                  }`}
                              >
                                <ChevronDown className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 快速预览区 - 始终显示 */}
                        <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100/50 flex flex-wrap gap-4 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-bold">语气</span>
                            <span className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg font-bold border border-blue-100">
                              {getToneStyleLabel(prompt.tone_style)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-bold">长度</span>
                            <span className="px-2.5 py-1 bg-purple-50 text-purple-600 rounded-lg font-bold border border-purple-100">
                              {getReplyLengthLabel(prompt.reply_length)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-bold">Emoji</span>
                            <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg font-bold border border-amber-100">
                              {getEmojiUsageLabel(prompt.emoji_usage)}
                            </span>
                          </div>
                          <div className="w-px h-4 bg-slate-200 mx-2" />
                          <div className="flex items-center gap-4 text-slate-500 font-medium">
                            <span className="flex items-center gap-1.5">
                              <Book className="w-3.5 h-3.5 text-teal-500" />
                              {prompt.knowledge_base?.length || 0} 条知识
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                              {Array.isArray(prompt.preset_qa) ? prompt.preset_qa.length : 0} 组问答
                            </span>
                            <span className="flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-orange-500" />
                              {docs.filter(d => d.bound_prompt_id === prompt.id).length} 个文件
                            </span>
                          </div>
                        </div>

                        {/* 展开详情区 */}
                        {isExpanded && (
                          <div className="px-6 py-6 border-t border-slate-100 bg-white/60">
                            <div className="grid grid-cols-2 gap-8">
                              {/* 左列 */}
                              <div className="space-y-6">
                                {/* 角色定义 */}
                                <div>
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                    角色设定 (Persona)
                                  </h4>
                                  <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-100 text-sm text-slate-600 leading-relaxed font-medium">
                                    {prompt.role_definition || <span className="text-slate-400 italic">未设置</span>}
                                  </div>
                                </div>

                                {/* 业务逻辑 */}
                                <div>
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
                                    核心业务逻辑 (Business Logic)
                                  </h4>
                                  <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-100 text-sm text-slate-600 leading-relaxed font-medium">
                                    {prompt.business_logic || <span className="text-slate-400 italic">未设置</span>}
                                  </div>
                                </div>

                                {/* 知识条目 */}
                                <div>
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-teal-500 rounded-full" />
                                    关键知识点 ({prompt.knowledge_base?.length || 0})
                                  </h4>
                                  <div className="bg-slate-50/80 rounded-2xl border border-slate-100 max-h-48 overflow-y-auto custom-scrollbar">
                                    {Array.isArray(prompt.knowledge_base) && prompt.knowledge_base.length > 0 ? (
                                      <ul className="divide-y divide-slate-100">
                                        {prompt.knowledge_base.map((kb: any, idx: number) => (
                                          <li key={idx} className="p-3 hover:bg-white transition-colors">
                                            <p className="font-bold text-slate-700 text-sm flex items-center gap-2">
                                              <span className="text-teal-500 text-xs">●</span>
                                              {kb.topic || '未命名'}
                                            </p>
                                            {Array.isArray(kb.points) && kb.points.length > 0 && (
                                              <ul className="mt-2 ml-5 space-y-1">
                                                {kb.points.slice(0, 2).map((point: string, pidx: number) => (
                                                  <li key={pidx} className="text-xs text-slate-500 list-disc">{point}</li>
                                                ))}
                                                {kb.points.length > 2 && <li className="text-[10px] text-slate-400 font-medium pl-3">...还有 {kb.points.length - 2} 条详情</li>}
                                              </ul>
                                            )}
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="p-4 text-slate-400 text-sm text-center italic">暂无知识条目</p>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* 右列 */}
                              <div className="space-y-6">
                                {/* 禁忌词 */}
                                <div>
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                                    回复禁忌 (Forbidden Words)
                                  </h4>
                                  <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-100 min-h-[80px]">
                                    {Array.isArray(prompt.forbidden_words) && prompt.forbidden_words.length > 0 ? (
                                      <div className="flex flex-wrap gap-2">
                                        {prompt.forbidden_words.map((word: string, idx: number) => (
                                          <span key={idx} className="px-2.5 py-1 bg-white text-rose-600 rounded-lg text-xs font-bold shadow-sm border border-rose-100 flex items-center gap-1">
                                            <AlertCircle className="w-3 h-3" />
                                            {word}
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-slate-400 text-sm text-center italic mt-2">暂无禁忌词</p>
                                    )}
                                  </div>
                                </div>

                                {/* 预设问答 */}
                                <div>
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                                    QA 问答对 ({Array.isArray(prompt.preset_qa) ? prompt.preset_qa.length : 0})
                                  </h4>
                                  <div className="bg-slate-50/80 rounded-2xl border border-slate-100 max-h-48 overflow-y-auto custom-scrollbar">
                                    {Array.isArray(prompt.preset_qa) && prompt.preset_qa.length > 0 ? (
                                      <ul className="divide-y divide-slate-100">
                                        {prompt.preset_qa.slice(0, 5).map((qa: any, idx: number) => {
                                          const patterns = qa.question_patterns || (qa.question_pattern ? [qa.question_pattern] : []);
                                          return (
                                            <li key={idx} className="p-3 hover:bg-white transition-colors">
                                              <p className="text-xs font-bold text-indigo-600 mb-1 flex items-center gap-1.5">
                                                <Sparkles className="w-3 h-3" />
                                                {patterns.join(' | ') || '—'}
                                              </p>
                                              <p className="text-xs text-slate-600 line-clamp-2 pl-4 border-l-2 border-indigo-100">
                                                {qa.answer?.substring(0, 80) || '—'}{qa.answer?.length > 80 ? '...' : ''}
                                              </p>
                                            </li>
                                          );
                                        })}
                                        {prompt.preset_qa.length > 5 && (
                                          <li className="p-3 text-center text-xs font-bold text-indigo-400 bg-indigo-50/30">
                                            查看全部 {prompt.preset_qa.length} 条问答 →
                                          </li>
                                        )}
                                      </ul>
                                    ) : (
                                      <p className="p-4 text-slate-400 text-sm text-center italic">暂无预设问答</p>
                                    )}
                                  </div>
                                </div>

                                {/* 知识库文件 */}
                                <div>
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
                                    专属文档 ({docs.filter(d => d.bound_prompt_id === prompt.id).length})
                                  </h4>
                                  <div className="bg-slate-50/80 rounded-2xl border border-slate-100 max-h-40 overflow-y-auto custom-scrollbar">
                                    {docs.filter(d => d.bound_prompt_id === prompt.id).length > 0 ? (
                                      <ul className="divide-y divide-slate-100">
                                        {docs.filter(d => d.bound_prompt_id === prompt.id).map((doc) => (
                                          <li
                                            key={doc.id}
                                            className="p-3 hover:bg-white transition-colors cursor-pointer flex items-center justify-between group"
                                            onClick={() => alert(`文件详情:\n\n名称: ${doc.file_name}\n类型: ${doc.file_type}\n大小: ${formatFileSize(doc.file_size)}\n上传时间: ${new Date(doc.upload_time).toLocaleString()}\n描述: ${doc.description || '无'}`)}
                                          >
                                            <div className="flex items-center gap-3">
                                              <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-lg shadow-sm group-hover:scale-110 transition-transform">
                                                {getFileIcon(doc.file_type)}
                                              </div>
                                              <div>
                                                <p className="text-sm text-slate-700 font-bold group-hover:text-orange-600 transition-colors truncate max-w-[180px]">
                                                  {doc.file_name}
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-medium">
                                                  {formatFileSize(doc.file_size)} · {new Date(doc.upload_time).toLocaleDateString()}
                                                </p>
                                              </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-orange-500 transition-colors" />
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="p-4 text-slate-400 text-sm text-center italic">暂无专属知识库文件</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : activeTab === 'favorites' ? (
            <FavoriteReplies />
          ) : (
            <div className="space-y-6">
              <div className="bg-blue-50/50 border border-blue-100 rounded-[24px] p-6 flex gap-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Database className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">全局知识库管理</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    这里管理的是<b className="text-blue-600">全局通用知识库</b>（如公司简介、产品手册）。
                    这些资料所有 AI 专家都能查阅。如果想为特定专家上传“独家秘笈”，请去编辑该专家配置。
                  </p>
                </div>
              </div>
              <KnowledgeBaseManager boundPromptId={0} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

