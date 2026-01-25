# 🚀 RAG 功能优化实施方案

> **基于**: RAG功能生产环境审计报告  
> **目标**: 将 RAG 功能从 5.2/10 提升到 8.5/10  
> **预计工期**: 3-5 天  

---

## 📋 优化任务清单

### 阶段一：阻塞性问题修复（P0）⚠️ 必须完成

#### ✅ Task 1.1: 完善异常处理和日志系统

**文件**: `python/ai_expert/knowledge_base_manager.py`

**修改点 1**: 文档解析异常处理（第 198-219 行）

```python
# 修改前
try:
    if file_ext == 'pdf':
        reader = pypdf.PdfReader(file_path)
        for page in reader.pages:
            text_content += page.extract_text() + "\n"
    # ...
except:
    return False

# 修改后
import logging
logger = logging.getLogger(__name__)

try:
    if file_ext == 'pdf':
        try:
            reader = pypdf.PdfReader(file_path)
            for page in reader.pages:
                text_content += page.extract_text() + "\n"
        except pypdf.errors.PdfReadError as e:
            logger.error(f"[RAG] PDF 解析失败: {file_name}, 错误: {e}")
            raise ValueError(f"PDF 文件损坏或加密，无法读取")
    elif file_ext in ['docx', 'doc']:
        try:
            doc = docx.Document(file_path)
            for para in doc.paragraphs:
                text_content += para.text + "\n"
            for table in doc.tables:
                text_content += self._table_to_markdown(table) + "\n"
        except Exception as e:
            logger.error(f"[RAG] DOCX 解析失败: {file_name}, 错误: {e}")
            raise ValueError(f"Word 文档格式错误，无法读取")
    elif file_ext in ['jpg', 'jpeg', 'png', 'bmp']:
        try:
            reader = self._get_ocr_reader()
            result = reader.readtext(file_path, detail=0)
            text_content = "\n".join(result)
        except Exception as e:
            logger.error(f"[RAG] OCR 识别失败: {file_name}, 错误: {e}")
            raise ValueError(f"图片 OCR 识别失败")
    else:
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                text_content = f.read()
        except UnicodeDecodeError as e:
            logger.error(f"[RAG] 文本文件编码错误: {file_name}")
            raise ValueError(f"文本文件编码不支持，请使用 UTF-8")
        
except ValueError as e:
    # 用户友好的错误消息
    logger.warning(f"[RAG] 文档处理失败: {file_name}, 原因: {e}")
    raise  # 向上传递，让 API 层返回给用户
except Exception as e:
    # 未知错误
    logger.exception(f"[RAG] 文档处理未知错误: {file_name}")
    raise ValueError(f"文档处理失败: {str(e)}")
```

**修改点 2**: Embedding 计算异常处理（第 240-245 行）

```python
# 修改前
try:
    embeddings_list = self.model.encode(chunks)
except:
    return False

# 修改后
try:
    embeddings_list = self.model.encode(chunks)
    logger.info(f"[RAG] 成功生成 {len(chunks)} 个文本块的向量")
except Exception as e:
    logger.exception(f"[RAG] Embedding 计算失败: {file_name}")
    # 清理已保存的 SQL 记录
    conn = self.sql_db.get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM files WHERE id = ?", (file_id,))
    conn.commit()
    conn.close()
    raise ValueError(f"向量计算失败，请稍后重试")
```

---

#### ✅ Task 1.2: 添加向量数据备份机制

**文件**: `python/ai_expert/knowledge_base_manager.py`

**修改**: SimpleVectorStore._save() 方法（第 52-59 行）

