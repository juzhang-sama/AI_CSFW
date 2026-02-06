import React, { useState, useEffect } from 'react';
import { PromptConfig } from './WizardContainer';
import { apiFetch } from '../../../services/api';

interface Step7Props {
  config: PromptConfig;
  onSave: () => void;
  onPrev: () => void;
}

export const Step7_Preview: React.FC<Step7Props> = ({
  config,
  onSave,
  onPrev
}) => {
  const [systemPrompt, setSystemPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    generatePreview();
  }, []);

  const generatePreview = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch('/api/ai/prompts/preview', {
        method: 'POST',
        body: JSON.stringify(config)
      });

      const data = await response.json();
      if (data.success) {
        setSystemPrompt(data.system_prompt);
      } else {
        console.error('Preview failed:', data.error);
        setSystemPrompt('预览生成失败：' + (data.error || '未知错误'));
      }
    } catch (error) {
      console.error('Failed to generate preview:', error);
      setSystemPrompt('预览生成失败：网络连接错误');
    } finally {
      setIsLoading(false);
    }
  };

  // 获取预设问答显示内容
  const getPresetQADisplay = () => {
    if (!config.preset_qa || config.preset_qa.length === 0) {
      return '无内容';
    }
    return config.preset_qa.map((qa: any) => {
      const patterns = qa.question_patterns || (qa.question_pattern ? [qa.question_pattern] : []);
      return patterns.join('、');
    }).join('；');
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div>
        <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
          <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">7</span>
          预览保存
        </h2>
        <p className="text-slate-500 text-sm font-medium ml-11">最后确认一遍所有配置，您的超级员工即将上岗！</p>
      </div>

      {/* 配置摘要 */}
      <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

        <h3 className="font-bold text-slate-800 mb-4 text-sm flex items-center gap-2 relative z-10">
            <span className="text-lg">📋</span>
            配置概览
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <span className="text-xs text-slate-400 block mb-1">配置名称</span>
            <span className="text-sm font-bold text-slate-700">{config.name || '未命名'}</span>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <span className="text-xs text-slate-400 block mb-1">人设风格</span>
            <div className="flex gap-2">
                <span className="text-sm font-bold text-slate-700">
                    {config.tone_style === 'professional' && '专业正式 🎓'}
                    {config.tone_style === 'friendly' && '亲切热情 😊'}
                    {config.tone_style === 'casual' && '轻松口语 💬'}
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-sm font-medium text-slate-600">
                    {config.reply_length === 'short' && '简短'}
                    {config.reply_length === 'medium' && '适中'}
                    {config.reply_length === 'long' && '详细'}
                </span>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <span className="text-xs text-slate-400 block mb-1">知识库储备</span>
            <span className="text-sm font-bold text-slate-700">{config.knowledge_base.length} 条核心知识</span>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
             <span className="text-xs text-slate-400 block mb-1">安全合规</span>
             <div className="flex gap-2">
                <span className="text-xs bg-rose-100 text-rose-600 px-2 py-0.5 rounded-md font-bold">
                    {config.forbidden_words.length} 个禁忌词
                </span>
             </div>
          </div>
        </div>

        <div className="mt-4 bg-slate-50 p-3 rounded-xl border border-slate-100 relative z-10">
            <span className="text-xs text-slate-400 block mb-1">预设问答覆盖 (Keywords)</span>
            <p className="text-xs font-medium text-slate-600 leading-relaxed line-clamp-2">
                {getPresetQADisplay() === '无内容' ? '暂无' : getPresetQADisplay()}
            </p>
        </div>
      </div>

      {/* System Prompt 预览 */}
      <div className="bg-slate-900 rounded-[24px] p-6 shadow-xl shadow-slate-200 overflow-hidden relative group">
        <div className="flex justify-between items-center mb-3 relative z-10">
             <label className="text-sm font-bold text-white flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse"></span>
                System Prompt 实时预览
            </label>
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded border border-slate-700">只读</span>
        </div>

        {isLoading ? (
          <div className="h-48 flex flex-col items-center justify-center text-slate-400 gap-3">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-mono">正在编译指令...</p>
          </div>
        ) : (
          <div className="relative">
             <div className="absolute -left-6 -top-6 w-full h-full bg-gradient-to-b from-blue-500/10 to-transparent pointer-events-none"></div>
             <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono h-48 overflow-y-auto custom-scrollbar-dark leading-relaxed p-2 relative z-10">
              {systemPrompt || '// 等待生成...'}
            </pre>
          </div>
        )}
      </div>

      <div className="flex justify-between pt-4 border-t border-slate-100">
        <button
          onClick={onPrev}
          className="px-6 py-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all text-sm font-bold"
        >
          上一步
        </button>
        <button
          onClick={onSave}
          disabled={isLoading}
          className="px-8 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5 transition-all text-sm font-bold flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
        >
          {isLoading ? '生成中...' : '💾 保存并启用'}
        </button>
      </div>
    </div>
  );
};

