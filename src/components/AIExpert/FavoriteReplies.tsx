import React, { useState, useEffect } from 'react';
import { Star, Trash2, Copy, Search, Tag } from 'lucide-react';
import { apiFetch } from '../../services/api';

interface Favorite {
  id: number;
  question_type: string;
  customer_question: string;
  reply_text: string;
  tags: string[];
  usage_count: number;
  created_at: string;
}

export const FavoriteReplies: React.FC = () => {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const response = await apiFetch('/api/ai/favorites');
      const data = await response.json();

      if (data.success) {
        setFavorites(data.favorites.map((f: any) => ({
          ...f,
          tags: typeof f.tags === 'string' ? JSON.parse(f.tags) : f.tags
        })));
      }
    } catch (error) {
      console.error('Failed to load favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这条收藏吗？')) return;

    try {
      const response = await apiFetch(`/api/ai/favorites/${id}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (data.success) {
        loadFavorites();
      }
    } catch (error) {
      console.error('Failed to delete favorite:', error);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // 获取所有标签
  const allTags = Array.from(new Set(favorites.flatMap(f => f.tags)));

  // 过滤收藏
  const filteredFavorites = favorites.filter(f => {
    const matchesSearch = !searchQuery || 
      f.reply_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.customer_question.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTag = !selectedTag || f.tags.includes(selectedTag);
    
    return matchesSearch && matchesTag;
  });

  if (loading) {
    return <div className="p-6 text-center text-gray-500">加载中...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* 搜索和筛选 */}
      <div className="flex flex-col md:flex-row md:items-center gap-4 bg-white/50 backdrop-blur-sm p-4 rounded-[20px] border border-white/60 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索收藏话术..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium placeholder:text-slate-400"
          />
        </div>

        {/* 标签筛选 */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 flex-shrink-0">
            <Tag className="w-4 h-4 text-slate-400" />
          </div>
          <button
            onClick={() => setSelectedTag(null)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${!selectedTag
                ? 'bg-slate-800 text-white border-slate-800 shadow-md'
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
          >
            全部
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${selectedTag === tag
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/30'
                  : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* 收藏列表 */}
      {filteredFavorites.length === 0 ? (
        <div className="text-center py-20 bg-white/40 rounded-[24px] border border-dashed border-slate-200">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Star className="w-8 h-8 text-slate-300" />
          </div>
          <p className="text-slate-500 font-bold mb-1">暂无收藏话术</p>
          <p className="text-sm text-slate-400">在对话中点击“收藏”图标，即可在这里统一管理</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredFavorites.map(favorite => (
            <div
              key={favorite.id}
              className="group p-6 bg-white/80 border border-white/60 backdrop-blur-md rounded-[24px] hover:shadow-xl hover:shadow-blue-900/5 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-blue-400 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="flex justify-between items-start gap-4">
                <div className="space-y-4 flex-1">
                   {/* 问题 */}
                  {favorite.customer_question && (
                    <div className="flex items-start gap-3 p-3 bg-slate-50/80 rounded-2xl border border-slate-100/80">
                      <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-black text-slate-500">Q</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">客户提问</span>
                        <p className="text-sm font-medium text-slate-700">{favorite.customer_question}</p>
                      </div>
                    </div>
                  )}

                  {/* 回复 */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-[10px] font-black text-blue-600">A</span>
                      </div>
                      <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">标准回复</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap pl-8 font-medium">
                      {favorite.reply_text}
                    </p>
                  </div>

                  {/* 标签 */}
                  <div className="flex flex-wrap gap-2 pl-8 pt-2">
                    {favorite.tags.map((tag, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-lg border border-slate-200">
                        #{tag}
                      </span>
                    ))}
                    <span className="px-2.5 py-1 text-[10px] text-slate-400 font-medium flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      已使用 {favorite.usage_count} 次
                    </span>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => handleCopy(favorite.reply_text)}
                    className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                    title="复制话术"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(favorite.id)}
                    className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                    title="删除收藏"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

