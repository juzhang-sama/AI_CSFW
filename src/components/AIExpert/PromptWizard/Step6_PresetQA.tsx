import React, { useState, useRef } from 'react';
import { Plus, X, MessageCircle, FileSpreadsheet, Pencil, Check } from 'lucide-react';
import * as XLSX from 'xlsx';

interface PresetQA {
  question_patterns: string[];  // 改为数组，支持多个关键词
  answer: string;
  match_type: 'contains' | 'exact' | 'startswith';
  priority: number;
}

interface Step6Props {
  config: any;
  onUpdate: (updates: any) => void;
  onNext: () => void;
  onPrev: () => void;
}

export const Step6_PresetQA: React.FC<Step6Props> = ({
  config,
  onUpdate,
  onNext,
  onPrev
}) => {
  // 兼容旧数据格式
  const initQaList = (config.preset_qa || []).map((qa: any) => ({
    ...qa,
    question_patterns: qa.question_patterns || (qa.question_pattern ? [qa.question_pattern] : [])
  }));

  const [qaList, setQaList] = useState<PresetQA[]>(initQaList);
  const [newKeywords, setNewKeywords] = useState<string[]>([]);
  const [currentKeyword, setCurrentKeyword] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [matchType, setMatchType] = useState<'contains' | 'exact' | 'startswith'>('contains');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 编辑状态
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingQA, setEditingQA] = useState<PresetQA | null>(null);
  const [editingKeyword, setEditingKeyword] = useState('');

  // 批量导入Excel处理
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportError(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json<{ [key: string]: string }>(worksheet, { header: 1 });

      // 跳过表头（如果有的话），解析数据
      const newQAs: PresetQA[] = [];
      let startRow = 0;

      // 检测是否有表头
      if (jsonData.length > 0) {
        const firstRow = jsonData[0] as unknown as any[];
        if (firstRow && (
          (typeof firstRow[0] === 'string' && firstRow[0].includes('问题')) ||
          (typeof firstRow[1] === 'string' && firstRow[1].includes('答案'))
        )) {
          startRow = 1; // 跳过表头
        }
      }

      for (let i = startRow; i < jsonData.length; i++) {
        const row = jsonData[i] as unknown as any[];
        if (!row || row.length < 2) continue;

        const question = String(row[0] || '').trim();
        const answer = String(row[1] || '').trim();

        if (!question || !answer) continue;

        // 检查是否已存在相同答案的问答，如果有则合并问题
        const existingQA = newQAs.find(qa => qa.answer === answer);
        if (existingQA) {
          if (!existingQA.question_patterns.includes(question)) {
            existingQA.question_patterns.push(question);
          }
        } else {
          newQAs.push({
            question_patterns: [question],
            answer: answer,
            match_type: 'contains',
            priority: qaList.length + newQAs.length
          });
        }
      }

      if (newQAs.length === 0) {
        setImportError('未找到有效的问答数据，请确保Excel包含两列：问题、答案');
      } else {
        const updated = [...qaList, ...newQAs];
        setQaList(updated);
        onUpdate({ preset_qa: updated });
        alert(`成功导入 ${newQAs.length} 条预设问答！`);
      }
    } catch (error) {
      console.error('Excel解析失败:', error);
      setImportError('Excel文件解析失败，请检查文件格式');
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddKeyword = () => {
    if (!currentKeyword.trim()) return;
    if (!newKeywords.includes(currentKeyword.trim())) {
      setNewKeywords([...newKeywords, currentKeyword.trim()]);
    }
    setCurrentKeyword('');
  };

  const handleRemoveKeyword = (keyword: string) => {
    setNewKeywords(newKeywords.filter(k => k !== keyword));
  };

  const handleAddQA = () => {
    if (newKeywords.length === 0 || !newAnswer.trim()) return;

    const qa: PresetQA = {
      question_patterns: newKeywords,
      answer: newAnswer.trim(),
      match_type: matchType,
      priority: qaList.length
    };

    const updated = [...qaList, qa];
    setQaList(updated);
    onUpdate({ preset_qa: updated });
    setNewKeywords([]);
    setNewAnswer('');
  };

  const handleRemoveQA = (index: number) => {
    const updated = qaList.filter((_, i) => i !== index);
    setQaList(updated);
    onUpdate({ preset_qa: updated });
    if (editingIndex === index) {
      setEditingIndex(null);
      setEditingQA(null);
    }
  };

  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditingQA({ ...qaList[index], question_patterns: [...qaList[index].question_patterns] });
    setEditingKeyword('');
  };

  const handleSaveEdit = () => {
    if (editingIndex === null || !editingQA) return;
    if (editingQA.question_patterns.length === 0 || !editingQA.answer.trim()) return;

    const updated = [...qaList];
    updated[editingIndex] = editingQA;
    setQaList(updated);
    onUpdate({ preset_qa: updated });
    setEditingIndex(null);
    setEditingQA(null);
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditingQA(null);
    setEditingKeyword('');
  };

  const handleEditAddKeyword = () => {
    if (!editingQA || !editingKeyword.trim()) return;
    if (!editingQA.question_patterns.includes(editingKeyword.trim())) {
      setEditingQA({
        ...editingQA,
        question_patterns: [...editingQA.question_patterns, editingKeyword.trim()]
      });
    }
    setEditingKeyword('');
  };

  const handleEditRemoveKeyword = (keyword: string) => {
    if (!editingQA) return;
    setEditingQA({
      ...editingQA,
      question_patterns: editingQA.question_patterns.filter(k => k !== keyword)
    });
  };

  const handleNext = () => {
    onUpdate({ preset_qa: qaList });
    onNext();
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 mb-2 flex items-center gap-3">
            <span className="bg-blue-600 text-white w-8 h-8 rounded-xl flex items-center justify-center text-sm shadow-lg shadow-blue-500/30">6</span>
            预设问答
          </h2>
          <p className="text-slate-500 text-sm font-medium ml-11">
            为高频问题设置标准答案，实现 0 延迟秒回（且不消耗 AI 算力）。
          </p>
        </div>
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept=".xlsx,.xls"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm flex items-center gap-2"
          >
            {importing ? (
              <>
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>处理中...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4" />
                <span>批量导入 Excel</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 导入提示/错误 */}
      {importError && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 text-sm text-rose-600 flex items-center gap-2 animate-shake">
            <X className="w-4 h-4" />
            {importError}
        </div>
      )}

      {/* 添加问答 */}
      <div className="bg-gradient-to-br from-white to-slate-50 rounded-[24px] p-6 border border-slate-200 shadow-sm space-y-5">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center justify-between">
            <span>匹配关键词（支持多个）</span>
            <span className="text-xs font-normal text-slate-400">输入后按回车添加</span>
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
                <input
                type="text"
                value={currentKeyword}
                onChange={(e) => setCurrentKeyword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddKeyword()}
                placeholder="例如：地址、哪里、位置"
                className="w-full pl-4 pr-12 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm font-medium"
                />
                <button
                    onClick={handleAddKeyword}
                    disabled={!currentKeyword.trim()}
                    className="absolute right-1.5 top-1.5 p-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-blue-500 hover:text-white transition-colors disabled:opacity-50"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>
          </div>

          {newKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-2 mt-3 animate-in fade-in slide-in-from-top-2">
              {newKeywords.map((keyword, idx) => (
                <span key={idx} className="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg border border-blue-100">
                  {keyword}
                  <button onClick={() => handleRemoveKeyword(keyword)} className="ml-1.5 hover:text-blue-900 bg-blue-100 rounded-full w-4 h-4 flex items-center justify-center">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
             <div className="mt-2 text-xs text-slate-400 flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                至少添加一个关键词
             </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            预设标准回复
          </label>
          <textarea
            value={newAnswer}
            onChange={(e) => setNewAnswer(e.target.value)}
            placeholder="例如：我们的门店地址是上海市徐汇区..."
            rows={3}
            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm font-medium resize-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <div className="relative flex-1">
            <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as any)}
                className="w-full appearance-none pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm font-bold text-slate-700 cursor-pointer hover:bg-slate-50"
            >
                <option value="contains">包含匹配 (推荐)</option>
                <option value="startswith">开头匹配</option>
                <option value="exact">精确匹配</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </div>
          </div>

          <button
            onClick={handleAddQA}
            disabled={newKeywords.length === 0 || !newAnswer.trim()}
            className="px-6 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all flex items-center gap-2 transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            添加至列表
          </button>
        </div>
      </div>

      {/* 问答列表 */}
      {qaList.length > 0 ? (
        <div className="space-y-3">
          <label className="block text-sm font-bold text-slate-700 flex items-center justify-between">
            <span>已设置的规则 ({qaList.length})</span>
            <span className="text-xs font-normal text-slate-400">优先级：从上到下</span>
          </label>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {qaList.map((qa, index) => (
              <div
                key={index}
                className={`group p-4 bg-white border rounded-2xl shadow-sm transition-all duration-300 relative overflow-hidden ${editingIndex === index ? 'border-blue-300 ring-2 ring-blue-100' : 'border-slate-100 hover:shadow-md'}`}
              >
                <div className={`absolute top-0 left-0 w-1 h-full transition-opacity ${editingIndex === index ? 'bg-blue-500 opacity-100' : 'bg-emerald-500 opacity-0 group-hover:opacity-100'}`} />

                {editingIndex === index && editingQA ? (
                  /* ========== 编辑模式 ========== */
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-500 mb-1.5 block">匹配关键词</label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {editingQA.question_patterns.map((pattern, idx) => (
                          <span key={idx} className="inline-flex items-center px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg border border-blue-100">
                            {pattern}
                            <button onClick={() => handleEditRemoveKeyword(pattern)} className="ml-1.5 hover:text-blue-900 bg-blue-100 rounded-full w-4 h-4 flex items-center justify-center">
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editingKeyword}
                          onChange={(e) => setEditingKeyword(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleEditAddKeyword()}
                          placeholder="添加关键词后按回车"
                          className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
                        />
                        <button onClick={handleEditAddKeyword} disabled={!editingKeyword.trim()} className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-blue-500 hover:text-white transition-colors disabled:opacity-50 text-xs font-bold">
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 mb-1.5 block">标准回复</label>
                      <textarea
                        value={editingQA.answer}
                        onChange={(e) => setEditingQA({ ...editingQA, answer: e.target.value })}
                        rows={3}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all resize-none"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <select
                        value={editingQA.match_type}
                        onChange={(e) => setEditingQA({ ...editingQA, match_type: e.target.value as any })}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 cursor-pointer"
                      >
                        <option value="contains">包含匹配</option>
                        <option value="startswith">开头匹配</option>
                        <option value="exact">精确匹配</option>
                      </select>
                      <div className="flex gap-2">
                        <button onClick={handleCancelEdit} className="px-4 py-1.5 text-slate-500 hover:bg-slate-100 rounded-lg text-xs font-bold transition-all">
                          取消
                        </button>
                        <button
                          onClick={handleSaveEdit}
                          disabled={editingQA.question_patterns.length === 0 || !editingQA.answer.trim()}
                          className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          保存
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ========== 只读模式 ========== */
                  <>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 text-xs font-bold shadow-sm">Q</span>
                        {qa.question_patterns.map((pattern, idx) => (
                          <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-lg border border-slate-200">
                            {pattern}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-wider rounded border border-slate-100">
                          {qa.match_type === 'contains' && '包含'}
                          {qa.match_type === 'startswith' && '开头'}
                          {qa.match_type === 'exact' && '精确'}
                        </span>
                        <button
                          onClick={() => handleStartEdit(index)}
                          className="p-1.5 text-slate-300 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                          title="编辑"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleRemoveQA(index)}
                          className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          title="删除"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-3 pl-8">
                      <span className="text-xs font-bold text-blue-500 mt-0.5">A:</span>
                      <p className="text-sm text-slate-600 font-medium whitespace-pre-wrap leading-relaxed">{qa.answer}</p>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-[24px] border border-dashed border-slate-200">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <MessageCircle className="w-8 h-8 text-slate-300" />
          </div>
          <p className="text-slate-500 text-sm font-bold">列表为空</p>
          <p className="text-xs text-slate-400 mt-1">添加第一条预设问答，提升响应效率</p>
        </div>
      )}

      {/* 导航按钮 */}
      <div className="flex justify-between pt-4 border-t border-slate-100">
        <button
          onClick={onPrev}
          className="px-6 py-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all text-sm font-bold"
        >
          上一步
        </button>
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

