---
name: RAG Standards
description: RAG 架构的强制性开发规范，包括分块策略、Embedding 模型规范和检索函数签名要求。
---

# 🔒 RAG 架构强制规范

> **本规范为强制性规则**，AI 在编写或修改 RAG 相关代码时必须遵守。

---

## 📏 强制分块策略

| 参数 | 强制值 | 允许范围 |
|------|--------|----------|
| `chunk_size` | 500 | 300-800 |
| `chunk_overlap` | 100 | 50-150 |

### 分隔符优先级（强制）
```python
separators = ["\n\n", "\n", "。", "！", "？", "；", " ", ""]
```

---

## 🧠 Embedding 模型规范
必须使用完整模型名：`SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')`。
更换模型时必须重新索引所有文档。

---

## 🔍 检索函数强制规范
```python
def search(
    query: str,
    top_k: int = 3,           # 必须有默认值
    threshold: float = 0.35,  # 必须有阈值参数
    bound_prompt_id: int = None  # 必须支持过滤
) -> List[Dict]:
    pass
```

### 返回格式
必须包含 `content`, `score`, `source` 等字段。

---

## ⚠️ 强制检查项
1. **阈值合理性**: 向量检索 (0.25-0.50)，预设问答 (0.65-0.85)。
2. **错误处理**: 检索失败时有 try-catch 和 fallback。
3. **性能**: 使用批量 encode (batch processing)。
4. **日志**: 记录 query、结果数量和最高分数。
