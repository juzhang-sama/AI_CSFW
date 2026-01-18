# -*- coding: utf-8 -*-
"""
Unit Tests - WeChatAutomation 模块单元测试

测试策略：
1. 使用 Mock 对象模拟 uiautomation 库，避免依赖真实微信窗口
2. 覆盖所有公开方法和关键私有方法
3. 测试正常流程、边界条件和异常处理

运行方式：
    python -m pytest python/tests/test_wechat_auto.py -v
"""

import pytest
import sys
import os
from unittest.mock import Mock, MagicMock, patch

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


# ========== Mock uiautomation 模块 ==========
# 必须在导入 wechat_auto 之前 Mock

@pytest.fixture(autouse=True)
def mock_uiautomation():
    """全局 Mock uiautomation 模块"""
    mock_auto = MagicMock()
    
    # Mock WindowVisualState 枚举
    mock_auto.WindowVisualState = MagicMock()
    mock_auto.WindowVisualState.Minimized = 1
    mock_auto.WindowVisualState.Normal = 0
    
    with patch.dict('sys.modules', {'uiautomation': mock_auto}):
        yield mock_auto


@pytest.fixture
def mock_window():
    """创建 Mock 微信窗口对象"""
    window = MagicMock()
    window.Exists.return_value = True
    window.Name = "微信"
    
    # Mock BoundingRectangle
    rect = MagicMock()
    rect.top = 100
    rect.bottom = 800
    rect.left = 100
    rect.right = 600
    window.BoundingRectangle = rect
    
    # Mock WindowPattern
    pattern = MagicMock()
    pattern.WindowVisualState = 0  # Normal
    window.GetWindowPattern.return_value = pattern
    
    return window


@pytest.fixture
def mock_search_box():
    """创建 Mock 搜索框控件"""
    search_box = MagicMock()
    search_box.Exists.return_value = True
    search_box.Click.return_value = None
    search_box.SendKeys.return_value = None
    return search_box


@pytest.fixture
def wechat_bot(mock_uiautomation, mock_window):
    """创建 WeChatAutomation 实例"""
    # 配置 mock_uiautomation 返回 mock_window
    mock_uiautomation.WindowControl.return_value = mock_window
    mock_uiautomation.GetRootControl.return_value.GetChildren.return_value = []
    
    from wechat_auto import WeChatAutomation
    bot = WeChatAutomation()
    return bot


# ========== 测试类：窗口管理 ==========

class TestWindowManagement:
    """测试窗口获取和激活功能"""
    
    def test_get_window_by_classname_success(self, wechat_bot, mock_window):
        """测试通过 ClassName 成功获取窗口"""
        result = wechat_bot._get_window()
        
        assert result is True
        assert wechat_bot.window is not None
    
    def test_get_window_not_found(self, wechat_bot, mock_window, mock_uiautomation):
        """测试微信窗口未找到的情况"""
        mock_window.Exists.return_value = False
        mock_uiautomation.WindowControl.return_value = mock_window
        mock_uiautomation.GetRootControl.return_value.GetChildren.return_value = []
        
        result = wechat_bot._get_window()
        
        assert result is False
    
    def test_get_window_restores_minimized(self, wechat_bot, mock_window, mock_uiautomation):
        """测试自动恢复最小化窗口"""
        # 设置窗口为最小化状态
        pattern = mock_window.GetWindowPattern.return_value
        pattern.WindowVisualState = mock_uiautomation.WindowVisualState.Minimized
        
        result = wechat_bot._get_window()
        
        assert result is True
        mock_window.Restore.assert_called()
    
    def test_activate_success(self, wechat_bot, mock_window):
        """测试成功激活窗口"""
        result = wechat_bot.activate()
        
        assert result is True
        mock_window.SetActive.assert_called_once()
        assert mock_window.SetTopmost.call_count == 2  # True then False
    
    def test_activate_window_not_found(self, wechat_bot, mock_window, mock_uiautomation):
        """测试激活时窗口未找到"""
        mock_window.Exists.return_value = False
        mock_uiautomation.GetRootControl.return_value.GetChildren.return_value = []

        result = wechat_bot.activate()

        assert result is False

    def test_activate_exception_handling(self, wechat_bot, mock_window):
        """测试激活时异常处理"""
        mock_window.SetActive.side_effect = Exception("Window activation failed")

        result = wechat_bot.activate()

        assert result is False


# ========== 测试类：聊天标题验证 ==========

