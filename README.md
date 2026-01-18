# 🤖 dt-ai-helper - 微信 AI 智能客服助手

<div align="center">

![Version](https://img.shields.io/badge/version-1.4.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey.svg)
![Python](https://img.shields.io/badge/python-3.8+-yellow.svg)
![Node](https://img.shields.io/badge/node-18+-green.svg)

**基于 DeepSeek AI + RAG 的微信智能客服系统**

[快速开始](#-快速开始) • [核心功能](#-核心功能) • [AI 能力](#-ai-能力) • [开发指南](#-开发指南)

</div>

---

## 📖 项目简介

**dt-ai-helper** 是一个功能强大的微信 AI 智能客服助手，集成了：

- 🤖 **DeepSeek AI 大模型** - 智能生成三种风格的客服回复
- 📚 **RAG 知识库系统** - 基于向量检索的精准问答
- 💬 **微信 UI 自动化** - 实时监听和自动回复消息
- 📊 **数据分析仪表盘** - 客户意图分析和对话统计

---

## ✨ 核心功能

### 🎯 AI 智能回复

| 功能 | 说明 |
|------|------|
| **三版本回复** | 同时生成激进、保守、专业三种风格 |
| **意图识别** | 自动识别咨询/异议/兴趣/成交意向 |
| **对话阶段** | 智能判断开场/深入/成交阶段 |
| **客户画像** | 记忆客户偏好和历史信息 |

### 📚 RAG 知识库

| 功能 | 说明 |
|------|------|
| **预设问答** | 三阶段匹配：关键词 → 向量 → LLM |
| **文档检索** | 支持 PDF/Word/TXT 文档上传 |
| **向量搜索** | 基于 Sentence-Transformers 的语义检索 |
| **动态阈值** | 根据查询类型自动调整匹配阈值 |

### 🔒 安全特性

| 功能 | 说明 |
|------|------|
| **PII 脱敏** | 自动脱敏手机号/身份证/银行卡 |
| **CORS 保护** | 限制允许的前端域名 |
| **API 限流** | 防止恶意请求 |

---

## 🚀 快速开始

### 前置要求

- **操作系统**: Windows 10/11
- **Node.js**: >= 18.0.0
- **Python**: >= 3.8
- **微信客户端**: 已安装并登录

### 安装步骤

```powershell
# 1. 克隆项目
git clone <repository-url>
cd dt-ai-helper

# 2. 安装前端依赖
npm install

# 3. 安装 Python 依赖
pip install -r python/requirements-clean.txt

# 4. 配置 DeepSeek API Key
$env:DEEPSEEK_API_KEY = "your-api-key"
```

### 启动服务

```powershell
# 一键启动
.\start_servers.bat

# 访问地址
# 前端: http://localhost:5173
# 后端: http://localhost:5000
```

---

## 🔧 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| **前端框架** | Electron + React | 30.0.1 / 18.2.0 |
| **UI 样式** | TailwindCSS | 3.4.1 |
| **构建工具** | Vite + TypeScript | 5.1.6 |
| **后端框架** | Python Flask | 2.0.3 |
| **AI 模型** | DeepSeek Chat API | - |
| **向量模型** | Sentence-Transformers | 3.2.1 |
| **数据库** | SQLite (WAL) | - |

---

## 🤖 AI 能力

### MCP 技能包 (6个)

| 技能 | 用途 |
|------|------|
| **brave-search** | 实时搜索最新库文档 |
| **sequential-thinking** | 复杂逻辑推理 |
| **memory** | 长期记忆存储 |
| **sqlite** | 数据库直接查询 |
| **filesystem** | 日志文件分析 |
| **dt-ai-helper-rag** | 项目知识库检索 |

---

## 📚 文档

| 文档 | 说明 |
|------|------|
| [API 文档](API_DOCUMENTATION.md) | REST API 接口说明 |
| [AI 专家技术文档](docs/AI专家与RAG技术文档.md) | AI 模块详细说明 |
| [RAG 功能文档](docs/RAG功能技术文档.md) | 知识库系统说明 |
| [技术分析报告](docs/TECHNICAL_ANALYSIS.md) | 项目全局分析 |

---

## ⚠️ 注意事项

1. **仅供学习** - 本项目仅用于技术学习和研究
2. **遵守规则** - 使用时请遵守微信使用条款
3. **数据安全** - 注意保护联系人隐私信息

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE)

---

<div align="center">

**⭐ 如果这个项目对你有帮助，请给一个 Star！**

</div>
