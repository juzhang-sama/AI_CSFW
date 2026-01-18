---
name: MCP Skills Guide
description: 项目已配置的 MCP 服务器 (Brave Search, Memory, Sequential Thinking, SQLite) 使用指南与最佳实践。
---

# 🔍 MCP 技能包使用指南

> 本项目已配置多个 MCP 技能包，帮助 AI 更好地协助开发。

---

## 📦 已配置的 MCP Servers

| 技能包 | 用途 | 触发方式 |
|--------|------|----------|
| **brave-search** | 实时搜索最新文档 | AI 自动调用 |
| **sequential-thinking** | 复杂逻辑推理 | AI 自动调用 |
| **memory** | 长期记忆存储 | AI 自动调用 |
| **sqlite** | 数据库直接查询 | AI 自动调用 |
| **dt-ai-helper-rag** | 项目知识库检索 | AI 自动调用 |

---

## 🧠 核心 MCP 功能

### 1. Sequential Thinking (逻辑推理)
- 自动用于多步骤、跨模块的重构或复杂设计。

### 2. Memory (长期记忆)
- 存储在 `.augment/memory.json`，用于跨会话记录项目决策。

### 3. Brave Search (实时搜索)
- 用于查询最新的 API 文档、版本更新和错误解决方案。

---

## 🎯 最佳实践
1. **让 AI 主动搜索**: 例如 "帮我升级库到最新版本"。
2. **复杂任务使用思维链**: AI 会自动分解步骤。
3. **跨会话保持上下文**: 利用 Memory 记录关键决策。

---

## ⚙️ 配置文件位置
- `.augment/mcp-servers.json`: 服务配置。
- `.augment/memory.json`: 记忆持久化。
- `.augment/skills/`: 项目技能模块。
