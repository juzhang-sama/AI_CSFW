---
name: Auto Doc Generator
description: 指导 AI 在代码修改后自动生成/更新相关文档（CHANGELOG, README, API docs 等）。
---

# 📝 自动文档生成规则

> 本规则指导 AI 在代码修改后自动生成/更新相关文档。

---

## 🎯 触发条件

AI 在完成以下操作后，**必须**自动更新相关文档：

| 操作类型 | 需要更新的文档 |
|----------|----------------|
| 新增功能 | CHANGELOG.md, README.md (如需) |
| 修复 Bug | CHANGELOG.md |
| 新增 API 端点 | docs/API.md, CHANGELOG.md |
| 新增模块 | module-map.md, CHANGELOG.md |
| 修改配置 | README.md 配置说明部分 |
| 重大重构 | CHANGELOG.md, 相关规则文件 |

---

## 📋 CHANGELOG.md 格式规范

### 版本号规则 (语义化版本)

```
MAJOR.MINOR.PATCH

MAJOR: 不兼容的 API 变更
MINOR: 向后兼容的功能新增
PATCH: 向后兼容的 Bug 修复
```

### 条目格式

```markdown
## [版本号] - YYYY-MM-DD

### Added (新增)
- 新增 XXX 功能 (#issue号)

### Changed (变更)
- 修改 XXX 行为

### Fixed (修复)
- 修复 XXX 问题 (#issue号)

### Deprecated (废弃)
- 废弃 XXX 方法，请使用 YYY 替代

### Removed (移除)
- 移除 XXX 功能

### Security (安全)
- 修复 XXX 安全漏洞
```

### 示例

```markdown
## [1.2.0] - 2025-01-14

### Added
- 新增 MCP 技能包支持 (Search, Memory, Sequential Thinking)
- 新增统一日志模块 `unified_logger.py`
- 新增核心模块单元测试

### Changed
- 优化 RAG 检索阈值配置
- 更新 requirements.txt 依赖版本

### Fixed
- 修复 requirements.txt 文件编码问题
```

---

## 📖 README.md 更新规则

### 必须包含的章节

```markdown
# 项目名称

## 简介
一句话描述项目用途

## 快速开始
安装和启动步骤

## 功能特性
主要功能列表

## 配置说明
必要的配置项

## API 文档
API 端点说明 (或链接到 docs/API.md)

## 开发指南
开发环境搭建

## 许可证
```

### 更新时机

- 新增重要功能 → 更新"功能特性"
- 新增配置项 → 更新"配置说明"
- 新增依赖 → 更新"快速开始"

---

## 🗺️ module-map.md 更新规则

### 新增模块时必须添加

```markdown
| 模块文件 | 职责 | 主要依赖 | 被谁调用 |
|----------|------|----------|----------|
| `new_module.py` | 模块职责描述 | 依赖列表 | 调用方 |
```

### 修改模块依赖时

更新数据流向图和依赖关系表

---

## 🔧 API 文档格式

### 端点文档模板

```markdown
### POST /api/ai/generate

生成 AI 回复

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| message | string | 是 | 用户消息 |
| session_id | string | 否 | 会话 ID |

**响应示例**

```json
{
  "success": true,
  "data": {
    "replies": [...]
  }
}
```

**错误码**

| 错误码 | 说明 |
|--------|------|
| 400 | 参数错误 |
| 500 | 服务器错误 |
```

---

## ✅ AI 自动文档检查清单

每次代码修改后，AI 应自问：

- [ ] 这次修改需要更新 CHANGELOG 吗？
- [ ] 这次修改影响了 README 中的说明吗？
- [ ] 这次修改新增/修改了模块吗？(更新 module-map)
- [ ] 这次修改新增/修改了 API 吗？(更新 API 文档)
- [ ] 这次修改新增了配置项吗？(更新配置说明)

---

## 🚫 禁止事项

1. **禁止跳过文档更新** - 代码和文档必须同步
2. **禁止使用模糊描述** - "修复了一些问题" ❌
3. **禁止遗漏日期** - CHANGELOG 条目必须有日期
4. **禁止混淆版本类型** - Bug 修复不应增加 MINOR 版本
