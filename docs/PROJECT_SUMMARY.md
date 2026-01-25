# DT-AI-Helper 项目技术总结文档

> **版本**: 2.1.6  
> **文档更新时间**: 2025-01-17  
> **技术栈**: Electron + React + TypeScript + Python Flask

---

## 目录

1. [项目概述](#1-项目概述)
2. [技术架构](#2-技术架构)
3. [核心模块详解](#3-核心模块详解)
4. [数据流与通信](#4-数据流与通信)
5. [数据库设计](#5-数据库设计)
6. [配置与部署](#6-配置与部署)

---

## 1. 项目概述

### 1.1 产品定位

**DT-AI-Helper** 是一款基于 AI 的微信客服助手桌面应用，核心功能包括：

- 🤖 **AI 智能回复生成** - 基于 DeepSeek LLM，支持三种回复风格（激进/保守/专业）
- 📚 **RAG 知识库** - 支持上传 PDF/DOCX/图片文档，通过向量检索增强回复质量
- 💬 **微信消息监控** - 实时监听指定会话，自动提取客户消息
- ⚡ **自动回复模式** - 支持防抖延迟、风格选择的全自动回复
- 📊 **数据分析** - 对话统计、趋势分析、客户画像

### 1.2 目标用户

销售团队、客服团队，需要高效处理大量微信客户咨询的场景。

---

## 2. 技术架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                     Electron Main Process                    │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  - Python 后端进程管理 (spawn/kill)                      ││
│  │  - 窗口管理、系统托盘                                    ││
│  │  - 日志记录 (userData/logs)                              ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
                              │
         ┌────────────────────┴────────────────────┐
         ▼                                         ▼
┌─────────────────────┐                 ┌─────────────────────┐
│   React Frontend    │    HTTP/SSE     │   Python Backend    │
│  (Renderer Process) │◄───────────────►│   (Flask Server)    │
│                     │   Port 5000     │                     │
│  - TailwindCSS      │                 │  - REST API         │
│  - Context API      │                 │  - SSE 消息流        │
│  - Vite 构建        │                 │  - SQLite 数据库     │
└─────────────────────┘                 └─────────────────────┘
                                                  │
                                                  ▼
                                        ┌─────────────────────┐
                                        │   WeChat Windows    │
                                        │  (uiautomation)     │
                                        │                     │
                                        │  - 消息读取          │
                                        │  - 消息发送          │
                                        │  - 会话切换          │
                                        └─────────────────────┘
```

### 2.2 技术选型

| 层级 | 技术 | 说明 |
|------|------|------|
| **桌面框架** | Electron 28+ | 跨平台桌面应用 |
| **前端框架** | React 18 + TypeScript | SPA 应用 |
| **构建工具** | Vite 5 | 快速开发与构建 |
| **样式** | TailwindCSS 3 | 原子化 CSS |
| **后端框架** | Flask 2.x | 轻量 Python Web 框架 |
| **数据库** | SQLite (WAL 模式) | 嵌入式数据库 |
| **AI 模型** | DeepSeek API | LLM 对话生成 |
| **向量嵌入** | Sentence Transformers | paraphrase-multilingual-MiniLM-L12-v2 |
| **向量存储** | 自研 SimpleVectorStore | NumPy 实现，替代 ChromaDB |
| **Windows 自动化** | uiautomation | 微信窗口控制 |
| **实时通信** | Server-Sent Events | 单向实时消息推送 |

---

## 3. 核心模块详解

### 3.1 前端模块 (`src/`)

#### 3.1.1 状态管理 - MessageContext

**文件**: `src/contexts/MessageContext.tsx`

核心职责：
- 维护全局 SSE 连接，自动重连机制（心跳监控 + 30s 超时检测）
- 管理所有微信会话数据 (`sessions`)
- 自动回复逻辑：防抖计时器、风格选择、专家配置
- Toast 通知系统
- 持久化到 localStorage

```typescript
// 关键状态
interface MessageContextType {
    sessions: Record<string, ChatSession>;      // 会话数据
    autoReplyConfig: AutoReplyConfig;           // 自动回复配置
    isConnected: boolean;                       // SSE 连接状态
    // ...
}
```

#### 3.1.2 核心页面

| 页面 | 路径 | 功能 |
|------|------|------|
| Dashboard | `/` | 主工作台，消息中心 + 监控配置 |
| AIExpertConfig | `/ai-expert` | AI 专家配置、知识库管理、收藏回复 |
| Analytics | `/analytics` | 数据分析仪表盘 |
| Settings | `/settings` | 系统设置 |

#### 3.1.3 核心组件

- **MessageCenter**: 聊天界面，左侧会话列表 + 中间消息流 + 右侧 AI 回复生成器
- **InlineReplyGenerator**: 内联 AI 回复生成，支持三种风格一键生成
- **AutoReplyControl**: 自动回复开关与配置面板
- **KnowledgeBaseManager**: 知识库文档上传与管理

### 3.2 后端模块 (`python/`)

#### 3.2.1 API 服务器

**文件**: `python/api_server.py`

```python
# 核心功能
- Flask 应用入口，注册 AI Expert Blueprint
- CORS 配置，文件上传限制 10MB
- 本地用户认证 API (register/login/verify/logout)
- 消息发送 API (/api/send)
- SSE 消息流 (/api/messages/stream)
```

#### 3.2.2 微信消息监听器

**文件**: `python/message_listener.py`

```python
class WeChatMessageListener(Thread):
    """
    线程模式运行，定时扫描微信会话列表

    核心逻辑：
    1. 获取微信窗口句柄
    2. 遍历会话列表，解析会话名称和未读数
    3. 根据 monitor_keyword 过滤目标会话
    4. 检测消息方向（is_self 判断逻辑）
    5. 通过回调函数推送到 SSE 队列
    """

    # 匹配模式
    match_modes = ['startswith', 'contains', 'exact']
```

#### 3.2.3 微信自动化控制

**文件**: `python/wechat_auto.py`

```python
class WeChatAutomation:
    """
    基于 uiautomation 的微信窗口控制

    关键特性：
    - UI 锁机制 (threading.RLock) 防止并发冲突
    - 智能消息分割：>60字符自动拆分
    - 搜索定位 + 验证确认联系人
    - 剪贴板复制粘贴发送
    """
```

#### 3.2.4 AI 专家 API

**文件**: `python/ai_expert_api.py` (2100+ 行)

这是后端最核心的模块，提供 60+ API 端点：

| API 分类 | 主要端点 | 功能 |
|----------|----------|------|
| Prompt 管理 | `/api/ai/prompts` | CRUD 操作 |
| AI 生成 | `/api/ai/generate` | 三风格回复生成 |
| 知识库 | `/api/ai/documents`, `/api/ai/query` | 文档管理与检索 |
| 预设问答 | `/api/ai/preset-qa` | 快速匹配常见问题 |
| 反馈学习 | `/api/ai/feedback`, `/api/ai/golden-replies` | 收集用户偏好 |
| 上下文 | `/api/ai/context/session` | 会话历史管理 |
| 分析 | `/api/ai/analytics/*` | 统计数据 |

#### 3.2.5 AI 专家核心组件

**目录**: `python/ai_expert/`

| 文件 | 类 | 职责 |
|------|-----|------|
| `database.py` | `AIExpertDatabase` | SQLite 封装，表管理 |
| `knowledge_base_manager.py` | `KnowledgeBaseManager` | RAG 知识库核心 |
| `enhanced_reply_generator.py` | `EnhancedReplyGenerator` | AI 回复生成引擎 |

##### KnowledgeBaseManager 详解

```python
class KnowledgeBaseManager:
    """
    RAG 知识库管理器

    核心组件：
    - SimpleVectorStore: 自研向量存储 (NumPy)
    - QueryCache: LRU 缓存 + TTL
    - SentenceTransformer: 文本向量化

    文档处理流程：
    1. 上传文件 → 格式解析 (PDF/DOCX/OCR)
    2. 文本分块 (Chunk)
    3. 向量化 + 存储
    4. 查询时语义检索 Top-K
    """

    # 支持的文件格式
    supported_types = ['pdf', 'docx', 'doc', 'txt', 'jpg', 'png', 'jpeg']
```

##### EnhancedReplyGenerator 详解

```python
class EnhancedReplyGenerator:
    """
    增强版回复生成器

    集成功能：
    - 意图识别
    - 客户记忆
    - 销售阶段管理
    - PII 脱敏 (发送给 AI 前)
    - 客户信息提取
    - 高意向通知

    生成模式：
    - 三版本并行生成 (默认)
    - 单版本快速生成 (自动回复模式)
    """
```

---

## 4. 数据流与通信

### 4.1 消息接收流程

```
微信窗口 → WeChatMessageListener (线程扫描)
         → 解析会话 + 未读数
         → 回调 on_message()
         → 加入 SSE 队列
         → EventSource 推送
         → React 前端更新 sessions
```

### 4.2 AI 回复生成流程

```
用户点击"生成回复"
    │
    ▼
前端调用 /api/ai/generate
    │
    ▼
后端处理：
    ├── 1. 预设问答匹配 (精确 → 语义)
    ├── 2. RAG 知识库检索 (Top-K)
    ├── 3. 构建 Prompt (系统提示 + 上下文)
    ├── 4. 调用 DeepSeek API
    └── 5. 返回三种风格回复
    │
    ▼
前端展示候选回复，用户选择/编辑/发送
```

### 4.3 自动回复流程

```
SSE 收到客户消息 (is_self=false)
    │
    ▼
检查 autoReplyConfig.enabled
    │
    ▼
启动防抖计时器 (debounceSeconds)
    │
    ▼
计时器到期，无新消息
    │
    ▼
triggerAutoReply():
    ├── 获取 AI 专家配置
    ├── 调用 /api/ai/generate (single_version=true)
    ├── 调用 /api/send 发送回复
    └── 显示 Toast 通知
```

---

## 5. 数据库设计

### 5.1 核心表结构

**文件**: `python/ai_expert/database.py`

| 表名 | 用途 | 关键字段 |
|------|------|----------|
| `ai_prompts` | AI 专家配置 | name, content, tone_style, reply_length, is_active |
| `conversation_history` | 对话历史 | session_id, role, content, prompt_id |
| `files` | 上传文件 | file_name, file_type, bound_prompt_id |
| `chunks` | 文档分块 | file_id, content, chunk_index |
| `preset_qa` | 预设问答 | question, answer, prompt_id, match_mode |
| `keyword_rules` | 关键词规则 | keyword, action, prompt_id |
| `users` | 本地用户 | username, password_hash, token |
| `feedback` | 用户反馈 | session_id, rating, selected_style |
| `golden_replies` | 金牌回复 | customer_message, reply, prompt_id |

### 5.2 SQLite 配置

```python
# WAL 模式，提高并发性能
conn.execute('PRAGMA journal_mode=WAL')
conn.execute('PRAGMA busy_timeout=5000')
```

---

## 6. 配置与部署

### 6.1 配置文件

| 文件 | 用途 |
|------|------|
| `config/ai_config.json` | DeepSeek API Key、监控关键词、预算设置 |
| `package.json` | 前端依赖、构建脚本 |
| `python/requirements.txt` | Python 依赖 |
| `.env` | 环境变量 (可选) |

### 6.2 关键配置项

```json
// config/ai_config.json
{
  "deepseek_api_key": "sk-xxx",
  "monitor_keyword": "客户",      // 监控的会话名称关键词
  "daily_budget": 10.0,           // 日预算 (元)
  "monthly_budget": 200.0,        // 月预算 (元)
  "warning_threshold": 0.8        // 预算警告阈值
}
```

### 6.3 开发环境启动

```bash
# 1. 安装前端依赖
npm install

# 2. 安装 Python 依赖
pip install -r python/requirements.txt

# 3. 启动开发服务器 (同时启动前端 + 后端)
npm run dev
```

### 6.4 生产构建

```bash
# 构建 Electron 应用
npm run build
npm run electron:build
```

### 6.5 目录结构

```
dt-ai-helper/
├── config/                 # 配置文件
│   └── ai_config.json
├── docs/                   # 文档
├── electron/               # Electron 主进程
│   └── main.ts
├── python/                 # Python 后端
│   ├── api_server.py       # Flask 入口
│   ├── wechat_auto.py      # 微信自动化
│   ├── message_listener.py # 消息监听
│   └── ai_expert/          # AI 专家模块
│       ├── database.py
│       ├── knowledge_base_manager.py
│       └── enhanced_reply_generator.py
├── src/                    # React 前端
│   ├── components/         # 组件
│   ├── contexts/           # 状态管理
│   ├── pages/              # 页面
│   └── services/           # API 服务
├── package.json
└── vite.config.ts
```

---

## 附录

### A. API 端点速查表

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/status` | GET | 系统状态 |
| `/api/send` | POST | 发送微信消息 |
| `/api/messages/stream` | GET (SSE) | 消息实时流 |
| `/api/ai/prompts` | GET/POST | 专家配置列表/创建 |
| `/api/ai/prompts/<id>` | PUT/DELETE | 更新/删除专家 |
| `/api/ai/generate` | POST | AI 生成回复 |
| `/api/ai/documents` | GET/POST | 知识库文档 |
| `/api/ai/query` | POST | 知识库检索 |
| `/api/ai/preset-qa` | GET/POST | 预设问答 |
| `/api/ai/config` | GET/PUT | 系统配置 |
| `/api/ai/analytics/overview` | GET | 分析概览 |

### B. 技术亮点

1. **自研向量存储**: 用 NumPy 实现 SimpleVectorStore，替代 ChromaDB，减少依赖
2. **SSE + 心跳监控**: 实现可靠的实时消息推送
3. **防抖自动回复**: 避免连续消息触发多次 AI 调用
4. **PII 脱敏**: 发送给 LLM 前自动脱敏敏感信息
5. **原子化存储**: 知识库保存时先写临时文件，再原子替换

---

*文档完*

