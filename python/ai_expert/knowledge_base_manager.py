
# -*- coding: utf-8 -*-
import os
import sys
import json
import time
import uuid
import re
import math
import pickle
import shutil
import logging
import hashlib
from typing import List, Dict, Optional, Tuple

# 配置日志
logger = logging.getLogger(__name__)

# ========== 路径工具导入 ==========
# 兼容从 ai_expert 目录和项目根目录导入
try:
    from utils.paths import get_vector_store_path
except ImportError:
    # 如果导入失败，提供回退实现
    def get_vector_store_path():
        if getattr(sys, 'frozen', False):
            return os.path.join(os.path.dirname(sys.executable), '..', 'data', 'vector_store')
        else:
            return os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'vector_store')

# ========== 延迟导入重量级依赖 ==========
# 这些模块在首次使用时才导入，避免启动时的长时间阻塞
_np = None
_SentenceTransformer = None
_text_splitter = None
_pypdf = None
_docx = None
_easyocr = None

def _lazy_import_ml_deps():
    """延迟导入 ML 相关依赖（numpy, sentence_transformers 等）"""
    global _np, _SentenceTransformer
    if _np is None:
        import numpy as np
        _np = np
    if _SentenceTransformer is None:
        from sentence_transformers import SentenceTransformer
        _SentenceTransformer = SentenceTransformer
    return _np, _SentenceTransformer

def _lazy_import_text_splitter():
    """延迟导入 langchain 文本分割器"""
    global _text_splitter
    if _text_splitter is None:
        from langchain.text_splitter import RecursiveCharacterTextSplitter
        _text_splitter = RecursiveCharacterTextSplitter
    return _text_splitter

def _lazy_import_pypdf():
    """延迟导入 pypdf"""
    global _pypdf
    if _pypdf is None:
        import pypdf
        _pypdf = pypdf
    return _pypdf

def _lazy_import_docx():
    """延迟导入 docx"""
    global _docx
    if _docx is None:
        import docx
        _docx = docx
    return _docx

def _lazy_import_easyocr():
    """延迟导入 easyocr"""
    global _easyocr
    if _easyocr is None:
        import easyocr
        _easyocr = easyocr
    return _easyocr

# 导入自定义异常
from ai_expert.rag_exceptions import (
    DocumentProcessingError,
    ModelNotLoadedError,
    FileNotFoundError as RAGFileNotFoundError,
    PDFEncryptedError,
    PDFNoTextError,
    PDFCorruptedError,
    DOCXEmptyError,
    DOCXCorruptedError,
    OCRNoTextError,
    OCRFailedError,
    TextEncodingError,
    EmptyContentError,
    EmbeddingFailedError,
    UnknownProcessingError
)

class QueryCache:
    """查询缓存（LRU + TTL）"""

    def __init__(self, max_size: int = 100, ttl_seconds: int = 300):
        self.max_size = max_size
        self.ttl = ttl_seconds
        self.cache = {}  # {query_hash: (result, timestamp)}

    def _hash_query(self, query: str, top_k: int, bound_prompt_id: int) -> str:
        """生成查询的唯一标识"""
        key = f"{query}:{top_k}:{bound_prompt_id}"
        return hashlib.md5(key.encode()).hexdigest()

    def get(self, query: str, top_k: int, bound_prompt_id: int):
        """获取缓存结果"""
        key = self._hash_query(query, top_k, bound_prompt_id)
        if key in self.cache:
            result, timestamp = self.cache[key]
            if time.time() - timestamp < self.ttl:
                return result
            else:
                del self.cache[key]
        return None

    def set(self, query: str, top_k: int, bound_prompt_id: int, result):
        """设置缓存"""
        if len(self.cache) >= self.max_size:
            oldest_key = min(self.cache, key=lambda k: self.cache[k][1])
            del self.cache[oldest_key]

        key = self._hash_query(query, top_k, bound_prompt_id)
        self.cache[key] = (result, time.time())

    def clear(self):
        """清空缓存"""
        self.cache.clear()

