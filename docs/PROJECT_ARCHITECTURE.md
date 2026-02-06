# DT-AI-Helper 项目架构文档

## 1. 项目概述

**DT-AI-Helper** 是一款基于 DeepSeek AI 和 RAG（检索增强生成）技术的微信智能客服助手桌面应用。它能够实时监听微信消息，自动识别客户意图，并生成专业的销售回复建议。

### 1.1 核心价值
- 🤖 **AI 驱动回复生成**：基于 DeepSeek 大模型，生成三种风格（激进/保守/专业）的回复建议
- 📚 **RAG 知识库增强**：支持上传产品文档，AI 回复时自动检索相关知识
- 🎯 **客户意图识别**：自动识别咨询、异议、成交意向等客户意图
- 💾 **客户记忆系统**：记录客户偏好、历史交互，实现个性化服务
- 🔄 **自动回复模式**：支持配置自动回复，解放人工

### 1.2 技术栈总览

| 层级 | 技术选型 |
|------|----------|
| 桌面框架 | Electron 30.x |
| 前端 | React 18 + TypeScript + Tailwind CSS |
| 后端 | Python Flask |
| 数据库 | SQLite (WAL 模式) |
| AI 模型 | DeepSeek Chat API |
| 向量嵌入 | Sentence Transformers (paraphrase-multilingual-MiniLM-L12-v2) |
| UI 自动化 | uiautomation (Windows) |
| 实时通信 | SSE (Server-Sent Events) |

---

## 2. 系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        Electron 主进程                           │
│  ┌─────────────────┐    ┌─────────────────────────────────────┐ │
│  │   main.ts       │    │         Python Backend              │ │
│  │  - 窗口管理      │    │  (api_server.py + PyInstaller)     │ │
│  │  - 进程管理      │    │                                     │ │
│  └────────┬────────┘    └──────────────┬──────────────────────┘ │
│           │                            │                         │
└───────────┼────────────────────────────┼─────────────────────────┘
            │                            │
            ▼                            ▼
┌─────────────────────┐      ┌─────────────────────────────────────┐
│   React 渲染进程     │ SSE  │          Flask API Server          │
│  ┌───────────────┐  │◄────►│  ┌─────────────────────────────────┐│
│  │  Dashboard    │  │      │  │        AI Expert Module         ││
│  │  AIExpert     │  │ HTTP │  │  - EnhancedReplyGenerator       ││
│  │  Analytics    │  │◄────►│  │  - IntentRecognizer             ││
│  │  Settings     │  │      │  │  - CustomerMemory               ││
│  └───────────────┘  │      │  │  - KnowledgeBaseManager (RAG)   ││
│                     │      │  └─────────────────────────────────┘│
│  ┌───────────────┐  │      │  ┌─────────────────────────────────┐│
│  │MessageContext │  │      │  │     WeChat Automation           ││
│  │ (全局状态)     │  │      │  │  - MessageListener              ││
│  └───────────────┘  │      │  │  - WeChatAutomation             ││
└─────────────────────┘      │  └─────────────────────────────────┘│
                             │  ┌─────────────────────────────────┐│
                             │  │        SQLite Database          ││
                             │  │  (WAL Mode, 多表结构)            ││
                             │  └─────────────────────────────────┘│
                             └─────────────────────────────────────┘
                                            │
                                            ▼
                             ┌─────────────────────────────────────┐
                             │         DeepSeek API               │
                             │    (云端大语言模型服务)              │
                             └─────────────────────────────────────┘
