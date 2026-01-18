# 📚 dt-ai-helper 完整技术文档

> 版本: 1.4.0 | 更新时间: 2025-01-14

---

## 一、项目概述

### 1.1 项目定位

**dt-ai-helper** 是一个基于 DeepSeek AI + RAG 的微信智能客服系统，帮助销售人员：
- 自动生成专业的客服回复
- 基于知识库提供精准答案
- 识别客户意图和购买阶段
- 记忆客户偏好和历史信息

### 1.2 技术栈总览

| 层级 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 桌面框架 | Electron | 30.0.1 | 跨平台桌面应用 |
| 前端框架 | React + TypeScript | 18.2.0 | UI 界面 |
| UI 样式 | TailwindCSS | 3.4.1 | 样式系统 |
| 构建工具 | Vite | 5.1.6 | 开发和构建 |
| 后端框架 | Python Flask | 2.0.3 | REST API |
| AI 模型 | DeepSeek Chat | - | 大语言模型 |
| 向量模型 | Sentence-Transformers | 3.2.1 | 文本向量化 |
| 向量数据库 | ChromaDB | 0.5.23 | 向量存储 |
| 关系数据库 | SQLite (WAL) | - | 数据持久化 |
| 自动化 | uiautomation | 2.0.29 | 微信 UI 控制 |

---

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                      Electron 桌面应用                           │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │   窗口管理   │  │   IPC 通信   │  │     系统托盘       │    │
│  └──────────────┘  └──────────────┘  └────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↕ IPC
┌─────────────────────────────────────────────────────────────────┐
│                   React 前端 (TypeScript)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │  Dashboard   │  │  AI 配置页   │  │   数据分析页       │    │
│  │  消息中心    │  │  知识库管理  │  │   批量处理看板     │    │
│  └──────────────┘  └──────────────┘  └────────────────────┘    │
│                                                                  │
│  UI 组件库: Button | Card | Input | Badge | Alert | Spinner     │
└─────────────────────────────────────────────────────────────────┘
                           ↕ HTTP/SSE
┌─────────────────────────────────────────────────────────────────┐
│                   Python Flask 后端 API                          │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │ AI Expert    │  │  RAG 系统    │  │   微信自动化       │    │
│  │ (25+ 模块)   │  │  知识库检索  │  │   消息监听/发送    │    │
│  └──────────────┘  └──────────────┘  └────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              ↕ API
┌─────────────────────────────────────────────────────────────────┐
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐    │
│  │ DeepSeek AI  │  │  SQLite DB   │  │   微信客户端       │    │
│  │  大语言模型  │  │  数据存储    │  │   UI Automation    │    │
│  └──────────────┘  └──────────────┘  └────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 AI 处理流程

```
用户消息输入
      │
      ▼
┌─────────────────┐
│  1. PII 脱敏    │ ← 手机号/身份证/银行卡自动脱敏
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  2. 意图识别    │ ← 咨询/异议/兴趣/成交/投诉/闲聊
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  3. 上下文选择  │ ← 智能筛选相关对话历史
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  4. 对话阶段    │ ← 开场/深入/成交阶段判断
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  5. 查询方向    │ ← 判断用户是询问还是提供信息
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  6. RAG 检索    │ ← 预设问答 + 知识库向量搜索
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  7. Prompt 构建 │ ← 整合所有上下文构建 System Prompt
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  8. 三版本生成  │ ← 并发生成激进/保守/专业三种风格
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  9. 反馈学习    │ ← 记录用户选择，持续优化
└─────────────────┘
```

---

## 三、核心模块说明

### 3.1 AI Expert 模块 (25+ 子模块)

| 模块 | 职责 | 关键方法 |
|------|------|----------|
| `enhanced_reply_generator.py` | 核心入口，生成三版本回复 | `generate_three_versions()` |
| `deepseek_adapter.py` | DeepSeek API 封装 | `chat()` |
| `intent_recognizer.py` | 客户意图识别 | `recognize_intent()` |
| `pii_masker.py` | PII 脱敏 | `mask()`, `mask_chat_history()` |
| `query_direction_classifier.py` | 查询方向分类 | `classify()` |
| `knowledge_base_manager.py` | RAG 知识库管理 | `search()`, `add_document()` |
| `conversation_stage_manager.py` | 对话阶段管理 | `detect_stage()` |
| `customer_memory.py` | 客户画像存储 | `get_memory()`, `update_memory()` |
| `enhanced_prompt_builder.py` | Prompt 构建 | `build_system_prompt()` |
| `feedback_learner.py` | 反馈学习 | `record_feedback()` |
| `database.py` | SQLite 数据库操作 | `match_preset_answer()` |

### 3.2 前端组件

| 组件 | 路径 | 职责 |
|------|------|------|
| `Dashboard` | `src/pages/Dashboard.tsx` | 主控制台 |
| `AIExpertConfig` | `src/pages/AIExpertConfig.tsx` | AI 配置页 |
| `AnalyticsPage` | `src/pages/AnalyticsPage.tsx` | 数据分析 |
| `MessageCenter` | `src/components/MessageCenter.tsx` | 消息中心 |
| `ReplyGenerator` | `src/components/AIExpert/ReplyGenerator.tsx` | 回复生成器 |
| `KnowledgeBaseManager` | `src/components/AIExpert/KnowledgeBaseManager.tsx` | 知识库管理 |

