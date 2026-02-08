# -*- coding: utf-8 -*-
"""
Windows 中文环境编码修复模块

解决的问题：
1. sys.stdout/stderr 默认 GBK 编码，无法输出 emoji 和部分 Unicode 字符
2. socket.getfqdn() 遇到中文计算机名抛出 UnicodeDecodeError
3. locale 默认编码非 UTF-8，导致文件操作和字符串处理异常

使用方法：
    在 api_server.py 最顶部（所有其他 import 之前）调用：
    from utils.encoding_fix import apply_all_fixes
    apply_all_fixes()

设计原则：
    - 每个修复函数独立，互不依赖
    - 所有修复都有 try/except 保护，绝不因修复本身导致崩溃
    - 仅在 Windows 平台生效，其他平台跳过
"""

import sys
import os

_applied = False


def apply_all_fixes():
    """一次性应用所有编码修复，幂等调用"""
    global _applied
    if _applied:
        return
    _applied = True

    _fix_stdio()
    _fix_socket_fqdn()
    _fix_locale()


def _fix_stdio():
    """修复 stdout/stderr 编码，确保 print 不会因 GBK 编码崩溃"""
    if sys.platform != 'win32':
        return
    try:
        import io
        sys.stdout = io.TextIOWrapper(
            sys.stdout.buffer, encoding='utf-8', errors='replace'
        )
        sys.stderr = io.TextIOWrapper(
            sys.stderr.buffer, encoding='utf-8', errors='replace'
        )
    except Exception:
        pass


def _fix_socket_fqdn():
    """修复 socket.getfqdn() 中文计算机名导致 UnicodeDecodeError

    Flask/Werkzeug 在 server_bind 时调用 getfqdn()，
    如果 Windows 计算机名包含非 ASCII 字符（如中文），
    Python 用 UTF-8 解码 GBK 编码的主机名会崩溃。
    """
    if sys.platform != 'win32':
        return
    try:
        import socket
        _original = socket.getfqdn

        def _safe_getfqdn(name=''):
            try:
                return _original(name)
            except UnicodeDecodeError:
                return 'localhost'

        socket.getfqdn = _safe_getfqdn
    except Exception:
        pass


def _fix_locale():
    """设置环境变量强制 Python 使用 UTF-8 编码

    PYTHONUTF8=1 等效于 python -X utf8，使所有默认编码切换为 UTF-8。
    这是 Python 3.7+ 的官方推荐方案，覆盖 open()、os.fsdecode() 等。
    """
    if sys.platform != 'win32':
        return
    os.environ.setdefault('PYTHONUTF8', '1')

