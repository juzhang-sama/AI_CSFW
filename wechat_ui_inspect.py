"""微信 UI 元素探测工具"""
import uiautomation as auto

def find_wechat_window():
    """多种方式查找微信窗口"""
    # 方式1: 通过类名
    win = auto.WindowControl(ClassName='WeChatMainWndForPC', searchDepth=1)
    if win.Exists(1):
        print("[Found] via ClassName='WeChatMainWndForPC'")
        return win

    # 方式2: 通过名称
    win = auto.WindowControl(Name='微信', searchDepth=1)
    if win.Exists(1):
        print("[Found] via Name='微信'")
        return win

    # 方式3: 遍历所有顶层窗口
    print("[Debug] Listing all top-level windows...")
    for w in auto.GetRootControl().GetChildren():
        name = w.Name or "(no name)"
        cls = w.ClassName or "(no class)"
        print(f"  - Name='{name}' | ClassName='{cls}'")
        if '微信' in name or 'WeChat' in cls or 'Weixin' in name:
            print(f"[Found] via scan: {name}")
            return w

    return None

def inspect_wechat_buttons():
    """探测微信主界面的按钮元素"""
    win = find_wechat_window()
    if not win:
        print("WeChat window not found!")
        return

    # 激活窗口
    try:
        win.SetActive()
    except:
        pass

    print(f"\n=== WeChat Window Info ===")
    print(f"Name: {win.Name}")
    print(f"ClassName: {win.ClassName}")
    r = win.BoundingRectangle
    print(f"Position: ({r.left}, {r.top}) - ({r.right}, {r.bottom})")

    print(f"\n=== All Controls (full scan) ===")
    print("(Scanning entire window, looking for search box and + button...)\n")

    win_rect = win.BoundingRectangle

    def find_all_controls(control, depth=0, max_depth=12):
        """递归查找所有控件"""
        if depth > max_depth:
            return
        try:
            r = control.BoundingRectangle
            ctrl_type = control.ControlTypeName
            name = control.Name or ""
            cls = control.ClassName or ""

            # 打印编辑框（搜索框）、或名称包含关键字的控件
            is_interesting = (
                ctrl_type == "EditControl" or
                "search" in name.lower() or "搜索" in name or
                name == "+" or "add" in name.lower() or "添加" in name
            )

            if is_interesting:
                print(f'[d={depth}] {ctrl_type} | Name="{name}" | Class="{cls}" | Pos=({r.left},{r.top})')

            for child in control.GetChildren():
                find_all_controls(child, depth + 1, max_depth)
        except:
            pass

    find_all_controls(win)

    # 额外：直接搜索 EditControl
    print("\n=== Direct search for EditControl ===")
    try:
        edit = win.EditControl(searchDepth=15)
        if edit.Exists(1):
            r = edit.BoundingRectangle
            print(f'Found EditControl: Name="{edit.Name}" | Pos=({r.left},{r.top})')
        else:
            print("No EditControl found")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    inspect_wechat_buttons()

