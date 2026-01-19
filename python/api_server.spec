# -*- mode: python ; coding: utf-8 -*-
# PyInstaller spec 文件
# 用于将 Python 后端打包为独立可执行文件

block_cipher = None

a = Analysis(
    ['api_server.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('ai_expert', 'ai_expert'),
        ('ai_expert/templates', 'ai_expert/templates'),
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
        # 如果启用 RAG，添加以下依赖:
        # 'sentence_transformers',
        # 'torch',
        # 'numpy',
    ],
    hookspath=[],
    hooksconfig={},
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

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name='dt-ai-backend',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,  # 生产环境可改为 False
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon='../build/icon.ico',
)

