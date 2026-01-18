# 🔧 API 调用重构计划

> 目标：统一所有 API 调用，使用 `src/services/api.ts` 中的封装函数，彻底解决认证头配置分散问题

---

## 📊 问题分析

### 当前问题
- ❌ 多处直接使用原生 `fetch()`
- ❌ 认证头配置分散在各个文件
- ❌ 容易遗漏认证头，导致 401 错误
- ❌ 代码重复，难以维护

### 已发现的问题文件（共 44 处）

| 文件 | fetch() 调用次数 | 优先级 |
|------|------------------|--------|
| `MessageContext.tsx` | 4 | 🔴 高（已部分修复） |
| `AIExpertConfig.tsx` | 9 | 🔴 高 |
| `InlineReplyGenerator.tsx` | 5 | 🟡 中 |
| `ReplyGenerator.tsx` | 3 | 🟡 中 |
| `AutoReplyControl.tsx` | 1 | 🟡 中 |
| `Settings.tsx` | 2 | 🟢 低 |
| `Dashboard.tsx` | 2 | 🟢 低 |
| `FavoriteReplies.tsx` | 2 | 🟢 低 |
| `BatchProcessingKanban.tsx` | 6 | 🟢 低 |
| `KnowledgeBaseManager.tsx` | 3 | 🟢 低 |
| `ReplyHistorySidebar.tsx` | 1 | 🟢 低 |
| `MonitorConfig.tsx` | 2 | 🟢 低 |
| `AnalyticsPage.tsx` | 1 | 🟢 低 |
| 其他组件 | 3 | 🟢 低 |

---

## ✅ 已完成的改进

### 1. 增强 `api.ts` 封装（已完成）

已添加业务 API 函数：
- ✅ `generateAIReply()` - AI 生成回复
- ✅ `sendMessage()` - 发送消息
- ✅ `getAIExperts()` - 获取 AI 专家列表
- ✅ `getAIHistory()` - 获取历史记录
- ✅ `getFavorites()` - 获取收藏列表
- ✅ `deleteSession()` - 删除会话
- ✅ `getConfig()` - 获取配置

### 2. 修复自动回复认证问题（已完成）

- ✅ `MessageContext.tsx` - AI 生成接口已添加认证头
- ✅ `MessageContext.tsx` - 发送消息接口已添加认证头

---

## 🎯 重构计划（按优先级）

### 阶段 1：核心功能组件（优先级：🔴 高）

#### 1.1 MessageContext.tsx（部分完成）
- [x] 自动回复 - AI 生成接口
- [x] 自动回复 - 发送消息接口
- [ ] 删除会话接口
- [ ] 获取 AI 专家列表接口

**预计时间**：10 分钟

#### 1.2 AIExpertConfig.tsx
- [ ] 获取 Prompts 列表
- [ ] 创建/更新 Prompt
- [ ] 删除 Prompt
- [ ] 获取配置
- [ ] 更新配置

**预计时间**：20 分钟

---

### 阶段 2：AI 回复生成组件（优先级：🟡 中）

#### 2.1 InlineReplyGenerator.tsx
- [ ] 获取 AI 专家列表
- [ ] 生成 AI 回复
- [ ] 发送消息

**预计时间**：15 分钟

#### 2.2 ReplyGenerator.tsx
- [ ] 生成 AI 回复
- [ ] 发送消息

**预计时间**：10 分钟

#### 2.3 AutoReplyControl.tsx
- [ ] 获取 AI 专家列表

**预计时间**：5 分钟

---

### 阶段 3：其他功能组件（优先级：🟢 低）

#### 3.1 Settings.tsx
- [ ] 获取配置
- [ ] 更新配置

**预计时间**：10 分钟

#### 3.2 Dashboard.tsx
- [ ] 获取配置
- [ ] 更新配置

**预计时间**：10 分钟

#### 3.3 FavoriteReplies.tsx
- [ ] 获取收藏列表
- [ ] 删除收藏

**预计时间**：10 分钟

#### 3.4 其他组件
- [ ] BatchProcessingKanban.tsx
- [ ] KnowledgeBaseManager.tsx
- [ ] ReplyHistorySidebar.tsx
- [ ] MonitorConfig.tsx
- [ ] AnalyticsPage.tsx

**预计时间**：30 分钟

---

## 📝 重构模板

### 重构前（❌ 错误）
```typescript
const response = await fetch('http://localhost:5000/api/ai/prompts');
const data = await response.json();
```

### 重构后（✅ 正确）
```typescript
import { getAIExperts } from '@/services/api';

const data = await getAIExperts();
```

---

## 🔍 验证清单

每个文件重构后必须验证：
- [ ] 导入了正确的 API 函数
- [ ] 移除了所有直接的 `fetch()` 调用
- [ ] 错误处理正常
- [ ] 功能测试通过

---

## 📊 进度追踪

| 阶段 | 文件数 | 已完成 | 进度 |
|------|--------|--------|------|
| 阶段 1 | 2 | 1 | 50% |
| 阶段 2 | 3 | 0 | 0% |
| 阶段 3 | 8 | 0 | 0% |
| **总计** | **13** | **1** | **8%** |

---

## 🎯 预期收益

### 代码质量
- ✅ 认证逻辑集中管理
- ✅ 代码重复减少 60%+
- ✅ 类型安全增强
- ✅ 错误处理统一

### 开发效率
- ✅ 新功能开发更快
- ✅ Bug 修复更容易
- ✅ 代码审查更简单

### 可维护性
- ✅ 认证方式变更只需修改一处
- ✅ API 端点变更影响范围小
- ✅ 新人上手更容易

---

## 🚀 下一步行动

1. **立即执行**：完成阶段 1 剩余部分（MessageContext.tsx）
2. **今日目标**：完成阶段 1 和阶段 2（核心功能）
3. **本周目标**：完成所有重构

---

## 📚 相关文档

- [API 服务文档](../src/services/api.ts)
- [认证配置文档](../.env.local)
- [测试计划](../test_results/phase2_current_status.md)

