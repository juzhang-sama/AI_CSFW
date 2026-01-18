import React, { useState, useEffect } from 'react';
import { WizardContainer, PromptConfig } from '../components/AIExpert/PromptWizard/WizardContainer';
import { FavoriteReplies } from '../components/AIExpert/FavoriteReplies';
import { KnowledgeBaseManager } from '../components/AIExpert/KnowledgeBaseManager';
import { apiFetch } from '../services/api';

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
    <div className="max-w-6xl mx-auto p-4">
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-1">AI 专家配置</h1>
            <p className="text-gray-600 text-sm">配置 AI 销售助手的行业知识和话术风格</p>
          </div>
          {/* DeepSeek 连接指示灯 */}
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow border border-gray-200">
            <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-sm font-medium text-gray-700">
              DeepSeek {isConnected ? '已连接' : '未连接'}
            </span>
          </div>
        </div>
      </div>

      {/* 标签页 */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <div className="flex space-x-6 px-4">
            <button
              onClick={() => setActiveTab('configs')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${activeTab === 'configs'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
            >
              📋 我的配置
            </button>
            <button
              onClick={() => setActiveTab('favorites')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${activeTab === 'favorites'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
            >
              ⭐ 收藏话术
            </button>
            <button
              onClick={() => setActiveTab('knowledge')}
              className={`py-3 px-2 border-b-2 font-medium text-sm transition-colors ${activeTab === 'knowledge'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
            >
              📚 知识库管理
            </button>
          </div>
        </div>

        <div className="p-4">
          {activeTab === 'configs' ? (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">配置管理</h2>
                <button
                  onClick={() => setShowWizard(true)}
                  className="px-4 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  + 新建配置
                </button>
              </div>

              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="mt-3 text-gray-500 text-sm">加载中...</p>
                </div>
              ) : prompts.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 text-sm mb-3">还没有配置，点击上方按钮创建第一个配置</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {prompts.map((prompt) => {
                    const docs = promptDocuments[prompt.id] || [];
                    const isExpanded = expandedPromptId === prompt.id;

                    return (
                      <div
                        key={prompt.id}
                        className={`border-2 rounded-xl overflow-hidden transition-all duration-200 ${
                          prompt.is_active
                            ? 'border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 shadow-md'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                        }`}
                      >
                        {/* 卡片头部 */}
                        <div className="px-5 py-4 border-b border-gray-100">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                                prompt.is_active ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-500'
                              }`}>
                                🤖
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="text-lg font-bold text-gray-800">{prompt.name}</h3>
                                  {prompt.is_active && (
                                    <span className="px-2 py-0.5 bg-green-500 text-white text-xs font-medium rounded-full animate-pulse">
                                      ● 使用中
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">
                                  创建于 {new Date(prompt.created_at).toLocaleDateString('zh-CN')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setExpandedPromptId(isExpanded ? null : prompt.id)}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                aria-label={isExpanded ? '收起详情' : '展开详情'}
                              >
                                <svg className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </button>
                              {!prompt.is_default && (
                                <button
                                  onClick={() => handleSetDefault(prompt.id)}
                                  className="px-3 py-1.5 text-sm border border-purple-200 text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                                  title="设为默认AI专家"
                                >
                                  ⭐ 设为默认
                                </button>
                              )}
                              {prompt.is_default && (
                                <span className="px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg font-medium">
                                  ⭐ 默认专家
                                </span>
                              )}
                              <button
                                onClick={() => handleEditPrompt(prompt)}
                                className="px-3 py-1.5 text-sm border border-blue-200 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                              >
                                ✏️ 编辑
                              </button>
                              <button
                                onClick={() => handleDeletePrompt(prompt.id)}
                                className="px-3 py-1.5 text-sm border border-red-200 text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                              >
                                🗑️ 删除
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 快速预览区 - 始终显示 */}
                        <div className="px-5 py-3 bg-gray-50/50">
                          <div className="flex flex-wrap gap-4 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400">语气:</span>
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">
                                {getToneStyleLabel(prompt.tone_style)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400">长度:</span>
                              <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full font-medium">
                                {getReplyLengthLabel(prompt.reply_length)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400">Emoji:</span>
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium">
                                {getEmojiUsageLabel(prompt.emoji_usage)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400">知识条目:</span>
                              <span className="px-2 py-0.5 bg-teal-100 text-teal-700 rounded-full font-medium">
                                {prompt.knowledge_base?.length || 0} 条
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400">预设问答:</span>
                              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full font-medium">
                                {Array.isArray(prompt.preset_qa) ? prompt.preset_qa.length : 0} 条
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-gray-400">知识库文件:</span>
                              <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full font-medium">
                                {docs.filter(d => d.bound_prompt_id === prompt.id).length} 个
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 展开详情区 */}
                        {isExpanded && (
                          <div className="px-5 py-4 border-t border-gray-100 bg-white">
                            <div className="grid grid-cols-2 gap-6">
                              {/* 左列 */}
                              <div className="space-y-4">
                                {/* 角色定义 */}
                                <div>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                    角色定义
                                  </h4>
                                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100 leading-relaxed">
                                    {prompt.role_definition || <span className="text-gray-400 italic">未设置</span>}
                                  </p>
                                </div>

                                {/* 业务逻辑 */}
                                <div>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>
                                    业务逻辑
                                  </h4>
                                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100 leading-relaxed">
                                    {prompt.business_logic || <span className="text-gray-400 italic">未设置</span>}
                                  </p>
                                </div>

                                {/* 知识条目 */}
                                <div>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-teal-500 rounded-full"></span>
                                    知识条目 ({prompt.knowledge_base?.length || 0})
                                  </h4>
                                  <div className="bg-gray-50 rounded-lg border border-gray-100 max-h-40 overflow-y-auto">
                                    {Array.isArray(prompt.knowledge_base) && prompt.knowledge_base.length > 0 ? (
                                      <ul className="divide-y divide-gray-100">
                                        {prompt.knowledge_base.map((kb: any, idx: number) => (
                                          <li key={idx} className="p-2.5 hover:bg-gray-100 transition-colors">
                                            <p className="font-medium text-gray-700 text-sm">📌 {kb.topic || '未命名'}</p>
                                            {Array.isArray(kb.points) && kb.points.length > 0 && (
                                              <ul className="mt-1 ml-5 text-xs text-gray-500 list-disc">
                                                {kb.points.slice(0, 2).map((point: string, pidx: number) => (
                                                  <li key={pidx}>{point}</li>
                                                ))}
                                                {kb.points.length > 2 && <li className="text-gray-400">...还有 {kb.points.length - 2} 条</li>}
                                              </ul>
                                            )}
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="p-3 text-gray-400 text-sm text-center">暂无知识条目</p>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* 右列 */}
                              <div className="space-y-4">
                                {/* 禁忌词 */}
                                <div>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                                    禁忌词 ({Array.isArray(prompt.forbidden_words) ? prompt.forbidden_words.length : 0})
                                  </h4>
                                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 min-h-[60px]">
                                    {Array.isArray(prompt.forbidden_words) && prompt.forbidden_words.length > 0 ? (
                                      <div className="flex flex-wrap gap-1.5">
                                        {prompt.forbidden_words.map((word: string, idx: number) => (
                                          <span key={idx} className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                                            🚫 {word}
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-gray-400 text-sm text-center">暂无禁忌词</p>
                                    )}
                                  </div>
                                </div>

                                {/* 预设问答 */}
                                <div>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                                    预设问答 ({Array.isArray(prompt.preset_qa) ? prompt.preset_qa.length : 0})
                                  </h4>
                                  <div className="bg-gray-50 rounded-lg border border-gray-100 max-h-40 overflow-y-auto">
                                    {Array.isArray(prompt.preset_qa) && prompt.preset_qa.length > 0 ? (
                                      <ul className="divide-y divide-gray-100">
                                        {prompt.preset_qa.slice(0, 5).map((qa: any, idx: number) => {
                                          const patterns = qa.question_patterns || (qa.question_pattern ? [qa.question_pattern] : []);
                                          return (
                                            <li key={idx} className="p-2.5 hover:bg-gray-100 transition-colors">
                                              <p className="text-xs text-indigo-600 font-medium mb-1">
                                                🔑 关键词: {patterns.join(' | ') || '—'}
                                              </p>
                                              <p className="text-xs text-gray-600 line-clamp-2">
                                                💬 {qa.answer?.substring(0, 80) || '—'}{qa.answer?.length > 80 ? '...' : ''}
                                              </p>
                                            </li>
                                          );
                                        })}
                                        {prompt.preset_qa.length > 5 && (
                                          <li className="p-2 text-center text-xs text-gray-400">
                                            ...还有 {prompt.preset_qa.length - 5} 条预设问答
                                          </li>
                                        )}
                                      </ul>
                                    ) : (
                                      <p className="p-3 text-gray-400 text-sm text-center">暂无预设问答</p>
                                    )}
                                  </div>
                                </div>

                                {/* 知识库文件 */}
                                <div>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
                                    知识库文件 ({docs.filter(d => d.bound_prompt_id === prompt.id).length})
                                  </h4>
                                  <div className="bg-gray-50 rounded-lg border border-gray-100 max-h-32 overflow-y-auto">
                                    {docs.filter(d => d.bound_prompt_id === prompt.id).length > 0 ? (
                                      <ul className="divide-y divide-gray-100">
                                        {docs.filter(d => d.bound_prompt_id === prompt.id).map((doc) => (
                                          <li
                                            key={doc.id}
                                            className="p-2.5 hover:bg-gray-100 transition-colors cursor-pointer flex items-center justify-between group"
                                            onClick={() => alert(`文件详情:\n\n名称: ${doc.file_name}\n类型: ${doc.file_type}\n大小: ${formatFileSize(doc.file_size)}\n上传时间: ${new Date(doc.upload_time).toLocaleString()}\n描述: ${doc.description || '无'}`)}
                                          >
                                            <div className="flex items-center gap-2">
                                              <span className="text-lg">{getFileIcon(doc.file_type)}</span>
                                              <div>
                                                <p className="text-sm text-gray-700 font-medium group-hover:text-orange-600 transition-colors">
                                                  {doc.file_name}
                                                </p>
                                                <p className="text-xs text-gray-400">
                                                  {formatFileSize(doc.file_size)} · {new Date(doc.upload_time).toLocaleDateString()}
                                                </p>
                                              </div>
                                            </div>
                                            <span className="text-gray-300 group-hover:text-orange-500 transition-colors">
                                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                              </svg>
                                            </span>
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="p-3 text-gray-400 text-sm text-center">暂无专属知识库文件</p>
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
            /* Knowledge Base Tab - Currently Global View (boundPromptId=0 or undefined, passing nothing shows all or handled by component logic to show global + maybe selector later? 
               For now let's pass nothing to show ALL documents, or pass 0 for global only?
               The component logic: if boundPromptId provided, filtered. If not, filtered by query param logic in API.
               Let's show a global manager for now.
            */
            <div className="space-y-6">
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-blue-700">
                      这里管理的是<b>全局通用知识库</b>（如公司简介、产品手册）。<br />
                      这些资料所有 AI 专家都能查阅。如果想为特定专家上传“独家秘笈”，请去编辑该专家配置。
                    </p>
                  </div>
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

