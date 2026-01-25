# -*- coding: utf-8 -*-
"""
Config Manager - 统一配置管理
从环境变量和配置文件加载配置，优先级：环境变量 > .env 文件 > 默认值

# =============================================================================
# [IMPORTANT] 上线前必须处理的事项 (PRODUCTION CHECKLIST)
# =============================================================================
#
# 1. 【P0-5】JWT 密钥：将 get_jwt_secret() 的默认值改为随机生成的强密钥
#    - 当前值: 'dev-secret-key-change-in-production'
#    - 建议: 使用 secrets.token_hex(32) 生成 64 字符的随机密钥
#
# 2. 【数据存储路径】将数据存储到用户目录，而非程序目录
#    - 当前: 数据库和配置文件存在程序运行目录
#    - 问题: 程序升级可能覆盖用户数据；Program Files 需要管理员权限
#    - 方案: 使用 %APPDATA%\联道AI助手\ 目录
#    - 影响: get_database_path(), get_deepseek_api_key() 中的 config_path
#
# 3. 【P1-3】认证装饰器：统一检查所有 API 接口的认证要求
#    - 敏感接口必须使用 @require_auth
#    - 检查 ai_expert_api.py 中的所有 @optional_auth
#
# 4. 【P1-5】清理 print 语句：移除所有调试用的 print 语句
#    - 搜索 api_server.py 和 ai_expert_api.py 中的 print(
#    - 改用 unified_logger.py 的日志系统
#
# =============================================================================
"""

import os
from pathlib import Path
from typing import Optional

# 尝试加载 python-dotenv
try:
    from dotenv import load_dotenv
    # 加载 .env 文件
    env_path = Path(__file__).parent.parent.parent / '.env'
    if env_path.exists():
        load_dotenv(env_path)
        print(f"[Config] Loaded .env from {env_path}")
except ImportError:
    print("[Config] python-dotenv not installed, using environment variables only")


class Config:
    """应用配置类"""
    
    # ========== 安全配置 ==========
    @staticmethod
    def get_jwt_secret() -> str:
        """获取 JWT 密钥"""
        return os.environ.get('JWT_SECRET_KEY', 'dev-secret-key-change-in-production')
    
    @staticmethod
    def get_app_api_key() -> Optional[str]:
        """获取应用 API Key"""
        return os.environ.get('APP_API_KEY')
    
    # ========== DeepSeek API 配置 ==========
    @staticmethod
    def get_deepseek_api_key() -> str:
        """获取 DeepSeek API Key (优先环境变量，其次配置文件)"""
        # 1. 优先从环境变量获取
        api_key = os.environ.get('DEEPSEEK_API_KEY')
        if api_key:
            return api_key

        # 2. 兼容旧版：从 ai_config.json 获取
        import json
        # 使用统一路径工具，兼容开发模式和生产模式
        from utils.paths import get_config_path
        config_path = get_config_path()
        if os.path.exists(config_path):
            try:
                with open(config_path, 'r', encoding='utf-8') as f:
                    config = json.load(f)
                    return config.get('deepseek_api_key', '')
            except Exception:
                pass

        return ''
    
    # ========== CORS 配置 ==========
    @staticmethod
    def get_allowed_origins() -> list:
        """获取允许的 CORS 域名"""
        origins = os.environ.get('ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:3000')
        return [o.strip() for o in origins.split(',')]
    
    # ========== 数据库配置 ==========
    @staticmethod
    def get_database_path() -> str:
        """获取数据库路径

        TODO [上线前修改]: 当前返回相对路径，打包后可能有权限问题
        建议改为:
            import os
            app_data = os.environ.get('APPDATA', os.path.expanduser('~'))
            app_dir = os.path.join(app_data, '联道AI助手')
            os.makedirs(app_dir, exist_ok=True)
            return os.path.join(app_dir, 'ai_expert.db')
        """
        return os.environ.get('DATABASE_PATH', 'ai_expert.db')
    
    # ========== 监控配置 ==========
    @staticmethod
    def get_monitor_keyword() -> str:
        """获取监控关键词"""
        return os.environ.get('MONITOR_KEYWORD', '客户')
    
    @staticmethod
    def get_monitor_match_mode() -> str:
        """获取监控匹配模式"""
        return os.environ.get('MONITOR_MATCH_MODE', 'contains')
    
    # ========== 日志配置 ==========
    @staticmethod
    def get_log_level() -> str:
        """获取日志级别"""
        return os.environ.get('LOG_LEVEL', 'INFO')
    
    # ========== 环境判断 ==========
    @staticmethod
    def is_production() -> bool:
        """是否为生产环境"""
        return os.environ.get('FLASK_ENV', 'development') == 'production'
    
    @staticmethod
    def is_debug() -> bool:
        """是否为调试模式"""
        return os.environ.get('FLASK_DEBUG', '0') == '1'


# 全局配置实例
config = Config()