```

### 2.2 目录结构

```
DT-AI-Helper/
├── electron/                 # Electron 主进程
│   └── main.ts              # 主进程入口，管理窗口和 Python 后端
├── src/                      # React 前端源码
│   ├── App.tsx              # 应用入口，认证流程
│   ├── pages/               # 页面组件
│   │   ├── Dashboard.tsx    # 主控制台
│   │   ├── AIExpertConfig.tsx # AI 专家配置
│   │   ├── AnalyticsPage.tsx  # 数据分析
│   │   └── Settings.tsx     # 系统设置
│   ├── components/          # 通用组件
│   │   ├── MessageCenter.tsx # 消息中心
│   │   └── AIExpert/        # AI 专家相关组件
│   ├── contexts/            # React Context
│   │   └── MessageContext.tsx # 全局消息状态
│   └── services/            # API 服务
│       └── api.ts           # HTTP 请求封装
├── python/                   # Python 后端
│   ├── api_server.py        # Flask 主服务
│   ├── ai_expert_api.py     # AI 专家 API 蓝图
│   ├── message_listener.py  # 微信消息监听
│   ├── wechat_auto.py       # 微信 UI 自动化
│   └── ai_expert/           # AI 专家核心模块
│       ├── database.py      # 数据库管理
│       ├── deepseek_adapter.py # DeepSeek API 适配
│       ├── enhanced_reply_generator.py # 回复生成器
│       ├── knowledge_base_manager.py   # RAG 知识库
│       ├── intent_recognizer.py        # 意图识别
│       └── customer_memory.py          # 客户记忆
├── config/                   # 配置文件
│   └── ai_config.json       # AI 配置（API Key 等）
└── package.json             # Node.js 依赖
```

---

## 3. 核心模块详解

### 3.1 后端模块 (Python)

#### 3.1.1 API Server (`api_server.py`)
**职责**：Flask 应用主入口，负责路由注册、中间件配置、消息队列管理

**核心功能**：
- 注册 `ai_expert_bp`、`friend_bp` 等蓝图
- CORS 跨域配置
- 全局许可证检查中间件
- SSE 消息流端点 `/api/messages/stream`
- JWT 认证端点 (`/api/auth/register`, `/api/auth/login`, `/api/auth/verify`)
- 消息监听器 Watchdog（自动重启）

#### 3.1.2 AI Expert API (`ai_expert_api.py`)
**职责**：AI 专家功能的 RESTful API 蓝图，约 2100 行代码

**核心端点**：
| 端点 | 方法 | 功能 |
|------|------|------|
| `/api/ai/generate` | POST | 生成 AI 回复（支持单版本/三版本模式） |
| `/api/ai/prompts` | GET/POST | AI 专家配置 CRUD |
| `/api/ai/prompts/<id>/full-update` | PUT | 完整更新专家配置 |
| `/api/ai/record-selection` | POST | 记录用户选择的回复版本 |
| `/api/ai/record-modification` | POST | 记录用户修改的回复 |
| `/api/ai/documents` | GET/POST/DELETE | RAG 文档管理 |
| `/api/ai/analytics/dashboard` | GET | 数据分析看板 |
| `/api/ai/customers/export` | GET | 客户数据导出 |

**初始化组件**：
```python
db = AIExpertDatabase()
prompt_builder = PromptBuilder()
template_loader = TemplateLoader()
kb_manager = KnowledgeBaseManager(db)
message_queue_manager = MessageQueueManager(db)
analytics_manager = AnalyticsManager(db)
```

#### 3.1.3 消息监听器 (`message_listener.py`)
**职责**：实时监听微信消息，解析并推送到消息队列

**核心类**：`WeChatMessageListener`
- 线程化运行，持续监控微信窗口
- 解析 WeChat NT 版本的 ListItem 名称格式
- 支持多种关键词匹配模式：`startswith`、`contains`、`exact`
- 消息方向检测（自己发送 vs 客户发送）基于未读数变化
- 热加载配置文件 `ai_config.json`

**消息解析流程**：
```
微信窗口 → ListItem 遍历 → 关键词过滤 → 消息解析 → 队列推送 → SSE 广播
```

#### 3.1.4 微信自动化 (`wechat_auto.py`)
**职责**：Windows UI 自动化控制微信客户端

**核心类**：`WeChatAutomation`

**主要方法**：
| 方法 | 功能 |
|------|------|
| `send_message(who, message)` | 发送消息（智能拆分、剪贴板输入、验证） |
| `add_friend(wechat_id, remark_prefix)` | 自动添加好友流程 |
| `activate()` | 激活微信窗口 |
| `get_current_chat_title()` | 获取当前聊天标题 |

**特性**：
- 线程安全：使用 `threading.RLock` 保护 UI 操作
- 拟人化延迟：随机等待时间防止封号
- 智能消息拆分：超过 60 字自动分段发送
- 多版本兼容：支持中英文微信、NT 版本

#### 3.1.5 增强回复生成器 (`enhanced_reply_generator.py`)
**职责**：AI 回复生成的核心引擎，整合所有智能功能

**核心类**：`EnhancedReplyGenerator`

**生成流程**：
```
1. PII 脱敏 → 2. 上下文选择 → 3. 意图识别 → 4. 客户信息分析
     ↓              ↓              ↓              ↓
