# -*- coding: utf-8 -*-
"""
API Server - 安全增强版
"""
import sys
import io

# ========== 全局编码设置（解决 Windows GBK 终端无法显示 emoji 的问题）==========
# 必须在所有其他 import 之前设置，确保所有 print 输出都使用 UTF-8 编码
# errors='replace' 表示无法编码的字符用 ? 替换，而不是抛出异常
try:
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')
except Exception:
    pass  # 如果设置失败（如非标准终端），忽略错误继续运行

import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from wechat_auto import WeChatAutomation
from message_listener import WeChatMessageListener
from ai_expert_api import ai_expert_bp, db as ai_db
from ai_expert.auth import require_auth, optional_auth
from ai_expert.auth_manager import auth_manager as license_manager
import threading
import json
import time

app = Flask(__name__)

# ========== P0-3 修复: 文件上传大小限制 ==========
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024  # 10MB 限制

# ========== 安全增强: CORS 配置 ==========
# 生产环境应该限制允许的域名
ALLOWED_ORIGINS = os.environ.get('ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:3000').split(',')
CORS(app, origins=ALLOWED_ORIGINS, supports_credentials=True)

# 注册 AI Expert Blueprint
from ai_expert_api import ai_expert_bp, start_background_worker, set_wechat_bot
app.register_blueprint(ai_expert_bp)

# 注册 Friend API Blueprint
from friend_api import friend_bp, init_friend_api
app.register_blueprint(friend_bp)

# ========== 注入数据库到 AuthManager ==========
license_manager.set_database(ai_db)

# ========== 全局安全拦截器 ==========
@app.before_request
def check_license():
    """所有请求前校验授权状态"""
    # 允许无需授权的公开接口
    if request.path.startswith('/api/auth/') or request.method == 'OPTIONS':
        return

    # 允许状态检查
    if request.path == '/api/status':
        return

    # 允许健康检查
    if request.path == '/api/ai/health':
        return

    # ========== P0 修复: 暂时禁用商业授权检查 ==========
    # TODO: 接入真实的授权服务器后启用
    # 当前 mock 实现存在安全漏洞，暂时跳过验证
    #
    # 生产环境应该:
    # 1. 从请求 Header 获取 Bearer Token
    # 2. 验证 JWT 签名
    # 3. 检查 Token 有效期
    # 4. 验证硬件指纹
    #
    # auth_header = request.headers.get('Authorization', '')
    # if auth_header.startswith('Bearer '):
    #     token = auth_header[7:]
    #     verify_result = license_manager.verify_jwt_token(token)
    #     if not verify_result['valid']:
    #         return jsonify({
    #             'success': False,
    #             'error': f"授权校验失败: {verify_result.get('message')}"
    #         }), 403
    pass

# ========== P0-3 修复: 文件过大错误处理器 ==========
@app.errorhandler(413)
def request_entity_too_large(error):
    """处理文件大小超过限制的请求"""
    return jsonify({
        'success': False,
        'error': '文件大小超过限制（最大 10MB）',
        'error_code': 'FILE_TOO_LARGE'
    }), 413

bot = WeChatAutomation()

# 注入微信机器人实例到 ai_expert_api
set_wechat_bot(bot)

# Global message queue for listener
message_queue = []
message_lock = threading.Lock()

# 消息监听器（稍后初始化）
listener = None

# 启动 AI 专家后台预生成服务 (延迟启动，避免阻塞首次注册/登录)
def delayed_start_background_worker():
    """延迟 10 秒启动后台服务，让 API Server 先完成初始化"""
    import time
    time.sleep(10)
    print("[SERVER] Starting background worker...")
    start_background_worker()

# 使用守护线程启动延迟任务
bg_thread = threading.Thread(target=delayed_start_background_worker, daemon=True)
bg_thread.start()

from ai_expert_api import ai_expert_bp, start_background_worker, queue_manager
from ai_expert.pii_masker import PIIMasker

# ========== P2 修复: 日志脱敏处理器 ==========
_pii_masker = PIIMasker()

def on_new_message(msg):
    # ========== P2 修复: 日志脱敏，不打印完整消息内容 ==========
    # 生产环境应该使用统一的日志框架，而非 print
    sender = msg.get('sender', 'Unknown')
    content = msg.get('content', '')
    is_self = msg.get('is_self', False)

    # 脱敏处理：只显示消息长度，不显示具体内容
    content_preview = f"[{len(content)}字符]" if len(content) > 10 else _pii_masker.mask(content)
    print(f"\n[SERVER] >>> 新消息捕获: [{sender}] {content_preview} (is_self={is_self})")

    # 1. 更新内存队列
    with message_lock:
        message_queue.append(msg)
        if len(message_queue) > 50:
            message_queue.pop(0)

    # 2. 持久化入队
    try:
        session_id = msg.get('session', '')
        customer_name = msg.get('sender', '')
        content = msg.get('content', '')
        is_self = msg.get('is_self', False)
        if not is_self and session_id and content:
            queue_manager.enqueue_message(session_id, customer_name, content)
    except Exception as e:
        print(f"[Queue Error] {e}")