### 3.3 UI 组件库

| 组件 | 路径 | 用途 |
|------|------|------|
| `Button` | `src/components/ui/Button.tsx` | 按钮 |
| `Card` | `src/components/ui/Card.tsx` | 卡片容器 |
| `Input` | `src/components/ui/Input.tsx` | 输入框 |
| `Badge` | `src/components/ui/Badge.tsx` | 徽章标签 |
| `Alert` | `src/components/ui/Alert.tsx` | 提示消息 |
| `Skeleton` | `src/components/ui/Skeleton.tsx` | 加载骨架 |

---

## 四、MCP 技能包配置

### 4.1 已配置的 MCP Servers (6个)

```json
{
  "brave-search": "实时搜索最新库文档",
  "sequential-thinking": "复杂逻辑推理",
  "memory": "长期记忆存储",
  "sqlite": "数据库直接查询",
  "filesystem": "日志文件分析",
  "dt-ai-helper-rag": "项目知识库检索"
}
```

### 4.2 开发规则文件 (9个)

| 规则文件 | 用途 |
|----------|------|
| `module-map.md` | 模块导航地图 |
| `rag-standards.md` | RAG 强制规范 |
| `rag-tuning-guide.md` | RAG 调优指南 |
| `ui-design-system.md` | UI 设计规范 |
| `checklist.md` | 开发检查清单 |
| `auto-doc-generator.md` | 自动文档生成 |
| `mcp-skills-guide.md` | MCP 技能包指南 |
| `mcp-debug-guide.md` | MCP 调试指南 |
| `accessibility-checklist.md` | 可访问性检查 |

---

## 五、数据库设计

### 5.1 主要数据表

| 表名 | 用途 | 关键字段 |
|------|------|----------|
| `prompts` | AI 配置 | id, name, role_definition, business_logic |
| `preset_qa` | 预设问答 | id, prompt_id, question_pattern, answer, match_type |
| `ai_suggestions` | AI 建议历史 | id, session_id, customer_message, aggressive, conservative, professional |
| `customer_memory` | 客户画像 | session_id, memory_data, last_intent |
| `feedback` | 用户反馈 | suggestion_id, selected_version, rating |
| `documents` | 知识库文档 | id, filename, content, prompt_id |
| `document_chunks` | 文档分块 | id, document_id, content, embedding |

### 5.2 数据库配置

- **类型**: SQLite
- **模式**: WAL (Write-Ahead Logging)
- **位置**: `python/ai_expert.db`

---

## 六、API 接口概览

### 6.1 AI 专家 API

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/ai/generate` | POST | 生成三版本 AI 回复 |
| `/api/ai/prompts` | GET/POST | 获取/创建 Prompt 配置 |
| `/api/ai/prompts/<id>` | GET/PUT/DELETE | 单个 Prompt 操作 |
| `/api/ai/preset-qa` | GET/POST | 预设问答管理 |
| `/api/ai/knowledge-base` | GET/POST | 知识库文档管理 |
| `/api/ai/analytics` | GET | 数据分析统计 |

### 6.2 微信自动化 API

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/status` | GET | 微信连接状态 |
| `/api/send` | POST | 发送消息 |
| `/api/messages/stream` | GET (SSE) | 实时消息流 |

---

## 七、开发规范

### 7.1 代码规范

- **Python**: PEP 8 风格，使用 type hints
- **TypeScript**: ESLint + Prettier
- **提交信息**: 遵循 Conventional Commits

### 7.2 文档规范

- 代码修改后必须更新 `CHANGELOG.md`
- 新增模块必须更新 `module-map.md`
- API 变更必须更新 `API_DOCUMENTATION.md`

### 7.3 测试规范

- 核心模块必须有单元测试
- 测试文件位于 `python/tests/`
- 运行测试: `python -m pytest tests/ -v`

---

## 八、部署说明

### 8.1 开发环境

```powershell
# 启动服务
.\start_servers.bat

# 停止服务
.\stop_servers.bat
```

### 8.2 生产环境

```powershell
# 构建前端
npm run build

# 打包 Electron 应用
npm run electron:build
```

---

## 九、更新日志

详见 [CHANGELOG.md](../CHANGELOG.md)

---

## 十、相关文档

| 文档 | 说明 |
|------|------|
| [README.md](../README.md) | 项目简介和快速开始 |
| [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) | API 接口详细说明 |
| [AI专家与RAG技术文档.md](AI专家与RAG技术文档.md) | AI 模块详细说明 |
| [RAG功能技术文档.md](RAG功能技术文档.md) | 知识库系统说明 |
| [CROSS_MODULE_BUG_ANALYSIS.md](CROSS_MODULE_BUG_ANALYSIS.md) | 跨模块问题分析 |

