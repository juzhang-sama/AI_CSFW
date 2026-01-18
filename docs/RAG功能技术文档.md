# RAG 功能技术文档

## 一、RAG 概念解读

### 1.1 什么是 RAG？

**RAG = Retrieval-Augmented Generation（检索增强生成）**

一句话解释：**让 AI 先"查资料"再回答问题，而不是凭记忆瞎编。**

### 1.2 为什么需要 RAG？

| 场景 | 纯 AI（无 RAG） | RAG + AI |
|------|----------------|----------|
| 问公司地址 | 可能瞎编一个地址 | 从知识库找到真实地址 |
| 问产品价格 | 可能说错价格 | 返回最新价格表内容 |
| 问专业问题 | 可能胡说八道 | 基于上传的专业文档回答 |
| 信息更新 | 需要重新训练 AI | 只需更新知识库文档 |

### 1.3 RAG 的三个核心步骤

```
用户问题: "WiFi密码是多少？"
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│ 第1步: R = Retrieval (检索)                             │
│ 去"知识库"里找相关的资料                                 │
│ • 把问题变成"向量"（一串数字）                           │
│ • 在知识库里找最相似的几段内容                           │
└─────────────────────────────────────────────────────────┘
      │ 找到了: "WiFi密码: Hotel2024"
      ▼
┌─────────────────────────────────────────────────────────┐
│ 第2步: A = Augmented (增强)                             │
│ 把找到的资料"塞给" AI                                    │
│ • 告诉 AI: "根据以下资料回答问题"                        │
│ • 资料: [WiFi密码: Hotel2024]                           │
└─────────────────────────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│ 第3步: G = Generation (生成)                            │
│ AI 基于资料，用自然语言回答                              │
│ • 输出: "我们酒店的WiFi密码是 Hotel2024 哦~"            │
└─────────────────────────────────────────────────────────┘
```

---

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              前端 React 组件                                 │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐  │
│  │ InlineReplyGenerator│  │ KnowledgeBaseManager│  │ ReplyGenerator      │  │
│  │ (内联回复生成器)     │  │ (知识库管理UI)      │  │ (回复生成器)        │  │
│  └──────────┬──────────┘  └──────────┬──────────┘  └──────────┬──────────┘  │
└─────────────┼─────────────────────────┼─────────────────────────┼───────────┘
              │ POST /api/ai/generate   │ POST /api/ai/documents  │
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

### 2.2 RAG 检索流程图

