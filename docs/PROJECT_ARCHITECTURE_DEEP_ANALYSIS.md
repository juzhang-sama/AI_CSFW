# DT-AI-Helper 项目技术架构深度解析

> 联道AI助手 - 微信智能客服系统完整技术文档
>
> 生成时间: 2025-01

---

## 目录

1. [项目概述](#1-项目概述)
2. [技术栈总览](#2-技术栈总览)
3. [系统架构](#3-系统架构)
4. [核心模块详解](#4-核心模块详解)
5. [RAG 知识库系统](#5-rag-知识库系统)
6. [消息处理流水线](#6-消息处理流水线)
7. [AI 回复生成引擎](#7-ai-回复生成引擎)
8. [客户智能分析系统](#8-客户智能分析系统)
9. [数据存储架构](#9-数据存储架构)
10. [前端架构](#10-前端架构)
11. [API 接口设计](#11-api-接口设计)
12. [部署与运维](#12-部署与运维)

---

## 1. 项目概述

### 1.1 项目定位

DT-AI-Helper（联道AI助手）是一款基于 **Electron + Python** 的微信智能客服系统，专为销售场景设计。核心能力包括：

- **微信消息实时监控**：通过 UI 自动化技术监听微信 PC 客户端消息
- **AI 智能回复生成**：基于 DeepSeek LLM 生成三种风格的回复建议
- **RAG 知识库增强**：支持文档上传，实现基于企业知识的精准回答
- **客户意图识别**：自动识别购买意向、提取联系方式、触发高意向通知
- **自我进化学习**：通过用户反馈持续优化回复质量

### 1.2 核心价值

| 功能 | 价值 |
|------|------|
| 三版本回复 | 激进/保守/专业三种风格，适应不同销售场景 |
| 预设问答 | 高频问题秒回，零 Token 消耗 |
| RAG 增强 | 企业知识库支撑，回答更专业准确 |
| 高意向通知 | 客户留联系方式或表达购买意向时自动提醒 |
| 反馈学习 | 用户修改的回复自动存入"金牌话术库" |

---

## 2. 技术栈总览

### 2.1 前端技术栈

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend Stack                        │
├─────────────────────────────────────────────────────────┤
│  Runtime      │ Electron 30.0.1 (Chromium + Node.js)    │
│  Framework    │ React 18.2.0 + TypeScript 5.2.2         │
│  Build Tool   │ Vite 5.1.6                              │
│  UI Framework │ TailwindCSS 3.4.1                       │
│  State Mgmt   │ React Hooks (useState/useEffect)        │
│  HTTP Client  │ Axios                                   │
│  Icons        │ Lucide React                            │
└─────────────────────────────────────────────────────────┘
```

### 2.2 后端技术栈

```
┌─────────────────────────────────────────────────────────┐
│                    Backend Stack                         │
├─────────────────────────────────────────────────────────┤
│  Language     │ Python 3.10+                            │
│  Web Framework│ Flask 2.0.3 + Flask-CORS                │
│  AI Model     │ DeepSeek Chat API (deepseek-chat)       │
│  Embedding    │ sentence-transformers                   │
│               │ (paraphrase-multilingual-MiniLM-L12-v2) │
│  Vector Store │ SimpleVectorStore (自研, NumPy实现)      │
│  Database     │ SQLite 3 (WAL Mode)                     │
│  UI Automation│ uiautomation + pywin32 + comtypes       │
│  Doc Parser   │ PyMuPDF + python-docx + Pillow          │
└─────────────────────────────────────────────────────────┘
```

### 2.3 关键依赖版本

| 组件 | 版本 | 用途 |
|------|------|------|
| `sentence-transformers` | 2.2.2+ | 文本向量化 |
| `numpy` | 1.24+ | 向量计算 |
| `PyMuPDF` | 1.23+ | PDF 解析 |
| `python-docx` | 0.8.11 | Word 文档解析 |
| `Pillow` | 10.0+ | 图片 OCR 预处理 |
| `uiautomation` | 2.0.18 | Windows UI 自动化 |

---

## 3. 系统架构

### 3.1 整体架构图

```
┌────────────────────────────────────────────────────────────────────┐
│                         Electron Main Process                       │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐  │
│  │ main.ts      │    │ preload.ts   │    │ Python Subprocess    │  │
│  │ (窗口管理)    │    │ (IPC桥接)     │ (api_server.py)      │  │
│  └──────────────┘    └──────────────┘    └──────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
┌─────────────────────────────┐  ┌─────────────────────────────────┐
│      React Frontend         │  │        Python Backend           │
│  ┌───────────────────────┐  │  │  ┌─────────────────────────┐   │
│  │ Dashboard.tsx         │  │  │  │ Flask API Server        │   │
│  │ (主控制台)             │  │  │  │ Port: 5000              │   │
│  ├───────────────────────┤  │  │  ├─────────────────────────┤   │
│  │ MessageCenter.tsx     │◄─┼──┼─►│ AI Expert Module        │   │
│  │ (消息中心)             │  │  │  │ - EnhancedReplyGenerator│   │
│  ├───────────────────────┤  │  │  │ - KnowledgeBaseManager  │   │
│  │ AIExpertConfig.tsx    │  │  │  │ - IntentRecognizer      │   │
│  │ (AI专家配置)           │  │  │  │ - CustomerMemory        │   │
│  ├───────────────────────┤  │  │  ├─────────────────────────┤   │
│  │ KnowledgeBase.tsx     │  │  │  │ WeChat Automation       │   │
│  │ (知识库管理)           │  │  │  │ - MessageListener       │   │
│  └───────────────────────┘  │  │  │ - WeChatAutomation      │   │
└─────────────────────────────┘  │  └─────────────────────────┘   │
                                 └─────────────────────────────────┘
```

### 3.2 进程通信模型

```
┌──────────────┐     IPC      ┌──────────────┐    HTTP     ┌──────────────┐
│   Renderer   │◄────────────►│     Main     │◄───────────►│   Python     │
│   Process    │  (Electron)  │   Process    │  (REST API) │   Backend    │
│  (React UI)  │              │   (Node.js)  │  (Flask)    │              │
└──────────────┘              └──────────────┘             └──────────────┘
```

---

## 4. 核心模块详解

### 4.1 模块依赖关系

```
ai_expert/
├── api_server.py              # Flask 主服务入口
├── ai_expert_api.py           # AI Expert Blueprint (2099行)
│
├── 核心生成模块
│   ├── enhanced_reply_generator.py  # 增强版回复生成器 (核心)
│   ├── reply_generator.py           # 基础回复生成器
│   ├── deepseek_adapter.py          # DeepSeek API 适配器
│   └── prompt_builder.py            # System Prompt 构建器
│
├── RAG 知识库模块
│   ├── knowledge_base_manager.py    # 知识库管理器 (核心)
│   ├── simple_vector_store.py       # 自研向量存储
│   ├── document_processor.py        # 文档解析器
│   └── text_chunker.py              # 文本分块器
│
├── 客户智能分析模块
│   ├── customer_info_extractor.py   # 客户信息提取器
│   ├── customer_memory.py           # 客户记忆管理
│   ├── intent_recognizer.py         # 意图识别器
│   └── notification_service.py      # 高意向通知服务
│
├── 消息处理模块
│   ├── message_queue_manager.py     # 消息队列管理
│   ├── background_processor.py      # 后台预生成处理器
│   └── pii_masker.py                # PII 脱敏处理
│
├── 数据与配置模块
│   ├── database.py                  # SQLite 数据库操作
│   ├── config.py                    # 配置管理
│   └── constants.py                 # 常量定义
│
└── 辅助模块
    ├── auth.py                      # 认证装饰器
    ├── rate_limiter.py              # 限流器
    ├── error_handler.py             # 错误处理
    ├── health_monitor.py            # 健康监控
    └── logger.py                    # 日志配置
```

### 4.2 微信自动化模块

```python
# python/message_listener.py - 消息监听器

class WeChatMessageListener(threading.Thread):
    """
    微信消息监听器 - 基于 UI 自动化

    工作原理:
    1. 通过 uiautomation 定位微信主窗口
    2. 获取会话列表 (ListControl Name='会话')
    3. 每秒扫描一次，检测消息变化
    4. 解析消息格式，提取发送者、内容、未读数
    5. 通过回调函数推送新消息

    关键方法:
    - find_window(): 定位微信窗口 (支持多版本)
    - parse_session_name(): 解析会话项文本
    - scan(): 主扫描循环
    """

    def __init__(self, callback=None, ui_lock=None):
        self.monitor_keyword = '客户'      # 监控关键词
        self.monitor_match_mode = 'contains'  # 匹配模式
        self.last_states = {}              # 状态缓存
        self.pushed_messages = set()       # 已推送消息集合
```

### 4.3 消息发送者判定逻辑

```python
# 判定规则 (v5 增强版):
# 规则1: 未读数 > 0 → 100% 对方消息
# 规则2: 未读数 = 0 + 内容变化 → 检查历史状态
#   - 之前有未读 + 内容变 → 对方新消息
#   - 之前无未读 + 内容变 → 我的消息
# 规则3: 内容未变 → 跳过 (状态刷新)
```

---

## 5. RAG 知识库系统

### 5.1 三阶段匹配架构

```
用户问题
    │
    ▼
┌─────────────────────────────────────────────────────────┐
│              Stage 1: 关键词匹配                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ • 预设问答表精确匹配                              │   │
│  │ • 0 Token 消耗, <1ms 响应                        │   │
│  │ • 匹配成功 → 直接返回预设答案                     │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
    │ 未匹配
    ▼
┌─────────────────────────────────────────────────────────┐
│              Stage 2: 向量相似度匹配                     │
│  ┌──────────────────────────────────────────┐   │
│  │ • Embedding: paraphrase-multilingual-MiniLM     │   │
│  │ • 384 维向量, 余弦相似度计算                      │   │
│  │ • 0 Token 消耗, ~50ms 响应                       │   │
│  │ • 阈值: 文档 0.35 / 预设QA 0.75                  │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
    │ 相似度不足
    ▼
┌─────────────────────────────────────────────────────────┐
│              Stage 3: LLM 语义匹配                       │
│  ┌─────────────────────────────────────────────────┐   │
│  │ • DeepSeek API 语义理解                          │   │
│  │ • 消耗 Token, ~500ms 响应                        │   │
│  │ • 阈值: 0.85                                     │   │
│  │ • 兜底: 无匹配时由 LLM 自由生成                   │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### 5.2 知识库管理器核心实现

```python
# python/ai_expert/knowledge_base_manager.py

class KnowledgeBaseManager:
    """
    RAG 知识库管理器

    核心能力:
    1. 文档上传与解析 (PDF/DOCX/TXT/MD/图片)
    2. 文本分块与向量化
    3. 三阶段检索匹配
    4. 知识库健康监控
    """

    def __init__(self):
        # Embedding 模型 (多语言支持)
        self.model_name = 'paraphrase-multilingual-MiniLM-L12-v2'
        self.embedding_model = SentenceTransformer(self.model_name)

        # 向量存储 (自研实现，替代 ChromaDB)
        self.vector_store = SimpleVectorStore()

        # 文档处理器
        self.document_processor = DocumentProcessor()

        # 分块参数
        self.chunk_size = 500      # 每块 500 字符
        self.chunk_overlap = 100   # 重叠 100 字符

   f search(self, query: str, top_k: int = 3) -> List[Dict]:
        """
        三阶段检索

        Returns:
            [
                {
                    'content': '匹配的文本内容',
                    'score': 0.87,
                    'source': 'document' | 'preset_qa',
                    'metadata': {...}
                }
            ]
        """
```

### 5.3 向量存储实现

```python
# python/ai_expert/simple_vector_store.py

class SimpleVectorStore:
    """
    轻量级向量存储 - 基于 NumPy 实现

    优势:
    - 无外部依赖 (不需要 ChromaDB)
    - 启动快速，内存占用小
    - 支持持久化 (JSON + .npy)

    数据结构:
    - vectors: np.ndarray (N x 384)
    - metadata: List[Dict]
    - id_map: Dict[str, int]
    """

    def add(self, doc_id: str, vector: np.ndarray, metadata: dict):
        """添加向量"""

    def search(self, query_vector: np.ndarray, top_k: int) -> List[Tuple]:
        """余弦相似度搜索"""
        similarities = np.dot(self.vectors, query_vector)
        top_indices = np.argsort(similarities)[-top_k:][::-1]
        return [(self.metadata[i], similarities[i]) for i in top_indices]
```

---

## 6. 消息处理流水线

### 6.1 消息流转全流程

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  微信客户端  │───►│ 消息监听器   │───►│ 消息队列    │───►│ 后台处理器   │
│  (PC版)     │    │ Listener    │    │ Queue       │    │ Processor   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                               │
                   ┌───────────────────────────────────────────┘
                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      AI 回复生成流水线                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ PII脱敏  │─►│ 意图识别  │─►│ RAG检索  │─►│ 回复生成  │            │
│  │ Masker   │  │ Intent   │  │ Search   │  │ Generator │            │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │
└─────────────────────────────────────────────────────────────────────┘
                                                               │
                   ┌───────────────────────────────────────────┘
                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      前端展示与用户交互                              │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  MessageCenter.tsx                                            │  │
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐                       │  │
│  │  │ 激进版  │  │ 保守版  │  │ 专业版  │  ← 用户选择/编辑       │  │
│  │  └─────────┘  └─────────┘  └─────────┘                       │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                                               │
                   ┌───────────────────────────────────────────┘
                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ 发送到微信   │───►│ 反馈记录    │───►│ 金牌话术库  │
│ Automation  │    │ Feedback    │    │ Golden DB   │
└─────────────┘    └─────────────┘    └─────────────┘
```

### 6.2 后台预生成处理器

```python
# python/ai_expert/background_processor.py

class BackgroundProcessor:
    """
    后台异步生成流水线

    工作模式:
    1. 守护线程持续运行
    2. 每 2 秒轮询待处理任务
    3. 批量处理 (每次最多 5 条)
    4. 自动重试失败任务

    状态流转:
    PENDING -> PROCESSING -> COMPLETED/FAILED
    """

    def _run_loop(self):
        while self.running:
            # 1. 获取激活的 AI 专家配置
            active_prompt = self.db.get_active_prompt()

            # 2. 拉取待处理任务
            pending_tasks = self.queue_manager.get_pending_tasks(limit=5)

            # 3. 逐条生成
            for task in pending_tasks:
                self._process_single_task(task, active_prompt)

            time.sleep(2)
```


---

## 7. AI 回复生成引擎

### 7.1 增强版回复生成器

```python
# python/ai_expert/enhanced_reply_generator.py

class EnhancedReplyGenerator:
    """
    增强版 AI 回复生成器 - 系统核心

    核心能力:
    1. 三版本并行生成 (激进/保守/专业)
    2. RAG 知识库增强
    3. 客户记忆上下文注入
    4. PII 自动脱敏
    5. 反馈学习与金牌话术
    """

    def __init__(self, api_key, db, kb_manager=None, wechat_bot=None):
        self.deepseek = DeepSeekAdapter(api_key)
        self.db = db
        self.kb_manager = kb_manager

        # 客户智能分析组件
        self.customer_memory = CustomerMemory(db)
        self.intent_recognizer = IntentRecognizer(self.deepseek)
        self.info_extractor = CustomerInfoExtractor(
            self.customer_memory,
            self.intent_recognizer
        )

        # 通知服务
        self.notification_service = NotificationService(wechat_bot)

        # PII 脱敏器
        self.pii_masker = PIIMasker()

    def generate_three_versions(self, session_id, customer_name,
                                 customer_message, system_prompt_config,
                                 prompt_id, conversation_history):
        """
        生成三个风格版本的回复

        流程:
        1. PII 脱敏处理
        2. 获取客户记忆上下文
        3. RAG 知识库检索
        4. 构建增强 Prompt
        5. 并行调用 LLM 生成三版本
        6. 记录使用统计
        """
```

### 7.2 三版本风格定义

| 版本 | 风格特点 | 适用场景 |
|------|----------|----------|
| **激进版** | 主动推进、强调紧迫感、引导成交 | 高意向客户、促销活动 |
| **保守版** | 温和耐心、详细解答、不施压 | 初次咨询、犹豫客户 |
| **专业版** | 专业术语、数据支撑、建立信任 | B端客户、高价值产品 |

### 7.3 DeepSeek API 适配器

```python
# python/ai_expert/deepseek_adapter.py

class DeepSeekAdapter:
    """
    DeepSeek API 适配器

    配置:
    - Base URL: https://api.deepseek.com/v1
    - Model: deepseek-chat
    - 默认参数: temperature=0.7, max_tokens=1024

    特性:
    - 支持 JSON Mode (json_mode=True)
    - 自动重试机制
    - Token 用量统计
    """

    def chat(self, messages, temperature=0.7, max_tokens=1024, json_mode=False):
        """
        调用 DeepSeek Chat API

        Returns:
            {
                'success': True,
                'content': '回复内容',
                'tokens_used': 150,
                'cost': 0.0015
            }
        """
```

---

## 8. 客户智能分析系统

### 8.1 意图识别器

```python
# python/ai_expert/intent_recognizer.py

class CustomerIntent(Enum):
    """客户意图类型"""
    INQUIRY = "inquiry"      # 咨询
    OBJECTION = "objection"  # 异议
    INTEREST = "interest"    # 感兴趣
    CLOSING = "closing"      # 成交意向
    CHITCHAT = "chitchat"    # 闲聊
    COMPLAINT = "complaint"  # 投诉
    UNKNOWN = "unknown"      # 未知

class ObjectionType(Enum):
    """异议类型"""
    PRICE = "price"          # 价格异议
    TIME = "time"            # 时间异议
    NEED = "need"            # 需求异议
    TRUST = "trust"          # 信任异议
    COMPETITOR = "competitor"# 竞品对比
    AUTHORITY = "authority"  # 决策权异议
```

### 8.2 客户信息提取器

```python
# python/ai_expert/customer_info_extractor.py

class CustomerInfoExtractor:
    """
    客户信息智能提取器

    能力:
    1. 联系方式提取 (手机/邮箱/微信/QQ)
    2. 购买意向识别 (high/medium/low/none)
    3. 客户阶段判定 (cold/warm/hot/customer/lost)
    4. 自动触发高意向通知
    """

    # 购买意向关键词 (按强度分级)
    intent_keywords = {
        'high': [  # 高意向
            '怎么买', '购买', '下单', '付款', '地址', '在哪',
            '营业时间', '预约', '到店'
        ],
        'medium': [  # 中意向
            '详细介绍', '效果怎么样', '案例', '售后', '试用'
        ],
        'low': [  # 低意向
            '了解一下', '看看', '咨询', '多少钱'
        ]
    }

    def analyze_and_update(self, session_id, message, customer_name=None):
        """
        分析消息并自动更新客户记忆

        Returns:
            {
                'contacts_found': {'phone': ['152****4378']},
                'intent_level': 'high',
                'stage_updated': True,
                'new_stage': 'hot',
                'should_notify': True,
                'notification_reasons': ['留下联系方式', '高购买意向']
            }
        """
```

### 8.3 高意向通知服务

```python
# python/ai_expert/notification_service.py

class NotificationService:
    """
    通知服务 - 通过微信文件传输助手发送提醒

    触发条件:
    1. 客户留下联系方式 (手机/微信/QQ)
    2. 检测到高购买意向
    3. 客户阶段升级到 HOT

    通知内容:
    - 客户名称
    - 联系方式 (脱敏)
    - 意向等级
    - 触发原因
    """

    def notify_high_intent_customer(self, session_id, analysis):
        """发送高意向客户通知到文件传输助手"""
```

---

## 9. 数据存储架构

### 9.1 SQLite 数据库设计

```sql
-- 数据库: ai_expert.db (WAL 模式)

-- 1. AI 专家配置表
CREATE TABLE ai_prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,              -- 配置名称
    role_definition TEXT,            -- 角色定义
    business_logic TEXT,             -- 业务逻辑
    tone_style TEXT,                 -- 语气风格
    reply_length TEXT,               -- 回复长度
    emoji_usage TEXT,                -- Emoji 使用
    knowledge_base TEXT,             -- 知识库 (JSON)
    forbidden_words TEXT,            -- 禁用词 (JSON)
    system_prompt TEXT,              -- 完整 System Prompt
    industry TEXT DEFAULT 'General', -- 行业
    is_active BOOLEAN DEFAULT 0,     -- 是否激活
    is_default BOOLEAN DEFAULT 0,    -- 是否默认
    created_at DATETIME,
    updated_at DATETIME
);

-- 2. 对话历史表
CREATE TABLE conversation_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,        -- 会话ID (如 "客户-张三")
    sender TEXT NOT NULL,            -- 发送者
    message TEXT NOT NULL,           -- 消息内容
    timestamp DATETIME,
    is_customer BOOLEAN DEFAULT 1    -- 是否客户消息
);

-- 3. AI 建议记录表
CREATE TABLE ai_suggestions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    prompt_id INTEGER,
    customer_message TEXT,
    suggestion_aggressive TEXT,      -- 激进版
    suggestion_conservative TEXT,    -- 保守版
    suggestion_professional TEXT,    -- 专业版
    selected_type TEXT,              -- 用户选择的版本
    edited_content TEXT,             -- 用户编辑后的内容
    is_sent BOOLEAN DEFAULT 0,
    tokens_used INTEGER DEFAULT 0,
    cost REAL DEFAULT 0.0,
    created_at DATETIME
);

-- 4. 预设问答表
CREATE TABLE preset_qa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id INTEGER NOT NULL,
    question_pattern TEXT NOT NULL,  -- 问题模式
    answer TEXT NOT NULL,            -- 预设答案
    match_type TEXT DEFAULT 'contains',
    priority INTEGER DEFAULT 0,
    hit_count INTEGER DEFAULT 0,     -- 命中次数
    created_at DATETIME
);

-- 5. 金牌话术表 (反馈学习)
CREATE TABLE golden_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id INTEGER,
    user_query TEXT,                 -- 用户问题
    golden_reply TEXT,               -- 金牌回复
    source TEXT,                     -- 来源 (user_edit/accepted)
    created_at DATETIME
);

-- 6. 客户记忆表
CREATE TABLE customer_memory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT UNIQUE NOT NULL,
    customer_name TEXT,
    stage TEXT DEFAULT 'cold',       -- cold/warm/hot/customer/lost
    provided_info TEXT,              -- 提供的信息 (JSON)
    preferences TEXT,                -- 偏好 (JSON)
    notes TEXT,                      -- 备注
    last_intent TEXT,
    created_at DATETIME,
    updated_at DATETIME
);

-- 7. API 使用统计表
CREATE TABLE api_usage_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id INTEGER,
    model_name TEXT,
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    total_tokens INTEGER,
    estimated_cost REAL,
    response_time REAL,
    success BOOLEAN DEFAULT 1,
    error_message TEXT,
    created_at DATETIME
);
```

### 9.2 向量存储文件结构

```
data/
├── vector_store/
│   ├── documents.json       # 文档元数据
│   ├── documents.npy        # 文档向量 (N x 384)
│   ├── preset_qa.json       # 预设问答元数据
│   └── preset_qa.npy        # 预设问答向量
└── uploads/
    └── documents/           # 上传的原始文档
```

---

## 10. 前端架构

### 10.1 页面组件结构

```
src/
├── pages/
│   ├── Dashboard.tsx        # 主控制台 (消息监控入口)
│   ├── AIExpertConfig.tsx   # AI 专家配置页
│   ├── KnowledgeBase.tsx    # 知识库管理页
│   └── Settings.tsx         # 系统设置页
│
├── components/
│   ├── MessageCenter.tsx    # 消息中心 (核心组件)
│   ├── AIExpert/
│   │   ├── InlineReplyGenerator.tsx  # 内联回复生成器
│   │   ├── PresetQAManager.tsx       # 预设问答管理
│   │   └── KeywordRuleEditor.tsx     # 关键词规则编辑
│   ├── KnowledgeBase/
│   │   ├── DocumentUploader.tsx      # 文档上传组件
│   │   └── DocumentList.tsx          # 文档列表
│   └── common/
│       ├── LoadingSpinner.tsx
│       └── ErrorBoundary.tsx
│
├── hooks/
│   ├── useWebSocket.ts      # WebSocket 连接
│   └── useAPI.ts            # API 调用封装
│
└── services/
    └── api.ts               # Axios API 服务
```

### 10.2 核心组件: MessageCenter

```typescript
// src/components/MessageCenter.tsx

interface Message {
  session: string;      // 会话名称
  sender: string;       // 发送者
  content: string;      // 消息内容
  time: string;         // 时间
  is_self: boolean;     // 是否自己发送
  unread: number;       // 未读数
}

const MessageCenter: React.FC = () => {
  // 状态管理
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [aiSuggestions, setAiSuggestions] = useState<{
    aggressive: string;
    conservative: string;
    professional: string;
  }>();

  // WebSocket 实时消息
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:5000/ws');
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      setMessages(prev => [...prev, msg]);
    };
    return () => ws.close();
  }, []);

  // AI 回复生成
  const generateReply = async (customerMessage: string) => {
    const response = await api.post('/api/ai/generate', {
      session_id: selectedSession,
      customer_message: customerMessage,
      conversation_history: messages.slice(-10)
    });
    setAiSuggestions(response.data.suggestions);
  };
};
```

---

## 11. API 接口设计

### 11.1 API 路由总览

| 模块 | 路由前缀 | 说明 |
|------|----------|------|
| AI 专家 | `/api/ai` | AI 回复生成、配置管理 |
| 知识库 | `/api/ai/documents` | 文档上传、RAG 检索 |
| 消息 | `/api/messages` | 消息监控、发送 |
| 系统 | `/api/ai/health` | 健康检查、监控 |

### 11.2 核心 API 接口

```yaml
# AI 回复生成
POST /api/ai/generate
  Request:
    session_id: string          # 会话ID
    customer_message: string    # 客户消息
    conversation_history: []    # 历史记录
    prompt_id?: number          # AI专家ID
    single_version?: boolean    # 单版本模式
    reply_style?: string        # 风格选择
  Response:
    success: boolean
    suggestions:
      aggressive: string
      conservative: string
      professional: string
    is_preset: boolean          # 是否预设答案
    tokens_used: number
    cost: number

# AI 专家配置
GET  /api/ai/prompts           # 获取所有配置
POST /api/ai/prompts           # 创建配置
PUT  /api/ai/prompts/:id       # 更新配置
POST /api/ai/prompts/:id/activate  # 激活配置

# 预设问答
GET  /api/ai/preset-qa?prompt_id=1
POST /api/ai/preset-qa
PUT  /api/ai/preset-qa/:id
DELETE /api/ai/preset-qa/:id

# 知识库文档
POST /api/ai/documents         # 上传文档
GET  /api/ai/documents         # 文档列表
DELETE /api/ai/documents/:id   # 删除文档
POST /api/ai/rag/search        # RAG 检索

# 健康检查
GET /api/ai/health             # 系统健康状态
GET /api/ai/health/metrics     # 性能指标
GET /api/ai/rag/health         # RAG 健康状态
```

### 11.3 限流配置

| 接口 | 限流规则 | 说明 |
|------|----------|------|
| `/api/ai/generate` | 20次/分钟 | AI 生成核心接口 |
| `/api/ai/documents` | 10次/分钟 | 文档上传 |
| `/api/ai/config/initialize` | 5次/分钟 | 初始化配置 |
| `/api/ai/feedback` | 60次/分钟 | 反馈记录 |

---

## 12. 部署与运维

### 12.1 环境要求

```yaml
操作系统: Windows 10/11 (微信 PC 版依赖)
Python: 3.10+
Node.js: 18+
内存: 8GB+ (Embedding 模型需要)
磁盘: 2GB+ (模型缓存)
```

### 12.2 配置文件

```json
// config/ai_config.json
{
  "deepseek_api_key": "sk-xxx",
  "monitor_keyword": "客户",
  "monitor_match_mode": "contains",
  "daily_budget": 10.0,
  "monthly_budget": 200.0,
  "warning_threshold": 0.8
}
```

### 12.3 启动流程

```bash
# 1. 安装依赖
npm install
pip install -r requirements.txt

# 2. 启动开发模式
npm run dev

# 3. 构建生产版本
npm run build
npm run dist
```

### 12.4 日志与监控

```python
# 日志配置
LOG_LEVEL = "INFO"
LOG_FORMAT = "%(asctime)s [%(levelname)s] %(name)s: %(message)s"

# 关键日志点
- [API] 请求/响应日志
- [RAG] 检索匹配日志
- [WeChat] 消息监听日志
- [Background] 后台处理日志
```

---

## 附录

### A. 技术决策记录

| 决策 | 选择 | 原因 |
|------|------|------|
| 向量存储 | SimpleVectorStore | 轻量、无依赖、启动快 |
| Embedding | MiniLM-L12 | 多语言、384维、平衡性能 |
| LLM | DeepSeek | 性价比高、中文优化 |
| UI 自动化 | uiautomation | Windows 原生、稳定 |

### B. 性能指标

| 指标 | 目标值 | 说明 |
|------|--------|------|
| 预设问答响应 | <10ms | 关键词匹配 |
| 向量检索响应 | <100ms | Top-3 检索 |
| AI 生成响应 | <3s | 单版本生成 |
| 消息监听延迟 | <1s | 扫描间隔 |

### C. 安全措施

- PII 自动脱敏 (手机号、身份证等)
- API Key 环境变量存储
- 文件上传白名单校验
- 路径穿越攻击防护
- 限流保护

---

> 文档版本: v1.0
>
> 最后更新: 2025-01
