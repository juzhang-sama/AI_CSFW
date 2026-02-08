# -*- mode: python ; coding: utf-8 -*-
# PyInstaller spec file - 目录模式（onedir）
# 优点：首次启动快，无需解压到临时目录

import sys
sys.setrecursionlimit(10000)

block_cipher = None

a = Analysis(
    ['api_server.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('ai_expert', 'ai_expert'),
        ('ai_expert/templates', 'ai_expert/templates'),
        ('utils', 'utils'),  # 添加 utils 模块
    ],
    hiddenimports=[
        'flask',
        'flask_cors',
        'uiautomation',
        'comtypes',
        'requests',
        'sqlite3',
        'json',
        'threading',
        'sentence_transformers',
        'torch',
        'numpy',
        'langchain',
        'langchain_text_splitters',
        'pypdf',
        'docx',
        'easyocr',
        'utils',          # 添加 utils 模块
        'utils.paths',    # 添加 utils.paths 模块
        'utils.encoding_fix',  # 编码修复模块
    ],
    hookspath=[],
    runtime_hooks=[],
    excludes=[
        'matplotlib',
        'tkinter',
        'PyQt5',
        'PySide6',
    ],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

# 目录模式：exe 不包含 binaries/zipfiles/datas，这些由 COLLECT 收集
exe = EXE(
    pyz,
    a.scripts,
    [],  # 不嵌入 binaries
    exclude_binaries=True,  # 关键：排除二进制文件，由 COLLECT 处理
    name='dt-ai-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,
    icon='../build/icon.ico',
)

# COLLECT：收集所有文件到 dist/dt-ai-backend/ 目录
coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='dt-ai-backend',
)

