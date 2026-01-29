# -*- coding: utf-8 -*-
"""
AI Expert API
AI 专家模块的 Flask API 路由
"""

from flask import Blueprint, request, jsonify
from ai_expert.database import AIExpertDatabase
from ai_expert.prompt_builder import PromptBuilder
from ai_expert.reply_generator import ReplyGenerator
from ai_expert.enhanced_reply_generator import EnhancedReplyGenerator
from ai_expert.deepseek_adapter import DeepSeekAdapter
from ai_expert.template_loader import TemplateLoader
from ai_expert.knowledge_base_manager import KnowledgeBaseManager
from ai_expert.message_queue_manager import MessageQueueManager
from ai_expert.background_processor import BackgroundProcessor
from ai_expert.analytics_manager import AnalyticsManager
from ai_expert.query_direction_classifier import QueryDirectionClassifier, QueryDirection
from ai_expert.logger import api_logger as logger
from ai_expert.constants import (
    RATE_LIMIT_AI_GENERATE, RATE_LIMIT_WINDOW,
    MAX_MESSAGES_PER_SESSION
)
from ai_expert.auth import require_auth, optional_auth
from ai_expert.rate_limiter import rate_limit
from ai_expert.error_handler import handle_errors, ValidationError, APIKeyError, ExternalAPIError
from ai_expert.rag_exceptions import DocumentProcessingError
from utils.paths import get_config_path, get_config_dir
import json
import os
import threading
import time

# 创建 Blueprint
ai_expert_bp = Blueprint('ai_expert', __name__, url_prefix='/api/ai')

# 初始化数据库
db = AIExpertDatabase()

# 初始化 Prompt Builder
prompt_builder = PromptBuilder()

# 初始化 Template Loader
template_loader = TemplateLoader()

# 初始化 RAG Knowledge Base Manager (全局单例，避免重复加载模型)
kb_manager = KnowledgeBaseManager()

# 初始化消息队列管理器
queue_manager = MessageQueueManager(db)

# 初始化数据分析引擎
analytics_manager = AnalyticsManager(db)

# 全局后台处理器实例
bg_processor = None

# 全局微信机器人实例（由 api_server.py 注入）
wechat_bot = None

def set_wechat_bot(bot):
    """设置微信机器人实例（由 api_server.py 调用）"""
    global wechat_bot
    wechat_bot = bot

# API Key 管理（优先环境变量，兼容旧配置文件）
def get_api_key() -> str:
    """获取 DeepSeek API Key - 使用统一配置管理"""
    from ai_expert.config import Config
    return Config.get_deepseek_api_key()

def start_background_worker():
    """初始化并启动后台预生成服务"""
    global bg_processor, wechat_bot  # 添加 wechat_bot 到 global 声明
    api_key = get_api_key()
    if not api_key:
        logger.warning("API key not found, background worker not started")
        logger.warning("Please set DEEPSEEK_API_KEY environment variable or configure in .env file")
        return

    from ai_expert.enhanced_reply_generator import EnhancedReplyGenerator
    # 修复：传入 wechat_bot 参数，使自动模式也能发送高意向通知
    generator = EnhancedReplyGenerator(api_key, db, kb_manager=kb_manager, wechat_bot=wechat_bot)

    bg_processor = BackgroundProcessor(db, queue_manager, generator)
    bg_processor.start()
    logger.info("Background worker pipeline initialized and running")

# ========== 配置管理模块已合并到下方 [配置管理 API] 区域 ==========

# ========== 健康检查 API ==========

@ai_expert_bp.route('/health', methods=['GET'])
def health_check():
    """系统健康检查端点"""
    try:
        from ai_expert.health_monitor import get_health_monitor
        monitor = get_health_monitor()
        health = monitor.get_full_health_check(db)

        # 根据状态返回不同的 HTTP 状态码
        status_code = 200 if health['status'] == 'healthy' else 503 if health['status'] == 'unhealthy' else 200

        return jsonify(health), status_code
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({
            'status': 'unhealthy',
            'error': str(e)
        }), 503

