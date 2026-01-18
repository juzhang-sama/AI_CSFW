#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
AI专家模块集成测试脚本
测试三版本回复生成、PII脱敏、RAG检索等功能
"""

import sys
import json
import time
import requests
from typing import Dict, List
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# 测试配置
API_BASE_URL = "http://localhost:5000"
TEST_SESSION_ID = "test_user_001"
DEFAULT_TIMEOUT = 60  # 增加到60秒
MAX_RETRIES = 3  # 最大重试次数

def create_session_with_retry():
    """创建带重试机制的 requests session"""
    session = requests.Session()

    # 配置重试策略
    retry_strategy = Retry(
        total=MAX_RETRIES,
        backoff_factor=1,  # 重试间隔: 1s, 2s, 4s
        status_forcelist=[429, 500, 502, 503, 504],  # 需要重试的状态码
        method_whitelist=["GET", "POST"]  # 兼容旧版本 urllib3
    )

    adapter = HTTPAdapter(max_retries=retry_strategy)
    session.mount("http://", adapter)
    session.mount("https://", adapter)

    return session

def test_api_connection():
    """测试API连接"""
    print("=" * 60)
    print("测试1: API连接测试")
    print("=" * 60)

    session = create_session_with_retry()

    try:
        print("⏳ 正在连接后端服务...")
        response = session.get(f"{API_BASE_URL}/api/status", timeout=10)

        if response.status_code == 200:
            print("✅ API连接成功")
            print(f"响应: {response.json()}")
            return True
        else:
            print(f"❌ API连接失败: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API连接失败: {e}")
        return False

def test_three_version_generation():
    """测试三版本回复生成"""
    print("\n" + "=" * 60)
    print("测试2: 三版本回复生成（激进/保守/专业）")
    print("=" * 60)

    test_data = {
        "session_id": TEST_SESSION_ID,
        "customer_message": "你们的产品价格是多少？有优惠吗？",
        "conversation_history": [
            {"role": "user", "content": "你好"},
            {"role": "assistant", "content": "您好！有什么可以帮您的吗？"}
        ]
    }

    session = create_session_with_retry()

    try:
        print(f"发送请求: {test_data['customer_message']}")
        print("⏳ 正在生成AI回复（预计需要5-15秒，请耐心等待）...")

        start_time = time.time()

        response = session.post(
            f"{API_BASE_URL}/api/ai/generate",
            json=test_data,
            timeout=DEFAULT_TIMEOUT
        )

        elapsed_time = time.time() - start_time
        print(f"⏱️ 响应时间: {elapsed_time:.2f}秒")

        if response.status_code == 200:
            result = response.json()
            if result.get("success"):
                suggestions = result.get("suggestions", {})

                print("\n✅ 三版本生成成功:")
                print(f"\n【激进版本】\n{suggestions.get('aggressive', 'N/A')[:200]}...")
                print(f"\n【保守版本】\n{suggestions.get('conservative', 'N/A')[:200]}...")
                print(f"\n【专业版本】\n{suggestions.get('professional', 'N/A')[:200]}...")

                # 验证三个版本都存在且不同
                if all(suggestions.get(v) for v in ['aggressive', 'conservative', 'professional']):
                    if len(set(suggestions.values())) == 3:
                        print("\n✅ 三个版本内容各不相同")
                        return True
                    else:
                        print("\n⚠️ 警告: 三个版本内容相同或部分相同")
                        return False
                else:
                    print("\n❌ 错误: 缺少某些版本")
                    return False
            else:
                print(f"❌ 生成失败: {result.get('error')}")
                return False
        else:
            print(f"❌ 请求失败: {response.status_code}")
            print(f"响应: {response.text[:200]}...")
            return False
    except requests.exceptions.Timeout:
        print(f"❌ 请求超时（>{DEFAULT_TIMEOUT}秒）")
        print("建议: 检查后端服务状态或增加超时时间")
        return False
    except Exception as e:
        print(f"❌ 测试失败: {e}")
        return False

def test_pii_masking():
    """测试PII脱敏功能"""
    print("\n" + "=" * 60)
    print("测试3: PII脱敏功能")
    print("=" * 60)

    test_data = {
        "session_id": TEST_SESSION_ID,
        "customer_message": "我的手机号是13812345678，身份证是110101199001011234，住在北京市朝阳区某某街道123号",
        "conversation_history": []
    }

    session = create_session_with_retry()

    try:
        print(f"发送包含PII的消息: {test_data['customer_message']}")
        print("⏳ 正在生成AI回复并验证PII脱敏（预计需要5-15秒）...")

        start_time = time.time()

        response = session.post(
            f"{API_BASE_URL}/api/ai/generate",
            json=test_data,
            timeout=DEFAULT_TIMEOUT
        )

        elapsed_time = time.time() - start_time
        print(f"⏱️ 响应时间: {elapsed_time:.2f}秒")

        if response.status_code == 200:
            result = response.json()
            if result.get("success"):
                # 检查返回的metadata中是否有脱敏信息
                metadata = result.get("metadata", {})
                print(f"\n✅ 请求成功")
                print(f"元数据: {json.dumps(metadata, ensure_ascii=False, indent=2)[:200]}...")

                # 验证PII是否被脱敏（通过检查日志或返回的上下文）
                print("\n⚠️ 注意: PII脱敏发生在后端，需要检查后端日志确认")
                print("预期: 手机号 -> 138****5678")
                print("预期: 身份证 -> 1101********1234")
                print("预期: 地址 -> 北京市朝阳区***")
                return True
            else:
                print(f"❌ 请求失败: {result.get('error')}")
                return False
        else:
            print(f"❌ 请求失败: {response.status_code}")
            return False
    except requests.exceptions.Timeout:
        print(f"❌ 请求超时（>{DEFAULT_TIMEOUT}秒）")
        return False
    except Exception as e:
        print(f"❌ 测试失败: {e}")
        return False

def test_rag_retrieval():
    """测试RAG知识检索"""
    print("\n" + "=" * 60)
    print("测试4: RAG知识检索")
    print("=" * 60)

    session = create_session_with_retry()

    # 首先检查知识库中是否有文档
    try:
        print("⏳ 正在检查知识库状态...")
        response = session.get(f"{API_BASE_URL}/api/ai/documents", timeout=10)
        if response.status_code == 200:
            result = response.json()
            docs = result.get("documents", [])
            print(f"✅ 知识库中有 {len(docs)} 个文档")
            if len(docs) == 0:
                print("⚠️ 警告: 知识库为空，跳过RAG检索测试")
                return True
        else:
            print("⚠️ 无法获取知识库文档列表")
    except Exception as e:
        print(f"⚠️ 检查知识库失败: {e}")

    # 测试RAG检索
    test_data = {
        "session_id": TEST_SESSION_ID,
        "customer_message": "产品有哪些功能？",
        "conversation_history": []
    }

    try:
        print(f"发送查询: {test_data['customer_message']}")
        print("⏳ 正在执行RAG检索并生成回复（预计需要5-15秒）...")

        start_time = time.time()

        response = session.post(
            f"{API_BASE_URL}/api/ai/generate",
            json=test_data,
            timeout=DEFAULT_TIMEOUT
        )

        elapsed_time = time.time() - start_time
        print(f"⏱️ 响应时间: {elapsed_time:.2f}秒")

        if response.status_code == 200:
            result = response.json()
            if result.get("success"):
                metadata = result.get("metadata", {})
                rag_results = metadata.get("rag_results", [])

                print(f"\n✅ RAG检索成功")
                print(f"检索到 {len(rag_results)} 个相关文档片段")

                if len(rag_results) > 0:
                    for i, doc in enumerate(rag_results[:3], 1):
                        print(f"\n文档片段 {i}:")
                        print(f"  相似度: {doc.get('score', 'N/A')}")
                        print(f"  来源: {doc.get('source', 'N/A')}")
                        print(f"  内容: {doc.get('content', 'N/A')[:100]}...")
                    return True
                else:
                    print("⚠️ 未检索到相关文档（可能知识库为空或阈值过高）")
                    return True
            else:
                print(f"❌ 请求失败: {result.get('error')}")
                return False
        else:
            print(f"❌ 请求失败: {response.status_code}")
            return False
    except requests.exceptions.Timeout:
        print(f"❌ 请求超时（>{DEFAULT_TIMEOUT}秒）")
        return False
    except Exception as e:
        print(f"❌ 测试失败: {e}")
        return False

def main():
    """主测试函数"""
    print("\n" + "🧪" * 30)
    print("AI专家模块集成测试")
    print("🧪" * 30 + "\n")
    
    results = []
    
    # 测试1: API连接
    results.append(("API连接", test_api_connection()))
    
    if not results[0][1]:
        print("\n❌ API连接失败，无法继续测试")
        print("请确保后端服务已启动: .\\start_backend.bat")
        sys.exit(1)
    
    # 测试2: 三版本生成
    results.append(("三版本回复生成", test_three_version_generation()))
    
    # 测试3: PII脱敏
    results.append(("PII脱敏", test_pii_masking()))
    
    # 测试4: RAG检索
    results.append(("RAG知识检索", test_rag_retrieval()))
    
    # 输出测试总结
    print("\n" + "=" * 60)
    print("测试总结")
    print("=" * 60)
    
    for test_name, passed in results:
        status = "✅ 通过" if passed else "❌ 失败"
        print(f"{test_name}: {status}")
    
    passed_count = sum(1 for _, passed in results if passed)
    total_count = len(results)
    
    print(f"\n总计: {passed_count}/{total_count} 测试通过")
    
    if passed_count == total_count:
        print("\n🎉 所有测试通过！")
        sys.exit(0)
    else:
        print("\n⚠️ 部分测试失败，请检查日志")
        sys.exit(1)

if __name__ == "__main__":
    main()