```
客户消息: "WiFi密码是多少？"
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│ 1️⃣ 预设问答匹配 (Preset QA) - 三阶段匹配策略            │
│                                                         │
│  阶段1: 关键词匹配 (最快，0 Token)                      │
│    ├─ contains:   pattern in question                  │
│    ├─ exact:      question == pattern                  │
│    └─ startswith: question.startswith(pattern)         │
│                     │ 未命中                            │
│                     ▼                                   │
│  阶段2: 向量相似度匹配 (快速，0 Token)                  │
│    ├─ Embedding: MiniLM-L12-v2 (本地计算)              │
│    └─ 阈值: 余弦相似度 >= 0.75                         │
│                     │ 未命中                            │
│                     ▼                                   │
│  阶段3: LLM 语义匹配 (兜底，消耗 Token)                 │
│    ├─ DeepSeek API 判断语义相似度                      │
│    ├─ 阈值: >= 0.85                                    │
│    └─ 限制: 最多检查前 5 条候选                        │
└─────────────────────────────────────────────────────────┘
      │ 未命中
      ▼
┌─────────────────────────────────────────────────────────┐
│ 2️⃣ 向量检索 (Vector Search)                            │
│    ├─ Embedding: MiniLM-L12-v2 (384维, 多语言)         │
│    ├─ 相似度: 余弦相似度 (阈值 0.35)                    │
│    ├─ 过滤: bound_prompt_id 匹配                       │
│    └─ 返回: top_k=3 个最相关文档块                      │
│                                                         │
│    ⚠️ 待优化: 分片策略、重排序 (详见第五章)             │
└─────────────────────────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│ 3️⃣ 知识注入到 System Prompt                            │
│    knowledge_base = [                                  │
│      "[官方标准回答] WiFi密码是12345678",  ← 预设问答   │
│      "[参考资料: 酒店手册.pdf] 房间WiFi...", ← 向量检索 │
│    ]                                                   │
└─────────────────────────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────────────────────────┐
│ 4️⃣ DeepSeek API 生成回复                               │
│    基于检索到的知识 + 对话上下文 → 生成三个版本回复      │
└─────────────────────────────────────────────────────────┘


---

## 三、核心类详解

### 3.1 `SimpleVectorStore` - 轻量级向量存储

**文件位置**: `python/ai_expert/knowledge_base_manager.py`

**设计决策**: 使用 Numpy 替代 ChromaDB，解决 SQLite 版本兼容性问题

**存储结构**:
```
python/data/vector_store/
├── vectors.npy      # Numpy 数组，形状 (N, 384)
└── metadata.pkl     # Pickle 序列化的元数据列表
```

**核心方法**:

| 方法 | 功能 | 说明 |
|------|------|------|
| `add(embeddings, metadatas)` | 添加向量 | 将新向量追加到存储 |
| `search(query_embedding, filter_fn, top_k)` | 搜索 | 余弦相似度搜索 |
| `delete(filter_fn)` | 删除 | 按条件删除向量 |
| `_load()` | 加载 | 从文件加载向量和元数据 |
| `_save()` | 保存 | 持久化到文件 |

**余弦相似度算法**:
```python
# 公式: similarity = (A · B) / (||A|| * ||B||)
dot_products = np.dot(self.vectors, q_vec)
similarities = dot_products / (d_norms * q_norm)
```

**关键参数**:
| 参数 | 值 | 说明 |
|------|-----|------|
| 向量维度 | 384 | MiniLM-L12-v2 输出维度 |
| 相似度阈值 | 0.35 | 低于此值不返回 |
| top_k | 3 | 默认返回最相关的3个块 |

---

### 3.2 `KnowledgeBaseManager` - 知识库管理器

**文件位置**: `python/ai_expert/knowledge_base_manager.py`

**职责**: 文档上传、文本提取、分块、向量化、检索

**依赖组件**:
| 组件 | 用途 |
|------|------|
| `SentenceTransformer` | 文本向量化 (MiniLM-L12-v2) |
| `SimpleVectorStore` | 向量存储和检索 |
| `AIExpertDatabase` | SQL 元数据存储 |
| `pypdf` | PDF 文本提取 |
| `python-docx` | Word 文档解析 |
| `EasyOCR` | 图片 OCR 识别 |
| `RecursiveCharacterTextSplitter` | 文本分块 |

**核心方法**:

#### `add_document(file_path, bound_prompt_id, description)`
添加文档到知识库，流程：
```
文档上传 → 内容提取 → 文本分块 → 向量化 → 存储
```

#### `search(query, bound_prompt_id, top_k, threshold)`
检索相关知识，流程：
```
查询向量化 → 余弦相似度计算 → 按 prompt_id 过滤 → 返回 top_k 结果
```

**支持的文档类型**:
| 类型 | 解析方式 | 说明 |
|------|----------|------|
| PDF | `pypdf.PdfReader` | 逐页提取文本 |
| DOCX | `python-docx` | 段落 + 表格(转Markdown) |
| 图片 | `EasyOCR` | OCR 识别中英文 |
| 文本 | 直接读取 | txt, md 等 |

**文本分块策略**:
```python
RecursiveCharacterTextSplitter(
    chunk_size=500,      # 每块最大500字符
    chunk_overlap=100,   # 块间重叠100字符，保持上下文连贯
    separators=["\n\n", "\n", "。", "！", "？", " ", ""]
)
```

---

### 3.3 `EnhancedReplyGenerator` - 增强版回复生成器

**文件位置**: `python/ai_expert/enhanced_reply_generator.py`

**职责**: 整合 RAG 检索、意图识别、客户记忆等功能，生成三版本回复

**依赖组件**:
| 组件 | 类名 | 职责 |
|------|------|------|
| DeepSeek API | `DeepSeekAdapter` | LLM 调用 |
| 知识库 | `KnowledgeBaseManager` | RAG 检索 |
| 上下文选择 | `SmartContextSelector` | 智能选择对话上下文 |
| 意图识别 | `IntentRecognizer` | 识别客户意图 |
| 客户记忆 | `CustomerMemory` | 客户画像管理 |
| Prompt构建 | `EnhancedPromptBuilder` | 构建 System Prompt |
| 阶段管理 | `ConversationStageManager` | 对话阶段检测 |
| 反馈学习 | `FeedbackLearner` | 用户反馈学习 |
| PII脱敏 | `PIIMasker` | 敏感信息脱敏 |

**核心方法 `generate_three_versions()` 中的 RAG 逻辑**:

```python
# ========== RAG 检索知识库与预设问答 ==========
retrieved_knowledge = []

