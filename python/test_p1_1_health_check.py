#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
P1-1 健康检查功能测试脚本
测试 RAG 健康状态跟踪和 API 端点
"""

import os
import sys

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

def test_health_status_structure():
    """测试健康状态数据结构"""
    print_test_header("健康状态数据结构")
    
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        
        kb = KnowledgeBaseManager()
        status = kb.get_health_status()
        
        # 检查必需字段
        required_fields = ['healthy', 'model_loaded', 'model_name', 'vector_count', 'last_error']
        missing_fields = [f for f in required_fields if f not in status]
        
        if missing_fields:
            print_result(False, f"缺少字段: {', '.join(missing_fields)}")
        else:
            print_result(True, "所有必需字段都存在")
            print(f"  状态: {status}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_model_loaded_status():
    """测试模型加载状态"""
    print_test_header("模型加载状态")
    
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        
        kb = KnowledgeBaseManager()
        status = kb.get_health_status()
        
        if kb.model is not None:
            if status['model_loaded'] and status['healthy']:
                print_result(True, "模型已加载，状态正确")
                print(f"  模型名称: {status['model_name']}")
            else:
                print_result(False, "模型已加载但状态不正确")
        else:
            if not status['model_loaded'] and not status['healthy']:
                print_result(True, "模型未加载，状态正确")
                print(f"  错误信息: {status['last_error']}")
            else:
                print_result(False, "模型未加载但状态不正确")
                
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_vector_count():
    """测试向量计数"""
    print_test_header("向量计数")
    
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        
        kb = KnowledgeBaseManager()
        status = kb.get_health_status()
        
        vector_count = status['vector_count']
        
        if isinstance(vector_count, int) and vector_count >= 0:
            print_result(True, f"向量计数正确: {vector_count} 个")
        else:
            print_result(False, f"向量计数异常: {vector_count}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_api_endpoint():
    """测试 API 端点是否存在"""
    print_test_header("API 端点检查")
    
    try:
        # 检查 API 文件中是否包含健康检查端点
        api_file = os.path.join(os.path.dirname(__file__), 'ai_expert_api.py')
        
        with open(api_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        has_route = "/rag/health" in content
        has_function = "def rag_health()" in content
        has_get_health_status = "get_health_status()" in content
        
        if has_route and has_function and has_get_health_status:
            print_result(True, "API 端点已正确实现")
            print("  路由: /api/ai/rag/health")
            print("  方法: GET")
        else:
            missing = []
            if not has_route:
                missing.append("路由定义")
            if not has_function:
                missing.append("处理函数")
            if not has_get_health_status:
                missing.append("状态调用")
            print_result(False, f"API 端点不完整，缺少: {', '.join(missing)}")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def test_error_handling():
    """测试错误处理"""
    print_test_header("错误处理")
    
    try:
        from ai_expert.knowledge_base_manager import KnowledgeBaseManager
        
        kb = KnowledgeBaseManager()
        
        # 即使模型加载失败，get_health_status 也应该正常返回
        status = kb.get_health_status()
        
        if status is not None and isinstance(status, dict):
            print_result(True, "错误处理正常，返回有效状态")
        else:
            print_result(False, "错误处理异常")
            
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def main():
    """运行所有测试"""
    print("\n" + "🔍 P1-1 健康检查功能测试".center(60, "="))
    print("\n本测试验证 RAG 健康状态跟踪和 API 端点功能")
    
    # 运行测试
    test_health_status_structure()
    test_model_loaded_status()
    test_vector_count()
    test_api_endpoint()
    test_error_handling()
    
    print("\n" + "="*60)
    print("测试完成！")
    print("="*60)
    print("\n💡 测试说明:")
    print("  ✅ 健康状态数据结构 - 验证返回字段完整性")
    print("  ✅ 模型加载状态 - 验证状态与实际一致")
    print("  ✅ 向量计数 - 验证向量数量统计")
    print("  ✅ API 端点检查 - 验证端点已实现")
    print("  ✅ 错误处理 - 验证异常情况处理")
    print("\n📌 使用方法:")
    print("  curl http://localhost:5000/api/ai/rag/health")

if __name__ == '__main__':
    main()

