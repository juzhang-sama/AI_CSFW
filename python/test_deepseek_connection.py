#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
测试DeepSeek API连接
"""

import sys
import json
import httpx
from pathlib import Path

# 添加项目路径
sys.path.insert(0, str(Path(__file__).parent))

def test_deepseek_connection():
    """测试DeepSeek API连接"""
    print("=" * 60)
    print("测试DeepSeek API连接")
    print("=" * 60)
    
    # 读取配置
    try:
        with open('config/ai_config.json', 'r', encoding='utf-8') as f:
            config = json.load(f)
            api_key = config.get('deepseek_api_key', '')
    except Exception as e:
        print(f"❌ 读取配置文件失败: {e}")
        return False
    
    if not api_key:
        print("❌ DeepSeek API Key 未配置")
        return False
    
    print(f"✅ API Key: {api_key[:10]}...{api_key[-4:]}")
    
    # 测试API调用
    url = "https://api.deepseek.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    data = {
        "model": "deepseek-chat",
        "messages": [
            {"role": "user", "content": "你好"}
        ],
        "max_tokens": 10
    }
    
    try:
        print("\n发送测试请求...")
        with httpx.Client(timeout=30.0) as client:
            response = client.post(url, headers=headers, json=data)
            
            print(f"状态码: {response.status_code}")
            
            if response.status_code == 200:
                result = response.json()
                content = result['choices'][0]['message']['content']
                print(f"✅ API连接成功")
                print(f"响应内容: {content}")
                return True
            else:
                print(f"❌ API调用失败")
                print(f"响应: {response.text}")
                return False
                
    except httpx.TimeoutException:
        print("❌ 请求超时（30秒）")
        print("可能原因:")
        print("  1. 网络连接问题")
        print("  2. DeepSeek API服务不可用")
        print("  3. 防火墙阻止连接")
        return False
    except Exception as e:
        print(f"❌ 请求失败: {e}")
        return False

if __name__ == "__main__":
    success = test_deepseek_connection()
    sys.exit(0 if success else 1)

