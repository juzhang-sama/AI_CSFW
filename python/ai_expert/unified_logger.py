# -*- coding: utf-8 -*-
"""
统一日志配置模块

使用方式:
    from ai_expert.unified_logger import get_logger
    
    logger = get_logger(__name__)
    logger.info("消息")
    logger.error("错误", exc_info=True)
"""

import os
import sys
import logging
from logging.handlers import RotatingFileHandler
from datetime import datetime

# 日志目录
LOG_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'logs')
os.makedirs(LOG_DIR, exist_ok=True)

# 日志格式
DETAILED_FORMAT = '%(asctime)s | %(levelname)-8s | %(name)-25s | %(funcName)-20s | %(message)s'
SIMPLE_FORMAT = '%(asctime)s | %(levelname)-8s | %(message)s'

# 日志级别 (可通过环境变量覆盖)
LOG_LEVEL = os.environ.get('LOG_LEVEL', 'INFO').upper()

# 全局配置标志
_configured = False


def setup_logging():
    """配置全局日志系统"""
    global _configured
    if _configured:
        return
    
    root_logger = logging.getLogger()
    root_logger.setLevel(getattr(logging, LOG_LEVEL, logging.INFO))
    
    # 清除已有 handlers
    root_logger.handlers.clear()
    
    # 控制台 Handler (简洁格式)
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.INFO)
    console_handler.setFormatter(logging.Formatter(SIMPLE_FORMAT, datefmt='%H:%M:%S'))
    root_logger.addHandler(console_handler)
    
    # 文件 Handler (详细格式, 轮转)
    file_handler = RotatingFileHandler(
        os.path.join(LOG_DIR, 'app.log'),
        maxBytes=10 * 1024 * 1024,  # 10MB
        backupCount=5,
        encoding='utf-8'
    )
    file_handler.setLevel(logging.DEBUG)
    file_handler.setFormatter(logging.Formatter(DETAILED_FORMAT, datefmt='%Y-%m-%d %H:%M:%S'))
    root_logger.addHandler(file_handler)
    
    # 错误日志单独文件
    error_handler = RotatingFileHandler(
        os.path.join(LOG_DIR, 'error.log'),
        maxBytes=5 * 1024 * 1024,  # 5MB
        backupCount=3,
        encoding='utf-8'
    )
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(logging.Formatter(DETAILED_FORMAT, datefmt='%Y-%m-%d %H:%M:%S'))
    root_logger.addHandler(error_handler)
    
    _configured = True


def get_logger(name: str) -> logging.Logger:
    """
    获取模块专用 logger
    
    Args:
        name: 模块名称，通常使用 __name__
    
    Returns:
        配置好的 Logger 实例
    """
    setup_logging()
    return logging.getLogger(name)


# 便捷函数
def log_api_call(logger: logging.Logger, method: str, endpoint: str, status: int, duration_ms: float):
    """记录 API 调用"""
    logger.info(f"API {method} {endpoint} -> {status} ({duration_ms:.0f}ms)")


def log_llm_call(logger: logging.Logger, model: str, tokens: int, cost: float, duration_ms: float):
    """记录 LLM 调用"""
    logger.info(f"LLM {model} | tokens={tokens} | cost=¥{cost:.4f} | {duration_ms:.0f}ms")


def log_rag_search(logger: logging.Logger, query: str, results: int, top_score: float, duration_ms: float):
    """记录 RAG 检索"""
    logger.info(f"RAG search | query='{query[:30]}...' | results={results} | top_score={top_score:.3f} | {duration_ms:.0f}ms")

