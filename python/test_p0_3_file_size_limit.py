#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
P0-3 文件大小限制测试脚本
测试文件上传大小限制功能
"""

import os
import sys
import tempfile

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def print_test_header(test_name):
    """打印测试标题"""
    print("\n" + "="*60)
    print(f"测试: {test_name}")
    print("="*60)

def print_result(success, message):
    """打印测试结果"""
    status = "✅ 通过" if success else "❌ 失败"
    print(f"{status}: {message}")

def test_flask_config():
    """测试 Flask 配置是否正确"""
    print_test_header("Flask 配置检查")
    
    try:
        from api_server import app
        
        # 检查 MAX_CONTENT_LENGTH 配置
        max_size = app.config.get('MAX_CONTENT_LENGTH')
        
        if max_size is None:
            print_result(False, "MAX_CONTENT_LENGTH 未配置")
            return
        
        expected_size = 10 * 1024 * 1024  # 10MB
        if max_size == expected_size:
            print_result(True, f"MAX_CONTENT_LENGTH 配置正确: {max_size / 1024 / 1024:.0f}MB")
        else:
            print_result(False, f"MAX_CONTENT_LENGTH 配置错误: 期望 {expected_size}, 实际 {max_size}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_error_handler():
    """测试 413 错误处理器是否存在"""
    print_test_header("413 错误处理器检查")
    
    try:
        from api_server import app
        
        # 检查是否注册了 413 错误处理器
        has_handler = 413 in app.error_handler_spec.get(None, {}).get(None, {})
        
        if has_handler:
            print_result(True, "413 错误处理器已注册")
        else:
            print_result(False, "413 错误处理器未注册")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_api_layer_validation():
    """测试 API 层的文件大小验证"""
    print_test_header("API 层文件大小验证")
    
    try:
        # 检查 ai_expert_api.py 中的文件大小检查代码
        api_file = os.path.join(os.path.dirname(__file__), 'ai_expert_api.py')
        
        with open(api_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查是否包含文件大小检查
        has_size_check = 'file_size' in content and 'MAX_SIZE' in content
        has_empty_check = 'file_size == 0' in content or 'file_size < 1' in content
        has_error_code = 'FILE_TOO_LARGE' in content
        
        if has_size_check:
            print_result(True, "API 层包含文件大小检查")
        else:
            print_result(False, "API 层缺少文件大小检查")
        
        if has_empty_check:
            print_result(True, "API 层包含空文件检查")
        else:
            print_result(False, "API 层缺少空文件检查")
        
        if has_error_code:
            print_result(True, "API 层包含 FILE_TOO_LARGE 错误码")
        else:
            print_result(False, "API 层缺少 FILE_TOO_LARGE 错误码")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_file_size_constants():
    """测试文件大小常量一致性"""
    print_test_header("文件大小常量一致性")
    
    try:
        from api_server import app
        
        # Flask 配置的大小
        flask_max_size = app.config.get('MAX_CONTENT_LENGTH', 0)
        
        # API 层的大小（从代码中读取）
        api_file = os.path.join(os.path.dirname(__file__), 'ai_expert_api.py')
        with open(api_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 查找 MAX_SIZE 定义
        import re
        match = re.search(r'MAX_SIZE\s*=\s*(\d+)\s*\*\s*1024\s*\*\s*1024', content)
        
        if match:
            api_max_size = int(match.group(1)) * 1024 * 1024
            
            if flask_max_size == api_max_size:
                print_result(True, f"Flask 和 API 层大小限制一致: {flask_max_size / 1024 / 1024:.0f}MB")
            else:
                print_result(False, f"大小限制不一致: Flask={flask_max_size / 1024 / 1024:.0f}MB, API={api_max_size / 1024 / 1024:.0f}MB")
        else:
            print_result(False, "未找到 API 层的 MAX_SIZE 定义")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_error_response_format():
    """测试错误响应格式"""
    print_test_header("错误响应格式检查")
    
    try:
        # 检查 API 层的错误响应格式
        api_file = os.path.join(os.path.dirname(__file__), 'ai_expert_api.py')
        
        with open(api_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 检查错误响应是否包含必要字段
        has_success_field = "'success': False" in content
        has_error_field = "'error':" in content
        has_error_code_field = "'error_code':" in content
        
        if has_success_field and has_error_field and has_error_code_field:
            print_result(True, "错误响应格式完整（包含 success, error, error_code）")
        else:
            missing = []
            if not has_success_field:
                missing.append("success")
            if not has_error_field:
                missing.append("error")
            if not has_error_code_field:
                missing.append("error_code")
            print_result(False, f"错误响应格式不完整，缺少: {', '.join(missing)}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def main():
    """运行所有测试"""
    print("\n" + "🔍 P0-3 文件大小限制测试".center(60, "="))
    print("\n本测试验证文件上传大小限制功能是否完善")
    
    # 运行测试
    test_flask_config()
    test_error_handler()
    test_api_layer_validation()
    test_file_size_constants()
    test_error_response_format()
    
    print("\n" + "="*60)
    print("测试完成！")
    print("="*60)
    print("\n💡 测试说明:")
    print("  ✅ Flask 配置检查 - 验证 MAX_CONTENT_LENGTH 配置")
    print("  ✅ 413 错误处理器 - 验证错误处理器注册")
    print("  ✅ API 层验证 - 验证文件大小和空文件检查")
    print("  ✅ 常量一致性 - 验证 Flask 和 API 层配置一致")
    print("  ✅ 错误响应格式 - 验证错误响应结构")

if __name__ == '__main__':
    main()

