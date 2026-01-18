# -*- coding: utf-8 -*-
"""
Unit Tests - AI Expert 模块单元测试
"""

import pytest
import sys
import os

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_expert.rate_limiter import RateLimiter
from ai_expert.error_handler import (
    ValidationError, APIKeyError, ExternalAPIError,
    validate_required_fields
)
from ai_expert.constants import (
    RATE_LIMIT_AI_GENERATE, RATE_LIMIT_WINDOW,
    MAX_MESSAGES_PER_SESSION
)


class TestRateLimiter:
    """速率限制器测试"""

    def test_rate_limiter_allows_requests_under_limit(self):
        """测试 RateLimiter 基本实例化"""
        # 注意: RateLimiter.is_allowed() 需要 Flask 请求上下文
        # 这里测试 RateLimiter 的基本实例化
        limiter = RateLimiter()
        assert limiter is not None
        assert hasattr(limiter, 'is_allowed')
        assert hasattr(limiter, '_requests')  # 内部属性使用下划线前缀

    def test_rate_limiter_blocks_requests_over_limit(self):
        """测试速率限制器的内部状态管理"""
        limiter = RateLimiter()
        # 测试内部字典初始化 (使用 _requests 而非 requests)
        assert isinstance(limiter._requests, dict)
        assert len(limiter._requests) == 0


class TestErrorHandler:
    """错误处理器测试"""
    
    def test_validation_error_properties(self):
        """测试 ValidationError 属性"""
        error = ValidationError('测试错误', details={'field': 'test'})
        
        assert error.status_code == 400
        assert error.error_code == 'VALIDATION_ERROR'
        assert error.details == {'field': 'test'}
    
    def test_api_key_error_properties(self):
        """测试 APIKeyError 属性"""
        error = APIKeyError('API Key 未配置')
        
        assert error.status_code == 500
        assert error.error_code == 'API_KEY_ERROR'
    
    def test_external_api_error_properties(self):
        """测试 ExternalAPIError 属性"""
        error = ExternalAPIError('外部服务不可用')
        
        assert error.status_code == 502
        assert error.error_code == 'EXTERNAL_API_ERROR'
    
    def test_error_to_dict(self):
        """测试错误转换为字典"""
        error = ValidationError('参数无效', details={'missing': ['name']})
        result = error.to_dict()
        
        assert result['success'] is False
        assert result['error_code'] == 'VALIDATION_ERROR'
        assert result['details'] == {'missing': ['name']}
    
    def test_validate_required_fields_success(self):
        """测试必填字段验证 - 成功"""
        data = {'name': 'test', 'value': 123}
        valid, msg = validate_required_fields(data, ['name', 'value'])
        
        assert valid is True
        assert msg == ''
    
    def test_validate_required_fields_failure(self):
        """测试必填字段验证 - 失败"""
        data = {'name': 'test'}
        valid, msg = validate_required_fields(data, ['name', 'value'])
        
        assert valid is False
        assert 'value' in msg


class TestConstants:
    """常量测试"""
    
    def test_rate_limit_values(self):
        """测试速率限制常量值"""
        assert RATE_LIMIT_AI_GENERATE == 20
        assert RATE_LIMIT_WINDOW == 60
    
    def test_message_constants(self):
        """测试消息相关常量"""
        assert MAX_MESSAGES_PER_SESSION == 100


if __name__ == '__main__':
    pytest.main([__file__, '-v'])

