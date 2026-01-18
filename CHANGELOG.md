# 📋 更新日志 (CHANGELOG)

本文件记录 dt-ai-helper 项目的所有重要变更。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---

## [1.9.0] - 2026-01-17

### Added (新增)

#### 客户信息智能提取与分析
- 新增 `customer_info_extractor.py` - 自动提取客户联系方式（手机号、邮箱、微信、QQ）
- 新增线下体验意向关键词识别（地址、营业时间、到店等 20+ 关键词）
- 新增客户购买意向等级判断（高/中/低）
- 新增客户阶段自动升级（冷淡→温暖→火热→已成交）

#### AI Prompt 增强
- 新增 `_build_customer_analysis_section()` - 将客户分析结果注入到 AI Prompt 中
- AI 现在能感知客户提供了联系方式，会在回复中主动感谢
- AI 现在能识别高意向客户，会提供更积极的引导

#### 高意向客户通知
- 新增 `notification_service.py` - 高意向客户实时通知服务
- 自动向微信文件传输助手发送高意向客户提醒
- 通知内容包含：客户昵称、联系方式、意向等级、触发关键词

### Changed (变更)

#### 预设问答匹配优化
- 优化 `QueryDirectionClassifier` 逻辑，支持混合意图消息
- 当消息同时包含"提供信息"和"询问信息"时，仍然执行预设问答匹配
- 新增疑问词检测（吗、呢、？、什么、怎么、哪等 12 个疑问词）
- 修复"我的电话是XXX，你们店的地址在哪？"类消息无法匹配预设问答的问题

#### 联系方式提取优化
- 放宽联系方式提取条件，只要检测到联系方式就记录
- 移除"必须匹配提供信息模式"的限制
- 提高联系方式提取成功率

#### 自动模式功能完善
- 修复自动模式无法发送高意向通知的问题
- 在 `start_background_worker()` 中传入 `wechat_bot` 参数
- 自动模式和手动模式现在功能一致

### Fixed (修复)

- 修复预设问答在混合意图消息中被跳过的问题
- 修复自动模式下 `notification_service.wechat_bot` 为 `None` 的问题
- 修复客户提供联系方式后 AI 不感谢的问题

### Technical Details (技术细节)

#### 修改的文件
- `python/ai_expert/customer_info_extractor.py` - 新增模块
- `python/ai_expert/notification_service.py` - 新增模块
- `python/ai_expert/enhanced_prompt_builder.py` - 新增客户分析部分构建
- `python/ai_expert/enhanced_reply_generator.py` - 集成客户信息提取和通知
- `python/ai_expert_api.py` - 修复后台处理器 wechat_bot 参数

#### 新增关键词（高意向）
- 地址相关: 地址、在哪、在哪里、怎么走、位置、门店、店铺、实体店、线下店
- 营业时间: 营业时间、几点开门、几点关门、开门时间、关门时间、营业到几点
- 到店意向: 可以去店里、想去店里、预约、到店、上门、过去看看、去看看

---

## [1.8.0] - 2026-01-15

### Added (新增)

#### 上线准备 - 安全加固
- 新增 `python/ai_expert/health_monitor.py` - 系统健康监控模块
- 新增 `/api/ai/health` - 完整健康检查端点
- 新增 `/api/ai/health/metrics` - 系统性能指标端点
- 新增 `/api/ai/health/api-stats` - API 调用统计端点

#### API 认证全面启用
- 为 52 个 API 端点添加认证装饰器
- 27 个端点使用 `@require_auth` (写操作/敏感操作)
- 25 个端点使用 `@optional_auth` (读操作)

### Changed (变更)
- 更新 `electron-builder.json5` 打包配置
  - `appId`: `YourAppID` → `com.dtai.helper`
  - `productName`: `YourAppName` → `DT-AI-Helper`
  - 新增 `extraResources` 配置打包 Python 和 config 目录
  - 新增各平台图标配置
  - 新增 NSIS 安装程序配置

### Security (安全)
- API 端点全面启用认证保护
- 敏感操作 (POST/PUT/DELETE) 强制认证
- 调试端点 `/api/debug/queue` 需要认证

---

## [1.7.0] - 2025-01-15

### Added (新增)

#### UI 设计相关 MCP
- 新增 **Figma MCP** - 读取 Figma 设计稿，提取组件样式
- 新增 **Storybook MCP** - 组件文档管理，浏览组件库

### Changed (变更)
- 更新 `.augment/mcp-servers.json` 添加 figma 和 storybook 配置
- 更新 `.augment/rules/mcp-skills-guide.md` 添加 UI 设计 MCP 使用说明
- MCP 技能包总数从 6 个增加到 8 个

---

## [1.6.0] - 2025-01-14

### Added (新增)

#### 上下文交接棒 (Handover Skill)
- 新增 `python/ai_expert/README_CONTEXT.md` - AI 核心模块上下文摘要
- 新增 `src/README_CONTEXT.md` - 前端模块上下文摘要
- 优化 `.augment/memory.json` - 完整的长期记忆存储结构