# 1. 首先尝试匹配"预设问答" (优先级最高)
preset_answer = self.db.match_preset_answer(
    prompt_id=prompt_id,
    question=masked_customer_message,
    deepseek_adapter=self.deepseek  # 启用语义匹配
)
if preset_answer:
    retrieved_knowledge.append(f"[官方标准回答] {preset_answer}")

# 2. 检索文档知识库 (Vector Search)
if self.kb_manager:
    results = self.kb_manager.search(
        query=masked_customer_message,
        bound_prompt_id=prompt_id,
        top_k=3,
        threshold=0.35
    )
    for res in results:
        knowledge_item = f"[参考资料: {res['source']}] {res['content']}"
        retrieved_knowledge.append(knowledge_item)

# 3. 合并检索到的知识到配置中
system_prompt_config['knowledge_base'] = retrieved_knowledge + current_kb
```

---

### 3.4 `AIExpertDatabase` - 预设问答匹配

**文件位置**: `python/ai_expert/database.py`

**核心方法 `match_preset_answer()`**:

**三阶段匹配策略**（2024-01 更新）：

```
┌─────────────────────────────────────────────────────────┐
│ 阶段1: 关键词匹配 (最快，0 Token)                       │
│ ├─ contains:   pattern in question                     │
│ ├─ exact:      question == pattern                     │
│ └─ startswith: question.startswith(pattern)            │
└─────────────────────────────────────────────────────────┘
         │ 未命中
         ▼
┌─────────────────────────────────────────────────────────┐
│ 阶段2: 向量相似度匹配 (快速，0 Token，本地计算)         │
│ ├─ 使用 SentenceTransformer 计算 embedding             │
│ ├─ 余弦相似度计算                                      │
│ └─ 阈值: >= 0.75 命中                                  │
└─────────────────────────────────────────────────────────┘
         │ 未命中
         ▼
┌─────────────────────────────────────────────────────────┐
│ 阶段3: LLM 语义匹配 (兜底，消耗 Token)                  │
│ ├─ 调用 DeepSeek API 判断语义相似度                    │
│ ├─ 阈值: >= 0.85 命中                                  │
│ └─ 限制: 最多检查前 5 条候选 (避免过多 API 调用)       │
└─────────────────────────────────────────────────────────┘
```

**代码逻辑**:
```python
def match_preset_answer(self, prompt_id, question, deepseek_adapter=None, embedding_model=None):
    # 阶段1: 关键词匹配 (最快)
    for qa in qa_list:
        if match_type == 'contains' and pattern in question:
            return qa['answer']
        elif match_type == 'exact' and question == pattern:
            return qa['answer']
        elif match_type == 'startswith' and question.startswith(pattern):
            return qa['answer']

    # 阶段2: 向量相似度匹配 (快速，本地)
    if embedding_model:
        question_embedding = embedding_model.encode([question])[0]
        for qa in qa_list:
            pattern_embedding = embedding_model.encode([qa['question_pattern']])[0]
            similarity = cosine_similarity(question_embedding, pattern_embedding)
            if similarity >= 0.75:
                return qa['answer']

    # 阶段3: LLM 语义匹配 (兜底)
    if deepseek_adapter:
        for qa in qa_list[:5]:  # 限制最多5条
            similarity = deepseek_adapter.check_similarity(question, pattern)
            if similarity >= 0.85:
                return qa['answer']

    return None
```

**性能对比**:

| 阶段 | 方法 | 速度 | Token消耗 | 适用场景 |
|------|------|------|-----------|----------|
| 1️⃣ | 关键词匹配 | ⚡ <1ms | 0 | 精确问题、固定话术 |
| 2️⃣ | 向量相似度 | 🚀 ~50ms | 0 | 相似表述、同义词 |
| 3️⃣ | LLM 语义 | 🐢 ~500ms | ~100 | 复杂语义、兜底 |

---

### 3.5 `DeepSeekAdapter` - 语义相似度判断

**文件位置**: `python/ai_expert/deepseek_adapter.py`

**核心方法 `check_similarity()`**:

```python
def check_similarity(self, text1: str, text2: str) -> float:
    """使用 LLM 判断两句话的语义相似度 (0.0 - 1.0)"""

    # 完全相同直接返回 1.0
    if text1.strip() == text2.strip():
        return 1.0

    sys_prompt = "判断两句话的语义相似度，返回0.0到1.0之间的数值"

    result = self.chat(
        messages=[...],
        temperature=0.1,  # 低温度获得稳定输出
        max_tokens=10
    )

    # 提取数字
    match = re.search(r"0\.\d+|1\.0|1|0", content)
    return float(match.group()) if match else 0.0
