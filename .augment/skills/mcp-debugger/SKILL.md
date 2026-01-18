---
name: MCP Debugger
description: 使用 MCP (SQLite, Filesystem) 增强调试功能，查看数据库、分析日志并定位复杂问题。
---

# 🔧 MCP 增强调试指南

> 本指南介绍如何使用 MCP 增强调试功能来提升开发效率。

---

## 📦 已配置的调试 MCP Servers

| MCP Server | 用途 | 状态 |
|------------|------|------|
| **sqlite** | 直接读取/查询 SQLite 数据库 | ✅ 已配置 |
| **filesystem** | 读取日志文件和 Python 代码 | ✅ 已配置 |
| **dt-ai-helper-rag** | 项目知识库检索 | ✅ 已配置 |

---

## 🗄️ 1. SQLite Database Explorer

### 功能
- 直接查询 `ai_expert.db` 数据库
- 查看表结构 (Schema)
- 执行 SQL 查询
- 分析数据分布

### 数据库位置
```
python/ai_expert.db
```

### 主要数据表

| 表名 | 用途 | 关键字段 |
|------|------|----------|
| `prompts` | AI 配置/角色定义 | id, name, role_definition |
| `preset_qa` | 预设问答 | id, prompt_id, question_pattern, answer |
| `ai_suggestions` | AI 建议历史 | id, session_id, customer_message, replies |
| `customer_memory` | 客户画像 | session_id, memory_data |
| `feedback` | 用户反馈 | suggestion_id, selected_version, rating |
| `documents` | 知识库文档 | id, filename, content, prompt_id |
| `document_chunks` | 文档分块 | id, document_id, content, embedding |

---

## 📁 2. Filesystem (日志分析)

### 功能
- 读取 `logs/` 目录下的日志文件
- 读取 `python/` 目录下的源代码
- 分析日志中的错误和警告

### 可访问的目录
```
logs/           # 日志文件
python/         # Python 源代码
```

---

## 🔍 3. 调试场景示例

### 场景 1: 预设问答不命中
- 查询 `preset_qa` 表中包含关键词的记录。
- 检查 `question_pattern` 和 `match_type`。

### 场景 2: AI 回复质量差
- 查询 `prompts` 表获取当前角色定义。
- 查看 `ai_suggestions` 表中的历史回复。

### 场景 3: RAG 检索无结果
- 查询 `documents` 表确认文档已上传。
- 查询 `document_chunks` 确认分块和向量正常。

---

## 📊 4. 常用 SQL 查询模板

### 统计类查询
```sql
-- 每日 AI 建议数量
SELECT DATE(created_at) as date, COUNT(*) as count FROM ai_suggestions GROUP BY DATE(created_at) ORDER BY date DESC LIMIT 7;

-- 各版本选择分布
SELECT selected_version, COUNT(*) as count FROM feedback GROUP BY selected_version;
```

---

## ⚙️ 5. 配置说明
MCP 配置文件位于 `.augment/mcp-servers.json`。