class SimpleVectorStore:
    """
    一个简单的基于 Numpy 的向量检索存储
    替代 ChromaDB 以解决 SQLite 版本兼容性问题
    """
    def __init__(self, storage_path: str):
        self.storage_path = storage_path
        self.vectors_path = os.path.join(storage_path, "vectors.npy")
        self.meta_path = os.path.join(storage_path, "metadata.pkl")
        
        self.vectors = None # numpy array
        self.metadata = []  # list of dicts (aligned with vectors)
        
        self._load()

    def _load(self):
        """加载向量数据（支持自动恢复）"""
        # 注意：np.save 会自动添加 .npy 后缀，因此我们统一样式
        backup_vectors = f"{self.vectors_path}.backup"
        # 如果 np.save 产生的实际文件名是 vectors.npy.backup.npy，我们需要处理它
        # 这里我们约定 vectors_path 已经是包含了 .npy 的完整路径

        backup_meta = f"{self.meta_path}.backup"

        # 尝试加载正式文件
        if os.path.exists(self.vectors_path) and os.path.exists(self.meta_path):
            try:
                if self._verify_data_integrity(self.vectors_path, self.meta_path):
                    np, _ = _lazy_import_ml_deps()
                    self.vectors = np.load(self.vectors_path)
                    with open(self.meta_path, 'rb') as f:
                        self.metadata = pickle.load(f)
                    logger.info(f"[VectorStore] 加载成功: {len(self.metadata)} 个向量")
                    return
                else:
                    logger.warning("[VectorStore] 正式文件验证失败，尝试恢复")
            except Exception as e:
                logger.error(f"[VectorStore] 加载失败: {e}")

        # 尝试从备份恢复
        # 注意：np.load 在找不到文件时会自动尝试添加 .npy，但为了代码清晰，我们显式检查
        if os.path.exists(backup_vectors) and os.path.exists(backup_meta):
            try:
                if self._verify_data_integrity(backup_vectors, backup_meta):
                    np, _ = _lazy_import_ml_deps()
                    self.vectors = np.load(backup_vectors)
                    with open(backup_meta, 'rb') as f:
                        self.metadata = pickle.load(f)

                    # 恢复正式文件
                    shutil.copy2(backup_vectors, self.vectors_path)
                    shutil.copy2(backup_meta, self.meta_path)
                    logger.info(f"[VectorStore] 从备份恢复成功: {len(self.metadata)} 个向量")
                    return
            except Exception as e:
                logger.critical(f"[VectorStore] 备份恢复失败: {e}")

        # 初始化为空
        logger.warning("[VectorStore] 无可用数据，初始化为空")
        self.vectors = None
        self.metadata = []

    def _verify_data_integrity(self, vectors_path: str, meta_path: str) -> bool:
        """验证向量文件和元数据文件的完整性"""
        try:
            # 兼容处理：np.save 有时会自动追加 .npy
            actual_v_path = vectors_path
            if not os.path.exists(actual_v_path) and os.path.exists(vectors_path + ".npy"):
                actual_v_path = vectors_path + ".npy"

            if not os.path.exists(actual_v_path):
                logger.error(f"[VectorStore] 向量文件不存在: {actual_v_path}")
                return False

            np, _ = _lazy_import_ml_deps()
            test_vectors = np.load(actual_v_path)
            with open(meta_path, 'rb') as f:
                test_metadata = pickle.load(f)

            if len(test_vectors) != len(test_metadata):
                logger.error(f"[VectorStore] 数据不一致: {len(test_vectors)} 向量 vs {len(test_metadata)} 元数据")
                return False

            return True
        except Exception as e:
            logger.error(f"[VectorStore] 验证失败: {e}")
            return False

    def _cleanup_temp_files(self, *file_paths):
        """清理临时文件"""
        for file_path in file_paths:
            if os.path.exists(file_path):
                try:
                    os.remove(file_path)
                except Exception as e:
                    logger.warning(f"[VectorStore] 清理文件失败 {file_path}: {e}")

    def _save(self):
        """原子性保存向量数据（带自动备份）"""
        if not os.path.exists(self.storage_path):
            os.makedirs(self.storage_path, exist_ok=True)

        if self.vectors is None:
            return

        # 定义文件路径
        # 为了避免 np.save 自动添加后缀带来的混乱，我们显式处理
        temp_vectors = f"{self.vectors_path}.tmp" 
        temp_meta = f"{self.meta_path}.tmp"
        backup_vectors = f"{self.vectors_path}.backup"
        backup_meta = f"{self.meta_path}.backup"

        try:
            # 备份旧文件
            if os.path.exists(self.vectors_path):
                shutil.copy2(self.vectors_path, backup_vectors)
                shutil.copy2(self.meta_path, backup_meta)

            # 写入临时文件
            # 如果 temp_vectors 不以 .npy 结尾，np.save 会生成 temp_vectors + ".npy"
            np, _ = _lazy_import_ml_deps()
            np.save(temp_vectors, self.vectors)
            
            # 确定 np.save 实际产生的文件名
            actual_temp_vectors = temp_vectors
            if not os.path.exists(temp_vectors) and os.path.exists(temp_vectors + ".npy"):
                actual_temp_vectors = temp_vectors + ".npy"

            with open(temp_meta, 'wb') as f:
                pickle.dump(self.metadata, f)

            # 验证临时文件
            if not self._verify_data_integrity(actual_temp_vectors, temp_meta):
                raise ValueError(f"临时文件验证失败 (v={actual_temp_vectors})")

            # 原子性替换
            # 注意：源文件可能是带 .npy 后缀的，也可能不是，这取决于 np.save
            os.replace(actual_temp_vectors, self.vectors_path)
            os.replace(temp_meta, self.meta_path)

            # 清理备份和可能的残留
            self._cleanup_temp_files(backup_vectors, backup_meta, temp_vectors, actual_temp_vectors)
            logger.info(f"[VectorStore] 保存成功: {len(self.metadata)} 个向量")

        except Exception as e:
            logger.error(f"[VectorStore] 保存失败: {e}")

            # 尝试从备份恢复
            if os.path.exists(backup_vectors):
                try:
                    shutil.copy2(backup_vectors, self.vectors_path)
                    shutil.copy2(backup_meta, self.meta_path)
                    logger.warning("[VectorStore] 已从备份恢复")
                except Exception as restore_err:
                    logger.critical(f"[VectorStore] 恢复失败: {restore_err}")

            # 清理临时文件
            self._cleanup_temp_files(temp_vectors, actual_temp_vectors if 'actual_temp_vectors' in locals() else "", temp_meta)
            raise

    def add(self, embeddings: List[List[float]], metadatas: List[Dict]):
        """添加向量"""
        if not embeddings:
            logger.warning("[VectorStore] 尝试添加空向量列表，跳过")
            return

        np, _ = _lazy_import_ml_deps()
        new_vecs = np.array(embeddings, dtype=np.float32)

        if self.vectors is None:
            self.vectors = new_vecs
        else:
            # 确保维度一致
            if new_vecs.shape[1] != self.vectors.shape[1]:
                logger.error(f"[VectorStore] 维度不匹配: {new_vecs.shape[1]} vs {self.vectors.shape[1]}")
                return
            self.vectors = np.vstack([self.vectors, new_vecs])

        self.metadata.extend(metadatas)
        self._save()

    def search(self, query_embedding: List[float], filter_fn=None, top_k: int = 3) -> List[Dict]:
        """
        搜索最相似的向量
        filter_fn: function(metadata) -> bool
        """
        if self.vectors is None or len(self.vectors) == 0:
            return []

        # Normalize vectors for cosine similarity
        # Cosine Similarity = (A . B) / (||A|| * ||B||)
        # Assuming query_embedding is not normalized

        np, _ = _lazy_import_ml_deps()
        q_vec = np.array(query_embedding, dtype=np.float32)
        q_norm = np.linalg.norm(q_vec)
        if q_norm == 0:
            return []

        # Calculate cosine similarity with all vectors
        # vectors shape: (N, D), q_vec shape: (D,)

        # Calculate norms for all storage vectors (cache this if slow)
        d_norms = np.linalg.norm(self.vectors, axis=1)

        # Dot product
        dot_products = np.dot(self.vectors, q_vec)

        # Similarity
        # Handle zero division
        d_norms[d_norms == 0] = 1e-10
        similarities = dot_products / (d_norms * q_norm)

        # Sort indices by similarity descending
        sorted_indices = np.argsort(similarities)[::-1]
        
        results = []
        count = 0
        
        for idx in sorted_indices:
            meta = self.metadata[idx]
            
            # Apply filter
            if filter_fn and not filter_fn(meta):
                continue
                
            results.append({
                "score": float(similarities[idx]),
                "metadata": meta,
                "id": meta.get("chunk_id") # Assuming chunk_id is in metadata
            })
            
            count += 1
            if count >= top_k:
                break
                
        return results

    def delete(self, filter_fn):
        """删除符合条件的向量"""
        if self.vectors is None:
            return
            
        indices_to_keep = []
        new_metadata = []
        
        for i, meta in enumerate(self.metadata):
            if not filter_fn(meta):
                indices_to_keep.append(i)
                new_metadata.append(meta)
                
        if len(indices_to_keep) < len(self.metadata):
            self.vectors = self.vectors[indices_to_keep]
            self.metadata = new_metadata
            self._save()

