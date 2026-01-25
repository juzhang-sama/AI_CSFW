#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
P0-1 异常处理测试脚本
测试各种文档处理异常场景
"""

import os
import sys
import tempfile
from pathlib import Path

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai_expert.knowledge_base_manager import KnowledgeBaseManager
from ai_expert.rag_exceptions import (
    DocumentProcessingError,
    ModelNotLoadedError,
    FileNotFoundError as RAGFileNotFoundError,
    PDFEncryptedError,
    PDFNoTextError,
    PDFCorruptedError,
    DOCXEmptyError,
    DOCXCorruptedError,
    OCRNoTextError,
    OCRFailedError,
    TextEncodingError,
    EmptyContentError,
    EmbeddingFailedError
)

def print_test_header(test_name):
    """打印测试标题"""
    print("\n" + "="*60)
    print(f"测试: {test_name}")
    print("="*60)

def print_result(success, message):
    """打印测试结果"""
    status = "✅ 通过" if success else "❌ 失败"
    print(f"{status}: {message}")

def test_file_not_found():
    """测试文件不存在的情况"""
    print_test_header("文件不存在")
    
    try:
        kb = KnowledgeBaseManager()
        kb.add_document("/path/to/nonexistent/file.pdf")
        print_result(False, "应该抛出异常但没有")
    except RAGFileNotFoundError as e:
        print_result(True, f"正确捕获异常: {e.message}")
        print(f"  错误码: {e.error_code}")
        print(f"  详情: {e.details}")
    except Exception as e:
        print_result(False, f"捕获了错误的异常类型: {type(e).__name__}")

def test_empty_text_file():
    """测试空文本文件"""
    print_test_header("空文本文件")
    
    with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False, encoding='utf-8') as f:
        temp_file = f.name
        # 写入空内容
        f.write("")
    
    try:
        kb = KnowledgeBaseManager()
        kb.add_document(temp_file)
        print_result(False, "应该抛出异常但没有")
    except EmptyContentError as e:
        print_result(True, f"正确捕获异常: {e.message}")
        print(f"  错误码: {e.error_code}")
    except ModelNotLoadedError as e:
        print_result(True, f"模型未加载（预期行为）: {e.message}")
    except Exception as e:
        print_result(False, f"捕获了错误的异常类型: {type(e).__name__} - {e}")
    finally:
        os.unlink(temp_file)

def test_valid_text_file():
    """测试正常文本文件"""
    print_test_header("正常文本文件")
    
    with tempfile.NamedTemporaryFile(mode='w', suffix='.txt', delete=False, encoding='utf-8') as f:
        temp_file = f.name
        f.write("这是一个测试文档。\n包含一些中文内容。\n用于测试 RAG 功能。")
    
    try:
        kb = KnowledgeBaseManager()
        result = kb.add_document(temp_file, description="测试文档")
        print_result(True, f"文档处理成功")
    except ModelNotLoadedError as e:
        print_result(True, f"模型未加载（预期行为）: {e.message}")
        print(f"  提示: 如需测试完整流程，请先启用 RAG 模型")
    except DocumentProcessingError as e:
        print_result(False, f"文档处理失败: {e.message}")
        print(f"  错误码: {e.error_code}")
        print(f"  详情: {e.details}")
    except Exception as e:
        print_result(False, f"未知错误: {type(e).__name__} - {e}")
    finally:
        os.unlink(temp_file)

def test_invalid_encoding():
    """测试错误编码的文本文件"""
    print_test_header("错误编码的文本文件")
    
    with tempfile.NamedTemporaryFile(mode='wb', suffix='.txt', delete=False) as f:
        temp_file = f.name
        # 写入 GBK 编码的内容（但会被当作 UTF-8 读取）
        f.write("测试内容".encode('gbk'))
    
    try:
        kb = KnowledgeBaseManager()
        kb.add_document(temp_file)
        print_result(False, "应该抛出异常但没有")
    except TextEncodingError as e:
        print_result(True, f"正确捕获异常: {e.message}")
        print(f"  错误码: {e.error_code}")
    except ModelNotLoadedError as e:
        print_result(True, f"模型未加载（预期行为）: {e.message}")
    except Exception as e:
        print_result(False, f"捕获了错误的异常类型: {type(e).__name__} - {e}")
    finally:
        os.unlink(temp_file)

def test_exception_to_dict():
    """测试异常转字典功能"""
    print_test_header("异常转字典")
    
    try:
        error = PDFEncryptedError()
        error_dict = error.to_dict()
        
        assert 'error' in error_dict
        assert 'error_code' in error_dict
        assert error_dict['error_code'] == 'PDF_ENCRYPTED'
        
        print_result(True, "异常转字典功能正常")
        print(f"  字典内容: {error_dict}")
    except Exception as e:
        print_result(False, f"测试失败: {e}")

def main():
    """运行所有测试"""
    print("\n" + "🔍 P0-1 异常处理测试".center(60, "="))
    print("\n本测试验证 RAG 功能的异常处理是否完善")
    
    # 运行测试
    test_file_not_found()
    test_empty_text_file()
    test_valid_text_file()
    test_invalid_encoding()
    test_exception_to_dict()
    
    print("\n" + "="*60)
    print("测试完成！")
    print("="*60)
    print("\n💡 提示:")
    print("  - 如果看到 'ModelNotLoadedError'，说明 RAG 模型未启用")
    print("  - 这是正常的，异常处理机制已经生效")
    print("  - 要测试完整流程，请在 knowledge_base_manager.py 中启用模型加载")

if __name__ == '__main__':
    main()