```

---

### 3.6 `EnhancedPromptBuilder` - 知识注入到 Prompt

**文件位置**: `python/ai_expert/enhanced_prompt_builder.py`

**核心方法 `_build_knowledge_section()`**:

将检索到的知识格式化为 Prompt 的一部分：

```python
def _build_knowledge_section(self, config: Dict) -> str:
    knowledge = config.get('knowledge_base')

    parts = ["# 📚 产品知识库"]
    for item in knowledge:
        name = item.get('name', item.get('topic', ''))
        details = item.get('details', '')
        parts.append(f"\n**{name}**")
        parts.append(details)

    return "\n".join(parts)
```

**输出约束（防止幻觉）**:
```
- 回复必须严格基于【产品知识库】和【参考示例】
- 如果知识库中没有相关信息，诚实告知客户
- 严禁自编地址、链接等敏感数据
```


---

## 四、数据库表结构

### 4.1 文件表 (files)
```sql
CREATE TABLE files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT NOT NULL,        -- pdf, docx, txt, image
    file_size INTEGER,
    bound_prompt_id INTEGER,        -- 绑定的AI专家配置，NULL=全局
    upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    description TEXT
);
```

### 4.2 文本块表 (chunks)
```sql
CREATE TABLE chunks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_id INTEGER NOT NULL,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    token_count INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (file_id) REFERENCES files(id)
);
```

### 4.3 预设问答表 (preset_qa)
```sql
CREATE TABLE preset_qa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id INTEGER NOT NULL,
    question_pattern TEXT NOT NULL,
    answer TEXT NOT NULL,
    match_type TEXT DEFAULT 'contains',  -- contains, exact, startswith
    priority INTEGER DEFAULT 0,
    usage_count INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 五、API 端点

| 端点 | 方法 | 功能 | 参数 |
|------|------|------|------|
| `/api/ai/documents` | POST | 上传文档 | file, bound_prompt_id, description |
| `/api/ai/documents` | GET | 获取文档列表 | bound_prompt_id (可选) |
| `/api/ai/documents/<id>` | DELETE | 删除文档 | doc_id |
| `/api/ai/generate` | POST | 生成回复 (内部调用 RAG) | session_id, customer_message, prompt_id |

---

## 六、关键文件清单

| 文件路径 | 说明 |
|----------|------|
| `python/ai_expert/knowledge_base_manager.py` | **RAG 核心** - 知识库管理、向量检索 |
| `python/ai_expert/enhanced_reply_generator.py` | 回复生成主入口，整合 RAG 检索 |
| `python/ai_expert/enhanced_prompt_builder.py` | 构建 System Prompt，注入检索结果 |
| `python/ai_expert/database.py` | 预设问答匹配、数据库操作 |
| `python/ai_expert/deepseek_adapter.py` | DeepSeek API 封装、语义相似度 |
| `python/ai_expert_api.py` | Flask API 路由 |
| `src/components/AIExpert/KnowledgeBaseManager.tsx` | 前端知识库管理 UI |

---

## 七、技术栈

| 组件 | 技术 | 说明 |
|------|------|------|
| Embedding 模型 | `paraphrase-multilingual-MiniLM-L12-v2` | 384维，支持中英文 |
| 向量存储 | Numpy (SimpleVectorStore) | 轻量级，替代 ChromaDB |
| 文本分块 | LangChain `RecursiveCharacterTextSplitter` | 500字/块，100字重叠 |
| PDF 解析 | pypdf | 提取 PDF 文本 |
| Word 解析 | python-docx | 解析段落和表格 |
| OCR | EasyOCR | 图片文字识别 |
| LLM | DeepSeek API | 生成回复、语义匹配 |
| 数据库 | SQLite | 存储元数据 |

---

## 八、代码调用链

```
用户发送消息
    │
    ▼
ai_expert_api.py: /api/ai/generate
    │
    ▼
EnhancedReplyGenerator.generate_three_versions()
    │
    ├─► db.match_preset_answer()              # 预设问答匹配 (三阶段)
    │       ├─► 阶段1: 关键词匹配              # contains/exact/startswith
    │       ├─► 阶段2: 向量相似度匹配          # embedding_model.encode()
    │       └─► 阶段3: LLM 语义匹配 (兜底)     # deepseek.check_similarity()
    │
    ├─► kb_manager.search()                   # 向量检索
    │       ├─► model.encode(query)           # 查询向量化
    │       └─► vector_store.search()         # 余弦相似度搜索
    │
    ├─► prompt_builder.build_system_prompt()
    │       └─► _build_knowledge_section()    # 注入检索结果
    │
    └─► deepseek.chat()                       # 生成回复
```

