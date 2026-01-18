# -*- coding: utf-8 -*-
"""
微信 UI 探测器 (WeChat UI Inspector)

功能：
1. 实时探测微信窗口的 UI 元素树
2. 输出所有可交互控件的 ClassName, Name, AutomationId
3. 生成推荐的定位代码片段
4. 对比历史快照，高亮变化的元素

使用方式：
    python python/wechat_ui_inspector.py              # 基础探测
    python python/wechat_ui_inspector.py --save       # 保存快照
    python python/wechat_ui_inspector.py --compare    # 对比历史快照
    python python/wechat_ui_inspector.py --search 搜索  # 搜索特定控件

依赖：
    pip install uiautomation colorama
"""

import uiautomation as auto
import json
import os
import time
import argparse
from datetime import datetime
from typing import Dict, List, Optional, Tuple

# 尝试导入 colorama 用于彩色输出
try:
    from colorama import init, Fore, Style
    init()
    HAS_COLOR = True
except ImportError:
    HAS_COLOR = False
    class Fore:
        RED = GREEN = YELLOW = CYAN = MAGENTA = RESET = ''
    class Style:
        BRIGHT = RESET_ALL = ''


# ========== 配置 ==========
SNAPSHOT_DIR = os.path.join(os.path.dirname(__file__), 'ui_snapshots')
WECHAT_CLASSNAME = 'WeChatMainWndForPC'
MAX_DEPTH = 10  # 最大遍历深度