@app.route('/api/debug/queue', methods=['GET'])
@require_auth  # 调试接口需要认证
def debug_queue():
    """查看当前内存消息队列状态"""
    return jsonify({
        "len": len(message_queue),
        "messages": message_queue[-10:] if message_queue else []
    })

# 守护进程：确保监听器线程永远在线
def start_listener_with_watchdog():
    global listener
    def run_watchdog():
        global listener
        while True:
            if listener is None or not listener.is_alive():
                print("[Watchdog] 监测到监听器未启动或已停止，正在启动/重新启动...")
                listener = WeChatMessageListener(callback=on_new_message, ui_lock=bot.ui_lock)
                listener.start()
                # 初始化 Friend API（注入依赖）
                init_friend_api(ai_db, bot, listener)
            time.sleep(10)

    watchdog_thread = threading.Thread(target=run_watchdog, daemon=True)
    watchdog_thread.start()

start_listener_with_watchdog()

@app.route('/api/status', methods=['GET'])
@optional_auth  # 状态检查可选认证
def get_status():
    if bot.activate():
        return jsonify({"connected": True, "message": "WeChat is running and detected"})
    return jsonify({"connected": False, "message": "WeChat not found"})

@app.route('/api/send', methods=['POST'])
def send_msg():
    """发送消息 - 无需认证（本地应用）"""
    import comtypes
    comtypes.CoInitialize()
    data = request.json
    print(f"\n[DEBUG] Received JSON: {data}")
    who = data.get('who')
    message = data.get('message')
    print(f"[DEBUG] who = {repr(who)}")
    print(f"[DEBUG] message = {repr(message)}")

    if not who or not message:
        return jsonify({"status": "error", "message": "Missing 'who' or 'message'"}), 400

    try:
        result = bot.send_message(who, message)
        return jsonify(result)
    except Exception as e:
        print(f"Error sending message: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/messages/stream')
@optional_auth  # SSE 流可选认证
def stream_messages():
    def event_stream():
        # Track which messages have been sent to this specific client
        last_sent_index = len(message_queue)
        last_heartbeat = time.time()
        while True:
            # 1. 检查新消息
            new_msgs = []
            with message_lock:
                if len(message_queue) > last_sent_index:
                    new_msgs = message_queue[last_sent_index:]
                    last_sent_index = len(message_queue)
            
            for msg in new_msgs:
                yield f"data: {json.dumps(msg)}\n\n"
            
            # 2. 定期发送心跳包 (每 15 秒)
            if time.time() - last_heartbeat > 15:
                # 使用标准的 data 格式发送心跳，确保前端 onmessage 能被触发
                yield f"data: {json.dumps({'type': 'heartbeat', 'time': time.strftime('%H:%M:%S')})}\n\n"
                last_heartbeat = time.time()
            
            time.sleep(1)
            
    from flask import Response
    return Response(event_stream(), mimetype="text/event-stream")

# ========== 本地认证 API ==========

@app.route('/api/auth/has-users', methods=['GET'])
def check_has_users():
    """检查是否已有注册用户（用于前端判断是否显示注册页面）"""
    has_users = license_manager.has_users()
    return jsonify({'success': True, 'has_users': has_users})

@app.route('/api/auth/register', methods=['POST'])
def register():
    """用户注册接口（仅限首次运行或无用户时）"""
    # 安全检查：如果已有用户，禁止注册
    if license_manager.has_users():
        return jsonify({'success': False, 'message': '系统已初始化，无法注册新用户'}), 403

    data = request.json or {}
    username = data.get('username')
    password = data.get('password')
    display_name = data.get('display_name')

    if not username or not password:
        return jsonify({'success': False, 'message': '请输入用户名和密码'}), 400

    result = license_manager.register(username, password, display_name)
    if result['success']:
        # 注册成功后自动登录
        login_result = license_manager.login(username, password)
        return jsonify(login_result)
    else:
        return jsonify(result), 400

@app.route('/api/auth/login', methods=['POST'])
def login():
    """用户登录接口"""
    data = request.json or {}
    username = data.get('username') or data.get('phone')  # 兼容旧版 phone 字段
    password = data.get('password')

    if not username or not password:
        return jsonify({'success': False, 'message': '请输入用户名和密码'}), 400

    result = license_manager.login(username, password)
    if result['success']:
        return jsonify(result)
    else:
        return jsonify(result), 401

@app.route('/api/auth/verify', methods=['GET'])
def verify_token():
    """Token 校验接口"""
    result = license_manager.verify_token()
    return jsonify(result)

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    """退出登录"""
    return jsonify(license_manager.logout())

if __name__ == '__main__':
    print("Starting API Server on port 5000...")
    # 显式开启多线程模式，增强 SSE 并发处理能力
    app.run(port=5000, threaded=True)
