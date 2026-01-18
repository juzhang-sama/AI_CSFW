---
name: Project Checklist
description: 核心项目启动检查、提交前核对、快速启动命令及常见问题解决方法。
---

# ✅ dt-ai-helper 项目检查清单

> 本清单帮助开发者快速启动项目、避免常见错误、规范开发流程。

---

## 🚀 每次开始任务前，AI 必须确认

### Git 分支检查
- [ ] 当前分支是否为 `feature/*` 或 `fix/*` 分支？
- [ ] 是否已经同步了最新的 `main` 代码？ (`git pull origin main`)
- [ ] 是否有未提交的本地更改？ (`git status`)

### 环境检查
- [ ] Python 虚拟环境已激活？ (`.venv\Scripts\activate`)
- [ ] Node.js 版本 >= 18？ (`node -v`)
- [ ] Python 版本 >= 3.8？ (`python --version`)

### 服务检查
- [ ] 微信客户端已登录且窗口**可见**（非最小化）？
- [ ] 端口 5000 (后端) 未被占用？ (`netstat -ano | findstr :5000`)
- [ ] 端口 5173 (前端) 未被占用？ (`netstat -ano | findstr :5173`)

### 配置检查
- [ ] `config/ai_config.json` 已配置有效的 DeepSeek API Key？
- [ ] 数据库文件 `ai_expert.db` 存在且可访问？

---

## 📝 代码提交前检查

### 必须执行
- [ ] 运行 `npm run lint` 检查前端代码格式
- [ ] 运行 `python -m pytest python/tests/` 执行单元测试
- [ ] 更新项目根目录的 `CHANGELOG.md`

### 建议执行
- [ ] 手动测试修改的功能点
- [ ] 检查是否有遗留的 `console.log` 或 `print` 调试语句
- [ ] 确认没有硬编码的 API Key 或敏感信息

---

## 🔧 快速启动命令

```powershell
# 一键启动（推荐）
.\start_servers.bat

# 或分别启动
.\start_backend.bat   # 启动 Python 后端 (端口 5000)
.\start_frontend.bat  # 启动 Vite 前端 (端口 5173)

# 停止所有服务
.\stop_servers.bat
```

---

## 🐛 常见问题速查

| 症状 | 可能原因 | 解决方案 |
|------|----------|----------|
| SSE 连接断开 / 消息不更新 | 后端服务未启动 | 运行 `start_backend.bat` |
| 消息发送失败 | 微信窗口最小化或被遮挡 | 恢复微信窗口到前台 |
| AI 回复为空 | DeepSeek API Key 无效 | 检查 `config/ai_config.json` |
| 搜索框定位失败 | 微信版本更新导致 UI 变化 | 运行 `python/inspect_ui.py` 更新定位 |
| `ModuleNotFoundError` | 虚拟环境未激活 | 执行 `.venv\Scripts\activate` |
| 前端白屏 | Node 依赖未安装 | 执行 `npm install` |
| 数据库锁定错误 | 多进程同时写入 SQLite | 重启后端服务 |
| CORS 错误 | 前端端口不在白名单 | 检查 `api_server.py` 的 `ALLOWED_ORIGINS` |
| 向量搜索无结果 | ChromaDB 未初始化 | 检查 `python/test_chroma_db/` 目录 |

---

## 🔍 调试命令速查

```powershell
# 查看后端日志
Get-Content logs\backend.log -Tail 50

# 测试 API 连通性
curl http://localhost:5000/api/status

# 检查消息队列状态
curl http://localhost:5000/api/debug/queue

# 检查微信 UI 元素
python python/wechat_ui_inspector.py --code

# 保存 UI 快照（微信更新前执行）
python python/wechat_ui_inspector.py --save

# 对比 UI 变化（微信更新后执行）
python python/wechat_ui_inspector.py --compare python/ui_snapshots/<snapshot_file>.json

# 测试 AI 回复生成
python python\test_api_fix.py

# 检查预设问答数据
python python\check_preset_qa.py
```

---

## 📁 关键文件路径

| 用途 | 路径 |
|------|------|
| 后端入口 | `python/api_server.py` |
| AI 核心逻辑 | `python/ai_expert/enhanced_reply_generator.py` |
| 微信自动化 | `python/wechat_auto.py` |
| 消息监听 | `python/message_listener.py` |
| 前端入口 | `src/App.tsx` |
| AI 配置 | `config/ai_config.json` |
| 数据库 | `python/ai_expert.db` 或 `ai_expert.db` |
| 后端日志 | `logs/backend.log` |

---

## 🚨 紧急恢复流程

如果项目完全无法启动：

```powershell
# 1. 停止所有相关进程
.\stop_servers.bat
taskkill /F /IM python.exe 2>$null
taskkill /F /IM node.exe 2>$null

# 2. 清理缓存
Remove-Item -Recurse -Force node_modules\.cache 2>$null
Remove-Item -Recurse -Force python\__pycache__ 2>$null
Remove-Item -Recurse -Force python\ai_expert\__pycache__ 2>$null

# 3. 重新安装依赖
npm install
.venv\Scripts\activate
pip install -r python\requirements.txt

# 4. 重新启动
.\start_servers.bat
```

---

## 📊 健康检查 API

| 端点 | 方法 | 用途 |
|------|------|------|
| `/api/status` | GET | 检查微信连接状态 |
| `/api/debug/queue` | GET | 查看消息队列 |
| `/api/ai-expert/health` | GET | AI 服务健康检查 |

---

## ⚙️ 环境变量 (可选)

| 变量名 | 用途 | 默认值 |
|--------|------|--------|
| `ALLOWED_ORIGINS` | CORS 白名单 | `http://localhost:5173,http://localhost:3000` |
| `DEEPSEEK_API_KEY` | DeepSeek API 密钥 | 从 config 文件读取 |
| `LOG_LEVEL` | 日志级别 | `INFO` |
