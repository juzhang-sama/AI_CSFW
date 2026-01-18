---
name: Module Navigator
description: 项目模块地图，帮助快速理解 python/ai_expert/ 目录下 25+ 模块的职责与数据流向。
---

# 🗺️ ai_expert 模块导航地图

> 本文档帮助开发者快速理解 `python/ai_expert/` 目录下 25+ 模块的职责与依赖关系。

---

## 📌 核心入口

| 入口文件 | 职责 | 调用方 |
|----------|------|--------|
| `enhanced_reply_generator.py` | **主入口** - 生成三版本 AI 回复 | `ai_expert_api.py` |
| `ai_expert_api.py` (上层) | Flask Blueprint，暴露 REST API | `api_server.py` |

---

## 🔄 数据流向图

1. **PIIMasker**: 隐私脱敏 (手机号/身份证等)
2. **IntentRecognizer**: 意图识别 (咨询/投诉/购买意向等)
3. **SmartContextSelector**: 智能上下文筛选
4. **ConversationStageManager**: 对话阶段判断 (开场/深入/成交)
5. **QueryDirectionClassifier**: 判断用户是"询问"还是"提供信息"
6. **KnowledgeBaseManager**: RAG 知识库检索 (向量搜索 + 预设问答)
7. **EnhancedPromptBuilder**: 构建完整 System Prompt
8. **DeepSeekAdapter**: 调用 DeepSeek API (并发生成3版本)
9. **FeedbackLearner**: 记录用户选择，持续学习
10. **Database**: 持久化存储

---

## 📂 模块职责速查表

### 🧠 核心业务
- `enhanced_reply_generator.py`: 整合所有改进点。
- `deepseek_adapter.py`: DeepSeek API 封装。
- `intent_recognizer.py`: 客户意图分类。

### 📝 Prompt 构建
- `enhanced_prompt_builder.py`: 构建增强版 System Prompt。
- `template_loader.py`: 加载 JSON 模板。

### 🔒 安全与隐私
- `pii_masker.py`: PII 脱敏（正则表达式）。
- `auth.py`: API 认证。

---

## ⚠️ 开发禁令

1. **禁止直接调用 LLM API** - 必须通过 `DeepSeekAdapter`。
2. **禁止在非 pii_masker 模块处理敏感信息**。
3. **Prompt 必须版本化**。
4. **禁止硬编码 API Key**。
