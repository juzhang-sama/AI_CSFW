import { useState, useEffect, useRef } from 'react';
import { Upload, Play, Pause, Square, RefreshCw, Users, CheckCircle, XCircle, Clock, AlertCircle, Edit3, Plus } from 'lucide-react';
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
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">批量添加好友</h1>
          <p className="text-sm text-slate-500 mt-1">上传 Excel 文件，自动批量添加微信好友</p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
          <AlertCircle size={16} />
          <span>建议单次不超过 20 个好友</span>
        </div>
      </div>

      {/* 消息提示 */}
      {message && (
        <div className={`p-4 rounded-lg flex items-center space-x-2 ${
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          {message.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* 输入区域 */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        {/* 模式切换 */}
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setInputMode('manual')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              inputMode === 'manual'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Edit3 size={16} className="inline mr-2" />
            手动输入
          </button>
          <button
            onClick={() => setInputMode('file')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              inputMode === 'file'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Upload size={16} className="inline mr-2" />
            上传文件
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 手动输入模式 */}
          {inputMode === 'manual' && (
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-2">微信号列表</label>
              <textarea
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="输入微信号，多个用换行、逗号或空格分隔&#10;例如：&#10;wxid_abc123&#10;user_456"
                rows={4}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
              <p className="text-xs text-slate-500 mt-1">支持换行、逗号、空格分隔多个微信号</p>
            </div>
          )}

          {/* 文件上传模式 */}
          {inputMode === 'file' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Excel 文件</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">支持 .xlsx 或 .xls 格式，第一列为微信号</p>
            </div>
          )}

          {/* 备注前缀 */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">备注前缀</label>
            <input
              type="text"
              value={remarkPrefix}
              onChange={(e) => setRemarkPrefix(e.target.value)}
              placeholder="客户"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-xs text-slate-500 mt-1">添加后备注格式：前缀-昵称</p>
          </div>

          {/* 间隔时间 */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">最小间隔（秒）</label>
            <input
              type="number"
              value={intervalMin}
              onChange={(e) => setIntervalMin(Number(e.target.value))}
              min={10}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">最大间隔（秒）</label>
            <input
              type="number"
              value={intervalMax}
              onChange={(e) => setIntervalMax(Number(e.target.value))}
              min={intervalMin + 10}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={uploading || (inputMode === 'file' ? !file : !manualInput.trim())}
          className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
        >
          {uploading ? (
            <RefreshCw size={16} className="animate-spin" />
          ) : (
            <Play size={16} />
          )}
          <span>{uploading ? '处理中...' : '创建任务'}</span>
        </button>
      </div>

      {/* 任务控制 & 进度 */}
      {batchId && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <Users size={20} className="mr-2 text-blue-500" />
            任务进度
          </h2>

          {/* 控制按钮 - 根据状态显示 */}
          <div className="flex space-x-3 mb-6">
            {/* 任务已完成 - 显示完成状态和新建任务按钮 */}
            {progress && !progress.is_running && progress.completed === progress.total && progress.total > 0 ? (
              <button
                onClick={() => {
                  setBatchId(null);
                  setProgress(null);
                  setFile(null);
                  setManualInput('');
                }}
                className="px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 flex items-center space-x-2"
              >
                <Plus size={16} />
                <span>新建任务</span>
              </button>
            ) : (
              <>
                {/* 开始按钮 - 仅在未运行且未完成时显示 */}
                {(!progress || !progress.is_running) && (
                  <button
                    onClick={handleStart}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-2"
                  >
                    <Play size={16} />
                    <span>开始执行</span>
                  </button>
                )}

                {/* 继续按钮（暂停状态） */}
                {progress?.is_running && progress?.is_paused && (
                  <button
                    onClick={() => handleControl('resume')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                  >
                    <Play size={16} />
                    <span>继续</span>
                  </button>
                )}

                {/* 暂停按钮（运行中且未暂停） */}
                {progress?.is_running && !progress?.is_paused && (
                  <button
                    onClick={() => handleControl('pause')}
                    className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 flex items-center space-x-2"
                  >
                    <Pause size={16} />
                    <span>暂停</span>
                  </button>
                )}

                {/* 取消按钮（运行中始终显示） */}
                {progress?.is_running && (
                  <button
                    onClick={() => handleControl('cancel')}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center space-x-2"
                  >
                    <Square size={16} />
                    <span>取消</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* 进度展示区域 */}
          {progress && (
            <div className="space-y-4">
              {/* 当前任务信息 - 运行中 */}
              {progress.is_running && !progress.is_paused && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-blue-700">
                      <RefreshCw size={16} className="animate-spin mr-2" />
                      <span className="font-medium">
                        正在添加第 {progress.current_index} 个（共 {progress.total} 个）
                      </span>
                    </div>
                    <div className="text-sm text-blue-600">
                      预计剩余: {Math.floor(progress.estimated_seconds / 60)} 分 {progress.estimated_seconds % 60} 秒
                    </div>
                  </div>
                  {progress.current_wechat_id ? (
                    <div className="mt-2 text-sm text-blue-600">
                      当前微信号: <span className="font-mono">{progress.current_wechat_id}</span>
                    </div>
                  ) : progress.countdown_seconds > 0 ? (
                    <div className="mt-2 text-sm text-blue-600">
                      等待下一个任务: <span className="font-mono font-bold">{progress.countdown_seconds}</span> 秒
                    </div>
                  ) : null}
                </div>
              )}

              {/* 暂停状态提示 */}
              {progress.is_paused && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-center text-amber-700">
                    <Pause size={16} className="mr-2" />
                    <span className="font-medium">任务已暂停</span>
                  </div>
                  <div className="mt-2 text-sm text-amber-600">
                    已完成 {progress.completed} 个，还剩 {progress.pending} 个待处理
                  </div>
                </div>
              )}

              {/* 可视化进度条 */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>任务进度</span>
                  <div className="flex items-center space-x-3">
                    {progress.is_running && progress.countdown_seconds > 0 && (
                      <span className="text-blue-500">
                        下一个: {progress.countdown_seconds}秒
                      </span>
                    )}
                    <span>{progress.completed} / {progress.total}</span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden">
                  <div
                    className={`h-4 rounded-full transition-all duration-500 ${
                      progress.is_paused ? 'bg-amber-500' :
                      progress.completed === progress.total ? 'bg-green-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.max(progress.progress_percent, 2)}%` }}
                  />
                </div>
                <div className="text-center text-lg font-semibold text-slate-700">
                  {progress.progress_percent}% 完成
                </div>
              </div>

              {/* 统计数据 */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-slate-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-slate-800">{progress.completed}/{progress.total}</div>
                  <div className="text-xs text-slate-500">已完成/总计</div>
                </div>
                <div className="bg-green-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">{progress.success}</div>
                  <div className="text-xs text-slate-500 flex items-center justify-center"><CheckCircle size={12} className="mr-1" />成功</div>
                </div>
                <div className="bg-red-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-red-600">{progress.failed}</div>
                  <div className="text-xs text-slate-500 flex items-center justify-center"><XCircle size={12} className="mr-1" />失败</div>
                </div>
                <div className="bg-amber-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-amber-600">{progress.already_friend}</div>
                  <div className="text-xs text-slate-500">已是好友</div>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-slate-600">{progress.pending}</div>
                  <div className="text-xs text-slate-500">待处理</div>
                </div>
              </div>

              {/* 任务完成提示 */}
              {!progress.is_running && progress.completed === progress.total && progress.total > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center text-green-700">
                    <CheckCircle size={16} className="mr-2" />
                    <span className="font-medium">任务已完成</span>
                  </div>
                  <div className="mt-2 text-sm text-green-600">
                    成功 {progress.success} 个，失败 {progress.failed} 个，已是好友 {progress.already_friend} 个
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 历史记录 */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <Clock size={20} className="mr-2 text-blue-500" />
            历史记录
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2 px-3 text-slate-600">批次ID</th>
                  <th className="text-left py-2 px-3 text-slate-600">备注前缀</th>
                  <th className="text-left py-2 px-3 text-slate-600">创建时间</th>
                  <th className="text-center py-2 px-3 text-slate-600">总计</th>
                  <th className="text-center py-2 px-3 text-green-600">成功</th>
                  <th className="text-center py-2 px-3 text-red-600">失败</th>
                </tr>
              </thead>
              <tbody>
                {history.map((batch) => (
                  <tr key={batch.batch_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono text-xs">{batch.batch_id}</td>
                    <td className="py-2 px-3">{batch.remark_prefix}</td>
                    <td className="py-2 px-3 text-slate-500">{batch.created_at}</td>
                    <td className="py-2 px-3 text-center">{batch.total}</td>
                    <td className="py-2 px-3 text-center text-green-600">{batch.success}</td>
                    <td className="py-2 px-3 text-center text-red-600">{batch.failed}</td>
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