---

## 九、当前实现的优缺点

### ✅ 优点
1. **轻量级**: 不依赖外部向量数据库 (ChromaDB)，使用 Numpy 实现
2. **多语言支持**: MiniLM-L12-v2 支持中英文混合检索
3. **三级检索**: 关键词匹配(最快) + 向量匹配(快速) + LLM语义(兜底)
4. **Prompt 绑定**: 知识库可绑定特定 AI 专家配置，实现多场景隔离
5. **防幻觉设计**: Prompt 中明确约束不能编造信息
6. **批量导入**: 支持 Excel 批量导入预设问答

### ⚠️ 潜在改进点
1. **向量存储效率**: 大规模数据时 Numpy 全量加载可能慢
2. **分块策略**: 固定 500 字符可能切断语义完整性
3. **无重排序**: 检索结果直接使用，没有 Reranker 二次排序
4. **预设问答向量缓存**: 每次匹配都重新计算 embedding，可优化

---

## 十、RAG 系统待深入讨论的话题

> 📌 **当前进度**: 已完成知识库"消化"内容的形式确定（支持的文件类型）。
> 以下话题待后续讨论和优化。

### 10.1 分片策略 (Chunking)

**当前实现**: 固定 500 字符，100 字符重叠

**待讨论问题**:
- [ ] 如何避免切断语义完整性？
- [ ] 是否需要按段落/句子智能分片？
- [ ] 不同类型文档（表格、列表、代码）是否需要不同策略？
- [ ] 分片大小对检索效果的影响？

**可选方案**:
| 方案 | 说明 | 优点 | 缺点 |
|------|------|------|------|
| 固定长度 | 当前方案，500字符 | 简单 | 可能切断语义 |
| 句子分片 | 按句号分割 | 语义完整 | 长句问题 |
| 段落分片 | 按段落分割 | 结构清晰 | 段落长度不一 |
| 语义分片 | LLM 辅助分片 | 最优 | 成本高 |

### 10.2 索引策略 (Indexing)

**当前实现**: 简单向量索引，全量加载到内存

**待讨论问题**:
- [ ] 大规模数据（>10万条）时的索引效率？
- [ ] 是否需要引入 HNSW/IVF 等近似最近邻算法？
- [ ] 增量索引 vs 全量重建？
- [ ] 多字段索引（标题、内容、元数据）？

### 10.3 召回策略 (Retrieval)

**当前实现**: 单一向量召回，top_k=3，阈值 0.35

**待讨论问题**:
- [ ] 混合检索：向量 + 关键词 (BM25) 结合？
- [ ] 多路召回：不同策略召回后合并？
- [ ] 动态 top_k：根据相似度分布自适应？
- [ ] 父子文档检索：召回小块，返回大块上下文？

### 10.4 重排序 (Reranking)

**当前实现**: 无重排序，直接使用召回结果

**待讨论问题**:
- [ ] 是否需要引入 Cross-Encoder 重排序？
- [ ] 重排序模型选择（BGE-Reranker、Cohere 等）？
- [ ] 重排序的性能开销是否可接受？

**重排序流程**:
```
召回 top_k=20 候选
      │
      ▼
Cross-Encoder 精排
      │
      ▼
返回 top_k=3 最终结果
```

### 10.5 生成策略 (Generation)

**当前实现**: 检索结果直接注入 System Prompt

**待讨论问题**:
- [ ] 检索结果如何更好地融入 Prompt？
- [ ] 多个检索结果的排列顺序？
- [ ] 是否需要对检索结果进行摘要/压缩？
- [ ] 如何处理检索结果与问题不相关的情况？

### 10.6 评估与监控

**当前实现**: 无系统化评估

**待讨论问题**:
- [ ] 如何评估检索质量（召回率、准确率）？
- [ ] 如何评估生成质量（相关性、准确性）？
- [ ] 是否需要建立测试集？
- [ ] 线上监控指标有哪些？

---

## 十一、版本更新记录

| 日期 | 版本 | 更新内容 |
|------|------|----------|
| 2024-01 | v1.0 | 初始 RAG 实现，两阶段预设问答匹配 |
| 2024-01 | v1.1 | 预设问答升级为三阶段匹配（+向量匹配） |
| 2024-01 | v1.1 | 新增 Excel 批量导入预设问答功能 |