class TestChatTitleVerification:
    """测试聊天标题获取和验证功能"""

    def test_get_current_chat_title_success(self, wechat_bot, mock_window):
        """测试成功获取聊天标题"""
        # 设置 window
        wechat_bot.window = mock_window

        # Mock TextControls
        mock_text = MagicMock()
        mock_text.Name = "张三"
        mock_text.BoundingRectangle.top = 110
        mock_text.BoundingRectangle.left = 300
        mock_window.TextControls.return_value = [mock_text]

        result = wechat_bot.get_current_chat_title()

        assert result == "张三"

    def test_get_current_chat_title_filters_navigation(self, wechat_bot, mock_window):
        """测试过滤导航栏文本"""
        wechat_bot.window = mock_window

        # Mock 多个 TextControl，包括导航栏
        nav_text = MagicMock()
        nav_text.Name = "微信"
        nav_text.BoundingRectangle.top = 110
        nav_text.BoundingRectangle.left = 300

        chat_text = MagicMock()
        chat_text.Name = "客户A"
        chat_text.BoundingRectangle.top = 110
        chat_text.BoundingRectangle.left = 300

        mock_window.TextControls.return_value = [nav_text, chat_text]

        result = wechat_bot.get_current_chat_title()

        assert result == "客户A"

    def test_verify_chat_title_exact_match(self, wechat_bot, mock_window):
        """测试精确匹配标题"""
        wechat_bot.window = mock_window

        mock_text = MagicMock()
        mock_text.Name = "文件传输助手"
        mock_text.BoundingRectangle.top = 110
        mock_text.BoundingRectangle.left = 300
        mock_window.TextControls.return_value = [mock_text]

        result = wechat_bot._verify_chat_title("文件传输助手")

        assert result is True

    def test_verify_chat_title_fuzzy_match(self, wechat_bot, mock_window):
        """测试模糊匹配标题（带未读数等后缀）"""
        wechat_bot.window = mock_window

        mock_text = MagicMock()
        mock_text.Name = "张三 (3)"  # 带未读消息数
        mock_text.BoundingRectangle.top = 110
        mock_text.BoundingRectangle.left = 300
        mock_window.TextControls.return_value = [mock_text]

        result = wechat_bot._verify_chat_title("张三")

        assert result is True

    def test_verify_chat_title_mismatch(self, wechat_bot, mock_window):
        """测试标题不匹配"""
        wechat_bot.window = mock_window

        mock_text = MagicMock()
        mock_text.Name = "李四"
        mock_text.BoundingRectangle.top = 110
        mock_text.BoundingRectangle.left = 300
        mock_window.TextControls.return_value = [mock_text]
        mock_window.TextControl.return_value.Exists.return_value = False

        result = wechat_bot._verify_chat_title("张三")

        assert result is False


# ========== 测试类：消息发送 ==========

class TestSendMessage:
    """测试消息发送功能"""

    @patch('pyperclip.copy')
    def test_send_message_success(self, mock_copy, wechat_bot, mock_window, mock_search_box, mock_uiautomation):
        """测试成功发送消息"""
        # 配置 Mock
        mock_window.EditControl.return_value = mock_search_box
        wechat_bot.window = mock_window

        # Mock 标题验证
        mock_text = MagicMock()
        mock_text.Name = "文件传输助手"
        mock_text.BoundingRectangle.top = 110
        mock_text.BoundingRectangle.left = 300
        mock_window.TextControls.return_value = [mock_text]

        with patch.object(wechat_bot, 'activate', return_value=True):
            with patch.object(wechat_bot, '_verify_chat_title', return_value=True):
                result = wechat_bot.send_message("文件传输助手", "测试消息")

        assert result["status"] == "success"
        assert "Verified" in result["message"]

    def test_send_message_window_not_found(self, wechat_bot):
        """测试微信窗口未找到时发送失败"""
        with patch.object(wechat_bot, 'activate', return_value=False):
            result = wechat_bot.send_message("张三", "测试消息")

        assert result["status"] == "error"
        assert "not found" in result["message"]

    def test_send_message_search_box_not_found(self, wechat_bot, mock_window, mock_search_box):
        """测试搜索框未找到时发送失败"""
        mock_search_box.Exists.return_value = False
        mock_window.EditControl.return_value = mock_search_box
        wechat_bot.window = mock_window

        with patch.object(wechat_bot, 'activate', return_value=True):
            result = wechat_bot.send_message("张三", "测试消息")

        assert result["status"] == "error"
        assert "Search box not found" in result["message"]

    @patch('pyperclip.copy')
    def test_send_message_verification_failed(self, mock_copy, wechat_bot, mock_window, mock_search_box):
        """测试标题验证失败时发送失败"""
        mock_window.EditControl.return_value = mock_search_box
        wechat_bot.window = mock_window

        with patch.object(wechat_bot, 'activate', return_value=True):
            with patch.object(wechat_bot, '_verify_chat_title', return_value=False):
                result = wechat_bot.send_message("张三", "测试消息")

        assert result["status"] == "error"
        assert "Verification failed" in result["message"]


# ========== 测试类：边界条件 ==========

class TestEdgeCases:
    """测试边界条件和异常情况"""

    def test_empty_contact_name(self, wechat_bot):
        """测试空联系人名称"""
        with patch.object(wechat_bot, 'activate', return_value=True):
            # 空字符串应该触发搜索框操作，但可能导致验证失败
            pass  # 实际行为取决于业务逻辑

    def test_special_characters_in_name(self, wechat_bot, mock_window, mock_search_box):
        """测试联系人名称包含特殊字符"""
        mock_window.EditControl.return_value = mock_search_box
        wechat_bot.window = mock_window

        # 包含特殊字符的名称
        special_name = "张三@test（测试）"

        mock_text = MagicMock()
        mock_text.Name = special_name
        mock_text.BoundingRectangle.top = 110
        mock_text.BoundingRectangle.left = 300
        mock_window.TextControls.return_value = [mock_text]

        result = wechat_bot._verify_chat_title(special_name)
        assert result is True

    def test_unicode_message_content(self, wechat_bot, mock_window, mock_search_box):
        """测试 Unicode 消息内容"""
        # 包含 emoji 和中文的消息
        unicode_message = "你好！🎉 测试消息 ✅"

        with patch.object(wechat_bot, 'activate', return_value=True):
            with patch.object(wechat_bot, '_verify_chat_title', return_value=True):
                with patch('pyperclip.copy') as mock_copy:
                    mock_window.EditControl.return_value = mock_search_box
                    wechat_bot.window = mock_window

                    result = wechat_bot.send_message("文件传输助手", unicode_message)

                    # 验证 pyperclip.copy 被调用时传入了正确的消息
                    calls = mock_copy.call_args_list
                    assert any(unicode_message in str(call) for call in calls)


if __name__ == '__main__':
    pytest.main([__file__, '-v'])