5. 客户记忆 → 6. RAG 检索 → 7. Few-Shot 注入 → 8. 阶段检测
     ↓              ↓              ↓              ↓
9. Prompt 构建 → 10. 并发生成三版本 → 11. 返回结果
```

**集成组件**：
- `PIIMasker`：敏感信息脱敏
- `SmartContextSelector`：智能上下文裁剪
- `IntentRecognizer`：客户意图识别
- `CustomerMemory`：客户记忆管理
- `KnowledgeBaseManager`：RAG 知识库检索
- `FeedbackLearner`：反馈学习
- `ConversationStageManager`：对话阶段管理
- `NotificationService`：高意向客户通知

#### 3.1.6 知识库管理器 (`knowledge_base_manager.py`)
**职责**：RAG 系统核心，管理文档向量化和语义检索

**核心类**：`KnowledgeBaseManager`

**支持的文档类型**：
- PDF（使用 pypdf）
- DOCX（使用 python-docx）
- 图片 OCR（使用 easyocr）
- 纯文本

**关键特性**：
- **懒加载**：ML 依赖延迟加载，加速启动
- **向量存储**：`SimpleVectorStore` 基于 numpy 实现
- **查询缓存**：`QueryCache` 支持 LRU + TTL
- **内容去重**：基于 hash 的文档去重
- **Embedding 模型**：`paraphrase-multilingual-MiniLM-L12-v2`

**检索流程**：
```
用户查询 → 向量化 → 相似度计算 → Top-K 召回 → 阈值过滤 → 返回结果
```

#### 3.1.7 数据库管理 (`database.py`)
**职责**：SQLite 数据库操作封装

**核心类**：`AIExpertDatabase`

**主要数据表**：
| 表名 | 用途 |
|------|------|
| `ai_prompts` | AI 专家配置 |
| `conversation_history` | 对话历史 |
| `ai_suggestions` | AI 建议记录 |
| `favorite_replies` | 收藏话术 |
| `api_usage_stats` | API 使用统计 |
| `customer_memory` | 客户记忆 |
| `message_queue` | 消息队列 |
| `files` / `chunks` | RAG 文档存储 |

**特性**：
- WAL 模式支持并发读写
- 上下文管理器模式 (`get_cursor()`)
- 自动事务管理

### 3.2 前端模块 (React + TypeScript)

#### 3.2.1 应用入口 (`App.tsx`)
**职责**：应用启动流程控制

**启动阶段**：
```
1. 认证检查（带重试，最多 180 次等待后端启动）
     ↓
2. 未认证 → 显示 LoginPage
     ↓
3. 已认证 → 检查首次运行
     ↓
4. 首次运行 → 显示 FirstRunWizard
     ↓
5. 正常启动 → 渲染 MainLayout + 页面路由
```

**页面路由**：
- `dashboard`：主控制台
- `ai-expert`：AI 专家配置
- `analytics`：数据分析
- `friend-add`：批量加好友
- `settings`：系统设置

#### 3.2.2 消息上下文 (`MessageContext.tsx`)
**职责**：全局消息状态管理，SSE 连接维护

**核心状态**：
```typescript
interface MessageContextType {
    sessions: Record<string, ChatSession>;  // 会话列表
    activeSessionId: string | null;         // 当前选中会话
    isConnected: boolean;                   // SSE 连接状态
    autoReplyConfig: AutoReplyConfig;       // 自动回复配置
    toasts: ToastMessage[];                 // 通知消息
}
```

**自动回复流程**：
```
新消息到达 → 防抖等待 → 获取 AI 专家 → 调用生成 API → 发送消息
```

**特性**：
- SSE 断线自动重连
- 会话数据 localStorage 持久化
- 自动回复防抖机制

#### 3.2.3 消息中心 (`MessageCenter.tsx`)
**职责**：消息列表展示和交互

**功能**：
- 会话列表（按最后消息时间排序）
- 消息气泡展示
- 内联回复生成器
- 自动回复控制面板
- 会话/消息删除

#### 3.2.4 API 服务 (`api.ts`)
**职责**：HTTP 请求封装

**核心函数**：
```typescript
apiFetch(endpoint, options)      // 通用请求
apiUploadFile(endpoint, formData) // 文件上传
apiGet<T>(endpoint)              // GET 请求
apiPost<T>(endpoint, data)       // POST 请求
```

**API 端点常量**：
```typescript
API_ENDPOINTS = {
    AI_GENERATE: '/api/ai/generate',
    AI_PROMPTS: '/api/ai/prompts',
    MESSAGE_STREAM: '/api/messages/stream',
    // ...
}
```

---

## 4. 数据流与业务逻辑

### 4.1 消息处理流程

```
┌─────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  微信客户端  │───►│ MessageListener │───►│  Message Queue  │
└─────────────┘    └─────────────────┘    └────────┬────────┘
                                                   │ SSE
                                                   ▼