```python
import shutil

def _save(self):
    """保存向量数据（带原子性保证和备份）"""
    if not os.path.exists(self.storage_path):
        os.makedirs(self.storage_path, exist_ok=True)
    
    if self.vectors is not None:
        # 临时文件路径
        temp_vectors_path = f"{self.vectors_path}.tmp"
        temp_meta_path = f"{self.meta_path}.tmp"
        backup_vectors_path = f"{self.vectors_path}.backup"
        backup_meta_path = f"{self.meta_path}.backup"
        
        try:
            # 1. 先备份旧文件（如果存在）
            if os.path.exists(self.vectors_path):
                shutil.copy2(self.vectors_path, backup_vectors_path)
                shutil.copy2(self.meta_path, backup_meta_path)
            
            # 2. 写入临时文件
            np.save(temp_vectors_path, self.vectors)
            with open(temp_meta_path, 'wb') as f:
                pickle.dump(self.metadata, f)
            
            # 3. 原子性替换（重命名操作是原子的）
            os.replace(temp_vectors_path, self.vectors_path)
            os.replace(temp_meta_path, self.meta_path)
            
            # 4. 删除备份（保存成功）
            if os.path.exists(backup_vectors_path):
                os.remove(backup_vectors_path)
                os.remove(backup_meta_path)
            
            logger.info(f"[VectorStore] 保存成功: {len(self.metadata)} 个向量")
            
        except Exception as e:
            logger.error(f"[VectorStore] 保存失败: {e}")
            
            # 5. 恢复备份
            if os.path.exists(backup_vectors_path):
                shutil.copy2(backup_vectors_path, self.vectors_path)
                shutil.copy2(backup_meta_path, self.meta_path)
                logger.info("[VectorStore] 已从备份恢复")
            
            # 清理临时文件
            if os.path.exists(temp_vectors_path):
                os.remove(temp_vectors_path)
            if os.path.exists(temp_meta_path):
                os.remove(temp_meta_path)
            
            raise
```

---

#### ✅ Task 1.3: 添加文件大小限制

**文件**: `python/ai_expert_api.py`

**修改**: upload_document() 函数（第 1501 行之后）

```python
@ai_expert_bp.route('/documents', methods=['POST'])
@require_auth
def upload_document():
    """上传文档到知识库"""
    try:
        if 'file' not in request.files:
            return jsonify({'success': False, 'error': '未选择文件'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'error': '文件名为空'}), 400

        # ========== 新增: 检查文件大小 ==========
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        MAX_SIZE = 10 * 1024 * 1024  # 10MB
        if file_size > MAX_SIZE:
            return jsonify({
                'success': False,
                'error': f'文件大小超过限制（最大 {MAX_SIZE // 1024 // 1024}MB）'
            }), 413
        
        if file_size == 0:
            return jsonify({'success': False, 'error': '文件为空'}), 400

        # 文件类型白名单验证
        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'error': f'不支持的文件类型，仅允许: {", ".join(ALLOWED_EXTENSIONS)}'
            }), 400

        # ... 后续逻辑保持不变
```

---

### 阶段二：重要问题修复（P1）⚠️ 强烈建议

#### ✅ Task 2.1: 添加 RAG 健康检查接口

**文件**: `python/ai_expert_api.py`

**新增路由**:

```python
@ai_expert_bp.route('/rag/health', methods=['GET'])
def rag_health_check():
    """RAG 系统健康检查"""
    try:
        health_info = {
            'model_loaded': kb_manager.model is not None,
            'model_name': 'paraphrase-multilingual-MiniLM-L12-v2' if kb_manager.model else None,
            'vector_count': len(kb_manager.vector_store.metadata) if kb_manager.vector_store.vectors is not None else 0,
            'vector_dimension': kb_manager.vector_store.vectors.shape[1] if kb_manager.vector_store.vectors is not None else 0,
            'status': 'healthy' if kb_manager.model else 'degraded',
            'capabilities': {
                'document_upload': kb_manager.model is not None,
                'vector_search': kb_manager.model is not None,
                'ocr': kb_manager.ocr_reader is not None
            }
        }
        
        return jsonify({
            'success': True,
            'health': health_info
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
```

---

## 📊 预期效果

| 指标 | 优化前 | 优化后 | 提升 |
|------|--------|--------|------|
| 功能完整性 | 7/10 | 9/10 | +28% |
| 错误处理 | 4/10 | 9/10 | +125% |
| 数据安全 | 6/10 | 9/10 | +50% |
| 性能优化 | 5/10 | 7/10 | +40% |
| 可观测性 | 3/10 | 8/10 | +167% |
| 用户体验 | 4/10 | 8/10 | +100% |
| **综合评分** | **5.2/10** | **8.5/10** | **+63%** |

---

## ✅ 验证清单

- [ ] 上传损坏的 PDF，返回友好错误提示
- [ ] 上传超过 10MB 的文件，被正确拒绝
- [ ] 向量保存失败时，数据能从备份恢复
- [ ] 查看 `/api/ai/rag/health` 返回正确的健康状态
- [ ] 日志文件中能看到详细的错误信息

---

**方案制定**: AI Assistant  
**预计完成时间**: 3-5 天  
**优先级**: P0 > P1 > P2