class WeChatUIInspector:
    """微信 UI 探测器"""
    
    def __init__(self):
        self.window = None
        self.elements = []
        
    def find_wechat_window(self) -> bool:
        """查找微信主窗口"""
        # 方式1: 通过 ClassName
        window = auto.WindowControl(ClassName=WECHAT_CLASSNAME, searchDepth=1)
        if window.Exists(1):
            self.window = window
            return True
        
        # 方式2: 通过名称
        for name in ['微信', 'Weixin', 'WeChat']:
            window = auto.WindowControl(Name=name, searchDepth=1)
            if window.Exists(0.5):
                self.window = window
                return True
        
        # 方式3: 遍历查找
        for w in auto.GetRootControl().GetChildren():
            if '微信' in w.Name or 'Weixin' in w.Name or 'WeChat' in w.Name:
                self.window = w
                return True
        
        return False
    
    def get_element_info(self, element, depth: int = 0) -> Dict:
        """获取单个元素的详细信息"""
        try:
            rect = element.BoundingRectangle
            return {
                'depth': depth,
                'control_type': element.ControlTypeName,
                'class_name': element.ClassName,
                'name': element.Name[:100] if element.Name else '',  # 截断过长名称
                'automation_id': element.AutomationId,
                'is_enabled': element.IsEnabled,
                'is_visible': rect.width() > 0 and rect.height() > 0,
                'rect': {
                    'left': rect.left,
                    'top': rect.top,
                    'right': rect.right,
                    'bottom': rect.bottom,
                    'width': rect.width(),
                    'height': rect.height()
                }
            }
        except Exception as e:
            return {'error': str(e), 'depth': depth}
    
    def traverse_elements(self, parent=None, depth: int = 0, max_depth: int = MAX_DEPTH) -> List[Dict]:
        """递归遍历所有子元素"""
        if depth > max_depth:
            return []
        
        if parent is None:
            parent = self.window
        
        elements = []
        
        try:
            info = self.get_element_info(parent, depth)
            elements.append(info)
            
            # 遍历子元素
            for child in parent.GetChildren():
                elements.extend(self.traverse_elements(child, depth + 1, max_depth))
        except Exception as e:
            elements.append({'error': str(e), 'depth': depth})
        
        return elements

    def inspect(self, max_depth: int = MAX_DEPTH) -> List[Dict]:
        """执行完整的 UI 探测"""
        if not self.find_wechat_window():
            print(f"{Fore.RED}❌ 未找到微信窗口！请确保微信已启动且未最小化。{Style.RESET_ALL}")
            return []

        print(f"{Fore.GREEN}✅ 找到微信窗口: {self.window.Name}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}📊 开始遍历 UI 元素 (最大深度: {max_depth})...{Style.RESET_ALL}\n")

        self.elements = self.traverse_elements(max_depth=max_depth)
        return self.elements

    def print_tree(self, elements: List[Dict] = None, show_rect: bool = False):
        """以树形结构打印元素"""
        if elements is None:
            elements = self.elements

        for elem in elements:
            if 'error' in elem:
                continue

            indent = "  " * elem['depth']
            control_type = elem['control_type']
            name = elem['name'][:40] if elem['name'] else ''
            class_name = elem['class_name']

            # 高亮重要控件
            if control_type in ['EditControl', 'ButtonControl']:
                color = Fore.YELLOW
            elif control_type == 'TextControl' and name:
                color = Fore.CYAN
            else:
                color = Fore.RESET

            line = f"{indent}{color}[{control_type}]{Style.RESET_ALL}"
            if name:
                line += f" Name='{Fore.GREEN}{name}{Style.RESET_ALL}'"
            if class_name:
                line += f" Class='{class_name}'"

            if show_rect and elem.get('rect'):
                r = elem['rect']
                line += f" ({r['width']}x{r['height']})"

            print(line)

    def find_key_elements(self) -> Dict[str, List[Dict]]:
        """查找关键 UI 元素（搜索框、输入框、按钮等）"""
        key_elements = {
            'search_boxes': [],
            'input_boxes': [],
            'buttons': [],
            'text_labels': [],
            'lists': []
        }

        for elem in self.elements:
            if 'error' in elem:
                continue

            ct = elem['control_type']
            name = elem['name']

            if ct == 'EditControl':
                if '搜索' in name or 'search' in name.lower():
                    key_elements['search_boxes'].append(elem)
                else:
                    key_elements['input_boxes'].append(elem)
            elif ct == 'ButtonControl':
                key_elements['buttons'].append(elem)
            elif ct == 'TextControl' and name:
                key_elements['text_labels'].append(elem)
            elif ct in ['ListControl', 'ListItemControl']:
                key_elements['lists'].append(elem)

        return key_elements

    def generate_locator_code(self, key_elements: Dict = None) -> str:
        """生成推荐的定位代码片段"""
        if key_elements is None:
            key_elements = self.find_key_elements()

        code_lines = [
            "# ========== 自动生成的微信 UI 定位代码 ==========",
            f"# 生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            "",
            "import uiautomation as auto",
            "",
            "# 获取微信窗口",
            f"window = auto.WindowControl(ClassName='{WECHAT_CLASSNAME}', searchDepth=1)",
            ""
        ]

        # 搜索框
        if key_elements['search_boxes']:
            elem = key_elements['search_boxes'][0]
            code_lines.append("# 搜索框")
            code_lines.append(f"search_box = window.EditControl(Name='{elem['name']}')")
            code_lines.append("")

        # 输入框
        if key_elements['input_boxes']:
            code_lines.append("# 消息输入框 (可能需要根据位置调整)")
            for i, elem in enumerate(key_elements['input_boxes'][:3]):
                name_part = f"Name='{elem['name']}'" if elem['name'] else f"foundIndex={i+1}"
                code_lines.append(f"# input_box_{i+1} = window.EditControl({name_part})")
            code_lines.append("")

        # 按钮
        if key_elements['buttons']:
            code_lines.append("# 常用按钮")
            for elem in key_elements['buttons'][:5]:
                if elem['name']:
                    code_lines.append(f"# btn_{elem['name'][:10]} = window.ButtonControl(Name='{elem['name']}')")
            code_lines.append("")

        return "\n".join(code_lines)

    def save_snapshot(self, filename: str = None) -> str:
        """保存 UI 快照到文件"""
        if not os.path.exists(SNAPSHOT_DIR):
            os.makedirs(SNAPSHOT_DIR)

        if filename is None:
            filename = f"wechat_ui_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"

        filepath = os.path.join(SNAPSHOT_DIR, filename)

        snapshot = {
            'timestamp': datetime.now().isoformat(),
            'window_name': self.window.Name if self.window else None,
            'element_count': len(self.elements),
            'elements': self.elements
        }

        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(snapshot, f, ensure_ascii=False, indent=2)

        print(f"{Fore.GREEN}✅ 快照已保存: {filepath}{Style.RESET_ALL}")
        return filepath

    def load_snapshot(self, filepath: str) -> Dict:
        """加载历史快照"""
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)

    def compare_snapshots(self, old_snapshot: Dict, new_elements: List[Dict] = None) -> Dict:
        """对比两个快照，找出变化"""
        if new_elements is None:
            new_elements = self.elements

        old_elements = old_snapshot.get('elements', [])

        # 构建元素签名用于对比
        def get_signature(elem):
            if 'error' in elem:
                return None
            return f"{elem['control_type']}|{elem['class_name']}|{elem['name']}"

        old_sigs = set(filter(None, [get_signature(e) for e in old_elements]))
        new_sigs = set(filter(None, [get_signature(e) for e in new_elements]))

        added = new_sigs - old_sigs
        removed = old_sigs - new_sigs

        return {
            'old_count': len(old_elements),
            'new_count': len(new_elements),
            'added': list(added),
            'removed': list(removed),
            'added_count': len(added),
            'removed_count': len(removed)
        }

    def search_elements(self, keyword: str) -> List[Dict]:
        """搜索包含关键词的元素"""
        results = []
        keyword_lower = keyword.lower()

        for elem in self.elements:
            if 'error' in elem:
                continue

            name = elem.get('name', '').lower()
            class_name = elem.get('class_name', '').lower()

            if keyword_lower in name or keyword_lower in class_name:
                results.append(elem)

        return results

    def print_summary(self):
        """打印探测摘要"""
        key_elements = self.find_key_elements()

        print(f"\n{Fore.CYAN}{'='*50}{Style.RESET_ALL}")
        print(f"{Fore.CYAN}📊 UI 探测摘要{Style.RESET_ALL}")
        print(f"{Fore.CYAN}{'='*50}{Style.RESET_ALL}")
        print(f"总元素数: {len(self.elements)}")
        print(f"搜索框: {len(key_elements['search_boxes'])}")
        print(f"输入框: {len(key_elements['input_boxes'])}")
        print(f"按钮: {len(key_elements['buttons'])}")
        print(f"文本标签: {len(key_elements['text_labels'])}")
        print(f"列表控件: {len(key_elements['lists'])}")


