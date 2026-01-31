# 批量添加好友功能 - 开发文档

## 功能概述

微信自动化系统的批量添加好友功能，支持通过 Excel 文件或手动输入微信号，自动执行添加好友操作。

---

## 技术架构

### 文件结构

| 文件 | 职责 | 行数 |
|------|------|------|
| `python/friend_task_manager.py` | 任务管理核心类 | ~430 |
| `python/friend_api.py` | Flask REST API | ~250 |
| `src/pages/FriendAddPage.tsx` | React 前端页面 | ~550 |
| `python/ai_expert/database.py` | 数据库表定义 | 新增表 |

### 数据库表

```sql
CREATE TABLE friend_add_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id TEXT NOT NULL,           -- 批次ID
    wechat_id TEXT NOT NULL,          -- 微信号
    remark_prefix TEXT DEFAULT '客户', -- 备注前缀
    status TEXT DEFAULT 'pending',    -- pending/processing/completed/cancelled
    result TEXT,                      -- success/failed/not_found/already_friend
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## API 接口

| 端点 | 方法 | 功能 |
|------|------|------|
| `/api/friend/upload` | POST | 上传 Excel 文件创建任务 |
| `/api/friend/manual` | POST | 手动输入微信号创建任务 |
| `/api/friend/start` | POST | 开始执行批量任务 |
| `/api/friend/pause` | POST | 暂停任务 |
| `/api/friend/resume` | POST | 恢复任务 |
| `/api/friend/cancel` | POST | 取消任务 |
| `/api/friend/progress` | GET | 获取当前任务进度 |
| `/api/friend/history` | GET | 获取历史任务记录 |

### 进度接口返回格式

```json
{
  "batch_id": "abc12345",
  "total": 10,
  "completed": 3,
  "processing": 1,
  "pending": 6,
  "current_index": 4,
  "current_wechat_id": "wxid_xxx",
  "success": 2,
  "failed": 1,
  "already_friend": 0,
  "cancelled": 0,
  "is_running": true,
  "is_paused": false,
  "progress_percent": 30.0,
  "estimated_seconds": 420
}
```

---

## 核心类: FriendTaskManager

### 关键方法

```python
class FriendTaskManager:
    # 状态常量
    STATUS_PENDING = "pending"
    STATUS_PROCESSING = "processing"
    STATUS_COMPLETED = "completed"
    STATUS_CANCELLED = "cancelled"
    
    # 结果常量
    RESULT_SUCCESS = "success"
    RESULT_FAILED = "failed"
    RESULT_NOT_FOUND = "not_found"
    RESULT_ALREADY_FRIEND = "already_friend"
    
    def create_batch_task(self, excel_path, remark_prefix) -> str
    def create_manual_task(self, wechat_ids, remark_prefix) -> str
    def start(self, batch_id, interval_min, interval_max)
    def pause(self)
    def resume(self)
    def cancel(self)
    def get_progress(self) -> dict
```

### Excel 表头过滤

```python
# 过滤掉可能的表头残留
HEADER_KEYWORDS = ['微信号', 'wechat', 'wechatid', 'wxid', 'id', '账号']
filtered_ids = [wid for wid in wechat_ids 
                if wid.strip().lower() not in HEADER_KEYWORDS]
```

---

## 前端组件: FriendAddPage

### 状态管理

```typescript
interface Progress {
  batch_id: string;
  total: number;
  completed: number;
  processing: number;
  pending: number;
  current_index: number;
  current_wechat_id: string | null;
  success: number;
  failed: number;
  already_friend: number;
  cancelled: number;
  is_running: boolean;
  is_paused: boolean;
  progress_percent: number;
  estimated_seconds: number;
}
```

### 进度轮询

```typescript
useEffect(() if (!batchId) return;
  const interval = setInterval(fetchProgress, 2000);
  return () => clearInterval(interval);
}, [batchId]);
```

### 控制按钮逻辑

| 条件 | 显示按钮 |
|------|----------|
| `!progress.is_running` | 开始执行（绿色） |
| `is_running && is_paused` | 继续（蓝色） |
| `is_running && !is_paused` | 暂停（琥珀色） |
| `is_running` | 取消（红色） |

### 进度条颜色

```typescript
className={`h-4 rounded-full transition-all duration-500 ${
  progress.is_paused ? 'bg-amber-500' :
  progress.completed === progress.total ? 'bg-green-500' : 'bg-blue-600'
}`}
```

---

## 功能特性

### 1. 输入方式
- **手动输入**: 文本框直接输入，支持换行、逗号、空格分隔
- **Excel 上传**: 第一列为微信号，自动跳过表头

### 2. 间隔时间
- 用户可自定义最小/最大间隔（默认 50-300 秒）
- ≥3 个任务时，每次间隔随机且不重复

### 3. 消息优先级
- 批量任务自动让位于消息队列
- 有待处理消息时暂停添加好友

### 4. 通知机制
- 实时通知：每完成一个任务发送到文件传输助手
- 汇总通知：批次完成后发送统计结果

### 5. 进度可视化
- 动态进度条（颜色随状态变化）
- 当前任务信息（第 N 个，当前微信号）
- 预计剩余时间
- 统计卡片（成功/失败/已是好友/待处理）

---

## 已解决的 Bug

| Bug | 原因 | 解决方案 |
|-----|------|----------|
| Excel 表头被当作微信号 | 未过滤第一行 | 添加常见表头关键词过滤 |
| 暂停/取消按钮不显示 | 条件判断问题 | 重构按钮显示逻辑 |
| 最后一个任务未执行 | 循环提前退出 | 优化循环终止条件 |
| 汇总通知未发送 | 异常中断 | 添加 try-catch 保护 |
| 进度信息不完整 | 后端字段缺失 | 新增 current_index、estimated_seconds 等字段 |

---

## 依赖关系

```
FriendAddPage.tsx (前端)
    ↓ HTTP API
friend_api.py (Flask Blueprint)
    ↓ 调用
FriendTaskManager (任务管理)
    ↓ 调用
WeChatAutomation.add_friend() (微信自动化)
    ↓ 使用
uiautomation (Windows UI 自动化库)
```

---

## 启动命令

```powershell
# 后端
cd C:\Users\wzj\Desktop\liandao\python
python api_server.py

# 前端
cd C:\Users\wzj\Desktop\liandao
npm run dev
```

---

## 用户操作流程

1. 点击侧边栏「批量加好友」
2. 选择输入方式（手动输入 / 上传文件）
3. 输入微信号或上传 Excel
4. 设置备注前缀（默认"客户"）
5. 设置间隔时间范围
6. 点击「创建任务」
7. 点击「开始执行」
8. 实时查看进度，可随时暂停/继续/取消
9. 完成后查看历史记录

