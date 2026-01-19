import { ipcRenderer, contextBridge } from 'electron'

// ========== P1 修复: 只暴露白名单 API，不暴露完整 ipcRenderer ==========
// 安全原则: 只暴露业务需要的特定 channel，防止 XSS 升级为 RCE

// 允许的 IPC channel 白名单
const ALLOWED_SEND_CHANNELS = [
  'main-process-message',
  'window-minimize',
  'window-maximize',
  'window-close',
] as const

const ALLOWED_RECEIVE_CHANNELS = [
  'main-process-message',
  'backend-status',
  'update-available',
] as const

const ALLOWED_INVOKE_CHANNELS = [
  'get-app-version',
  'get-system-info',
  'open-external-link',
] as const

type SendChannel = typeof ALLOWED_SEND_CHANNELS[number]
type ReceiveChannel = typeof ALLOWED_RECEIVE_CHANNELS[number]
type InvokeChannel = typeof ALLOWED_INVOKE_CHANNELS[number]

// --------- Expose safe API to the Renderer process ---------
contextBridge.exposeInMainWorld('electronAPI', {
  // 发送消息到主进程 (仅白名单 channel)
  send(channel: SendChannel, ...args: unknown[]) {
    if (ALLOWED_SEND_CHANNELS.includes(channel)) {
      ipcRenderer.send(channel, ...args)
    } else {
      console.warn(`[Preload] Blocked send to unauthorized channel: ${channel}`)
    }
  },

  // 监听主进程消息 (仅白名单 channel)
  on(channel: ReceiveChannel, callback: (...args: unknown[]) => void) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel)) {
      const subscription = (_event: Electron.IpcRendererEvent, ...args: unknown[]) => callback(...args)
      ipcRenderer.on(channel, subscription)
      // 返回取消订阅函数
      return () => {
        ipcRenderer.removeListener(channel, subscription)
      }
    } else {
      console.warn(`[Preload] Blocked listen on unauthorized channel: ${channel}`)
      return () => {}
    }
  },

  // 调用主进程并等待响应 (仅白名单 channel)
  async invoke(channel: InvokeChannel, ...args: unknown[]) {
    if (ALLOWED_INVOKE_CHANNELS.includes(channel)) {
      return await ipcRenderer.invoke(channel, ...args)
    } else {
      console.warn(`[Preload] Blocked invoke on unauthorized channel: ${channel}`)
      throw new Error(`Unauthorized IPC channel: ${channel}`)
    }
  },

  // 移除监听器
  removeAllListeners(channel: ReceiveChannel) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel)) {
      ipcRenderer.removeAllListeners(channel)
    }
  }
})

// 兼容旧代码: 保留 ipcRenderer 但限制功能
// TODO: 迁移完成后移除此兼容层
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(channel: string, listener: (...args: unknown[]) => void) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel as ReceiveChannel)) {
      return ipcRenderer.on(channel, (_event, ...args) => listener(_event, ...args))
    }
    console.warn(`[Preload] Legacy API: Blocked channel ${channel}`)
    return { removeListener: () => {} }
  },
  off(channel: string, listener: (...args: unknown[]) => void) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel as ReceiveChannel)) {
      return ipcRenderer.off(channel, listener)
    }
  },
  send(channel: string, ...args: unknown[]) {
    if (ALLOWED_SEND_CHANNELS.includes(channel as SendChannel)) {
      return ipcRenderer.send(channel, ...args)
    }
    console.warn(`[Preload] Legacy API: Blocked send to ${channel}`)
  },
  invoke(channel: string, ...args: unknown[]) {
    if (ALLOWED_INVOKE_CHANNELS.includes(channel as InvokeChannel)) {
      return ipcRenderer.invoke(channel, ...args)
    }
    console.warn(`[Preload] Legacy API: Blocked invoke on ${channel}`)
    return Promise.reject(new Error(`Unauthorized channel: ${channel}`))
  },
})
