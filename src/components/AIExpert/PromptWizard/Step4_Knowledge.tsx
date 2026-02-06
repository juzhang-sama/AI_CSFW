import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';
import { KnowledgeBaseManager } from '../KnowledgeBaseManager';

interface Step4Props {
  config: PromptConfig;
  onUpdate: (updates: Partial<PromptConfig>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const Step4_Knowledge: React.FC<Step4Props> = ({
  config,
  onUpdate,
  onNext,
  onPrev
}) => {
  const [knowledgeBase, setKnowledgeBase] = useState(config.knowledge_base);
  const [currentTopic, setCurrentTopic] = useState('');
  const [currentPoints, setCurrentPoints] = useState('');

  const handleAddKnowledge = () => {
    if (!currentTopic.trim()) {
      alert('请输入主题');
      return;
    }

    const points = currentPoints
      .split('\n')
      .map(p => p.trim())
      .filter(p => p.length > 0);

    if (points.length === 0) {
      alert('请至少添加一个要点');
      return;
    }

    const newKnowledge = {
      topic: currentTopic.trim(),
      points: points
    };

    setKnowledgeBase([...knowledgeBase, newKnowledge]);
    setCurrentTopic('');
    setCurrentPoints('');
  };

  const handleRemoveKnowledge = (index: number) => {
    const updated = knowledgeBase.filter((_, i) => i !== index);
    setKnowledgeBase(updated);
  };

  const handleNext = () => {
    onUpdate({
      knowledge_base: knowledgeBase
    });
    onNext();
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div>
        <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
          <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">4</span>
          业务知识库
        </h2>
        <p className="text-slate-500 text-sm font-medium ml-11">将您的产品手册、服务流程教给 AI，让它对答如流。</p>
      </div>

      {/* 已添加的知识 */}
      {knowledgeBase.length > 0 && (
        <div className="space-y-3">
          <label className="block text-sm font-bold text-slate-700 flex items-center justify-between">
            <span>已添加的知识点 ({knowledgeBase.length})</span>
            <span className="text-xs font-normal text-slate-400">上下滑动查看更多</span>
          </label>
          <div className="max-h-64 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {knowledgeBase.map((kb, index) => (
              <div key={index} className="group border border-slate-100 rounded-2xl p-4 bg-white shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex justify-between items-start mb-2 pl-2">
                  <h4 className="font-bold text-slate-800 text-base">{kb.topic}</h4>
                  <button
                    onClick={() => handleRemoveKnowledge(index)}
                    className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition-colors"
                    title="删除此条知识"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
                <ul className="pl-6 space-y-1.5">
                  {kb.points.slice(0, 3).map((point, i) => (
                    <li key={i} className="text-sm text-slate-600 font-medium flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mt-1.5 flex-shrink-0 group-hover:bg-blue-400 transition-colors"></span>
                        {point}
                    </li>
                  ))}
                  {kb.points.length > 3 && (
                    <li className="text-xs font-bold text-blue-500 pl-3.5 pt-1">
                        + 还有 {kb.points.length - 3} 条详情...
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 添加新知识 */}
      <div className="bg-slate-50/80 rounded-[24px] p-6 border border-dashed border-slate-300 hover:border-blue-300 transition-colors">
        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                </svg>
            </span>
            添加新知识点
        </h3>
        <div className="space-y-4">
          <div>
            <input
              type="text"
              value={currentTopic}
              onChange={(e) => setCurrentTopic(e.target.value)}
              placeholder="主题 / 产品名称（例如：热玛吉五代）"
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal"
            />
          </div>
          <div>
            <textarea
              value={currentPoints}
              onChange={(e) => setCurrentPoints(e.target.value)}
              placeholder="核心要点（每行一个）：&#10;1. 紧致提升，改善面部松弛&#10;2. 无创无恢复期，即做即走&#10;3. 效果可持续1-2年"
              rows={3}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-slate-800 placeholder:text-slate-400 placeholder:font-normal resize-none"
            />
          </div>
          <button
            onClick={handleAddKnowledge}
            disabled={!currentTopic.trim() || !currentPoints.trim()}
            className={`w-full py-3 rounded-xl text-sm font-bold transition-all transform active:scale-[0.99] ${
                !currentTopic.trim() || !currentPoints.trim()
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-white border-2 border-blue-500 text-blue-600 hover:bg-blue-50 shadow-sm hover:shadow-md'
            }`}
          >
            确认添加至列表
          </button>
        </div>
      </div>

      {/* RAG 文档上传/管理 */}
      <div className="bg-white rounded-[24px] p-1 border border-slate-100 shadow-sm overflow-hidden">
        <div className="bg-slate-50/50 p-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-700 text-sm flex items-center gap-2">
                <span className="text-lg">📂</span>
                专家专属文档库 (RAG)
            </h3>
        </div>
        <div className="p-4">
            {config.id ? (
            <KnowledgeBaseManager boundPromptId={config.id} />
            ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400 gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center">
                    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                    </svg>
                </div>
                <p className="text-sm font-medium max-w-xs">
                    请先保存此 AI 专家配置（完成所有步骤），再回来上传专属知识文档 (PDF/Word)。
                </p>
            </div>
            )}
        </div>
      </div>

      <div className="flex justify-between pt-4 border-t border-slate-100">
        <button onClick={onPrev} className="px-6 py-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all text-sm font-bold">上一步</button>
        <button
          onClick={handleNext}
          className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all text-sm font-bold flex items-center gap-2"
        >
          下一步
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </div>
  );
};