@ai_expert_bp.route('/health/metrics', methods=['GET'])
@optional_auth
def get_metrics():
    """获取系统性能指标"""
    try:
        from ai_expert.health_monitor import get_health_monitor
        monitor = get_health_monitor()
        metrics = monitor.get_system_metrics()

        return jsonify({
            'success': True,
            'metrics': {
                'cpu_percent': metrics.cpu_percent,
                'memory_percent': round(metrics.memory_percent, 2),
                'memory_mb': round(metrics.memory_mb, 2),
                'disk_percent': metrics.disk_percent,
                'active_threads': metrics.active_threads,
                'uptime_seconds': metrics.uptime_seconds
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/health/api-stats', methods=['GET'])
@optional_auth
def get_api_statistics():
    """获取 API 调用统计"""
    try:
        from ai_expert.health_monitor import get_health_monitor
        monitor = get_health_monitor()
        stats = monitor.get_api_stats()

        return jsonify({
            'success': True,
            'stats': stats
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/rag/health', methods=['GET'])
def rag_health():
    """RAG 知识库健康检查"""
    try:
        status = kb_manager.get_health_status()
        http_code = 200 if status['healthy'] else 503
        return jsonify({
            'success': True,
            **status
        }), http_code
    except Exception as e:
        logger.error(f"[API] RAG 健康检查失败: {e}")
        return jsonify({
            'success': False,
            'healthy': False,
            'error': str(e)
        }), 500

# ========== AI 专家配置管理 API ==========

@ai_expert_bp.route('/generate-config', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=60)  # ========== 限流保护: 每分钟最多10次 ==========
def generate_config():
    """根据行业生成 AI 专家配置 (Auto-Config) - 优先使用模板，无需认证"""
    try:
        data = request.json
        industry_name = data.get('industry')  # 行业显示名称（如"助贷/贷款中介"）
        industry_id = data.get('industry_id')  # 行业 ID（如"LoanBroker"）
        
        if not industry_name:
             return jsonify({
                'success': False,
                'error': 'Missing industry parameter'
            }), 400

        # 尝试加载行业模板
        template_config = None
        if industry_id:
            template_path = os.path.join(
                os.path.dirname(__file__), 
                'ai_expert', 
                'templates', 
                'industry_templates.json'
            )
            
            if os.path.exists(template_path):
                try:
                    with open(template_path, 'r', encoding='utf-8') as f:
                        templates = json.load(f)
                        template_config = templates.get(industry_id)
                        
                    if template_config:
                        logger.info(f"[AutoConfig] 使用行业模板: {industry_id}")
                        return jsonify({
                            'success': True,
                            'config': template_config,
                            'from_template': True
                        })
                except Exception as e:
                    logger.warning(f"[AutoConfig] 模板加载失败: {e}，回退到 AI 生成")

        # 如果没有模板，使用 AI 完全生成
        logger.info(f"[AutoConfig] 无模板，使用 AI 生成: {industry_name}")
        
        api_key = get_api_key()
        if not api_key:
            return jsonify({
                'success': False,
                'error': 'DeepSeek API Key not configured'
            }), 400

        # 初始化 Adapter
        deepseek = DeepSeekAdapter(api_key)
        
        # 构造增强 Prompt（更详细的要求）
        system_prompt = "You are a professional AI configuration architect."
        user_prompt = f"""
        请为【{industry_name}】行业的能够通过图灵测试的高级销售专家，设计一套 AI 配置参数。
        
        目标：这个 AI 将用于微信自动回复，需要极其专业、懂人性、能促单。
        
        请严格按照以下 JSON 格式输出，不要包含 markdown 代码块：
        {{
            "role_definition": "详细的角色人设描述，包含身份、经验、性格特质（至少 100 字）",
            "business_logic": "核心业务流程逻辑，比如先问什么、后推荐什么、如何逼单（至少 150 字）",
            "tone_style": "professional" 或 "friendly" 或 "casual" (请根据行业调性选择),
            "emoji_usage": "occasional" 或 "none" (请根据行业调性选择),
            "reply_length": "medium",
            "knowledge_base": [
                {{ "topic": "产品优势", "points": ["优势1", "优势2", "优势3"] }},
                {{ "topic": "服务流程", "points": ["流程1", "流程2", "流程3"] }},
                {{ "topic": "常见问题", "points": ["问题1解答", "问题2解答"] }}
            ],
            "forbidden_words": ["不知道", "没办法", "机器", "不清楚", "不确定"],
            "preset_qa": [
                {{ "question_pattern": "价格/收费/多少钱", "answer": "详细的价格说明..." }},
                {{ "question_pattern": "地址/位置/在哪", "answer": "详细的地址信息..." }},
                {{ "question_pattern": "怎么办理/流程", "answer": "详细的办理流程..." }},
                {{ "question_pattern": "需要什么资料", "answer": "详细的资料清单..." }},
                {{ "question_pattern": "多久/时间", "answer": "详细的时间说明..." }}
            ]
        }}
        
        注意：
        1. preset_qa 至少生成 5-8 条，覆盖该行业最常见的客户问题
        2. knowledge_base 至少 3-5 个主题，每个主题 3-5 个要点
        3. 角色定义和业务逻辑要具体到该行业的特点，不要泛泛而谈
        """

        # 调用 LLM
        # ⚠️ 生成完整行业配置需要较多 token，设置 max_tokens=4000 确保不被截断
        result = deepseek.chat(
            prompt=user_prompt,
            system_prompt=system_prompt,
            temperature=0.7,
            max_tokens=4000,
            json_mode=True
        )
        
        if not result.get('success'):
            logger.error(f"[AutoConfig] API Call Failed: {result.get('error')}")
            return jsonify({
                'success': False,
                'error': f"AI 生成失败: {result.get('error')}"
            }), 500

        # 解析结果
        try:
            content = result.get('content', '').strip()
            # 清理可能的 markdown 标记（使用正则表达式更健壮地提取 JSON）
            import re
            json_match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', content)
            if json_match:
                content = json_match.group(1).strip()

            config_data = json.loads(content.strip())
            
            return jsonify({
                'success': True,
                'config': config_data,
                'from_template': False
            })
            
        except json.JSONDecodeError:
            logger.error(f"[AutoConfig] JSON parse failed. Content: {result.get('content')}")
            return jsonify({
                'success': False,
                'error': 'Failed to parse AI response'
            }), 500

    except Exception as e:
        logger.error(f"[AutoConfig] Error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts/preview', methods=['POST'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def preview_prompt():
    """预览提示词配置（不保存到数据库）- 无需认证"""
    try:
        data = request.json

        # 仅生成 System Prompt，不保存
        system_prompt = prompt_builder.build_system_prompt(data)

        return jsonify({
            'success': True,
            'system_prompt': system_prompt
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts', methods=['POST'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def create_prompt():
    """创建新的提示词配置 - 无需认证"""
    try:
        data = request.json

        # 生成 System Prompt
        system_prompt = prompt_builder.build_system_prompt(data)
        data['system_prompt'] = system_prompt

        # 保存到数据库
        prompt_id = db.create_prompt(data)

        return jsonify({
            'success': True,
            'prompt_id': prompt_id,
            'system_prompt': system_prompt
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts', methods=['GET'])
@optional_auth  # 读取配置可选认证
def get_prompts():
    """获取所有配置"""
    try:
        prompts = db.get_all_prompts()
        logger.debug(f"获取 {len(prompts)} 个配置")

        # 解析 JSON 字段并获取关键词规则和预设问答
        for prompt in prompts:
            # 解析 JSON 字段
            if prompt.get('knowledge_base'):
                prompt['knowledge_base'] = json.loads(prompt['knowledge_base'])
            if prompt.get('forbidden_words'):
                prompt['forbidden_words'] = json.loads(prompt['forbidden_words'])

            # 获取关键词规则
            try:
                keywords = db.get_keyword_rules(prompt['id'])
                prompt['keywords'] = keywords if keywords else []
                logger.debug(f"{prompt['name']} - keywords: {len(prompt['keywords'])}")
            except Exception as kw_err:
                logger.warning(f"{prompt['name']} - keywords 错误: {kw_err}")
                prompt['keywords'] = []

            # 获取预设问答
            try:
                preset_qa = db.get_preset_qa(prompt['id'])
                prompt['preset_qa'] = preset_qa if preset_qa else []
                logger.debug(f"{prompt['name']} - preset_qa: {len(prompt['preset_qa'])}")
            except Exception as qa_err:
                logger.warning(f"{prompt['name']} - preset_qa 错误: {qa_err}")
                prompt['preset_qa'] = []

        logger.debug(f"返回 {len(prompts)} 个增强的配置")
        return jsonify({
            'success': True,
            'prompts': prompts
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts/<int:prompt_id>', methods=['GET'])
@optional_auth  # 读取单个配置可选认证
def get_prompt(prompt_id):
    """获取单个配置"""
    try:
        prompts = db.get_all_prompts()
        prompt = next((p for p in prompts if p['id'] == prompt_id), None)

        if not prompt:
            return jsonify({
                'success': False,
                'error': 'Prompt not found'
            }), 404

        # 解析 JSON 字段
        if prompt.get('knowledge_base'):
            prompt['knowledge_base'] = json.loads(prompt['knowledge_base'])
        if prompt.get('forbidden_words'):
            prompt['forbidden_words'] = json.loads(prompt['forbidden_words'])

        return jsonify({
            'success': True,
            'prompt': prompt
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts/<int:prompt_id>', methods=['PUT'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def update_prompt(prompt_id):
    """更新提示词配置 - 无需认证"""
    try:
        data = request.json

        # 生成 System Prompt
        system_prompt = prompt_builder.build_system_prompt(data)
        data['system_prompt'] = system_prompt

        # 更新数据库
        db.update_prompt(prompt_id, data)

        return jsonify({
            'success': True,
            'prompt_id': prompt_id,
            'system_prompt': system_prompt
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts/<int:prompt_id>/full-update', methods=['POST'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def full_update_prompt(prompt_id):
    """一键全量保存：Prompt 配置 + 关键词规则 + 预设问答（事务化版本）- 无需认证"""
    try:
        data = request.json
        logger.info(f"Full update triggered for prompt {prompt_id}")

        # 生成最新的 System Prompt
        system_prompt = prompt_builder.build_system_prompt(data)
        data['system_prompt'] = system_prompt

        # 使用底层的原子事务方法，一次锁表，一次完成，彻底解决 Deadlock
        db.full_update_prompt_transactional(prompt_id, data)

        return jsonify({
            'success': True,
            'prompt_id': prompt_id,
            'message': 'Full configuration updated atomically'
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
@ai_expert_bp.route('/prompts/<int:prompt_id>/activate', methods=['POST'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def activate_prompt(prompt_id):
    """激活配置 - 无需认证"""
    try:
        db.activate_prompt(prompt_id)

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts/<int:prompt_id>/set-default', methods=['POST'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def set_default_prompt(prompt_id):
    """设置默认AI专家 - 无需认证"""
    try:
        db.set_default_prompt(prompt_id)

        return jsonify({
            'success': True,
            'message': 'AI专家已设为默认'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/prompts/<int:prompt_id>', methods=['DELETE'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def delete_prompt(prompt_id):
    """删除配置 - 无需认证"""
    try:
        db.delete_prompt(prompt_id)

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== AI 生成 API ==========

@ai_expert_bp.route('/generate', methods=['POST'])
@optional_auth  # 暂时改为可选认证，待前端完善 Token 传递后改回 require_auth
@rate_limit(max_requests=20, window_seconds=60)  # 每分钟最多 20 次 AI 生成
@handle_errors  # 统一错误处理
def generate_reply():
    """生成 AI 回复建议"""
    data = request.json or {}
    session_id = data.get('session_id')
    customer_message = data.get('customer_message')
    conversation_history = data.get('conversation_history', [])
    prompt_id = data.get('prompt_id')

    # 优化：支持单版本生成（自动回复模式）
    single_version = data.get('single_version', False)
    reply_style = data.get('reply_style', 'professional')  # aggressive/conservative/professional

    # 参数验证
    if not session_id or not customer_message:
        raise ValidationError('缺少必填字段', details={
            'required': ['session_id', 'customer_message'],
            'received': list(data.keys())
        })

    # ========== 用户选择 AI 专家（带容错）==========
    active_prompt = None

    if prompt_id:
        active_prompt = db.get_prompt_by_id(prompt_id)
        if active_prompt:
            logger.info(f"使用用户选择的 AI 专家: {active_prompt.get('name', 'Unknown')} (ID: {prompt_id})")
        else:
            logger.warning(f"用户选择的 AI 专家不存在 (ID: {prompt_id})，尝试回退...")

    # 如果没有找到指定的配置，尝试获取激活的配置
    if not active_prompt:
        active_prompt = db.get_active_prompt()
        if active_prompt:
            logger.info(f"回退到激活的 AI 专家: {active_prompt.get('name', 'Unknown')} (ID: {active_prompt['id']})")

    # 如果还是没有，尝试获取第一个可用的配置
    if not active_prompt:
        all_prompts = db.get_all_prompts()
        if all_prompts and len(all_prompts) > 0:
            active_prompt = all_prompts[0]
            logger.info(f"回退到第一个可用的 AI 专家: {active_prompt.get('name', 'Unknown')} (ID: {active_prompt['id']})")

    # 如果仍然没有配置，报错
    if not active_prompt:
        raise ValidationError('请先创建一个 AI 专家配置')

    # 获取 API Key
    api_key = get_api_key()
    if not api_key:
        raise APIKeyError('DeepSeek API Key 未配置')

    # 初始化 Adapter
    deepseek_adapter = DeepSeekAdapter(api_key)

    # ========== 新增: 查询方向分类 (在预设问答匹配之前) ==========
    # 判断用户是在"询问信息"还是"提供信息"
    # 如果用户在提供信息（如"我的电话是XXX"），则跳过预设问答匹配
    query_direction_classifier = QueryDirectionClassifier(deepseek_adapter)
    query_direction, direction_confidence, direction_reason = \
        query_direction_classifier.classify(customer_message, use_llm_fallback=False)

    logger.info(f"[QueryDirection] {query_direction.value} (confidence={direction_confidence:.2f}, reason={direction_reason})")

    # 只有当用户在询问信息时，才尝试匹配预设问答
    preset_answer = None
    if query_direction != QueryDirection.PROVIDING_INFO:
        # 先尝试匹配预设问答 (传入 deepseek_adapter 以支持语义匹配)
        preset_answer = db.match_preset_answer(active_prompt['id'], customer_message, deepseek_adapter=deepseek_adapter)
    else:
        logger.info(f"[QueryDirection] Skipped Preset QA matching (user is providing info, not asking)")

    # 初始化 EnhancedReplyGenerator (需要传入 wechat_bot)
    generator = EnhancedReplyGenerator(api_key, db, kb_manager=kb_manager, wechat_bot=wechat_bot)

    # ========== 独立步: 执行客户信息分析与通知 (即使匹配到预设问答也需要执行) ==========
    try:
        # 使用原始消息分析，提取联系方式并判断意向
        # 如果判定为高意向，info_extractor 内部会调用 NotificationService 发送通知
        customer_analysis = generator.info_extractor.analyze_and_update(
            session_id=session_id,
            message=customer_message,
            customer_name=session_id # Fallback
        )
        if customer_analysis and customer_analysis.get('should_notify'):
            logger.info(f"[Analysis] High intent detected, triggering notification...")
            notify_result = generator.notification_service.notify_high_intent_customer(
                session_id=session_id,
                analysis=customer_analysis
            )
            if notify_result.get('success'):
                logger.info(f"[Analysis] Notification sent successfully.")
            else:
                logger.warning(f"[Analysis] Notification failed: {notify_result.get('message')}")
    except Exception as e:
        logger.error(f"[Analysis] Failed to analyze customer info: {e}")

    if preset_answer:
        # 如果匹配到预设答案，直接返回（三个版本都用预设答案）
        # 兼容处理：如果是列表，合并为字符串
        if isinstance(preset_answer, list):
            final_answer = "\n\n".join(preset_answer)
        else:
            final_answer = preset_answer

        return jsonify({
            'success': True,
            'suggestions': {
                'aggressive': final_answer,
                'conservative': final_answer,
                'professional': final_answer
            },
            'is_preset': True,
            'tokens_used': 0,
            'cost': 0,
            'response_time': 0
        })

    # 没有匹配到预设答案，使用增强版 AI 生成
    generator = EnhancedReplyGenerator(api_key, db, kb_manager=kb_manager, wechat_bot=wechat_bot)

    # 解析配置（将 JSON 字符串转换为字典/列表）
    knowledge_base_raw = active_prompt.get('knowledge_base', '[]')
    forbidden_words_raw = active_prompt.get('forbidden_words', '[]')

    # 安全解析 JSON 字符串
    try:
        knowledge_base = json.loads(knowledge_base_raw) if isinstance(knowledge_base_raw, str) else knowledge_base_raw
    except:
        knowledge_base = []

    try:
        forbidden_words = json.loads(forbidden_words_raw) if isinstance(forbidden_words_raw, str) else forbidden_words_raw
    except:
        forbidden_words = []

    system_prompt_config = {
        'role_definition': active_prompt.get('role_definition', ''),
        'business_logic': active_prompt.get('business_logic', ''),
        'tone_style': active_prompt.get('tone_style', 'professional'),
        'reply_length': active_prompt.get('reply_length', 'medium'),
        'emoji_usage': active_prompt.get('emoji_usage', 'occasional'),
        'knowledge_base': knowledge_base,
        'forbidden_words': forbidden_words
    }

    # 优化：根据 single_version 参数决定生成模式
    if single_version and reply_style in ['aggressive', 'conservative', 'professional']:
        # 自动回复模式：只生成一个版本，节省 2/3 的 API 调用时间
        logger.info(f"[FastMode] 单版本生成模式，风格: {reply_style}")
        result = generator.generate_single_version(
            session_id=session_id,
            customer_name=session_id, # Fallback to session_id if name is not separate
            customer_message=customer_message,
            system_prompt_config=system_prompt_config,
            prompt_id=active_prompt['id'],
            conversation_history=conversation_history,
            version_type=reply_style
        )

        if not result.get('success'):
            raise ExternalAPIError(result.get('error', 'AI 生成失败'))

        # 返回格式保持兼容，其他两个版本为空
        return jsonify({
            'success': result['success'],
            'suggestions': {
                'aggressive': result['content'] if reply_style == 'aggressive' else '',
                'conservative': result['content'] if reply_style == 'conservative' else '',
                'professional': result['content'] if reply_style == 'professional' else ''
            },
            'suggestion_id': result.get('suggestion_id'),
            'metadata': result.get('metadata', {}),
            'tokens_used': result.get('tokens_used', 0),
            'cost': result.get('cost', 0),
            'response_time': result.get('response_time', 0),
            'single_version': True,
            'reply_style': reply_style
        })
    else:
        # 手动模式：生成三个版本供用户选择
        result = generator.generate_three_versions(
            session_id=session_id,
            customer_name=session_id, # Fallback to session_id
            customer_message=customer_message,
            system_prompt_config=system_prompt_config,
            prompt_id=active_prompt['id'],
            conversation_history=conversation_history
        )

        if not result.get('success'):
            raise ExternalAPIError(result.get('error', 'AI 生成失败'))

        return jsonify({
            'success': result['success'],
            'suggestions': {
                'aggressive': result['aggressive'],
                'conservative': result['conservative'],
                'professional': result['professional']
            },
            'suggestion_id': result.get('suggestion_id'),
            'metadata': result.get('metadata', {}),
            'tokens_used': result.get('tokens_used', 0),
            'cost': result.get('cost', 0),
            'response_time': result.get('response_time', 0)
        })

# ========== 版本选择记录 API（改进点5：反馈学习）==========

@ai_expert_bp.route('/record-selection', methods=['POST'])
@rate_limit(max_requests=60, window_seconds=60)  # ========== 限流保护: 每分钟最多60次 ==========
def record_selection():
    """记录用户选择的版本 - 无需认证"""
    try:
        data = request.json
        session_id = data.get('session_id')
        customer_message = data.get('customer_message')
        selected_version = data.get('selected_version')  # aggressive/conservative/professional
        suggestion_id = data.get('suggestion_id')

        if not all([session_id, customer_message, selected_version]):
            return jsonify({
                'success': False,
                'error': 'Missing required fields'
            }), 400

        # 获取 API Key 并创建生成器
        api_key = get_api_key()
        if api_key:
            generator = EnhancedReplyGenerator(api_key, db, kb_manager=kb_manager)
            generator.record_version_selection(
                session_id=session_id,
                customer_message=customer_message,
                selected_version=selected_version,
                suggestion_id=suggestion_id
            )

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/record-modification', methods=['POST'])
@rate_limit(max_requests=60, window_seconds=60)  # ========== 限流保护: 每分钟最多60次 ==========
def record_modification():
    """记录用户对回复的修改 - 无需认证"""
    try:
        data = request.json
        session_id = data.get('session_id')
        original_reply = data.get('original_reply')
        modified_reply = data.get('modified_reply')

        if not all([session_id, original_reply, modified_reply]):
            return jsonify({
                'success': False,
                'error': 'Missing required fields'
            }), 400

        # 获取 API Key 并创建生成器
        api_key = get_api_key()
        if api_key:
            generator = EnhancedReplyGenerator(api_key, db, kb_manager=kb_manager)
            generator.record_reply_modification(
                session_id=session_id,
                original_reply=original_reply,
                modified_reply=modified_reply
            )

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/learning-insights', methods=['GET'])
@optional_auth  # 学习洞察可选认证
def get_learning_insights():
    """获取学习洞察"""
    try:
        api_key = get_api_key()
        if not api_key:
            return jsonify({
                'success': False,
                'error': 'API Key not configured'
            }), 400

        generator = EnhancedReplyGenerator(api_key, db)
        insights = generator.get_learning_insights()

        return jsonify({
            'success': True,
            'insights': insights
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 反馈 API ==========

# ========== 反馈 API ==========

@ai_expert_bp.route('/feedback', methods=['POST'])
@rate_limit(max_requests=60, window_seconds=60)  # ========== 限流保护: 每分钟最多60次 ==========
def submit_feedback():
    """提交回复反馈 (Accept/Edit) - 自我进化核心 - 无需认证"""
    try:
        data = request.json
        session_id = data.get('session_id')
        user_query = data.get('user_query')
        original_reply = data.get('original_reply')
        final_reply = data.get('final_reply')
        action = data.get('action') # 'ACCEPTED' or 'MODIFIED'
        prompt_id = data.get('prompt_id')

        logger.info(f"Feedback received: {action} | Orig: {(original_reply or '')[:10]}... | Final: {(final_reply or '')[:10]}...")

        # 1. 记录反馈日志
        db.add_reply_feedback(
            session_id=session_id,
            prompt_id=prompt_id,
            user_query=user_query,
            original_reply=original_reply,
            final_reply=final_reply,
            action=action
        )

        # 2. 挖掘“金牌话术”
        # 只有当用户“采纳”或者“微调”后发送了消息，且该消息有内容，才视为金牌话术
        # 如果是 accepted (modify=False)，则 original=final -> 是一次成功的生成 -> 存入 Golden Reply
        # 如果是 modified，则 final 是更好的回答 -> 存入 Golden Reply

        if final_reply and len(final_reply.strip()) > 3: # 太短的忽略
             # 保存到金牌话术库
             if prompt_id:
                 db.add_golden_reply(prompt_id, user_query, final_reply)
                 logger.info(f"Saved Golden Reply for prompt {prompt_id}")

        return jsonify({
            'success': True
        })

    except Exception as e:
        logger.error(f"Feedback error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 收藏 API ==========

@ai_expert_bp.route('/favorites', methods=['POST'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def add_favorite():
    """添加收藏话术 - 无需认证"""
    try:
        data = request.json

        favorite_id = db.add_favorite(data)

        return jsonify({
            'success': True,
            'favorite_id': favorite_id
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/favorites', methods=['GET'])
@optional_auth  # 获取收藏可选认证
def get_favorites():
    """获取收藏话术"""
    try:
        prompt_id = request.args.get('prompt_id', type=int)

        favorites = db.get_favorites(prompt_id)

        # 解析 JSON 字段
        for fav in favorites:
            if fav.get('tags'):
                fav['tags'] = json.loads(fav['tags'])

        return jsonify({
            'success': True,
            'favorites': favorites
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/favorites/<int:favorite_id>', methods=['DELETE'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def delete_favorite(favorite_id):
    """删除收藏 - 无需认证"""
    try:
        # TODO: 实现删除逻辑
        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 统计 API ==========

@ai_expert_bp.route('/stats/usage', methods=['GET'])
@optional_auth  # 统计数据可选认证
def get_usage_stats():
    """获取使用统计"""
    try:
        today_stats = db.get_usage_stats('today')
        week_stats = db.get_usage_stats('week')
        month_stats = db.get_usage_stats('month')
        total_stats = db.get_usage_stats('all')

        return jsonify({
            'success': True,
            'today': today_stats,
            'week': week_stats,
            'month': month_stats,
            'total': total_stats
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/stats/performance', methods=['GET'])
@optional_auth  # 性能统计可选认证
def get_performance_stats():
    """获取性能统计"""
    try:
        stats = db.get_usage_stats('all')

        return jsonify({
            'success': True,
            'avg_response_time': stats['avg_response_time'],
            'success_rate': stats['success_rate'],
            'total_requests': stats['requests']
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 上下文管理 API ==========

@ai_expert_bp.route('/context', methods=['POST'])
@rate_limit(max_requests=60, window_seconds=60)  # ========== 限流保护: 每分钟最多60次 ==========
def update_context():
    """更新对话上下文 - 无需认证"""
    try:
        data = request.json
        session_id = data.get('session_id')
        sender = data.get('sender')
        message = data.get('message')
        is_customer = data.get('is_customer', True)

        if not all([session_id, sender, message]):
            return jsonify({
                'success': False,
                'error': 'Missing required fields'
            }), 400

        db.add_message(session_id, sender, message, is_customer)

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/context/<session_id>', methods=['GET'])
@optional_auth  # 获取上下文可选认证
def get_context(session_id):
    """获取会话上下文"""
    try:
        limit = request.args.get('limit', 10, type=int)

        messages = db.get_recent_messages(session_id, limit)

        return jsonify({
            'success': True,
            'messages': messages
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/context/cleanup', methods=['DELETE'])
@rate_limit(max_requests=10, window_seconds=60)  # ========== 限流保护: 每分钟最多10次 ==========
def cleanup_context():
    """清理旧数据 - 无需认证"""
    try:
        days = request.args.get('days', 30, type=int)

        deleted_count = db.cleanup_old_conversations(days)

        return jsonify({
            'success': True,
            'deleted_count': deleted_count
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/context/message/<int:message_id>', methods=['DELETE'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def delete_message(message_id):
    """删除单条消息 - 无需认证"""
    try:
        db.delete_message(message_id)

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/context/session/<path:session_id>', methods=['DELETE'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def delete_session(session_id):
    """删除整个会话的所有消息 - 无需认证"""
    try:
        from urllib.parse import unquote
        # URL 解码
        session_id = unquote(session_id)

        logger.debug(f"Deleting session: {session_id}")
        deleted_count = db.delete_session_messages(session_id)
        logger.debug(f"Deleted {deleted_count} messages")

        return jsonify({
            'success': True,
            'deleted_count': deleted_count
        })

    except Exception as e:
        logger.error(f"Failed to delete session: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 配置管理 API ==========

@ai_expert_bp.route('/config', methods=['GET'])
@optional_auth  # 获取配置可选认证
def get_config():
    """获取全局配置 (兼容 AI 配置和监控配置)"""
    try:
        config_path = get_config_path()

        if os.path.exists(config_path):
            with open(config_path, 'r', encoding='utf-8') as f:
                config = json.load(f)

                # 创建响应副本
                response_data = {
                    'success': True,
                    'config': config.copy(),
                    'monitor_keyword': config.get('monitor_keyword', '客户')
                }

                # 隐藏 API Key (仅在 config 嵌套对象中隐藏)
                if 'deepseek_api_key' in response_data['config']:
                    key = response_data['config']['deepseek_api_key']
                    response_data['config']['deepseek_api_key'] = '***' + key[-4:] if key else ''

                return jsonify(response_data)
        else:
            return jsonify({
                'success': True,
                'monitor_keyword': '客户',
                'config': {
                    'deepseek_api_key': '',
                    'daily_budget': 10.0,
                    'monthly_budget': 200.0,
                    'warning_threshold': 0.8,
                    'monitor_keyword': '客户'
                }
            })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/config', methods=['POST', 'PUT'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def update_config():
    """更新全局配置 (支持 POST 和 PUT) - 无需认证"""
    try:
        data = request.json
        config_path = get_config_path()

        # 确保目录存在
        os.makedirs(get_config_dir(), exist_ok=True)

        # 读取现有配置
        if os.path.exists(config_path):
            with open(config_path, 'r', encoding='utf-8') as f:
                config = json.load(f)
        else:
            config = {}

        # 合并新配置
        config.update(data)

        # 保存配置
        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config, f, ensure_ascii=False, indent=2)

        return jsonify({
            'success': True,
            'config': config
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/config/check-first-run', methods=['GET'])
def check_first_run():
    """检查是否为首次运行 (未完成 API 配置) - 此接口可公开访问"""
    try:
        config_path = get_config_path()
        if not os.path.exists(config_path):
            return jsonify({'success': True, 'first_run': True})

        with open(config_path, 'r', encoding='utf-8') as f:
            config = json.load(f)
            # 如果没有 key 或 key 太短，视为未配置
            key = config.get('deepseek_api_key', '')
            if not key or len(key) < 20:
                return jsonify({'success': True, 'first_run': True})

        return jsonify({'success': True, 'first_run': False})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@ai_expert_bp.route('/config/validate-api-key', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=60)  # ========== 限流保护: 每分钟最多10次 ==========
def validate_api_key():
    """验证 DeepSeek API Key 的连通性 - 首次运行向导专用,无需认证"""
    try:
        data = request.json
        api_key = data.get('api_key')

        if not api_key:
            return jsonify({'success': False, 'error': 'API Key 不能为空'}), 400

        from ai_expert.deepseek_adapter import DeepSeekAdapter
        adapter = DeepSeekAdapter(api_key)

        # 尝试一个极简的聊天请求来验证 Key
        # 修正调用方式：DeepSeekAdapter.chat 期待的是消息列表
        result = adapter.chat(messages=[
            {"role": "system", "content": "Validate connection."},
            {"role": "user", "content": "Hello"}
        ], max_tokens=10)

        if result.get('success'):
            return jsonify({'success': True, 'message': '验证成功，API 连接正常'})
        else:
            return jsonify({'success': False, 'error': f"认证失败: {result.get('error', '未知错误')}"}), 401

    except Exception as e:
        logger.error(f"API Key validation error: {e}")
        return jsonify({'success': False, 'error': f'连接失败: {str(e)}'}), 500

@ai_expert_bp.route('/config/initialize', methods=['POST'])
@rate_limit(max_requests=5, window_seconds=60)  # ========== 限流保护: 每分钟最多5次 ==========
def initialize_config():
    """首次运行初始化配置 - 首次运行向导专用,无需认证"""
    try:
        data = request.json
        api_key = data.get('api_key')
        monitor_keyword = data.get('monitor_keyword', '客户')

        if not api_key:
            return jsonify({'success': False, 'error': 'API Key 必填'}), 400

        # ========== P1 修复: API Key 格式验证 ==========
        if not api_key.startswith('sk-') or len(api_key) < 20:
            return jsonify({'success': False, 'error': 'API Key 格式不正确'}), 400

        config_path = get_config_path()
        os.makedirs(get_config_dir(), exist_ok=True)

        config_data = {
            'deepseek_api_key': api_key,
            'monitor_keyword': monitor_keyword,
            'daily_budget': 10.0,
            'monthly_budget': 200.0,
            'warning_threshold': 0.8
        }

        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config_data, f, ensure_ascii=False, indent=2)

        # 尝试重写后台处理器的 Key（如果后台处理器已启动）
        global bg_processor
        if bg_processor:
            logger.info("Restarting background worker with new API Key...")
            bg_processor.stop()
            start_background_worker()

        return jsonify({'success': True, 'message': '配置初始化成功'})

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ========== 模板 API ==========

@ai_expert_bp.route('/templates', methods=['GET'])
@optional_auth  # 获取模板可选认证
def get_templates():
    """获取所有模板"""
    try:
        templates = template_loader.get_template_list()

        return jsonify({
            'success': True,
            'templates': templates
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/templates/<template_id>', methods=['GET'])
@optional_auth  # 获取模板可选认证
def get_template(template_id):
    """获取单个模板详情"""
    try:
        template = template_loader.load_template(template_id)

        if not template:
            return jsonify({
                'success': False,
                'error': 'Template not found'
            }), 404

        return jsonify({
            'success': True,
            'template': template
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 关键词规则 API ==========

@ai_expert_bp.route('/keywords', methods=['POST'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def add_keyword():
    """添加关键词规则 - 无需认证"""
    try:
        data = request.json

        if not data.get('prompt_id') or not data.get('keyword'):
            return jsonify({
                'success': False,
                'error': 'Missing required fields'
            }), 400

        rule_id = db.add_keyword_rule(
            prompt_id=data['prompt_id'],
            keyword=data['keyword'],
            match_type=data.get('match_type', 'startswith'),
            priority=data.get('priority', 0)
        )

        return jsonify({
            'success': True,
            'rule_id': rule_id
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/keywords', methods=['GET'])
@optional_auth  # 获取关键词可选认证
def get_keywords():
    """获取关键词规则列表"""
    try:
        prompt_id = request.args.get('prompt_id', type=int)
        rules = db.get_keyword_rules(prompt_id)

        return jsonify({
            'success': True,
            'keywords': rules  # 修改为 keywords 以保持前端一致性
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/keywords/<int:rule_id>', methods=['DELETE'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def delete_keyword(rule_id):
    """删除关键词规则 - 无需认证"""
    try:
        db.delete_keyword_rule(rule_id)

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# ========== 预设问答 API ==========

@ai_expert_bp.route('/preset-qa', methods=['POST'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def add_preset_qa():
    """添加预设问答 - 无需认证"""
    try:
        data = request.json

        if not data.get('prompt_id') or not data.get('question_pattern') or not data.get('answer'):
            return jsonify({
                'success': False,
                'error': 'Missing required fields'
            }), 400

        qa_id = db.add_preset_qa(
            prompt_id=data['prompt_id'],
            question_pattern=data['question_pattern'],
            answer=data['answer'],
            match_type=data.get('match_type', 'contains'),
            priority=data.get('priority', 0)
        )

        return jsonify({
            'success': True,
            'qa_id': qa_id
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/preset-qa', methods=['GET'])
@optional_auth  # 获取预设问答可选认证
def get_preset_qa():
    """获取预设问答列表"""
    try:
        prompt_id = request.args.get('prompt_id', type=int)
        if not prompt_id:
            return jsonify({
                'success': False,
                'error': 'prompt_id is required'
            }), 400

        qa_list = db.get_preset_qa(prompt_id)

        return jsonify({
            'success': True,
            'qa_list': qa_list
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/preset-qa/<int:qa_id>', methods=['PUT'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def update_preset_qa(qa_id):
    """更新预设问答 - 无需认证"""
    try:
        data = request.json

        db.update_preset_qa(
            qa_id=qa_id,
            question_pattern=data['question_pattern'],
            answer=data['answer']
        )

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@ai_expert_bp.route('/preset-qa/<int:qa_id>', methods=['DELETE'])
@rate_limit(max_requests=30, window_seconds=60)  # ========== 限流保护: 每分钟最多30次 ==========
def delete_preset_qa(qa_id):
    """删除预设问答 - 无需认证"""
    try:
        db.delete_preset_qa(qa_id)

        return jsonify({
            'success': True
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


# ========== 文档管理 API (RAG) ==========

# ========== P1 修复: 安全文件名处理函数 ==========
import re
import unicodedata

def secure_filename(filename: str) -> str:
    """
    安全处理上传文件名，防止路径穿越攻击
    参考 Werkzeug 的 secure_filename 实现
    """
    # 规范化 Unicode 字符
    filename = unicodedata.normalize('NFKD', filename)

    # 只保留文件名部分（去除路径）
    filename = filename.replace('\\', '/').split('/')[-1]

    # 移除危险字符，只保留安全字符
    # 允许: 字母、数字、中文、下划线、横线、点
    filename = re.sub(r'[^\w\u4e00-\u9fff.\-]', '_', filename)

    # 移除开头的点（防止隐藏文件）
    filename = filename.lstrip('.')

    # 限制长度
    if len(filename) > 200:
        name, ext = os.path.splitext(filename)
        filename = name[:200-len(ext)] + ext

    # 如果文件名为空，使用默认名
    if not filename:
        filename = 'unnamed_file'

    return filename

# 允许的文件扩展名白名单
ALLOWED_EXTENSIONS = {'pdf', 'docx', 'doc', 'txt', 'md', 'jpg', 'jpeg', 'png', 'bmp'}

def allowed_file(filename: str) -> bool:
    """检查文件扩展名是否在白名单中"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@ai_expert_bp.route('/documents', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=60)  # ========== 限流保护: 每分钟最多10次 ==========
def upload_document():
    """上传文档到知识库 - 无需认证"""
    try:
        if 'file' not in request.files:
            return jsonify({'success': False, 'error': '未选择文件'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'error': '文件名为空'}), 400

        # ========== 检查文件大小 ==========
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)

        MAX_SIZE = 10 * 1024 * 1024  # 10MB
        if file_size > MAX_SIZE:
            return jsonify({
                'success': False,
                'error': f'文件大小超过限制（最大 {MAX_SIZE // 1024 // 1024}MB）',
                'error_code': 'FILE_TOO_LARGE'
            }), 413

        if file_size == 0:
            return jsonify({
                'success': False,
                'error': '文件为空',
                'error_code': 'FILE_EMPTY'
            }), 400

        # ========== P1 修复: 文件类型白名单验证 ==========
        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'error': f'不支持的文件类型，仅允许: {", ".join(ALLOWED_EXTENSIONS)}',
                'error_code': 'INVALID_FILE_TYPE'
            }), 400

        bound_prompt_id = request.form.get('bound_prompt_id', type=int)
        description = request.form.get('description', '')

        # Save to temp path
        upload_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'uploads')
        os.makedirs(upload_dir, exist_ok=True)

        # ========== P1 修复: 使用安全文件名 ==========
        timestamp = int(time.time())
        original_filename = secure_filename(file.filename)
        safe_filename = f"{timestamp}_{original_filename}"
        file_path = os.path.join(upload_dir, safe_filename)

        # ========== P1 修复: 确保路径在上传目录内 ==========
        real_upload_dir = os.path.realpath(upload_dir)
        real_file_path = os.path.realpath(file_path)
        if not real_file_path.startswith(real_upload_dir):
            return jsonify({
                'success': False,
                'error': '非法文件路径',
                'error_code': 'INVALID_PATH'
            }), 400

        file.save(file_path)
        logger.info(f"[API] 文件已保存: {safe_filename}, 大小: {file_size} 字节")

        # ========== 添加到 RAG 知识库 ==========
        try:
            success = kb_manager.add_document(file_path, bound_prompt_id, description)

            return jsonify({
                'success': True,
                'message': '文档上传并索引成功',
                'file_name': original_filename,
                'file_size': file_size
            })

        except DocumentProcessingError as e:
            # RAG 自定义异常 - 返回用户友好消息
            logger.warning(f"[API] 文档处理失败: {e.error_code} - {e.message}")

            # 清理已上传的文件
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
            except:
                pass

            response = {
                'success': False,
                'error': e.message,
                'error_code': e.error_code
            }
            if e.details:
                response['details'] = e.details

            return jsonify(response), 400

    except Exception as e:
        # 未知异常
        logger.exception("[API] 文档上传未知错误")
        return jsonify({
            'success': False,
            'error': '服务器内部错误，请稍后重试',
            'error_code': 'INTERNAL_ERROR'
        }), 500

@ai_expert_bp.route('/documents', methods=['GET'])
@optional_auth  # 获取文档列表可选认证
def list_documents():
    """获取文档列表"""
    try:
        bound_prompt_id = request.args.get('bound_prompt_id', type=int)
        docs = kb_manager.get_file_list(bound_prompt_id)

        formatted_docs = []
        for doc in docs:
            # Assuming row factory is not set to dict, manual indexing
            # id, file_name, file_path, file_type, file_size, bound_prompt_id, upload_time, description
            formatted_docs.append({
                'id': doc[0],
                'file_name': doc[1],
                'file_type': doc[3],
                'file_size': doc[4],
                'bound_prompt_id': doc[5],
                'upload_time': doc[6],
                'description': doc[7]
            })

        return jsonify({'success': True, 'documents': formatted_docs})

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@ai_expert_bp.route('/documents/<int:doc_id>', methods=['DELETE'])
@rate_limit(max_requests=20, window_seconds=60)  # ========== 限流保护: 每分钟最多20次 ==========
def delete_document(doc_id):
    """删除文档 - 无需认证"""
    try:
        success = kb_manager.delete_file(doc_id)
        if success:
            return jsonify({'success': True})
        else:
            return jsonify({'success': False, 'error': 'Document not found or failed to delete'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ========== Phase 5.5: 消息历史与任务持久化 API ==========

@ai_expert_bp.route('/tasks/<int:task_id>/status', methods=['POST'])
@rate_limit(max_requests=60, window_seconds=60)  # ========== 限流保护: 每分钟最多60次 ==========
def update_task_status(task_id):
    """更新单个任务的状态 - 无需认证"""
    try:
        data = request.json
        status = data.get('status')
        error_msg = data.get('error_msg')

        if not status:
            return jsonify({'success': False, 'error': 'Missing status'}), 400

        queue_manager.update_status(task_id, status, error_msg=error_msg)
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@ai_expert_bp.route('/tasks/recent', methods=['GET'])
@optional_auth  # 获取任务列表可选认证
def get_recent_tasks():
    """获取最近的 AI 任务列表"""
    try:
        limit = request.args.get('limit', default=20, type=int)
        # 获取所有任务，不仅仅是 PENDING
        conn = db.get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM message_queue
            ORDER BY created_at DESC
            LIMIT ?
        """, (limit,))
        rows = cursor.fetchall()
        conn.close()

        tasks = []
        for row in rows:
            task = dict(row)
            if task['ai_reply_options']:
                task['ai_reply_options'] = json.loads(task['ai_reply_options'])
            tasks.append(task)

        return jsonify({
            'success': True,
            'tasks': tasks
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@ai_expert_bp.route('/history/<session_id>', methods=['GET'])
@optional_auth  # 获取历史可选认证
def get_session_history(session_id):
    """获取特定会话的历史建议记录"""
    try:
        limit = request.args.get('limit', default=10, type=int)

        # 联查建议记录
        conn = db.get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM ai_suggestions
            WHERE session_id = ?
            ORDER BY created_at DESC
            LIMIT ?
        """, (session_id, limit))
        rows = cursor.fetchall()
        conn.close()

        history = []
        for row in rows:
            item = dict(row)
            # 解析 context
            if item['context']:
                try:
                    item['context'] = json.loads(item['context'])
                except:
                    pass
            history.append(item)

        return jsonify({
            'success': True,
            'session_id': session_id,
            'history': history
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@ai_expert_bp.route('/tasks/<int:task_id>', methods=['GET'])
@optional_auth  # 获取任务详情可选认证
def get_task_detail(task_id):
    """获取单个任务详情"""
    try:
        conn = db.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM message_queue WHERE id = ?", (task_id,))
        row = cursor.fetchone()
        conn.close()

        if not row:
            return jsonify({'success': False, 'error': 'Task not found'}), 404

        task = dict(row)
        if task['ai_reply_options']:
            task['ai_reply_options'] = json.loads(task['ai_reply_options'])

        return jsonify({
            'success': True,
            'task': task
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
# ========== Phase 8: 智能数据仪表盘 API ==========

@ai_expert_bp.route('/analytics/dashboard', methods=['GET'])
@optional_auth  # 仪表盘数据可选认证
def get_analytics_dashboard():
    """获取仪表盘全量统计数据"""
    try:
        overview = analytics_manager.get_overview_stats()
        trends = analytics_manager.get_daily_trends(limit_days=7)
        keywords = analytics_manager.get_hot_keywords(top_n=12)
        efficiency = analytics_manager.get_ai_efficiency()
        
        # 获取高意向客户预览 (资产沉淀部分)
        conn = db.get_connection()
        cursor = conn.cursor()
        # 增强：如果 memory 中没有名称，尝试从 queue 中获取（listener 捕获的最新名称）
        cursor.execute("""
            SELECT 
                COALESCE(m.customer_name, (SELECT q.customer_name FROM message_queue q WHERE q.session_id = m.session_id ORDER BY q.created_at DESC LIMIT 1), '匿名客户') as customer_name,
                m.interaction_count, m.last_intent, m.stage 
            FROM customer_memory m 
            ORDER BY m.interaction_count DESC LIMIT 5
        """)
        top_customers = [dict(row) for row in cursor.fetchall()]
        conn.close()

        # AI 洞察逻辑 (调用大模型，设置超时保护以免阻塞大屏显示)
        insights = "点击刷新或稍后再试以获取 AI 经营简报。"
        try:
            api_key = get_api_key()
            if api_key:
                def generator_fn(prompt):
                    from ai_expert.deepseek_adapter import DeepSeekAdapter
                    adapter = DeepSeekAdapter(api_key)
                    messages = [
                        {"role": "system", "content": "你是一位商业分析助手。"},
                        {"role": "user", "content": prompt}
                    ]
                    result = adapter.chat(messages)
                    return result.get('content', '') if result.get('success') else result.get('error', 'AI 生成失败')

                # 设置获取洞察的最长等待时间（例如 8 秒）
                # 这里简单处理：如果失败则降级
                insights = analytics_manager.get_ai_insights(generator_fn)
        except Exception as ai_err:
            logger.warning(f"Analytics AI Error: {ai_err}")
            insights = "AI 简报生成超时或失败，但不影响核心数据查看。"

        return jsonify({
            'success': True,
            'data': {
                'overview': overview,
                'trends': trends,
                'keywords': keywords,
                'efficiency': efficiency,
                'insights': insights,
                'customers': top_customers
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500



# ========== 客户数据导出 API ==========

@ai_expert_bp.route('/customers', methods=['GET'])
@optional_auth  # 获取客户列表可选认证
def get_customers():
    """获取客户列表（从 customer_memory 表）"""
    try:
        from ai_expert.customer_memory import CustomerMemory
        customer_memory = CustomerMemory(db)

        conn = db.get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT * FROM customer_memory
            ORDER BY updated_at DESC
        """)

        rows = cursor.fetchall()
        conn.close()

        customers = []
        for row in rows:
            customer = dict(row)
            # 解析 JSON 字段
            import json
            customer['preferences'] = json.loads(customer.get('preferences') or '{}')
            customer['provided_info'] = json.loads(customer.get('provided_info') or '[]')
            customers.append(customer)

        return jsonify({
            'success': True,
            'customers': customers,
            'total': len(customers)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@ai_expert_bp.route('/customers/export', methods=['GET'])
@rate_limit(max_requests=10, window_seconds=60)  # ========== 限流保护: 每分钟最多10次 ==========
def export_customers():
    """导出客户数据（支持 Excel/CSV 格式）- 无需认证"""
    try:
        export_format = request.args.get('format', 'csv').lower()

        # 获取客户数据
        conn = db.get_connection()
        cursor = conn.cursor()

        cursor.execute("""
            SELECT
                session_id,
                customer_name,
                stage,
                preferences,
                provided_info,
                interaction_count,
                last_intent,
                notes,
                created_at,
                updated_at
            FROM customer_memory
            ORDER BY updated_at DESC
        """)

        rows = cursor.fetchall()
        conn.close()

        if not rows:
            return jsonify({
                'success': False,
                'error': '没有客户数据可导出'
            }), 404

        # 处理数据
        import json
        from datetime import datetime

        customers_data = []
        for row in rows:
            customer = dict(row)

            # 解析 provided_info 提取联系方式
            provided_info = json.loads(customer.get('provided_info') or '[]')
            contacts = {'phone': '', 'email': '', 'wechat': '', 'qq': ''}
            for info in provided_info:
                if isinstance(info, dict):
                    info_type = info.get('type', '')
                    info_value = info.get('value', '')
                    if info_type in contacts and not contacts[info_type]:
                        contacts[info_type] = info_value

            # 阶段中文映射
            stage_map = {
                'cold': '冷淡',
                'warm': '温暖',
                'hot': '火热',
                'customer': '已成交',
                'lost': '流失'
            }

            # 意向中文映射
            intent_map = {
                'high': '高意向',
                'medium': '中等意向',
                'low': '低意向',
                'none': '无',
                None: ''
            }

            customers_data.append({
                '会话ID': customer.get('session_id', ''),
                '客户名称': customer.get('customer_name', ''),
                '客户阶段': stage_map.get(customer.get('stage'), customer.get('stage', '')),
                '购买意向': intent_map.get(customer.get('last_intent'), customer.get('last_intent', '')),
                '电话': contacts['phone'],
                '邮箱': contacts['email'],
                '微信': contacts['wechat'],
                'QQ': contacts['qq'],
                '互动次数': customer.get('interaction_count', 0),
                '备注': customer.get('notes', ''),
                '创建时间': customer.get('created_at', ''),
                '更新时间': customer.get('updated_at', '')
            })

        if export_format == 'csv':
            # 生成 CSV
            import io
            import csv

            output = io.StringIO()
            if customers_data:
                writer = csv.DictWriter(output, fieldnames=customers_data[0].keys())
                writer.writeheader()
                writer.writerows(customers_data)

            from flask import Response
            response = Response(
                output.getvalue(),
                mimetype='text/csv',
                headers={
                    'Content-Disposition': f'attachment; filename=customers_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
                }
            )
            # 添加 BOM 以支持 Excel 正确显示中文
            response.data = '\ufeff' + output.getvalue()
            return response

        elif export_format == 'excel':
            # 生成 Excel
            try:
                import pandas as pd
                import io

                df = pd.DataFrame(customers_data)

                output = io.BytesIO()
                with pd.ExcelWriter(output, engine='openpyxl') as writer:
                    df.to_excel(writer, index=False, sheet_name='客户数据')

                output.seek(0)

                from flask import send_file
                return send_file(
                    output,
                    mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    as_attachment=True,
                    download_name=f'customers_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx'
                )
            except ImportError:
                return jsonify({
                    'success': False,
                    'error': '导出 Excel 需要安装 pandas 和 openpyxl: pip install pandas openpyxl'
                }), 500
        else:
            # JSON 格式
            return jsonify({
                'success': True,
                'customers': customers_data,
                'total': len(customers_data)
            })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@ai_expert_bp.route('/customers/<session_id>', methods=['GET'])
@optional_auth  # 获取客户详情可选认证
def get_customer_detail(session_id):
    """获取单个客户详情"""
    try:
        from ai_expert.customer_memory import CustomerMemory
        customer_memory = CustomerMemory(db)

        memory = customer_memory.get_memory(session_id)

        return jsonify({
            'success': True,
            'customer': memory
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
