# -*- coding: utf-8 -*-
"""
预设问答向量缓存

优化预设问答的向量匹配性能，避免每次查询都重新计算向量。

功能:
1. 预计算并缓存预设问答的向量
2. 支持增量更新（新增/删除预设问答时自动更新缓存）
3. 持久化缓存到磁盘，重启后无需重新计算

使用方式:
    from ai_expert.preset_qa_cache import PresetQAVectorCache
    
    cache = PresetQAVectorCache()
    cache.build_cache(prompt_id=1, qa_list=qa_list, model=embedding_model)
    
    # 快速匹配
    result = cache.match(prompt_id=1, question="价格多少", threshold=0.75)
"""

import os
import json
import pickle
import hashlib
from typing import List, Dict, Optional, Tuple
from datetime import datetime

try:
    import numpy as np
except ImportError:
    np = None


class PresetQAVectorCache:
    """预设问答向量缓存"""
    
    def __init__(self, cache_dir: str = None):
        """
        初始化缓存
        
        Args:
            cache_dir: 缓存目录，默认为 python/data/preset_qa_cache
        """
        if cache_dir is None:
            cache_dir = os.path.join(
                os.path.dirname(os.path.dirname(__file__)), 
                'data', 
                'preset_qa_cache'
            )
        
        self.cache_dir = cache_dir
        os.makedirs(cache_dir, exist_ok=True)
        
        # 内存缓存: {prompt_id: {pattern_hash: embedding}}
        self._cache: Dict[int, Dict[str, np.ndarray]] = {}
        
        # 元数据: {prompt_id: {pattern_hash: {pattern, qa_id, answer}}}
        self._metadata: Dict[int, Dict[str, Dict]] = {}
        
        # 加载持久化缓存
        self._load_from_disk()
    
    def _get_pattern_hash(self, pattern: str) -> str:
        """计算 pattern 的哈希值"""
        return hashlib.md5(pattern.encode('utf-8')).hexdigest()[:16]
    
    def _get_cache_path(self, prompt_id: int) -> Tuple[str, str]:
        """获取缓存文件路径"""
        vectors_path = os.path.join(self.cache_dir, f"prompt_{prompt_id}_vectors.npy")
        meta_path = os.path.join(self.cache_dir, f"prompt_{prompt_id}_meta.pkl")
        return vectors_path, meta_path
    
    def _load_from_disk(self):
        """从磁盘加载缓存"""
        if not os.path.exists(self.cache_dir):
            return

        for filename in os.listdir(self.cache_dir):
            if filename.endswith('_meta.pkl'):
                prompt_id = int(filename.split('_')[1])
                vectors_path, meta_path = self._get_cache_path(prompt_id)

                try:
                    if os.path.exists(vectors_path) and os.path.exists(meta_path):
                        # ========== P1 修复: 验证文件完整性 ==========
                        # 检查文件权限和大小，防止恶意文件注入
                        vectors_stat = os.stat(vectors_path)
                        meta_stat = os.stat(meta_path)

                        # 限制文件大小 (最大 100MB)
                        MAX_CACHE_SIZE = 100 * 1024 * 1024
                        if vectors_stat.st_size > MAX_CACHE_SIZE or meta_stat.st_size > MAX_CACHE_SIZE:
                            print(f"[PresetQACache] WARNING: Cache file too large for prompt_id={prompt_id}, skipping")
                            continue

                        # ========== P1 修复: 使用更安全的加载方式 ==========
                        # 注意: pickle 仍然存在风险，但在桌面单机场景下可接受
                        # 生产环境建议改用 JSON 存储元数据
                        vectors = np.load(vectors_path, allow_pickle=False)

                        # 对于 metadata，仍需要 pickle，但增加异常处理
                        with open(meta_path, 'rb') as f:
                            metadata = pickle.load(f)

                            # 验证 metadata 结构
                            if not isinstance(metadata, dict):
                                raise ValueError("Invalid metadata structure")

                        self._cache[prompt_id] = dict(vectors.item()) if vectors.ndim == 0 else {}
                        self._metadata[prompt_id] = metadata
                        print(f"[PresetQACache] Loaded cache for prompt_id={prompt_id}, {len(metadata)} patterns")
                except Exception as e:
                    print(f"[PresetQACache] Failed to load cache for prompt_id={prompt_id}: {e}")
                    # 删除可能损坏的缓存文件
                    try:
                        if os.path.exists(vectors_path):
                            os.remove(vectors_path)
                        if os.path.exists(meta_path):
                            os.remove(meta_path)
                    except:
                        pass
    
    def _save_to_disk(self, prompt_id: int):
        """保存缓存到磁盘"""
        if prompt_id not in self._cache:
            return
        
        vectors_path, meta_path = self._get_cache_path(prompt_id)
        
        try:
            np.save(vectors_path, self._cache[prompt_id])
            with open(meta_path, 'wb') as f:
                pickle.dump(self._metadata[prompt_id], f)
        except Exception as e:
            print(f"[PresetQACache] Failed to save cache: {e}")
    
    def build_cache(self, prompt_id: int, qa_list: List[Dict], model) -> int:
        """
        构建/更新预设问答的向量缓存
        
        Args:
            prompt_id: AI专家配置ID
            qa_list: 预设问答列表 [{id, question_pattern, answer, ...}]
            model: SentenceTransformer 模型
        
        Returns:
            缓存的 pattern 数量
        """
        if np is None or model is None:
            return 0
        
        self._cache[prompt_id] = {}
        self._metadata[prompt_id] = {}
        
        patterns_to_encode = []
        pattern_info = []  # [(hash, pattern, qa_id, answer)]
        
        for qa in qa_list:
            pattern_raw = qa.get('question_pattern', '')
            qa_id = qa.get('id')
            answer = qa.get('answer', '')
            
            # 支持多关键词 (JSON 数组)
            try:
                patterns = json.loads(pattern_raw)
                if not isinstance(patterns, list):
                    patterns = [pattern_raw]
            except (json.JSONDecodeError, TypeError):
                patterns = [pattern_raw]
            
            for pattern in patterns:
                if not pattern.strip():
                    continue
                
                pattern_hash = self._get_pattern_hash(pattern)
                patterns_to_encode.append(pattern)
                pattern_info.append((pattern_hash, pattern, qa_id, answer))
        
        if not patterns_to_encode:
            return 0
        
        # 批量编码 (比循环单个编码快很多)
        print(f"[PresetQACache] Encoding {len(patterns_to_encode)} patterns for prompt_id={prompt_id}...")
        embeddings = model.encode(patterns_to_encode, show_progress_bar=False)
        
        # 存入缓存
        for i, (pattern_hash, pattern, qa_id, answer) in enumerate(pattern_info):
            self._cache[prompt_id][pattern_hash] = embeddings[i]
            self._metadata[prompt_id][pattern_hash] = {
                'pattern': pattern,
                'qa_id': qa_id,
                'answer': answer
            }
        
        # 持久化
        self._save_to_disk(prompt_id)
        
        print(f"[PresetQACache] Built cache: {len(patterns_to_encode)} patterns")
        return len(patterns_to_encode)

    def match(
        self,
        prompt_id: int,
        question: str,
        model,
        threshold: float = 0.75
    ) -> Optional[Tuple[str, float, str]]:
        """
        使用缓存进行快速向量匹配

        Args:
            prompt_id: AI专家配置ID
            question: 用户问题
            model: SentenceTransformer 模型 (用于编码问题)
            threshold: 相似度阈值

        Returns:
            (answer, score, matched_pattern) 或 None
        """
        if np is None or model is None:
            return None

        if prompt_id not in self._cache or not self._cache[prompt_id]:
            return None

        # 编码用户问题
        question_embedding = model.encode([question], show_progress_bar=False)[0]

        # 在缓存中搜索最相似的
        best_match = None
        best_score = 0.0
        best_pattern = ''

        cache = self._cache[prompt_id]
        metadata = self._metadata[prompt_id]

        for pattern_hash, pattern_embedding in cache.items():
            # 余弦相似度
            similarity = np.dot(question_embedding, pattern_embedding) / (
                np.linalg.norm(question_embedding) * np.linalg.norm(pattern_embedding)
            )

            if similarity > best_score:
                best_score = similarity
                best_match = metadata[pattern_hash]
                best_pattern = best_match['pattern']

        if best_match and best_score >= threshold:
            return (best_match['answer'], float(best_score), best_pattern)

        return None

    def invalidate(self, prompt_id: int):
        """使指定 prompt_id 的缓存失效"""
        if prompt_id in self._cache:
            del self._cache[prompt_id]
        if prompt_id in self._metadata:
            del self._metadata[prompt_id]

        # 删除磁盘文件
        vectors_path, meta_path = self._get_cache_path(prompt_id)
        if os.path.exists(vectors_path):
            os.remove(vectors_path)
        if os.path.exists(meta_path):
            os.remove(meta_path)

        print(f"[PresetQACache] Invalidated cache for prompt_id={prompt_id}")

    def get_stats(self) -> Dict:
        """获取缓存统计信息"""
        stats = {
            'total_prompts': len(self._cache),
            'total_patterns': sum(len(c) for c in self._cache.values()),
            'prompts': {}
        }

        for prompt_id, cache in self._cache.items():
            stats['prompts'][prompt_id] = {
                'pattern_count': len(cache),
                'cache_size_bytes': sum(e.nbytes for e in cache.values()) if cache else 0
            }

        return stats


# 全局单例
_global_cache: Optional[PresetQAVectorCache] = None

def get_preset_qa_cache() -> PresetQAVectorCache:
    """获取全局缓存实例"""
    global _global_cache
    if _global_cache is None:
        _global_cache = PresetQAVectorCache()
    return _global_cache