class KnowledgeBaseManager:
    # 模型名称常量
    MODEL_NAME = 'paraphrase-multilingual-MiniLM-L12-v2'

    def __init__(self, db_path: str = None, vector_db_path: str = None, lazy_load: bool = True):
        # 健康状态跟踪
        self.rag_status = {
            'model_loaded': False,
            'model_name': None,
            'last_error': None
        }

        # 延迟加载标志
        self._lazy_load = lazy_load
        self.model = None

        # 查询缓存（100条，5分钟TTL）
        self.query_cache = QueryCache(max_size=100, ttl_seconds=300)

        # 1. SQL DB
        if db_path:
            from ai_expert.database import AIExpertDatabase
            self.sql_db = AIExpertDatabase(db_path)
        else:
            from ai_expert.database import AIExpertDatabase
            self.sql_db = AIExpertDatabase()

        # 2. Vector DB (Custom) - 使用统一路径工具
        if not vector_db_path:
            vector_db_path = get_vector_store_path()

        self.vector_store = SimpleVectorStore(vector_db_path)

        # 3. Text & OCR - 延迟加载模式：不在初始化时加载模型
        if not lazy_load:
            self._load_embedding_model()
        self.ocr_reader = None

    def _ensure_model_loaded(self):
        """确保模型已加载（延迟加载）"""
        if self.model is None:
            self._load_embedding_model()
        return self.model is not None

    def _load_embedding_model(self):
        """加载 Embedding 模型（延迟导入依赖）"""
        try:
            os.environ['HF_ENDPOINT'] = 'https://hf-mirror.com'
            logger.info("[RAG] 正在加载 Embedding 模型...")
            # 使用延迟导入
            _, SentenceTransformer = _lazy_import_ml_deps()
            self.model = SentenceTransformer(self.MODEL_NAME)
            self.rag_status['model_loaded'] = True
            self.rag_status['model_name'] = self.MODEL_NAME
            logger.info(f"[RAG] Embedding 模型加载成功: {self.MODEL_NAME}")
        except Exception as e:
            logger.error(f"[RAG] 模型加载失败: {e}")
            self.model = None
            self.rag_status['last_error'] = str(e)

    def get_health_status(self) -> Dict:
        """返回 RAG 健康状态"""
        vector_count = len(self.vector_store.metadata) if self.vector_store else 0
        return {
            'healthy': self.model is not None,
            'model_loaded': self.rag_status['model_loaded'],
            'model_name': self.rag_status['model_name'],
            'vector_count': vector_count,
            'last_error': self.rag_status['last_error']
        }

    def _get_ocr_reader(self):
        if not self.ocr_reader:
            print("[RAG] Initializing EasyOCR...")
            easyocr = _lazy_import_easyocr()
            self.ocr_reader = easyocr.Reader(['ch_sim', 'en'])
        return self.ocr_reader

    def _calculate_chunk_hash(self, content: str) -> str:
        """计算文本块的哈希值"""
        return hashlib.md5(content.encode('utf-8')).hexdigest()

    # ... (Add document logic same as before, but using self.vector_store.add)
    
    def add_document(self, file_path: str, bound_prompt_id: int = None, description: str = "") -> bool:
        """
        添加文档到知识库

        Args:
            file_path: 文档路径
            bound_prompt_id: 绑定的 AI 专家 ID（可选）
            description: 文档描述

        Returns:
            bool: 成功返回 True

        Raises:
            DocumentProcessingError: 文档处理失败时抛出
        """
        # 尝试延迟加载模型
        if not self._ensure_model_loaded():
            last_err = self.rag_status.get('last_error', '未记录错误')
            logger.error(f"[RAG] Embedding 模型加载失败: {last_err}")
            raise ModelNotLoadedError(details=f"加载失败原因: {last_err}")

        # 检查文件是否存在
        if not os.path.exists(file_path):
            logger.error(f"[RAG] 文件不存在: {file_path}")
            raise RAGFileNotFoundError(file_path)

        file_name = os.path.basename(file_path)
        file_ext = os.path.splitext(file_name)[1].lower().replace('.', '')
        text_content = ""

        try:
            # ========== PDF 处理 ==========
            if file_ext == 'pdf':
                try:
                    pypdf = _lazy_import_pypdf()
                    reader = pypdf.PdfReader(file_path)

                    # 检查是否加密
                    if reader.is_encrypted:
                        logger.warning(f"[RAG] PDF 已加密: {file_name}")
                        raise PDFEncryptedError()

                    # 逐页提取文本
                    for page_num, page in enumerate(reader.pages):
                        try:
                            page_text = page.extract_text()
                            if page_text:
                                text_content += page_text + "\n"
                        except Exception as e:
                            logger.warning(f"[RAG] PDF 第 {page_num+1} 页提取失败: {e}")
                            # 继续处理其他页

                    # 检查是否提取到内容
                    if not text_content.strip():
                        logger.warning(f"[RAG] PDF 无文本内容: {file_name}")
                        raise PDFNoTextError()

                    logger.info(f"[RAG] PDF 解析成功: {file_name}, 提取 {len(text_content)} 字符")

                except PDFEncryptedError:
                    raise
                except PDFNoTextError:
                    raise
                except Exception as e:
                    # 捕获 pypdf 相关的所有错误
                    if 'PdfReadError' in type(e).__name__:
                        logger.error(f"[RAG] PDF 解析失败: {file_name}, 错误: {e}")
                        raise PDFCorruptedError(str(e))
                    logger.error(f"[RAG] PDF 处理未知错误: {file_name}, 错误: {e}")
                    raise PDFCorruptedError(str(e))

            # ========== DOCX 处理 ==========
            elif file_ext in ['docx', 'doc']:
                try:
                    docx = _lazy_import_docx()
                    doc = docx.Document(file_path)

                    # 提取段落
                    for para in doc.paragraphs:
                        if para.text.strip():
                            text_content += para.text + "\n"

                    # 提取表格
                    for table in doc.tables:
                        table_text = self._table_to_markdown(table)
                        if table_text.strip():
                            text_content += table_text + "\n"

                    # 检查是否提取到内容
                    if not text_content.strip():
                        logger.warning(f"[RAG] DOCX 无内容: {file_name}")
                        raise DOCXEmptyError()

                    logger.info(f"[RAG] DOCX 解析成功: {file_name}, 提取 {len(text_content)} 字符")

                except DOCXEmptyError:
                    raise
                except Exception as e:
                    # 捕获 docx 相关的所有错误
                    if 'PackageNotFoundError' in type(e).__name__:
                        logger.error(f"[RAG] DOCX 解析失败: {file_name}, 错误: {e}")
                        raise DOCXCorruptedError(str(e))
                    logger.error(f"[RAG] DOCX 处理未知错误: {file_name}, 错误: {e}")
                    raise DOCXCorruptedError(str(e))

            # ========== 图片 OCR 处理 ==========
            elif file_ext in ['jpg', 'jpeg', 'png', 'bmp']:
                try:
                    reader = self._get_ocr_reader()
                    result = reader.readtext(file_path, detail=0)
                    text_content = "\n".join(result)

                    # 检查是否识别到内容
                    if not text_content.strip():
                        logger.warning(f"[RAG] OCR 未识别到文字: {file_name}")
                        raise OCRNoTextError()

                    logger.info(f"[RAG] OCR 识别成功: {file_name}, 识别 {len(text_content)} 字符")

                except OCRNoTextError:
                    raise
                except Exception as e:
                    logger.error(f"[RAG] OCR 识别失败: {file_name}, 错误: {e}")
                    raise OCRFailedError(str(e))

            # ========== 纯文本处理 ==========
            else:
                try:
                    with open(file_path, 'r', encoding='utf-8', errors='strict') as f:
                        text_content = f.read()

                    logger.info(f"[RAG] 文本文件读取成功: {file_name}, {len(text_content)} 字符")

                except UnicodeDecodeError as e:
                    logger.error(f"[RAG] 文本文件编码错误: {file_name}")
                    raise TextEncodingError()
                except Exception as e:
                    logger.error(f"[RAG] 文本文件读取失败: {file_name}, 错误: {e}")
                    raise UnknownProcessingError(str(e))

            # ========== 验证提取的内容 ==========
            if not text_content.strip():
                logger.warning(f"[RAG] 文档内容为空: {file_name}")
                raise EmptyContentError()

        except DocumentProcessingError:
            # 直接向上传递自定义异常
            raise
        except Exception as e:
            # 捕获未预期的异常
            logger.exception(f"[RAG] 文档处理未知错误: {file_name}")
            raise UnknownProcessingError(str(e))

        # ========== SQL 保存 ==========
        try:
            conn = self.sql_db.get_connection()
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO files (file_name, file_path, file_type, file_size, bound_prompt_id, description)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (file_name, file_path, file_ext, len(text_content), bound_prompt_id, description))
            file_id = cursor.lastrowid
            conn.commit()
            conn.close()

            logger.info(f"[RAG] 文件记录已保存: file_id={file_id}, {file_name}")

        except Exception as e:
            logger.error(f"[RAG] SQL 保存失败: {file_name}, 错误: {e}")
            raise UnknownProcessingError(f"数据库保存失败: {str(e)}")

        # ========== 文本分块 ==========
        try:
            chunks = self._chunk_text(text_content)
            logger.info(f"[RAG] 文本分块完成: {len(chunks)} 个块")
        except Exception as e:
            logger.error(f"[RAG] 文本分块失败: {file_name}, 错误: {e}")
            # 清理已保存的文件记录
            try:
                conn = self.sql_db.get_connection()
                cursor = conn.cursor()
                cursor.execute("DELETE FROM files WHERE id = ?", (file_id,))
                conn.commit()
                conn.close()
            except:
                pass
            raise UnknownProcessingError(f"文本分块失败: {str(e)}")

        # ========== 内容去重 ==========
        existing_hashes = {m.get('content_hash') for m in self.vector_store.metadata if m.get('content_hash')}
        unique_chunks = []

        for chunk in chunks:
            chunk_hash = self._calculate_chunk_hash(chunk)
            if chunk_hash not in existing_hashes:
                unique_chunks.append((chunk, chunk_hash))
                existing_hashes.add(chunk_hash)

        if not unique_chunks:
            logger.info(f"[RAG] 所有内容已存在，跳过索引: {file_name}")
            return True

        logger.info(f"[RAG] 去重后: {len(unique_chunks)}/{len(chunks)} 个唯一块")

        # 提取块和哈希
        chunks_to_index = [c[0] for c in unique_chunks]
        chunk_hashes = [c[1] for c in unique_chunks]

        # ========== 向量化 ==========
        # 确保模型已加载（延迟加载）
        if not self._ensure_model_loaded():
            logger.error(f"[RAG] Embedding 模型未加载，无法索引文件: {file_name}")
            raise EmbeddingFailedError("Embedding model not loaded")

        try:
            embeddings_list = self.model.encode(chunks_to_index)
            logger.info(f"[RAG] 向量计算完成: {len(chunks_to_index)} 个向量")
        except Exception as e:
            logger.error(f"[RAG] Embedding 计算失败: {file_name}, 错误: {e}")
            # 清理已保存的文件记录
            try:
                conn = self.sql_db.get_connection()
                cursor = conn.cursor()
                cursor.execute("DELETE FROM files WHERE id = ?", (file_id,))
                conn.commit()
                conn.close()
            except:
                pass
            raise EmbeddingFailedError(str(e))

        # ========== 保存分块和向量 ==========
        try:
            conn = self.sql_db.get_connection()
            cursor = conn.cursor()

            metadatas = []

            for i, (chunk, chunk_hash) in enumerate(unique_chunks):
                # 保存到 SQL chunks 表
                cursor.execute("""
                    INSERT INTO chunks (file_id, chunk_index, content, token_count)
                    VALUES (?, ?, ?, ?)
                """, (file_id, i, chunk, len(chunk)))

                # 准备向量元数据（包含哈希）
                meta = {
                    "file_id": file_id,
                    "bound_prompt_id": bound_prompt_id if bound_prompt_id is not None else 0,
                    "chunk_index": i,
                    "source": file_name,
                    "content_preview": chunk[:50],
                    "content_hash": chunk_hash
                }
                metadatas.append(meta)

            conn.commit()
            conn.close()

            # 保存到向量存储
            self.vector_store.add(embeddings_list.tolist(), metadatas)

            logger.info(f"[RAG] [OK] 文档索引成功: {file_name}, {len(unique_chunks)} 个块已保存")
            return True

        except Exception as e:
            logger.error(f"[RAG] 数据保存失败: {file_name}, 错误: {e}")
            # 清理已保存的数据
            try:
                conn = self.sql_db.get_connection()
                cursor = conn.cursor()
                cursor.execute("DELETE FROM chunks WHERE file_id = ?", (file_id,))
                cursor.execute("DELETE FROM files WHERE id = ?", (file_id,))
                conn.commit()
                conn.close()
            except:
                pass
            raise UnknownProcessingError(f"数据保存失败: {str(e)}")

    def search(self, query: str, bound_prompt_id: int = None, top_k: int = 3, threshold: float = 0.4) -> List[Dict]:
        """检索（带缓存）- 延迟加载模型"""
        # 尝试延迟加载模型
        if not self._ensure_model_loaded():
            last_err = self.rag_status.get('last_error', '未记录错误')
            logger.warning(f"[RAG] 检索跳过 - 模型加载失败: {last_err}")
            return []

        # 检查缓存
        cache_key_pid = bound_prompt_id if bound_prompt_id is not None else 0
        cached_result = self.query_cache.get(query, top_k, cache_key_pid)
        if cached_result is not None:
            logger.debug(f"[RAG] 缓存命中: {query[:30]}...")
            return cached_result

        # 计算查询向量
        query_embedding = self.model.encode([query])[0].tolist()

        target_pid = bound_prompt_id if bound_prompt_id is not None else 0

        def filter_fn(meta):
            pid = meta.get("bound_prompt_id", 0)
            return pid == 0 or pid == target_pid

        results = self.vector_store.search(query_embedding, filter_fn, top_k)

        structured_results = []
        for res in results:
            if res['score'] < threshold:
                continue

            file_id = res['metadata']['file_id']
            chunk_index = res['metadata']['chunk_index']
            source = res['metadata']['source']

            content = self._get_chunk_content(file_id, chunk_index)

            structured_results.append({
                "content": content,
                "source": source,
                "score": res['score']
            })

        # 缓存结果
        self.query_cache.set(query, top_k, cache_key_pid, structured_results)
        logger.debug(f"[RAG] 查询完成并缓存: {query[:30]}...")

        return structured_results

    def _get_chunk_content(self, file_id, chunk_index):
        conn = self.sql_db.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT content FROM chunks WHERE file_id=? AND chunk_index=?", (file_id, chunk_index))
        row = cursor.fetchone()
        conn.close()
        return row['content'] if row else ""

    def _table_to_markdown(self, table) -> str:
        rows = []
        for row in table.rows:
            cells = [cell.text.strip().replace('\n', ' ') for cell in row.cells]
            rows.append(f"| {' | '.join(cells)} |")
        if not rows: return ""
        header_len = len(table.rows[0].cells)
        separator = f"| {' | '.join(['---'] * header_len)} |"
        rows.insert(1, separator)
        return "\n" + "\n".join(rows) + "\n"

    def _chunk_text(self, text: str) -> List[str]:
        RecursiveCharacterTextSplitter = _lazy_import_text_splitter()
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=500, chunk_overlap=100,
            separators=["\n\n", "\n", "。", "！", "？", " ", ""]
        )
        return splitter.split_text(text)

    def delete_file(self, file_id: int) -> bool:
        # 1. SQL check
        conn = self.sql_db.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM files WHERE id = ?", (file_id,))
        if not cursor.fetchone():
            conn.close()
            return False
            
        # 2. Vector delete
        def filter_fn(meta):
            return meta.get("file_id") == file_id
            
        self.vector_store.delete(filter_fn)
        
        # 3. SQL delete
        cursor.execute("DELETE FROM chunks WHERE file_id = ?", (file_id,))
        cursor.execute("DELETE FROM files WHERE id = ?", (file_id,))
        conn.commit()
        conn.close()
        return True

    def get_file_list(self, bound_prompt_id: int = None) -> List:
        conn = self.sql_db.get_connection()
        cursor = conn.cursor()
        if bound_prompt_id:
             cursor.execute("""
                SELECT * FROM files 
                WHERE bound_prompt_id = ? OR bound_prompt_id IS NULL OR bound_prompt_id = 0
                ORDER BY upload_time DESC
             """, (bound_prompt_id,))
        else:
             cursor.execute("SELECT * FROM files ORDER BY upload_time DESC")
        rows = cursor.fetchall()
        conn.close()
        return rows
