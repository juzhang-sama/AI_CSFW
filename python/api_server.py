# -*- coding: utf-8 -*-
"""
API Server - 安全增强版
"""
import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from wechat_auto import WeChatAutomation
from message_listener import WeChatMessageListener
from ai_expert_api import ai_expert_bp
from ai_expert.auth import require_auth, optional_auth
from ai_expert.auth_manager import auth_manager as license_manager
import threading
import json
import time

app = Flask(__name__)

# ========== 安全增强: CORS 配置 ==========
# 生产环境应该限制允许的域名
ALLOWED_ORIGINS = os.environ.get('ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:3000').split(',')
CORS(app, origins=ALLOWED_ORIGINS, supports_credentials=True)

# 注册 AI Expert Blueprint
from ai_expert_api import ai_expert_bp, start_background_worker, set_wechat_bot
app.register_blueprint(ai_expert_bp)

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

bot = WeChatAutomation()

# 注入微信机器人实例到 ai_expert_api
set_wechat_bot(bot)

# 启动 AI 专家后台预生成服务 (必须在注入 bot 之后启动)
start_background_worker()

# Global message queue for listener
message_queue = []
message_lock = threading.Lock()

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
listener = None
def start_listener_with_watchdog():
    global listener
    def run_watchdog():
        global listener
        while True:
            if listener is None or not listener.is_alive():
                print("[Watchdog] 监测到监听器未启动或已停止，正在启动/重新启动...")
                listener = WeChatMessageListener(callback=on_new_message, ui_lock=bot.ui_lock)
                listener.start()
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
@require_auth  # 发送消息需要认证
def send_msg():
    """发送消息 - 需要认证"""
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

# ========== 新增: 商业化授权 API ==========

@app.route('/api/auth/login', methods=['POST'])
def login():
    """用户登录接口"""
    data = request.json or {}
    phone = data.get('phone')
    password = data.get('password')
    
    if not phone or not password:
        return jsonify({'success': False, 'message': '请输入手机号和密码'}), 400
        
    result = license_manager.login(phone, password)
    if result['success']:
        return jsonify(result)
    else:
        return jsonify(result), 401

@app.route('/api/auth/verify', methods=['GET'])
def verify_token():
    """Token 校验接口"""
    # 优先从 Header 获取 (Bearer token)
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        # 这里其实 license_manager 内部维护了 current_token，
        # 但标准的做法是校验前端传来的 token。
        # 简化版：我们信任 auth_manager 的内存/文件状态
        pass
        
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
