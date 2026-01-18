# AI 专家与 RAG 智能回复生成技术文档

## 一、功能概述

AI 专家系统是本项目的核心智能模块，实现了**基于 RAG（检索增强生成）的智能回复生成**。系统通过：
1. **知识库检索** - 从上传的文档中检索相关内容
2. **预设问答匹配** - 优先匹配预设的标准答案
3. **客户意图识别** - 分析客户消息的意图
4. **多版本回复生成** - 生成进取型/保守型/专业型三种风格的回复

---

## 二、系统架构

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              前端 React 组件                                 │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐  │
│  │ InlineReplyGenerator│  │ KnowledgeBaseManager│  │ ReplyGenerator      │  │
│  │ (内联回复生成器)     │  │ (知识库管理UI)      │  │ (回复生成器)        │  │
│  └──────────┬──────────┘  └──────────┬──────────┘  └──────────┬──────────┘  │
└─────────────┼─────────────────────────┼─────────────────────────┼───────────┘
              │ POST /api/ai/generate   │ POST /api/ai/kb/*       │
              ▼                         ▼                         ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         Python Flask API (ai_expert_api.py)                 │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    EnhancedReplyGenerator                            │   │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐   │   │
│  │  │ RAG 检索    │ │ 意图识别    │ │ 客户记忆    │ │ Prompt构建  │   │   │
│  │  │ (KB Manager)│ │ (Intent)    │ │ (Memory)    │ │ (Builder)   │   │   │
│  │  └──────┬──────┘ └─────────────┘ └─────────────┘ └─────────────┘   │   │
│  └─────────┼────────────────────────────────────────────────────────────┘   │
└────────────┼────────────────────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         知识库存储层                                         │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐  │
│  │ SimpleVectorStore   │  │ SQLite Database     │  │ SentenceTransformer │  │
│  │ (向量存储 - Numpy)  │  │ (文件/分块元数据)   │  │ (Embedding模型)     │  │
│  │ vectors.npy         │  │ ai_expert.db        │  │ MiniLM-L12-v2       │  │
│  └─────────────────────┘  └─────────────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DeepSeek API (LLM)                                  │
│                         生成最终回复内容                                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 三、核心类与模块

### 3.1 RAG 核心类

#### 3.1.1 `KnowledgeBaseManager` (python/ai_expert/knowledge_base_manager.py)

**职责**: 知识库管理，包括文档上传、向量化、检索

**关键属性**:
| 属性 | 类型 | 说明 |
|------|------|------|
| `sql_db` | AIExpertDatabase | SQLite 数据库连接 |
| `vector_store` | SimpleVectorStore | 向量存储 |
| `model` | SentenceTransformer | Embedding 模型 (MiniLM-L12-v2) |
| `ocr_reader` | EasyOCR | OCR 图片文字识别 |

**关键方法**:

```python
def add_document(self, file_path: str, bound_prompt_id: int = None) -> bool:
    """
    添加文档到知识库
    流程:
    1. 解析文档内容 (PDF/DOCX/图片/文本)
    2. 文本分块 (chunk_size=500, overlap=100)
    3. 生成向量嵌入 (SentenceTransformer)
    4. 存储到向量库和SQL数据库
    """

def search(self, query: str, bound_prompt_id: int = None, top_k: int = 3, threshold: float = 0.4) -> List[Dict]:
    """
    检索相关知识
    流程:
    1. 将查询文本向量化
    2. 计算余弦相似度
    3. 按 bound_prompt_id 过滤
    4. 返回 top_k 个结果 (score > threshold)
    """
```

#### 3.1.2 `SimpleVectorStore` (python/ai_expert/knowledge_base_manager.py)

**职责**: 基于 Numpy 的轻量级向量存储（替代 ChromaDB）

**存储文件**:
- `vectors.npy` - 向量数据
- `metadata.pkl` - 元数据

**关键方法**:
```python
def add(self, embeddings: List[List[float]], metadatas: List[Dict]):
    """添加向量到存储"""

def search(self, query_embedding: List[float], filter_fn=None, top_k: int = 3) -> List[Dict]:
    """
    余弦相似度搜索
    公式: similarity = (A · B) / (||A|| * ||B||)
    """

def delete(self, filter_fn):
    """删除符合条件的向量"""
```

---

### 3.2 回复生成核心类

#### 3.2.1 `EnhancedReplyGenerator` (python/ai_expert/enhanced_reply_generator.py)

**职责**: 整合所有改进点的增强版回复生成器

**依赖组件**:
| 组件 | 类名 | 职责 |
|------|------|------|
| DeepSeek API | `DeepSeekAdapter` | LLM 调用 |
| 上下文选择 | `SmartContextSelector` | 智能选择对话上下文 |
| 意图识别 | `IntentRecognizer` | 识别客户意图 |
| 客户记忆 | `CustomerMemory` | 客户画像管理 |
| Prompt构建 | `EnhancedPromptBuilder` | 构建 System Prompt |
| 阶段管理 | `ConversationStageManager` | 对话阶段检测 |
| 知识库 | `KnowledgeBaseManager` | RAG 检索 |
| 反馈学习 | `FeedbackLearner` | 用户反馈学习 |
| PII脱敏 | `PIIMasker` | 敏感信息脱敏 |

**核心方法 `generate_three_versions()` 流程**:

```
1. PII 安全脱敏
   └─ 脱敏客户消息和对话历史

2. 智能上下文选择
   └─ 选择最相关的对话历史 (max_tokens=2000)

3. 客户意图识别
   └─ 识别: 咨询/异议/兴趣/成交意向/闲聊/投诉

4. 个性化记忆
   └─ 获取客户画像 (阶段/偏好/历史信息)

5. RAG 知识检索 ⭐
   ├─ 5a. 预设问答匹配 (优先级最高)
   └─ 5b. 向量检索文档知识库

6. Dynamic Few-Shot
   └─ 注入金牌话术作为参考示例

7. 对话阶段检测
   └─ 破冰/需求挖掘/方案推荐/异议处理/促成交易/跟进

8. 构建增强版 System Prompt
   └─ 整合所有上下文信息

9. 并发生成三个版本
   ├─ aggressive (进取型)
   ├─ conservative (保守型)
   └─ professional (专业型)
```


#### 3.2.2 `EnhancedPromptBuilder` (python/ai_expert/enhanced_prompt_builder.py)

**职责**: 构建增强版 System Prompt

**Prompt 结构**:
```
# 🎭 角色定义
# 🎯 业务目标
# 📊 当前对话情境 (阶段/意图/客户画像)
# 💬 话术规范 (语气/长度/表情)
# 📚 产品知识库 ⭐ (RAG检索结果注入此处)
# ⚠️ 禁忌规则
# 🎯 回复策略 (根据意图/阶段动态生成)
# ✅ 参考示例 (Dynamic Few-Shot)
# 📝 输出要求
```

---

### 3.3 辅助模块

| 文件 | 类名 | 职责 |
|------|------|------|
| `intent_recognizer.py` | `IntentRecognizer` | 客户意图识别 |
| `conversation_stage_manager.py` | `ConversationStageManager` | 对话阶段管理 |
| `customer_memory.py` | `CustomerMemory` | 客户记忆/画像 |
| `smart_context_selector.py` | `SmartContextSelector` | 智能上下文选择 |
| `feedback_learner.py` | `FeedbackLearner` | 用户反馈学习 |
| `pii_masker.py` | `PIIMasker` | PII 敏感信息脱敏 |
| `deepseek_adapter.py` | `DeepSeekAdapter` | DeepSeek API 封装 |
| `database.py` | `AIExpertDatabase` | SQLite 数据库操作 |

---

## 四、RAG 数据流详解

### 4.1 文档上传流程

```
用户上传文档 (PDF/DOCX/图片/文本)
        │
        ▼
┌───────────────────────────────────┐
│ KnowledgeBaseManager.add_document │
│ 1. 解析文档内容                   │
│    - PDF: pypdf                   │
│    - DOCX: python-docx            │
│    - 图片: EasyOCR                │
│    - 文本: 直接读取               │
└───────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────┐
│ 文本分块 (Chunking)               │
│ - chunk_size: 500 字符            │
│ - chunk_overlap: 100 字符         │
│ - 分隔符: \n\n, \n, 。, ！, ？    │
└───────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────┐
│ 向量化 (Embedding)                │
│ - 模型: MiniLM-L12-v2 (多语言)    │
│ - 输出: 384维向量                 │
└───────────────────────────────────┘
        │
        ├──────────────────────────────┐
        ▼                              ▼
┌─────────────────────┐    ┌─────────────────────┐
│ SimpleVectorStore   │    │ SQLite Database     │
│ - vectors.npy       │    │ - files 表          │
│ - metadata.pkl      │    │ - chunks 表         │
└─────────────────────┘    └─────────────────────┘
```

### 4.2 知识检索流程

```
客户消息: "WiFi密码是多少？"
        │
        ▼
┌───────────────────────────────────┐
│ 1. 预设问答匹配 (优先级最高)      │
│    db.match_preset_answer()       │
│    - 支持语义匹配                 │
│    - 命中则直接返回标准答案       │
└───────────────────────────────────┘
        │ 未命中
        ▼
┌───────────────────────────────────┐
│ 2. 向量检索 (Vector Search)       │
│    kb_manager.search()            │
│    - 查询向量化                   │
│    - 余弦相似度计算               │
│    - 按 prompt_id 过滤            │
│    - 返回 top_k (threshold>0.35)  │
└───────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────┐
│ 3. 注入到 System Prompt           │
│    knowledge_base = [             │
│      "[官方标准回答] ...",        │
│      "[参考资料: xxx.pdf] ..."    │
│    ]                              │
└───────────────────────────────────┘
        │
        ▼
┌───────────────────────────────────┐
│ 4. DeepSeek API 生成回复          │
│    基于检索到的知识生成回复       │
└───────────────────────────────────┘
```



---

## 五、关键文件清单

### 5.1 后端核心文件

| 文件路径 | 说明 |
|----------|------|
| `python/ai_expert_api.py` | AI 专家 API 路由 |
| `python/ai_expert/enhanced_reply_generator.py` | 增强版回复生成器 (主入口) |
| `python/ai_expert/knowledge_base_manager.py` | **RAG 知识库管理** ⭐ |
| `python/ai_expert/enhanced_prompt_builder.py` | System Prompt 构建器 |
| `python/ai_expert/intent_recognizer.py` | 客户意图识别 |
| `python/ai_expert/conversation_stage_manager.py` | 对话阶段管理 |
| `python/ai_expert/customer_memory.py` | 客户记忆管理 |
| `python/ai_expert/smart_context_selector.py` | 智能上下文选择 |
| `python/ai_expert/deepseek_adapter.py` | DeepSeek API 封装 |
| `python/ai_expert/database.py` | SQLite 数据库操作 |
| `python/ai_expert/feedback_learner.py` | 用户反馈学习 |
| `python/ai_expert/pii_masker.py` | PII 敏感信息脱敏 |

### 5.2 前端核心文件

| 文件路径 | 说明 |
|----------|------|
| `src/components/AIExpert/InlineReplyGenerator.tsx` | 内联回复生成器 |
| `src/components/AIExpert/ReplyGenerator.tsx` | 回复生成器组件 |
| `src/components/AIExpert/KnowledgeBaseManager.tsx` | 知识库管理 UI |

### 5.3 数据存储

| 路径 | 说明 |
|------|------|
| `python/ai_expert.db` | SQLite 数据库 |
| `python/data/vector_store/vectors.npy` | 向量数据 |
| `python/data/vector_store/metadata.pkl` | 向量元数据 |

---

## 六、API 端点

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/ai/generate` | POST | 生成 AI 回复 |
| `/api/ai/kb/upload` | POST | 上传知识库文档 |
| `/api/ai/kb/files` | GET | 获取文件列表 |
| `/api/ai/kb/files/<id>` | DELETE | 删除文件 |
| `/api/ai/kb/search` | POST | 搜索知识库 |
| `/api/ai/prompts` | GET/POST | 管理 AI 专家配置 |
| `/api/ai/presets` | GET/POST | 管理预设问答 |

---

## 七、技术栈

| 组件 | 技术 |
|------|------|
| Embedding 模型 | `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` |
| 向量存储 | Numpy (自定义 SimpleVectorStore) |
| 文本分块 | LangChain `RecursiveCharacterTextSplitter` |
| PDF 解析 | pypdf |
| Word 解析 | python-docx |
| OCR | EasyOCR |
| LLM | DeepSeek API |
| 数据库 | SQLite |

---

## 八、常见问题

**Q1: RAG 检索不到相关内容？**
- 检查文档是否成功上传 (查看 files 表)
- 调低 threshold 参数 (默认 0.4)
- 确认 bound_prompt_id 匹配

**Q2: 向量模型加载失败？**
- 首次运行需要下载模型 (~500MB)
- 检查网络连接或使用离线模型

**Q3: 回复生成慢？**
- 三个版本并发生成 (约 3-5 秒)
- 检查 DeepSeek API 响应时间