# ========== 命令行入口 ==========

def main():
    parser = argparse.ArgumentParser(description='微信 UI 探测器')
    parser.add_argument('--save', action='store_true', help='保存 UI 快照')
    parser.add_argument('--compare', type=str, help='与指定快照文件对比')
    parser.add_argument('--search', type=str, help='搜索包含关键词的控件')
    parser.add_argument('--depth', type=int, default=MAX_DEPTH, help=f'遍历深度 (默认: {MAX_DEPTH})')
    parser.add_argument('--code', action='store_true', help='生成定位代码')
    parser.add_argument('--tree', action='store_true', help='显示完整元素树')

    args = parser.parse_args()

    inspector = WeChatUIInspector()
    elements = inspector.inspect(max_depth=args.depth)

    if not elements:
        return

    # 打印摘要
    inspector.print_summary()

    # 搜索模式
    if args.search:
        results = inspector.search_elements(args.search)
        print(f"\n{Fore.YELLOW}🔍 搜索 '{args.search}' 的结果 ({len(results)} 个):{Style.RESET_ALL}")
        for elem in results:
            print(f"  [{elem['control_type']}] Name='{elem['name']}' Class='{elem['class_name']}'")

    # 显示元素树
    if args.tree:
        print(f"\n{Fore.CYAN}🌳 元素树:{Style.RESET_ALL}")
        inspector.print_tree()

    # 生成定位代码
    if args.code:
        print(f"\n{Fore.GREEN}💻 推荐定位代码:{Style.RESET_ALL}")
        print(inspector.generate_locator_code())

    # 保存快照
    if args.save:
        inspector.save_snapshot()

    # 对比快照
    if args.compare:
        if os.path.exists(args.compare):
            old_snapshot = inspector.load_snapshot(args.compare)
            diff = inspector.compare_snapshots(old_snapshot)
            print(f"\n{Fore.MAGENTA}📋 快照对比结果:{Style.RESET_ALL}")
            print(f"  旧快照元素数: {diff['old_count']}")
            print(f"  新快照元素数: {diff['new_count']}")
            print(f"  {Fore.GREEN}新增: {diff['added_count']}{Style.RESET_ALL}")
            print(f"  {Fore.RED}移除: {diff['removed_count']}{Style.RESET_ALL}")

            if diff['added']:
                print(f"\n  {Fore.GREEN}新增元素:{Style.RESET_ALL}")
                for sig in list(diff['added'])[:10]:
                    print(f"    + {sig}")

            if diff['removed']:
                print(f"\n  {Fore.RED}移除元素:{Style.RESET_ALL}")
                for sig in list(diff['removed'])[:10]:
                    print(f"    - {sig}")
        else:
            print(f"{Fore.RED}❌ 快照文件不存在: {args.compare}{Style.RESET_ALL}")


if __name__ == '__main__':
    main()