### Changed (变更)
- Memory 存储结构重构，包含：
  - `project_context` - 项目基本信息和技术栈
  - `architecture_notes` - 架构设计笔记
  - `module_dependencies` - 模块依赖关系详情
  - `development_rules` - 开发禁令
  - `recent_decisions` - 最近的开发决策
  - `pending_tasks` - 待办事项
  - `known_issues` - 已知问题
  - `quick_commands` - 快速命令

---

## [1.5.0] - 2025-01-14

### Added (新增)

#### 完整技术文档
- 新增 `docs/FULL_TECHNICAL_DOCUMENTATION.md` 完整技术文档
- 更新 `README.md` 为全新版本，包含完整功能说明

### Changed (变更)
- 重构 README.md，更新项目简介、技术栈、架构图
- 更新版本号至 1.5.0

---

## [1.4.0] - 2025-01-14

### Added (新增)

#### MCP 增强调试功能
- 新增 **SQLite MCP Server** - 直接查询 `ai_expert.db` 数据库
- 新增 **Filesystem MCP Server** - 读取日志文件和 Python 源代码
- 新增 `.augment/rules/mcp-debug-guide.md` MCP 增强调试指南
- 新增 `logs/` 目录用于存放应用日志

### Changed (变更)
- 更新 `.augment/mcp-servers.json` 添加 sqlite 和 filesystem MCP Server

---

## [1.3.0] - 2025-01-14

### Added (新增)

#### MCP 技能包支持
- 新增 **Brave Search MCP** - 实时搜索最新库文档，避免 AI 幻觉
- 新增 **Sequential Thinking MCP** - 复杂逻辑推理和任务分解
- 新增 **Memory MCP** - 长期记忆存储，跨会话保持上下文
- 新增 `.augment/mcp-servers.json` 配置文件
- 新增 `.augment/memory.json` 初始记忆存储
- 新增 `.augment/rules/mcp-skills-guide.md` 使用指南

#### 自动文档生成规则
- 新增 `.augment/rules/auto-doc-generator.md` 文档生成规范
- 新增 `CHANGELOG.md` 更新日志文件

#### 开发工具改进
- 新增 `python/ai_expert/unified_logger.py` 统一日志模块
- 新增 `python/tests/test_core_modules.py` 核心模块单元测试
- 新增 `python/requirements-clean.txt` 干净的依赖文件
- 新增 `docs/TECHNICAL_ANALYSIS.md` 技术分析报告

### Changed (变更)
- 更新 `.augment/mcp-servers.json` 添加三个新的 MCP Server

### Fixed (修复)
- 修复 `requirements.txt` 文件编码异常问题（每个字符间有空格）

---

## [1.2.0] - 2025-01-13

### Added (新增)

#### RAG 系统优化
- 新增 `python/ai_expert/preset_qa_cache.py` 预设问答向量缓存
- 新增 `python/ai_expert/dynamic_threshold.py` 动态阈值调节器
- 新增 `python/ai_expert/pii_masker.py` PII 脱敏模块
- 新增 `python/rag_debugger.py` RAG 调试工具
- 新增 `.augment/rules/rag-standards.md` RAG 强制规范
- 新增 `.augment/rules/rag-tuning-guide.md` RAG 调优指南

#### MCP RAG Server
- 新增 `python/mcp_rag_server.py` MCP RAG 服务器
- 新增 `python/mcp_rag_tools.py` MCP 工具定义

#### UI 组件库
- 新增 `src/components/ui/Button.tsx` 按钮组件
- 新增 `src/components/ui/Card.tsx` 卡片组件
- 新增 `src/components/ui/Input.tsx` 输入框组件
- 新增 `src/components/ui/Badge.tsx` 徽章组件
- 新增 `src/components/ui/Alert.tsx` 提示组件
- 新增 `src/components/ui/Spinner.tsx` 加载组件
- 新增 `src/components/ui/StatusIndicator.tsx` 状态指示器
- 新增 `src/components/ui/index.ts` 统一导出

### Changed (变更)
- 优化 `enhanced_reply_generator.py` 添加 PII 脱敏支持
- 优化 `database.py` 预设问答匹配逻辑

---

## [1.1.0] - 2025-01-12

### Added (新增)
- 新增 `.augment/rules/module-map.md` 模块导航地图
- 新增 `.augment/rules/checklist.md` 项目检查清单
- 新增 `.augment/rules/ui-design-system.md` UI 设计规范
- 新增 `.augment/rules/accessibility-checklist.md` 可访问性检查清单

---

## [1.0.0] - 2025-01-01

### Added (新增)
- 初始版本发布
- Electron + React 前端框架
- Python Flask 后端 API
- DeepSeek AI 集成
- 微信 UI 自动化
- RAG 知识库系统
- 三版本回复生成（激进/保守/专业）
- 客户意图识别
- 对话阶段管理
- 客户画像记忆

---

## 版本号说明

- **MAJOR** (主版本): 不兼容的 API 变更
- **MINOR** (次版本): 向后兼容的功能新增
- **PATCH** (补丁版本): 向后兼容的 Bug 修复

