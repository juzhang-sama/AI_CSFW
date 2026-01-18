"""
阶段二：核心功能测试脚本
测试后端 API 的各项功能
"""

import requests
import json
import time
from datetime import datetime

# 配置
BASE_URL = "http://localhost:5000"
TEST_RESULTS = []

def log_test(test_name, status, message="", details=None):
    """记录测试结果"""
    result = {
        "test_name": test_name,
        "status": status,  # "PASS", "FAIL", "SKIP"
        "message": message,
        "details": details,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    TEST_RESULTS.append(result)
    
    status_icon = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"{status_icon} {test_name}: {message}")
    if details:
        print(f"   详情: {details}")

def test_backend_health():
    """测试后端健康状态"""
    try:
        response = requests.get(f"{BASE_URL}/api/status", timeout=5)
        if response.status_code == 200:
            data = response.json()
            log_test("后端健康检查", "PASS", "后端服务正常", data)
            return True
        else:
            log_test("后端健康检查", "FAIL", f"状态码: {response.status_code}")
            return False
    except Exception as e:
        log_test("后端健康检查", "FAIL", f"连接失败: {str(e)}")
        return False

def test_wechat_connection():
    """测试微信连接状态"""
    try:
        response = requests.get(f"{BASE_URL}/api/status", timeout=5)
        if response.status_code == 200:
            data = response.json()
            is_connected = data.get("wechat_connected", False)
            if is_connected:
                log_test("微信连接检查", "PASS", "微信已连接")
                return True
            else:
                log_test("微信连接检查", "FAIL", "微信未连接", 
                        "请启动微信并确保窗口可见")
                return False
        else:
            log_test("微信连接检查", "FAIL", f"状态码: {response.status_code}")
            return False
    except Exception as e:
        log_test("微信连接检查", "FAIL", f"请求失败: {str(e)}")
        return False

def test_ai_generate():
    """测试 AI 回复生成"""
    try:
        payload = {
            "session_id": "test_session_001",
            "customer_message": "你好，请问你们的产品价格是多少？",
            "prompt_id": 1
        }
        
        print("\n正在测试 AI 回复生成（可能需要 5-10 秒）...")
        response = requests.post(
            f"{BASE_URL}/api/ai/generate",
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                replies = data.get("data", {})
                aggressive = replies.get("aggressive", "")
                conservative = replies.get("conservative", "")
                professional = replies.get("professional", "")
                
                if aggressive and conservative and professional:
                    log_test("AI回复生成", "PASS", "成功生成三个版本", {
                        "aggressive_length": len(aggressive),
                        "conservative_length": len(conservative),
                        "professional_length": len(professional)
                    })
                    return True
                else:
                    log_test("AI回复生成", "FAIL", "回复内容不完整")
                    return False
            else:
                log_test("AI回复生成", "FAIL", data.get("message", "未知错误"))
                return False
        else:
            log_test("AI回复生成", "FAIL", f"状态码: {response.status_code}")
            return False
    except requests.Timeout:
        log_test("AI回复生成", "FAIL", "请求超时（>30秒）")
        return False
    except Exception as e:
        log_test("AI回复生成", "FAIL", f"请求失败: {str(e)}")
        return False

def test_ai_prompts():
    """测试 AI 配置列表"""
    try:
        response = requests.get(f"{BASE_URL}/api/ai/prompts", timeout=5)
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                prompts = data.get("data", [])
                log_test("AI配置列表", "PASS", f"获取到 {len(prompts)} 个配置")
                return True
            else:
                log_test("AI配置列表", "FAIL", data.get("message"))
                return False
        else:
            log_test("AI配置列表", "FAIL", f"状态码: {response.status_code}")
            return False
    except Exception as e:
        log_test("AI配置列表", "FAIL", f"请求失败: {str(e)}")
        return False

def test_knowledge_base():
    """测试知识库文档列表"""
    try:
        response = requests.get(f"{BASE_URL}/api/ai/documents", timeout=5)
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                documents = data.get("data", [])
                log_test("知识库文档列表", "PASS", f"获取到 {len(documents)} 个文档")
                return True
            else:
                log_test("知识库文档列表", "FAIL", data.get("message"))
                return False
        else:
            log_test("知识库文档列表", "FAIL", f"状态码: {response.status_code}")
            return False
    except Exception as e:
        log_test("知识库文档列表", "FAIL", f"请求失败: {str(e)}")
        return False

def generate_report():
    """生成测试报告"""
    print("\n" + "="*60)
    print("阶段二：核心功能测试报告")
    print("="*60)
    
    total = len(TEST_RESULTS)
    passed = sum(1 for r in TEST_RESULTS if r["status"] == "PASS")
    failed = sum(1 for r in TEST_RESULTS if r["status"] == "FAIL")
    skipped = sum(1 for r in TEST_RESULTS if r["status"] == "SKIP")
    
    print(f"\n总测试项: {total}")
    print(f"通过: {passed} ✅")
    print(f"失败: {failed} ❌")
    print(f"跳过: {skipped} ⚠️")
    print(f"通过率: {(passed/total*100):.1f}%")
    
    print("\n详细结果:")
    print("-"*60)
    for result in TEST_RESULTS:
        status_icon = "✅" if result["status"] == "PASS" else "❌" if result["status"] == "FAIL" else "⚠️"
        print(f"{status_icon} {result['test_name']}")
        print(f"   {result['message']}")
        if result.get("details"):
            print(f"   详情: {result['details']}")
    
    # 保存到文件
    report_file = "test_results/phase2_api_test_results.json"
    try:
        with open(report_file, "w", encoding="utf-8") as f:
            json.dump({
                "summary": {
                    "total": total,
                    "passed": passed,
                    "failed": failed,
                    "skipped": skipped,
                    "pass_rate": f"{(passed/total*100):.1f}%"
                },
                "results": TEST_RESULTS
            }, f, ensure_ascii=False, indent=2)
        print(f"\n测试报告已保存到: {report_file}")
    except Exception as e:
        print(f"\n保存报告失败: {e}")

def main():
    """主测试流程"""
    print("="*60)
    print("开始执行阶段二：核心功能测试")
    print("="*60)
    print()
    
    # 2.1 后端服务测试
    print("【2.1 后端服务测试】")
    if not test_backend_health():
        print("\n❌ 后端服务未启动，无法继续测试")
        generate_report()
        return
    
    # 2.2 微信连接测试
    print("\n【2.2 微信连接测试】")
    wechat_connected = test_wechat_connection()
    if not wechat_connected:
        print("⚠️ 微信未连接，部分测试将跳过")
    
    # 2.3 AI 配置测试
    print("\n【2.3 AI 配置测试】")
    test_ai_prompts()
    
    # 2.4 知识库测试
    print("\n【2.4 知识库测试】")
    test_knowledge_base()
    
    # 2.5 AI 回复生成测试
    print("\n【2.5 AI 回复生成测试】")
    test_ai_generate()
    
    # 生成报告
    generate_report()

if __name__ == "__main__":
    main()

