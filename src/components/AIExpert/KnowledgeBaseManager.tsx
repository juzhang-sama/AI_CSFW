
import React, { useState, useEffect, useRef } from 'react';
import { apiFetch, apiUploadFile } from '../../services/api';

interface KnowledgeBaseManagerProps {
    boundPromptId?: number; // Optional: if provided, only show docs for this prompt
}

interface Document {
    id: number;
    file_name: string;
    file_type: string;
    file_size: number;
    bound_prompt_id: number;
    upload_time: string;
    description: string;
}

export const KnowledgeBaseManager: React.FC<KnowledgeBaseManagerProps> = ({ boundPromptId }) => {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        loadDocuments();
    }, [boundPromptId]);

    const loadDocuments = async () => {
        setIsLoading(true);
        try {
            let url = '/api/ai/documents';
            if (boundPromptId) {
                url += `?bound_prompt_id=${boundPromptId}`;
            }
            const response = await apiFetch(url);
            const data = await response.json();
            if (data.success) {
                setDocuments(data.documents);
            }
        } catch (error) {
            console.error('Failed to load documents:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Check size (e.g. 10MB limit)
        if (file.size > 10 * 1024 * 1024) {
            alert('文件大小不能超过 10MB');
            return;
        }

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        if (boundPromptId) {
            formData.append('bound_prompt_id', boundPromptId.toString());
        } else {
            // Explicitly set to 0 for global if no boundPromptId
            formData.append('bound_prompt_id', '0');
        }
        formData.append('description', '通过网页界面上传');

        try {
            const response = await apiUploadFile('/api/ai/documents', formData);
            const data = await response.json();

            if (data.success) {
                alert('文件上传成功！');
                loadDocuments();
            } else {
                alert('上传失败: ' + data.error);
            }
        } catch (error) {
            console.error('Upload failed:', error);
            alert('上传出错');
        } finally {
            setIsUploading(false);
            // Reset input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleDelete = async (docId: number) => {
        if (!confirm('确定要删除这个文件吗？')) return;

        try {
            const response = await apiFetch(`/api/ai/documents/${docId}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            if (data.success) {
                loadDocuments();
            } else {
                alert('删除失败: ' + data.error);
            }
        } catch (error) {
            console.error('Delete failed:', error);
            alert('删除出错');
        }
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* 头部操作区 */}
            <div className="flex justify-between items-center bg-white/50 backdrop-blur-sm p-4 rounded-[20px] border border-white/60 shadow-sm">
                <div>
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        {boundPromptId ? (
                            <>
                                <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></span>
                                专家专属知识库
                            </>
                        ) : (
                            <>
                                <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></span>
                                全局知识库
                            </>
                        )}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                        {boundPromptId
                            ? '仅当前 AI 专家可见，作为特定领域知识补充'
                            : '所有 AI 专家均可调用，作为通用企业知识底座'}
                    </p>
                </div>
                <div>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        className="hidden"
                        accept=".pdf,.docx,.doc,.txt,.jpg,.png"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className={`px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all transform active:scale-95 shadow-lg ${isUploading
                                ? 'bg-slate-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-blue-500/30'
                            }`}
                    >
                        {isUploading ? (
                            <span className="flex items-center gap-2">
                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                上传中...
                            </span>
                        ) : '+ 上传资料'}
                    </button>
                </div>
            </div>

            {/* 文档列表 */}
            <div className="bg-white/60 backdrop-blur-xl border border-white/60 rounded-[24px] overflow-hidden shadow-sm">
                <table className="min-w-full divide-y divide-slate-100">
                    <thead className="bg-slate-50/80">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">文件名</th>
                            <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">类型</th>
                            <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">大小</th>
                            <th className="px-6 py-4 text-left text-xs font-black text-slate-400 uppercase tracking-widest">上传时间</th>
                            <th className="px-6 py-4 text-right text-xs font-black text-slate-400 uppercase tracking-widest">操作</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {isLoading ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center">
                                    <div className="flex flex-col items-center justify-center gap-3">
                                        <div className="w-8 h-8 border-4 border-blue-100 border-t-blue-500 rounded-full animate-spin"></div>
                                        <p className="text-slate-400 text-sm font-medium">加载文件中...</p>
                                    </div>
                                </td>
                            </tr>
                        ) : documents.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center">
                                    <div className="flex flex-col items-center justify-center gap-3 opacity-50">
                                        <svg className="w-12 h-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                        <p className="text-slate-400 text-sm font-medium">暂无文件，请点击上方按钮上传</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            documents.map((doc) => (
                                <tr key={doc.id} className="hover:bg-white/80 transition-colors group">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-lg shadow-sm border border-indigo-100/50">
                                                {doc.file_type === 'pdf' ? '📕' :
                                                 doc.file_type === 'docx' || doc.file_type === 'doc' ? '📘' :
                                                 doc.file_type === 'txt' ? '📄' : '📎'}
                                            </div>
                                            <span className="text-sm font-bold text-slate-700 truncate max-w-xs group-hover:text-blue-600 transition-colors" title={doc.file_name}>
                                                {doc.file_name}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className="px-2.5 py-1 inline-flex text-[10px] font-black leading-tight uppercase rounded-lg bg-slate-100 text-slate-500 border border-slate-200">
                                            {doc.file_type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-500">
                                        {formatFileSize(doc.file_size)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-400">
                                        {new Date(doc.upload_time).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <button
                                            onClick={() => handleDelete(doc.id)}
                                            className="text-slate-400 hover:text-rose-600 transition-colors p-2 hover:bg-rose-50 rounded-lg group/btn"
                                            title="删除文件"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
