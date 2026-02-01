import { useState, useEffect, useRef } from 'react';
import { Upload, Play, Pause, Square, RefreshCw, Users, CheckCircle, XCircle, Clock, AlertCircle, Edit3, Plus, ChevronRight, Download } from 'lucide-react';
import { apiFetch } from '../services/api';

interface Progress {
  batch_id: string;
  total: number;
  completed: number;
  processing: number;
  pending: number;
  current_index: number;
  current_wechat_id: string | null;
  success: number;
  failed: number;
  already_friend: number;
  cancelled: number;
  is_running: boolean;
  is_paused: boolean;
  progress_percent: number;
  estimated_seconds: number;
  countdown_seconds: number;  // 当前等待倒计时
}

interface BatchHistory {
  batch_id: string;
  remark_prefix: string;
  created_at: string;
  total: number;
  success: number;
  failed: number;
  already_friend: number;
  cancelled: number;
}

const FriendAddPage = () => {
  // 输入模式：'file' 或 'manual'
  const [inputMode, setInputMode] = useState<'file' | 'manual'>('manual');

  // 文件上传状态
  const [file, setFile] = useState<File | null>(null);
  const [remarkPrefix, setRemarkPrefix] = useState('客户');
  const [intervalMin, setIntervalMin] = useState(50);
  const [intervalMax, setIntervalMax] = useState(300);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 手动输入状态
  const [manualInput, setManualInput] = useState('');

  // 任务状态
  const [batchId, setBatchId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [history, setHistory] = useState<BatchHistory[]>([]);

  // UI 状态
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 获取进度
  const fetchProgress = async () => {
    try {
      const res = await apiFetch('/api/friend/progress');
      const data = await res.json();
      console.log('[FriendAddPage] fetchProgress response:', data);
      // 检查是否有有效的进度数据（有 batch_id 和 total 字段就认为是有效数据）
      if (data.success || (data.batch_id && data.total !== undefined)) {
        console.log('[FriendAddPage] Setting progress:', data);
        setProgress(data);
        if (!data.is_running && data.completed === data.total && data.total > 0) {
          loadHistory();
        }
      } else if (data.error) {
        console.log('[FriendAddPage] Progress error:', data.error);
      }
    } catch (e) {
      console.error('Failed to fetch progress:', e);
    }
  };

  // 轮询进度 - 只要有 batchId 就开始轮询
  useEffect(() => {
    if (!batchId) return;

    // 立即获取一次进度
    fetchProgress();

    // 每 2 秒轮询一次
    const interval = setInterval(fetchProgress, 2000);

    return () => clearInterval(interval);
  }, [batchId]);

  // 加载历史记录
  const loadHistory = async () => {
    try {
      const res = await apiFetch('/api/friend/history');
      const data = await res.json();
      if (data.success) {
        setHistory(data.batches || []);
      }
    } catch (e) {
      console.error('Failed to load history:', e);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // 提交任务（文件上传或手动输入）
  const handleSubmit = async () => {
    setUploading(true);
    setMessage(null);

    try {
      if (inputMode === 'file') {
        // 文件上传模式
        if (!file) {
          setMessage({ type: 'error', text: '请先选择 Excel 文件' });
          setUploading(false);
          return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('remark_prefix', remarkPrefix);

        const res = await fetch('http://localhost:5000/api/friend/upload', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();

        if (data.success) {
          setBatchId(data.batch_id);
          setMessage({ type: 'success', text: `成功导入 ${data.total} 个微信号` });
          setFile(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        } else {
          setMessage({ type: 'error', text: data.error || '上传失败' });
        }
      } else {
        // 手动输入模式
        const wechatIds = manualInput
          .split(/[\n,，\s]+/)
          .map(id => id.trim())
          .filter(id => id.length > 0);

        if (wechatIds.length === 0) {
          setMessage({ type: 'error', text: '请输入至少一个微信号' });
          setUploading(false);
          return;
        }

        const res = await apiFetch('/api/friend/manual', {
          method: 'POST',
          body: JSON.stringify({
            wechat_ids: wechatIds,
            remark_prefix: remarkPrefix,
          }),
        });

        const data = await res.json();

        if (data.success) {
          setBatchId(data.batch_id);
          setMessage({ type: 'success', text: `成功添加 ${data.total} 个微信号` });
          setManualInput('');
        } else {
          setMessage({ type: 'error', text: data.error || '添加失败' });
        }
      }
    } catch (e) {
      setMessage({ type: 'error', text: '网络错误，请检查后端服务' });
    } finally {
      setUploading(false);
    }
  };

  // 开始任务
  const handleStart = async () => {
    if (!batchId) return;

    try {
      const res = await apiFetch('/api/friend/start', {
        method: 'POST',
        body: JSON.stringify({
          batch_id: batchId,
          interval_min: intervalMin,
          interval_max: intervalMax,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setMessage({ type: 'success', text: '任务已开始' });
        // 立即获取一次进度
        const progressRes = await apiFetch('/api/friend/progress');
        const progressData = await progressRes.json();
        if (progressData.success) setProgress(progressData);
      } else {
        setMessage({ type: 'error', text: data.error || '启动失败' });
      }
    } catch (e) {
      setMessage({ type: 'error', text: '网络错误' });
    }
  };

  // 暂停/继续/取消
  const handleControl = async (action: 'pause' | 'resume' | 'cancel') => {
    try {
      const res = await apiFetch(`/api/friend/${action}`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        if (action === 'cancel') {
          // 取消后清空状态，重新加载历史
          setBatchId(null);
          setProgress(null);
          setMessage({ type: 'success', text: '任务已取消' });
          loadHistory();
        } else {
          const progressRes = await apiFetch('/api/friend/progress');
          const progressData = await progressRes.json();
          if (progressData.success) setProgress(progressData);
        }
      }
    } catch (e) {
      console.error(`Failed to ${action}:`, e);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
             <div className="p-2.5 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-500/30">
                <Users className="w-8 h-8 text-white" />
             </div>
             批量好友添加
          </h1>
          <p className="text-slate-500 mt-2 ml-16 font-medium">
             基于企业微信协议的自动化好友申请工具
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-100 text-amber-700 rounded-xl shadow-sm">
          <AlertCircle size={18} className="animate-pulse" />
          <span className="text-sm font-bold">安全建议：单日单号申请 &lt; 20 人</span>
        </div>
      </div>

      {/* 消息提示 */}
      {message && (
        <div className={`p-4 rounded-2xl border flex items-center gap-3 shadow-sm animate-in zoom-in-95 duration-300 ${
          message.type === 'success'
            ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
            : 'bg-rose-50 border-rose-100 text-rose-800'
        }`}>
          <div className={`p-1 rounded-full ${message.type === 'success' ? 'bg-emerald-100' : 'bg-rose-100'}`}>
             {message.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
          </div>
          <span className="font-bold text-sm">{message.text}</span>
        </div>
      )}

      {/* 输入区域 Card */}
      <div className="bg-white/80 backdrop-blur-xl rounded-[24px] border border-white shadow-xl shadow-slate-200/50 p-8 relative overflow-hidden group">
         <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-50 pointer-events-none transition-opacity duration-500 group-hover:opacity-80"></div>

        {/* 模式切换 Tabs */}
        <div className="flex justify-center mb-8 relative z-10">
           <div className="bg-slate-100/80 p-1.5 rounded-xl inline-flex shadow-inner">
              <button
                onClick={() => setInputMode('manual')}
                className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                  inputMode === 'manual'
                    ? 'bg-white text-indigo-600 shadow-md shadow-slate-200'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Edit3 size={16} />
                手动输入
              </button>
              <button
                onClick={() => setInputMode('file')}
                className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                  inputMode === 'file'
                    ? 'bg-white text-indigo-600 shadow-md shadow-slate-200'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Upload size={16} />
                Excel 导入
              </button>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 relative z-10">
          {/* 左侧：输入源 */}
          <div className="space-y-4">
             {inputMode === 'manual' && (
                <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                   <label className="block text-sm font-bold text-slate-700 mb-2.5">
                      目标微信号列表
                      <span className="ml-2 text-xs font-normal text-slate-400">一行一个，支持 user_id 或 wxid</span>
                   </label>
                   <textarea
                     value={manualInput}
                     onChange={(e) => setManualInput(e.target.value)}
                     placeholder="wxid_example1&#10;wxid_example2&#10;user_123456"
                     rows={8}
                     className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-600 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all resize-none shadow-sm"
                   />
                </div>
             )}

             {inputMode === 'file' && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center justify-between mb-2.5">
                        <label className="block text-sm font-bold text-slate-700">
                            上传数据文件
                            <span className="ml-2 text-xs font-normal text-slate-400">支持 .xlsx / .xls</span>
                        </label>
                        <a
                            href="/templates/friend_add_template.xlsx"
                            download="微信号导入模板.xlsx"
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Download size={14} />
                            下载模板
                        </a>
                    </div>
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center transition-all hover:border-indigo-300 hover:bg-indigo-50/30 group/upload cursor-pointer relative"
                         onClick={() => fileInputRef.current?.click()}
                    >
                         <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                         <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4 group-hover/upload:scale-110 transition-transform duration-300">
                            <Upload className="w-8 h-8 text-indigo-500" />
                         </div>
                         <p className="text-sm font-bold text-slate-700">
                            {file ? file.name : '点击选择文件'}
                         </p>
                         <p className="text-xs text-slate-400 mt-1">
                            {file ? `${(file.size / 1024).toFixed(1)} KB` : '或将文件拖拽至此'}
                         </p>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 ml-1">
                        💡 提示：Excel 第一行为表头（微信号），从第二行开始填写数据
                    </p>
                </div>
             )}
          </div>

          {/* 右侧：参数配置 */}
          <div className="space-y-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
              <h3 className="text-sm font-black text-slate-400 uppercase tracking-wider mb-4">执行参数</h3>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">备注前缀</label>
                <div className="relative">
                   <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <Edit3 size={16} />
                   </div>
                   <input
                      type="text"
                      value={remarkPrefix}
                      onChange={(e) => setRemarkPrefix(e.target.value)}
                      placeholder="例如：客户"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                   />
                </div>
                <p className="text-xs text-slate-400 mt-1.5 ml-1">最终备注格式：<span className="font-mono bg-slate-100 px-1 rounded text-slate-600">{remarkPrefix}-昵称</span></p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">最小间隔 (s)</label>
                    <input
                      type="number"
                      value={intervalMin}
                      onChange={(e) => setIntervalMin(Number(e.target.value))}
                      min={10}
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">最大间隔 (s)</label>
                    <input
                      type="number"
                      value={intervalMax}
                      onChange={(e) => setIntervalMax(Number(e.target.value))}
                      min={intervalMin + 10}
                      className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none text-center"
                    />
                  </div>
              </div>

              <div className="pt-2">
                 <button
                    onClick={handleSubmit}
                    disabled={uploading || (inputMode === 'file' ? !file : !manualInput.trim())}
                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 group/btn"
                  >
                    {uploading ? (
                      <RefreshCw size={18} className="animate-spin" />
                    ) : (
                      <Play size={18} className="fill-current" />
                    )}
                    <span>{uploading ? '任务创建中...' : '生成批量任务'}</span>
                    {!uploading && <ChevronRight size={16} className="group-hover/btn:translate-x-1 transition-transform opacity-70" />}
                  </button>
              </div>
          </div>
        </div>
      </div>

      {/* 任务控制 & 进度 */}
      {batchId && (
        <div className="bg-white/80 backdrop-blur-xl rounded-[24px] border border-white shadow-xl shadow-slate-200/50 p-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
          <div className="flex items-center justify-between mb-6">
             <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                   <RefreshCw size={24} className={progress?.is_running && !progress?.is_paused ? "animate-spin" : ""} />
                </div>
                任务执行监控
             </h2>

             {/* Status Badge */}
             {progress && (
                <div className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${
                    progress.is_running
                        ? progress.is_paused ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700 animate-pulse'
                        : 'bg-slate-100 text-slate-500'
                }`}>
                    {progress.is_running
                        ? progress.is_paused ? '已暂停' : '运行中'
                        : '已完成'
                    }
                </div>
             )}
          </div>

          {/* 控制按钮 - 根据状态显示 */}
          <div className="flex flex-wrap gap-3 mb-8">
            {/* 任务已完成 - 显示完成状态和新建任务按钮 */}
            {progress && !progress.is_running && progress.completed === progress.total && progress.total > 0 ? (
              <button
                onClick={() => {
                  setBatchId(null);
                  setProgress(null);
                  setFile(null);
                  setManualInput('');
                }}
                className="px-5 py-2.5 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-all hover:-translate-y-0.5 shadow-lg shadow-slate-800/20 flex items-center gap-2"
              >
                <Plus size={18} />
                <span>新建任务</span>
              </button>
            ) : (
              <>
                {/* 开始按钮 - 仅在未运行且未完成时显示 */}
                {(!progress || !progress.is_running) && (
                  <button
                    onClick={handleStart}
                    className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-all hover:-translate-y-0.5 shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                  >
                    <Play size={18} className="fill-current" />
                    <span>开始执行</span>
                  </button>
                )}

                {/* 继续按钮（暂停状态） */}
                {progress?.is_running && progress?.is_paused && (
                  <button
                    onClick={() => handleControl('resume')}
                    className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-all hover:-translate-y-0.5 shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                  >
                    <Play size={18} className="fill-current" />
                    <span>继续任务</span>
                  </button>
                )}

                {/* 暂停按钮（运行中且未暂停） */}
                {progress?.is_running && !progress?.is_paused && (
                  <button
                    onClick={() => handleControl('pause')}
                    className="px-5 py-2.5 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-all hover:-translate-y-0.5 shadow-lg shadow-amber-500/20 flex items-center gap-2"
                  >
                    <Pause size={18} className="fill-current" />
                    <span>暂停</span>
                  </button>
                )}

                {/* 取消按钮（运行中始终显示） */}
                {progress?.is_running && (
                  <button
                    onClick={() => handleControl('cancel')}
                    className="px-5 py-2.5 bg-white border border-slate-200 text-rose-600 rounded-xl font-bold hover:bg-rose-50 hover:border-rose-200 transition-all flex items-center gap-2"
                  >
                    <Square size={18} className="fill-current" />
                    <span>终止任务</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* 进度展示区域 */}
          {progress && (
            <div className="space-y-6">
              {/* 当前任务信息 - 运行中 */}
              {progress.is_running && !progress.is_paused && (
                <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-100 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 opacity-50"></div>
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center text-indigo-900 font-bold text-lg mb-1">
                          <span className="mr-2">正在处理</span>
                          <span className="font-mono bg-white px-2 py-0.5 rounded border border-indigo-100 text-indigo-600">
                             {progress.current_wechat_id || '等待中...'}
                          </span>
                        </div>
                        <p className="text-sm text-indigo-600/80 font-medium">
                           当前进度: 第 {progress.current_index} / {progress.total} 个
                        </p>
                    </div>

                    <div className="flex flex-col items-end">
                       <div className="text-xs font-bold text-indigo-400 tracking-wider mb-1">预计剩余时间</div>
                       <div className="text-xl font-mono font-bold text-indigo-700">
                          {Math.floor(progress.estimated_seconds / 60)}<span className="text-sm mx-0.5">分</span>
                          {progress.estimated_seconds % 60}<span className="text-sm mx-0.5">秒</span>
                       </div>
                    </div>
                  </div>

                  {progress.countdown_seconds > 0 && (
                     <div className="mt-4 flex items-center gap-3 bg-white/60 rounded-xl p-3 border border-indigo-100">
                        <Clock size={16} className="text-indigo-500 animate-pulse" />
                        <span className="text-sm font-bold text-indigo-700">安全冷却倒计时:</span>
                        <span className="text-lg font-mono font-black text-indigo-600">{progress.countdown_seconds}s</span>
                     </div>
                  )}
                </div>
              )}

              {/* 暂停状态提示 */}
              {progress.is_paused && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center gap-4">
                   <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <Pause size={20} className="text-amber-600 fill-current" />
                   </div>
                   <div>
                      <h4 className="text-amber-800 font-bold">任务已暂停</h4>
                      <p className="text-sm text-amber-600">已完成 {progress.completed} 个，剩余 {progress.pending} 个待处理</p>
                   </div>
                </div>
              )}

              {/* 可视化进度条 */}
              <div className="space-y-3 p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
                <div className="flex justify-between text-sm font-bold text-slate-600">
                  <span>总体进度</span>
                  <span className="text-indigo-600">{progress.progress_percent}%</span>
                </div>
                <div className="w-full bg-slate-200/80 rounded-full h-3 overflow-hidden shadow-inner">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out relative overflow-hidden ${
                      progress.is_paused ? 'bg-amber-500' :
                      progress.completed === progress.total ? 'bg-emerald-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${Math.max(progress.progress_percent, 2)}%` }}
                  >
                     <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite] skew-x-12 translate-x-[-150%]"></div>
                  </div>
                </div>
                <div className="flex justify-between text-xs font-medium text-slate-400">
                   <span>0</span>
                   <span>{progress.total}</span>
                </div>
              </div>

              {/* 统计数据 Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100/50 flex flex-col items-center justify-center gap-1 group hover:bg-emerald-50 transition-colors">
                  <div className="text-3xl font-black text-emerald-600 group-hover:scale-110 transition-transform">{progress.success}</div>
                  <div className="text-xs font-bold text-emerald-600/70 uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle size={12} /> 成功
                  </div>
                </div>

                <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100/50 flex flex-col items-center justify-center gap-1 group hover:bg-rose-50 transition-colors">
                  <div className="text-3xl font-black text-rose-600 group-hover:scale-110 transition-transform">{progress.failed}</div>
                  <div className="text-xs font-bold text-rose-600/70 uppercase tracking-wider flex items-center gap-1">
                      <XCircle size={12} /> 失败
                  </div>
                </div>

                <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100/50 flex flex-col items-center justify-center gap-1 group hover:bg-amber-50 transition-colors">
                  <div className="text-3xl font-black text-amber-600 group-hover:scale-110 transition-transform">{progress.already_friend}</div>
                  <div className="text-xs font-bold text-amber-600/70 uppercase tracking-wider">已是好友</div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/50 flex flex-col items-center justify-center gap-1">
                  <div className="text-3xl font-black text-slate-400">{progress.pending}</div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">待处理</div>
                </div>
              </div>

              {/* 任务完成提示 */}
              {!progress.is_running && progress.completed === progress.total && progress.total > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex flex-col items-center text-center animate-in zoom-in-95">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-emerald-200">
                     <CheckCircle size={32} className="text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-black text-emerald-800 mb-2">任务全部完成</h3>
                  <p className="text-emerald-600 font-medium">
                    共处理 {progress.total} 个数据，成功发送申请 {progress.success} 个
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 历史记录 */}
      {history.length > 0 && (
        <div className="bg-white/60 backdrop-blur-md rounded-[24px] border border-white/50 p-8 shadow-sm">
          <h2 className="text-lg font-black text-slate-700 mb-6 flex items-center gap-2">
            <Clock size={20} className="text-slate-400" />
            最近执行记录
          </h2>

          <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-4 font-bold text-slate-500 uppercase text-xs tracking-wider">批次ID</th>
                  <th className="text-left py-3 px-4 font-bold text-slate-500 uppercase text-xs tracking-wider">备注前缀</th>
                  <th className="text-left py-3 px-4 font-bold text-slate-500 uppercase text-xs tracking-wider">创建时间</th>
                  <th className="text-center py-3 px-4 font-bold text-slate-500 uppercase text-xs tracking-wider">总计</th>
                  <th className="text-center py-3 px-4 font-bold text-emerald-600 uppercase text-xs tracking-wider">成功</th>
                  <th className="text-center py-3 px-4 font-bold text-rose-600 uppercase text-xs tracking-wider">失败</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((batch) => (
                  <tr key={batch.batch_id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 group-hover:text-indigo-600 font-medium transition-colors">
                        {batch.batch_id.substring(0, 8)}...
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                        <span className="px-2 py-1 bg-slate-100 rounded text-xs">{batch.remark_prefix}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-xs">{new Date(batch.created_at).toLocaleString()}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-600">{batch.total}</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-600">{batch.success}</td>
                    <td className="py-3 px-4 text-center font-bold text-rose-500">{batch.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default FriendAddPage;
