import React, { useState } from 'react';
import { PromptConfig } from './WizardContainer';

interface Step5Props {
  config: PromptConfig;
  onUpdate: (updates: Partial<PromptConfig>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const Step5_Forbidden: React.FC<Step5Props> = ({
  config,
  onUpdate,
  onNext,
  onPrev
}) => {
  const [forbiddenWords, setForbiddenWords] = useState(config.forbidden_words);
  const [inputValue, setInputValue] = useState('');

  const commonForbidden = [
    '保证', '一定', '绝对', '永久', '治疗', '治愈',
    '最好', '第一', '独家', '秘方', '神效'
  ];

  const handleAddWord = () => {
    const word = inputValue.trim();
    if (word && !forbiddenWords.includes(word)) {
      setForbiddenWords([...forbiddenWords, word]);
      setInputValue('');
    }
  };

  const handleRemoveWord = (word: string) => {
    setForbiddenWords(forbiddenWords.filter(w => w !== word));
  };

  const handleAddCommon = (word: string) => {
    if (!forbiddenWords.includes(word)) {
      setForbiddenWords([...forbiddenWords, word]);
    }
  };

  const handleNext = () => {
    onUpdate({
      forbidden_words: forbiddenWords
    });
    onNext();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddWord();
    }
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div>
        <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
          <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">5</span>
          安全边界
        </h2>
        <p className="text-slate-500 text-sm font-medium ml-11">设置对话“红线”，严禁 AI 触碰敏感话题或违规承诺。</p>
      </div>

      <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm space-y-6">
        {/* 常用禁忌词 */}
        <div>
            <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                高频禁忌词库（点击快速添加）
            </label>
            <div className="flex flex-wrap gap-2">
                {commonForbidden.map((word) => (
                <button
                    key={word}
                    onClick={() => handleAddCommon(word)}
                    disabled={forbiddenWords.includes(word)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all transform active:scale-95 ${
                    forbiddenWords.includes(word)
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                        : 'bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 hover:border-rose-200 shadow-sm'
                    }`}
                >
                    + {word}
                </button>
                ))}
            </div>
        </div>

        {/* 自定义添加 */}
        <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                自定义禁忌词
            </label>
            <div className="flex gap-2 relative">
                <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="输入违规词汇（如：包治百病），按回车添加"
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 transition-all font-medium text-slate-800 placeholder:text-slate-400"
                />
                <button
                    onClick={handleAddWord}
                    disabled={!inputValue.trim()}
                    className={`px-6 rounded-xl text-sm font-bold text-white transition-all shadow-lg ${
                        !inputValue.trim()
                        ? 'bg-slate-300 cursor-not-allowed shadow-none'
                        : 'bg-rose-500 hover:bg-rose-600 hover:shadow-rose-500/30'
                    }`}
                >
                    添加
                </button>
            </div>
        </div>

        {/* 已添加的禁忌词 */}
        {forbiddenWords.length > 0 && (
            <div className="animate-in fade-in zoom-in duration-300">
                <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center justify-between">
                    <span>已生效的禁忌词 ({forbiddenWords.length})</span>
                    <span className="text-xs font-normal text-slate-400">AI 将严格过滤以下词汇</span>
                </label>
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 max-h-40 overflow-y-auto custom-scrollbar">
                <div className="flex flex-wrap gap-2">
                    {forbiddenWords.map((word) => (
                    <div key={word} className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 rounded-lg border border-slate-200 shadow-sm group hover:border-rose-200 transition-colors">
                        <span className="text-xs font-bold">{word}</span>
                        <button
                            onClick={() => handleRemoveWord(word)}
                            className="text-slate-400 hover:text-rose-500 w-4 h-4 flex items-center justify-center rounded-full hover:bg-rose-50 transition-colors"
                        >
                            ×
                        </button>
                    </div>
                    ))}
                </div>
                </div>
            </div>
        )}
      </div>

      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-2xl p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100/50 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
        <h3 className="font-bold text-amber-900 mb-3 text-sm flex items-center gap-2 relative z-10">
            <span className="text-lg">⚠️</span>
            合规小贴士
        </h3>
        <ul className="text-xs text-amber-800/80 space-y-2 relative z-10 font-medium ml-1">
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5"></span>
            对于医疗、金融等强监管行业，务必添加“绝对化用语”（如：第一、最强、神效）
          </li>
          <li className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5"></span>
            禁忌词不仅会阻止 AI 说出该词，还会引导 AI 规避相关话题
          </li>
        </ul>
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