┌─────────────┐    ┌─────────────────┐    ┌─────────┐
│  微信客户端  │◄───│ WeChatAutomation│◄───│  React 前端     │
└─────────────┘    └─────────────────┘    └─────────────────┘
```

### 4.2 AI 回复生成流程

```
用户点击"生成回复"
        │
        ▼
┌───────────────────┐
│ 1. PII 脱敏处理    │  ← 手机号、身份证等敏感信息掩码
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 2. 上下文智能裁剪  │  ← 保留最相关的历史消息
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 3. 客户意图识别    │  ← 咨询/异议/成交意向/闲聊
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 4. RAG 知识检索    │  ← 预设问答 + 文档向量检索
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 5. 客户记忆注入    │  ← 历史偏好、阶段、互动次数
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 6. Prompt 构建     │  ← 系统提示词 + 上下文 + 知识
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 7. DeepSeek API   │  ← 并发生成三个版本
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 8. 返回结果        │  ← aggressive/conservative/professional
└───────────────────┘
```

### 4.3 自动回复模式

```
新客户消息到达
        │
        ▼
┌───────────────────┐
│ 检查自动回复开关   │
└────────┬──────────┘
         │ 开启
         ▼
┌───────────────────┐
│ 防抖等待 N 秒      │  ← 避免连续消息重复触发
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 调用 AI 生成       │  ← 单版本模式，节省 API 调用
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ 自动发送消息       │  ← 通过 WeChatAutomation
└───────────────────┘
```

---

## 5. 配置管理

### 5.1 主配置文件 (`config/ai_config.json`)

```json
{
    "deepseek_api_key": "sk-xxx",
    "monitor_keyword": "客户",
    "monthly_budget": 100.0,
    "auto_reply_enabled": false
}
```

### 5.2 环境变量

| 变量名 | 用途 |
|--------|------|
| `VITE_API_BASE_URL` | 后端 API 地址 |
| `VITE_API_KEY` | API 认证密钥 |

---

## 6. 部署与构建

### 6.1 开发模式

```bash
# 启动前端
npm run dev

# 启动后端（另一个终端）
cd python && python api_server.py
```

### 6.2 生产构建

```bash
# 完整构建（Python + Electron）
npm run build

# 分步构建
npm run build:python    # PyInstaller 打包 Python
npm run build:electron  # Electron Builder 打包
```

### 6.3 打包产物

```
dist/
├── dt-ai-helper-setup.exe    # Windows 安装包
└── resources/
    └── python/
        └── dt-ai-backend.exe # Python 后端可执行文件
```

---

## 7. 安全机制

### 7.1 PII 脱敏
- 手机号、身份证、银行卡等敏感信息在发送到 AI 前自动掩码
- 使用 `PIIMasker` 类处理

### 7.2 认证机制
- 本地 JWT 认证
- 首次运行需要注册
- Token 存储在 localStorage

### 7.3 API 限流
- 后端实现请求频率限制
- 防止 API 滥用

---

## 8. 扩展点

### 8.1 添加新的 AI 专家模板
1. 在 `python/ai_expert/templates/` 添加行业模板
2. 通过 `/api/ai/generate-config` 生成配置
3. 前端 `AIExpertConfig` 页面管理

### 8.2 扩展 RAG 知识库
1. 支持新文档类型：修改 `KnowledgeBaseManager.process_document()`
2. 调整检索策略：修改 `search()` 方法的阈值和 Top-K

### 8.3 自定义意图类型
1. 在 `IntentRecognizer` 中添加新的 `CustomerIntent` 枚举
2. 更新关键词映射 `intent_keywords`

---

## 9. 版本信息

- **当前版本**：2.2.6
- **Electron**：30.x
- **React**：18.x
- **Python**：3.10+


