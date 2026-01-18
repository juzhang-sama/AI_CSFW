# 🎨 src 前端模块上下文摘要

> **用途**: 供新 Agent 会话快速理解前端架构
> **更新时间**: 2025-01-14
> **版本**: 1.5.0

---

## 📌 模块定位

`src/` 是 dt-ai-helper 的 **React 前端**，负责：
- 用户界面展示
- 与后端 API 通信
- 实时消息展示 (SSE)
- AI 回复生成和展示

---

## 🎯 核心入口

| 文件 | 职责 |
|------|------|
| `App.tsx` | 应用入口，路由配置 |
| `main.tsx` | React 挂载点 |
| `index.css` | 全局样式 (TailwindCSS) |

---

## 📂 目录结构

```
src/
├── components/           # UI 组件
│   ├── AIExpert/         # AI 专家相关组件
│   │   ├── ReplyGenerator.tsx      # 回复生成器
│   │   ├── KnowledgeBaseManager.tsx # 知识库管理
│   │   ├── AISidebar.tsx           # AI 侧边栏
│   │   └── PromptWizard/           # Prompt 配置向导
│   ├── ui/               # 基础 UI 组件库
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Badge.tsx
│   │   ├── Alert.tsx
│   │   └── Skeleton.tsx
│   ├── layout/           # 布局组件
│   │   ├── MainLayout.tsx
│   │   └── Sidebar.tsx
│   └── MessageCenter.tsx # 消息中心
├── pages/                # 页面组件
│   ├── Dashboard.tsx     # 主控制台
│   ├── AIExpertConfig.tsx # AI 配置页
│   ├── AnalyticsPage.tsx # 数据分析页
│   └── Settings.tsx      # 设置页
├── services/             # API 服务层
├── hooks/                # 自定义 Hooks
├── contexts/             # React Context
└── utils/                # 工具函数
```

---

## 🔗 API 通信

### 后端地址
```typescript
const API_BASE = 'http://localhost:5000';
```

### 主要 API 端点

| 端点 | 方法 | 用途 |
|------|------|------|
| `/api/ai/generate` | POST | 生成 AI 回复 |
| `/api/ai/prompts` | GET/POST | Prompt 配置 |
| `/api/ai/preset-qa` | GET/POST | 预设问答 |
| `/api/messages/stream` | GET (SSE) | 实时消息流 |
| `/api/status` | GET | 微信连接状态 |

---

## 🎨 UI 设计规范

### 颜色系统

| 用途 | TailwindCSS 类 |
|------|----------------|
| 主色 | `blue-500` |
| 成功 | `green-500` |
| 警告 | `yellow-500` |
| 错误 | `red-500` |
| 背景 | `gray-50` |
| 文字 | `gray-800` |

### 组件规范

```tsx
// 按钮
className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"

// 卡片
className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6"

// 输入框
className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
```

---

## ⚠️ 开发禁令

1. **禁止使用内联 style** - 使用 TailwindCSS 类
2. **禁止硬编码颜色** - 使用设计 Token
3. **交互元素必须有 hover 状态**
4. **必须添加过渡动画** - `transition-all`

---

## 📋 待办事项

- [ ] 添加深色模式支持
- [ ] 优化移动端响应式
- [ ] 添加键盘快捷键
- [ ] 国际化 (i18n) 支持

---

## 🔍 快速调试

```powershell
# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 代码检查
npm run lint
```

