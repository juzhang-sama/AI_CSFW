# dt-ai-helper 项目对话总结

**项目名称**: dt-ai-helper (联道 AI 助手)  
**版本**: 1.9.0  
**对话日期**: 2025-01-21

---

## 📋 项目概述

这是一个基于 **Electron + React + TypeScript** 前端和 **Python Flask** 后端的微信 AI 智能客服助手。

### 技术栈
| 层级 | 技术 |
|------|------|
| 桌面容器 | Electron 30.0.1 |
| 前端 | React 18.2.0 + TypeScript + TailwindCSS 3.4.1 |
| 构建工具 | Vite 5.1.6 |
| 后端 | Python Flask 2.0.3 |
| AI | DeepSeek Chat API + Sentence-Transformers |
| 数据库 | SQLite (WAL 模式) |
| UI 自动化 | uiautomation (Windows Only) |

---

## 🔍 生产审计结果

生成了 `PRODUCTION_AUDIT_REPORT.md`，发现：
- **5 个 P0 (阻断级)** 问题
- **7 个 P1 (高优先级)** 问题
- **8 个 P2 (中优先级)** 问题
- **5 个 P3 (低优先级)** 问题

---

## ✅ P0 问题讨论结果

| 问题 | 结论 |
|------|------|
| P0-1 认证系统禁用 | 测试阶段可接受，上线前启用 |
| P0-2 硬编码测试账号 | 已删除 `MOCK_USERS`，改为本地注册 |
| P0-3 API Key 泄露 | 已隐藏设置页修改入口，建议轮换 Key |
| P0-4 Token 文件泄露 | 用户已删除，私有仓库风险低 |
| P0-5 JWT 默认密钥 | 上线前提醒修改（已在 config.py 添加 TODO） |

---

## ✅ P1 问题讨论结果

| 问题 | 结论 |
|------|------|
| P1-1 仅支持 Windows | 这是设计如此，标注清楚即可 |
| P1-2 Flask 开发服务器 | 桌面应用场景可接受 |
| P1-3 认证装饰器不一致 | 上线前统一处理 |
| P1-4 SQL 注入风险 | 代码已正确使用参数化查询 |
| P1-5 调试日志泄露 | 上线前清理 print 语句 |
| P1-6 错误信息过详细 | 后续优化 |
| P1-7 CORS 配置 | 桌面应用场景合理 |

---

## 🏗️ 商业模式与架构决策

### 商业模式
- **一次性付款** + **Token 计费**
- 开发者现场交付，配置专属 API Key
- 通过控制 API Key 来控制用户使用权

### 架构决策
- **选择方案 A（本地后端）**：零服务器成本，用户隐私保护好
- **无需服务器认证**：用户在本地注册账号密码，仅保护本地数据
- **数据存储**：上线前需改为 `%APPDATA%\联道AI助手\` 目录

---

## 🛠️ 本次对话完成的代码修改

### 1. 隐藏 API Key 修改入口
**文件**: `src/components/Settings/AIAuthConfig.tsx`  
**改动**: 注释掉 API Key 更新输入框和验证按钮（第 119-142 行）

### 2. 添加上线前 TODO 提醒
**文件**: `python/ai_expert/config.py`  
**改动**: 在文件头部添加生产环境检查清单注释

### 3. 数据库添加本地用户表
**文件**: `python/ai_expert/database.py`  
**改动**: 
- 新增 `local_users` 表
- 新增方法: `has_local_users()`, `create_local_user()`, `get_local_user()`, `update_last_login()`

### 4. 重写认证管理器
**文件**: `python/ai_expert/auth_manager.py`  
**改动**: 
- 删除 `MOCK_USERS` 硬编码
- 改为读写本地数据库
- 新增 `register()` 方法

### 5. 添加注册 API
**文件**: `python/api_server.py`  
**改动**: 
- 注入数据库到 auth_manager
- 新增 `/api/auth/has-users` 接口
- 新增 `/api/auth/register` 接口
- 修改 `/api/auth/login` 兼容新字段

### 6. 登录页面支持注册
**文件**: `src/pages/LoginPage.tsx`  
**改动**: 
- 自动检测是否首次运行
- 首次运行显示注册界面
- 已有用户显示登录界面

---

## 📝 上线前必须处理的事项

在 `python/ai_expert/config.py` 文件头部已添加 TODO 清单：

1. **JWT 密钥**: 将默认值改为随机生成的强密钥
2. **数据存储路径**: 改为 `%APPDATA%\联道AI助手\`
3. **认证装饰器**: 统一检查所有 API 的认证要求
4. **清理 print 语句**: 移除调试用的 print，改用日志系统

---

## 🗄️ 新增数据库表结构

```sql
CREATE TABLE local_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name TEXT,
    is_admin BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME
);
```

---

## 🔗 新增 API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/auth/has-users` | GET | 检查是否已有用户 |
| `/api/auth/register` | POST | 注册用户（仅限无用户时） |
| `/api/auth/login` | POST | 登录（兼容 username/phone） |

---

## 📂 关键文件清单

| 文件 | 用途 |
|------|------|
| `PRODUCTION_AUDIT_REPORT.md` | 生产环境审计报告 |
| `python/ai_expert/config.py` | 配置管理（含上线 TODO） |
| `python/ai_expert/auth_manager.py` | 本地认证逻辑 |
| `python/ai_expert/database.py` | 数据库操作（含用户表） |
| `python/api_server.py` | API 服务器 |
| `src/pages/LoginPage.tsx` | 登录/注册页面 |
| `src/pages/FirstRunWizard.tsx` | 首次运行向导 |
| `src/components/Settings/AIAuthConfig.tsx` | AI 配置页（已隐藏 Key 修改） |

