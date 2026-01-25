# -*- coding: utf-8 -*-
import uiautomation as auto
import time
import re
import threading
import queue
import comtypes
import json
import os
from utils.paths import get_config_path, log_paths

class WeChatMessageListener(threading.Thread):
    def __init__(self, callback=None, ui_lock=None):
        super().__init__()
        self.daemon = True
        self.callback = callback
        self.ui_lock = ui_lock  # 引入外部传入的全局 UI 锁
        self.stop_event = threading.Event()
        self.last_states = {} # {nickname: last_msg_text}
        self.window = None
        self.session_list = None
        self.msg_queue = queue.Queue()
        # 修复：使用统一路径工具
        self.config_path = get_config_path()
        print(f"[监听器] 配置文件路径: {self.config_path}")
        print(f"[监听器] 配置文件存在: {os.path.exists(self.config_path)}")
        self.config_mtime = 0
        self.monitor_keyword = '客户'
        self.monitor_match_mode = 'contains'  # 默认使用包含匹配
        self.is_first_scan = True # 初次扫描标志
        self.pushed_messages = set()  # 记录已推送的消息，防止重复推送
        self._check_config_reload()  # 初始加载

    def _check_config_reload(self):
        """检查配置文件是否更新，若更新则重新加载"""
        try:
            if os.path.exists(self.config_path):
                current_mtime = os.path.getmtime(self.config_path)
                if current_mtime > self.config_mtime:
                    with open(self.config_path, 'r', encoding='utf-8') as f:
                        config = json.load(f)
                        new_keyword = config.get('monitor_keyword', '客户')
                        new_match_mode = config.get('monitor_match_mode', 'contains')  # 新增匹配模式
                        if new_keyword != self.monitor_keyword:
                            print(f"[监听器] 关键词已更新: '{self.monitor_keyword}' -> '{new_keyword}'")
                            self.monitor_keyword = new_keyword
                        if not hasattr(self, 'monitor_match_mode') or new_match_mode != self.monitor_match_mode:
                            print(f"[监听器] 匹配模式已更新: '{getattr(self, 'monitor_match_mode', 'startswith')}' -> '{new_match_mode}'")
                            self.monitor_match_mode = new_match_mode
                        self.config_mtime = current_mtime
        except Exception as e:
            print(f"[监听器] 加载配置失败: {e}")
            # 设置默认值
            if not hasattr(self, 'monitor_match_mode'):
                self.monitor_match_mode = 'contains'

    def find_window(self):
        # 1. 优先通过类名查找（最稳妥）
        self.window = auto.WindowControl(ClassName='WeChatMainWndForPC', searchDepth=1)
        if not self.window.Exists(0):
             self.window = auto.WindowControl(ClassName='mmui::MainWindow', searchDepth=1)
        
        # 2. 备选：通过中英文名称查找
        if not self.window.Exists(0):
            self.window = auto.WindowControl(Name='微信', searchDepth=1)
        if not self.window.Exists(0):
            self.window = auto.WindowControl(Name='Weixin', searchDepth=1)
        
        # 3. 兜底：模糊匹配
        if not self.window.Exists(0):
            for w in auto.GetRootControl().GetChildren():
                if '微信' in w.Name or 'Weixin' in w.Name:
                    self.window = w
                    break
        
        if self.window and self.window.Exists(0):
            # Try to cache session list control
            # 兼容不同版本的 ListControl 名称
            self.session_list = self.window.ListControl(Name='会话')
            if not self.session_list.Exists(0):
                self.session_list = self.window.ListControl(Name='SessionList')
            return True
        return False

    def parse_session_name(self, name):
        """
        解析微信 NT 版 ListItem 的 Name 字符串。
        """
        if not name: return None, 0, "", False, ""

        # 调试：打印原始消息
        if '客户' in name:
            print(f"[解析器] 原始消息完整内容: '{name}'")

        # 1. 提取并清除未读数，同时规范化空格
        # 微信新版可能出现多种格式：
        # - "272条未读"
        # - "[272条]"
        # - "[272]"
        # - "272条新消息"
        # - 或者直接在会话名后面显示数字
        unread_count = 0

        # 尝试多种未读数格式
        # 注意：微信可能使用全角/半角数字混合，需要兼容
        patterns = [
            r'(\d+)条未读',      # 272条未读
            r'\[(\d+)条\]',      # [272条]
            r'\[(\d+)\]',        # [272]
            r'(\d+)条新消息',    # 272条新消息
            r'(\d+) *条新消息',  # 带空格的变体
            r'未读.*?(\d+)',     # 未读...272
        ]

        # 调试：打印原始消息的字节表示，排查隐藏字符
        if '客户' in name:
            print(f"[解析器] 原始消息字节: {name.encode('utf-8')[:100]}")

        for pattern in patterns:
            match = re.search(pattern, name)
            if match:
                unread_count = int(match.group(1))
                if '客户' in name:
                    print(f"[解析器] [OK] 匹配到未读数: {unread_count} (模式: {pattern})")
                break

        if '客户' in name and unread_count == 0:
            print(f"[解析器] [WARN] 未匹配到未读数，尝试查找任何数字...")
            # 最后尝试：查找消息中的任何数字（可能是未读数）
            all_numbers = re.findall(r'\d+', name)
            if all_numbers:
                print(f"[解析器] 发现数字: {all_numbers}")
            # 增强调试：打印消息中每个字符的 Unicode 编码
            print(f"[解析器] 字符分析: {[(c, hex(ord(c))) for c in name[:50]]}")

        # 将已知干扰标签替换为空格
        temp_name = name
        temp_name = re.sub(r'\[\d+条\]', ' ', temp_name)     # [272条]
        temp_name = re.sub(r'\[\d+\]', ' ', temp_name)       # [272]
        temp_name = re.sub(r'\d+条未读', ' ', temp_name)     # 272条未读
        temp_name = re.sub(r'\d+条新消息', ' ', temp_name)   # 272条新消息
        temp_name = re.sub(r'未读.*?\d+', ' ', temp_name)    # 未读...272
        temp_name = re.sub(r'已置顶', ' ', temp_name)
        temp_name = re.sub(r'消息免打扰', ' ', temp_name)
        
        # 规范化空格
        normalized_name = re.sub(r'\s+', ' ', temp_name).strip()
        
        # 2. 提取时间后缀
        time_pattern = r'\s?(\d{1,2}:\d{2}|昨天|星期.|前天|\d{1,2}/\d{1,2}|\d{4}/\d{1,2}/\d{1,2})$'
        time_match = re.search(time_pattern, normalized_name)
        time_tag = time_match.group(0).strip() if time_match else ""
        
        # 从主体中移除时间部分
        clean_body = re.sub(time_pattern, '', normalized_name).strip()
        
        # 3. 提取会话名和消息主体
        # 策略：如果包含"-", 通常格式是 "客户-姓名 内容"
        # 否则按第一个空格分割
        if ' ' in clean_body:
            parts = clean_body.split(' ', 1)
            session_name = parts[0]
            content = parts[1] if len(parts) > 1 else ""
        else:
            session_name = clean_body
            content = ""
        
        # 4. 身份判定逻辑
        is_self = False
        display_sender = session_name

        # 方法1：检查属性前缀
        self_indicators = ["我: ", "我:", "我：", "我 :"]
        for indicator in self_indicators:
            if content.startswith(indicator):
                is_self = True
                display_sender = "我"
                content = content[len(indicator):].strip()
                break

        # 方法2：如果没有明确前缀，使用未读数判断
        # 注意：这个判断在 scan() 方法中会被覆盖，因为需要结合状态变化
        # 这里只做基础判断，实际的 is_self 判断在 scan() 中完成

        if not is_self and ": " in content:
            sub_parts = content.split(': ', 1)
            sender_name = sub_parts[0]
            actual_content = sub_parts[1]
            if sender_name in ["我", "Me", "me"]:
                is_self = True
                display_sender = "我"
                content = actual_content
            else:
                display_sender = sender_name
                content = actual_content

        # 返回时包含 unread_count，让 scan() 方法可以用它来判断
        return session_name, unread_count, content, is_self, display_sender, time_tag

    def scan(self):
        if not self.window or not self.window.Exists(0):
            if not self.find_window():
                return

        if not self.session_list or not self.session_list.Exists(0):
            self.session_list = self.window.ListControl(Name='会话')
            if not self.session_list.Exists(0): return

        try:
            items = self.session_list.GetChildren()
            for item in items:
                raw_name = item.Name
                if not raw_name: continue
                
                # 1. 解析会话项
                parsed = self.parse_session_name(raw_name)
                if not parsed: continue
                nickname, unread, content, is_self, display_sender, time_tag = parsed

                # 添加详细的消息格式调试
                if nickname.startswith('客户') or '客户' in nickname:
                    print(f"[DEBUG] 原始消息: '{raw_name}'")
                    print(f"[DEBUG] 解析结果: 昵称='{nickname}', 内容='{content}', 未读数={unread}, 时间标签='{time_tag}'")

                    # 使用未读数判断消息发送者
                    if unread > 0:
                        print(f"[DEBUG] [OK] 未读数={unread} > 0，判断为【对方】消息")
                    else:
                        print(f"[DEBUG] [OK] 未读数={unread} == 0，判断为【我的】消息")

                    print("-" * 60)

                # 2. 全局关键词过滤 - 支持多种匹配模式
                if not nickname:
                    continue

                # 检查配置更新
                self._check_config_reload()

                # 根据匹配模式进行过滤
                match_mode = getattr(self, 'monitor_match_mode', 'contains')
                keyword_matched = False

                if match_mode == 'startswith':
                    # 以关键词开头
                    keyword_matched = nickname.startswith(self.monitor_keyword)
                elif match_mode == 'contains':
                    # 包含关键词（推荐）
                    keyword_matched = self.monitor_keyword in nickname
                elif match_mode == 'exact':
                    # 精确匹配
                    keyword_matched = nickname == self.monitor_keyword
                else:
                    # 默认使用包含匹配
                    keyword_matched = self.monitor_keyword in nickname

                # 添加调试日志
                if nickname.startswith('客户') or '客户' in nickname:
                    print(f"[DEBUG] 检查联系人: '{nickname}', 关键词: '{self.monitor_keyword}', 模式: {match_mode}, 匹配: {keyword_matched}")

                if not keyword_matched:
                    # 联系人名称不匹配关键词，跳过
                    continue

                # 3. 构造状态一致性标识
                # 增强：必须剥离所有版本的未读干扰，包括 [272条]
                state_id = raw_name
                state_id = re.sub(r'\[\d+条\]', ' ', state_id)
                state_id = re.sub(r'\d+条未读', ' ', state_id)
                state_id = re.sub(r'已置顶', ' ', state_id)
                state_id = re.sub(r'消息免打扰', ' ', state_id)
                state_id = re.sub(r'\s+', ' ', state_id).strip()

                # 调试：打印状态对比信息
                prev_state = self.last_states.get(nickname, "【无记录】")
                print(f"[状态对比] nickname='{nickname}'")
                print(f"[状态对比] state_id='{state_id[:50]}...'")
                print(f"[状态对比] prev_state='{str(prev_state)[:50]}...'")
                print(f"[状态对比] nickname in last_states: {nickname in self.last_states}")
                print(f"[状态对比] 状态相同: {prev_state == state_id}")

                # 4. 状态对比与上报
                is_update = False
                # 构造消息唯一标识（昵称 + 内容 + 时间）
                msg_id = f"{nickname}|{content}|{time_tag}"

                if nickname not in self.last_states:
                    # 首次遇到的会话，如果有未读消息，必须立即推送
                    if unread > 0:
                        print(f"[监听器] 发现新会话有未读消息: {nickname} (未读数: {unread})")
                        self.pushed_messages.add(msg_id)
                        is_update = True
                    else:
                        # 无未读消息的新会话，仅记录状态，不推送
                        print(f"[监听器] 记录新会话状态: {nickname}")
                    self.last_states[nickname] = state_id
                    if not is_update:
                        continue
                elif self.last_states[nickname] != state_id:
                    # 已知会话的状态发生变化
                    print(f"[监听器] 状态变动: {nickname}")
                    self.pushed_messages.add(msg_id)
                    is_update = True
                    self.last_states[nickname] = state_id  # 更新状态
                else:
                    # 状态相同，但有未读消息时，检查是否已推送过
                    if unread > 0:
                        if msg_id not in self.pushed_messages:
                            print(f"[监听器] 状态相同但有未读消息，首次推送: {nickname} (未读数: {unread})")
                            self.pushed_messages.add(msg_id)
                            is_update = True
                        else:
                            # 已推送过，跳过
                            continue
                    else:
                        # 状态相同且无未读，跳过
                        continue

                if is_update:

                    # 判定逻辑（v5 - 增强备用方案）：
                    # 规则1: 未读数 > 0 → 100% 对方消息
                    # 规则2: 未读数 = 0 → 检查消息内容是否变化
                    #   - 如果内容变化 → 判断是新消息还是我的回复
                    #   - 如果内容未变 → 跳过（只是状态刷新）

                    print(f"\n{'='*70}")
                    print(f"[判断流程] 开始判断消息方向")
                    print(f"[判断流程] 会话: {nickname}")
                    print(f"[判断流程] 内容: {content[:50]}...")
                    print(f"[判断流程] 未读数: {unread}")
                    print(f"[判断流程] parse返回的is_self: {is_self}")
                    print(f"[判断流程] 原始消息: {raw_name[:100]}...")

                    # 获取之前的状态
                    prev_state = self.last_states.get(nickname, "")
                    prev_had_unread = bool(re.search(r'(\d+)条未读|\[\d+条\]|\[\d+\]|\d+条新消息', prev_state))

                    # 提取纯消息内容（去除所有标记）
                    def extract_pure_content(raw_msg):
                        clean = re.sub(r'\[\d+条\]|\[\d+\]|\d+条未读|\d+条新消息|已置顶|消息免打扰', '', raw_msg)
                        clean = re.sub(r'\d{1,2}:\d{2}|昨天|星期.|前天|\d{1,2}/\d{1,2}|\d{4}/\d{1,2}/\d{1,2}', '', clean)
                        # 提取会话名后的内容部分
                        parts = clean.strip().split(' ', 1)
                        return parts[1] if len(parts) > 1 else ""

                    prev_content = extract_pure_content(prev_state)
                    curr_content = extract_pure_content(raw_name)

                    print(f"[判断流程] 之前有未读: {prev_had_unread}")
                    print(f"[判断流程] 之前消息内容: '{prev_content[:40]}...'")
                    print(f"[判断流程] 当前消息内容: '{curr_content[:40]}...'")
                    print(f"[判断流程] 内容是否相同: {prev_content == curr_content}")

                    if unread > 0:
                        # 规则1: 有未读数 → 100% 对方消息
                        final_is_self = False
                        final_sender = nickname
                        print(f"[判断流程] [OK] 规则1: 未读数={unread} > 0 -> 对方消息")

                    elif prev_content == curr_content:
                        # 内容完全相同 → 只是状态刷新，跳过
                        print(f"[判断流程] [WARN] 内容未变 -> 跳过推送")
                        self.last_states[nickname] = state_id
                        continue

                    elif prev_content == "" or nickname not in self.last_states:
                        # 首次出现的消息 → 无法判断，默认为对方消息
                        final_is_self = False
                        final_sender = nickname
                        print(f"[判断流程] [OK] 规则2a: 首次消息 -> 默认为对方消息")

                    elif prev_had_unread:
                        # 之前有未读，现在没了，但内容变了 → 对方又发了新消息
                        final_is_self = False
                        final_sender = nickname
                        print(f"[判断流程] [OK] 规则2b: 之前有未读+内容变化 -> 对方新消息")

                    else:
                        # 之前没未读，现在也没未读，但内容变了 → 我发了消息
                        final_is_self = True
                        final_sender = "我"
                        print(f"[判断流程] [OK] 规则2c: 无未读+内容变化 -> 我的消息")

                    print(f"[判断流程] [RESULT] 最终判定: {'【我的消息】' if final_is_self else '【对方消息】'}")
                    print(f"[判断流程] final_is_self = {final_is_self}")
                    print(f"{'='*70}\n")

                    msg_data = {
                        "session": nickname,
                        "sender": final_sender,
                        "content": content,
                        "unread": unread,
                        "is_self": final_is_self,
                        "time": time.strftime("%H:%M:%S")
                    }
                    self.last_states[nickname] = state_id

                    # 增强调试日志
                    print("=" * 60)
                    print(f"[消息推送] 会话: {nickname}")
                    print(f"[消息推送] 内容: {content[:30]}..." if len(content) > 30 else f"[消息推送] 内容: {content}")
                    print(f"[消息推送] 未读数: {unread}")
                    print(f"[消息推送] 发送者判定: {'【我的消息】' if final_is_self else '【对方消息】'}")
                    print(f"[消息推送] is_self = {final_is_self}")
                    print("=" * 60)

                    if self.callback:
                        self.callback(msg_data)
                    self.msg_queue.put(msg_data)
        except Exception as e:
            print(f"[Listener Error] {e}")

    def stop(self):
        self.stop_event.set()

    def run(self):
        print("WeChatMessageListener started.")
        comtypes.CoInitialize()
        try:
            while not self.stop_event.is_set():
                self._check_config_reload() # 扫描前检查配置是否更新
                
                # 在扫描前尝试获取 UI 锁
                # 如果 UI 正在被发送任务占用，则跳过本次扫描，等待下一秒
                if self.ui_lock:
                    if self.ui_lock.acquire(blocking=False):
                        try:
                            self.scan()
                        finally:
                            self.ui_lock.release()
                else:
                    self.scan()

                self.is_first_scan = False # 完成第一次完整扫描
                time.sleep(1) # 扫描步长调节
        finally:
            print("[OK] WeChat automation initialized")
        print("WeChatMessageListener stopped.")

if __name__ == "__main__":
    def demo_callback(msg):
        print(f"\n>>> New Message: [{msg['sender']}] {msg['content']} (Time: {msg['time']})")

    listener = WeChatMessageListener(callback=demo_callback)
    listener.start()
    
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        listener.stop()
        listener.join()
