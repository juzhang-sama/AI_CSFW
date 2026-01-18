# -*- coding: utf-8 -*-
"""
测试查询方向分类器
"""

from query_direction_classifier import QueryDirectionClassifier, QueryDirection

def test_query_direction_classifier():
    """测试各种场景"""
    classifier = QueryDirectionClassifier()
    
    # 测试用例
    test_cases = [
        # ========== 提供信息的场景 ==========
        ("我的电话是15236894378", QueryDirection.PROVIDING_INFO),
        ("我的电话 15236894378 你记一下", QueryDirection.PROVIDING_INFO),
        ("给你留个电话 13912345678", QueryDirection.PROVIDING_INFO),
        ("我叫张三", QueryDirection.PROVIDING_INFO),
        ("我住在北京市朝阳区", QueryDirection.PROVIDING_INFO),
        ("我的邮箱是test@example.com", QueryDirection.PROVIDING_INFO),
        ("记一下我的手机号 18888888888", QueryDirection.PROVIDING_INFO),
        ("这是我的微信号 wxid_abc123", QueryDirection.PROVIDING_INFO),
        ("告诉你我的地址：上海市浦东新区", QueryDirection.PROVIDING_INFO),
        
        # ========== 询问信息的场景 ==========
        ("你们的电话是多少", QueryDirection.ASKING_INFO),
        ("贵公司的地址在哪", QueryDirection.ASKING_INFO),
        ("怎么联系你们", QueryDirection.ASKING_INFO),
        ("有没有客服电话", QueryDirection.ASKING_INFO),
        ("请问联系方式是什么", QueryDirection.ASKING_INFO),
        ("能告诉我你们的邮箱吗", QueryDirection.ASKING_INFO),
        ("你方的联系电话", QueryDirection.ASKING_INFO),
        
        # ========== 边界/模糊场景 ==========
        ("电话", QueryDirection.UNKNOWN),  # 太短，无法判断
        ("你好", QueryDirection.UNKNOWN),
    ]
    
    print("=" * 70)
    print("查询方向分类器测试")
    print("=" * 70)
    
    passed = 0
    failed = 0
    
    for message, expected in test_cases:
        direction, confidence, reason = classifier.classify(message, use_llm_fallback=False)
        
        status = "✅ PASS" if direction == expected else "❌ FAIL"
        if direction == expected:
            passed += 1
        else:
            failed += 1
        
        print(f"\n{status}")
        print(f"  输入: {message}")
        print(f"  期望: {expected.value}")
        print(f"  实际: {direction.value} (confidence={confidence:.2f})")
        print(f"  原因: {reason}")
    
    print("\n" + "=" * 70)
    print(f"测试结果: {passed} 通过, {failed} 失败")
    print("=" * 70)
    
    return failed == 0


if __name__ == "__main__":
    success = test_query_direction_classifier()
    exit(0 if success else 1)

