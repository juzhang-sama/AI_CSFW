"use strict";
const electron = require("electron");
const ALLOWED_SEND_CHANNELS = [
  "main-process-message",
  "window-minimize",
  "window-maximize",
  "window-close"
];
const ALLOWED_RECEIVE_CHANNELS = [
  "main-process-message",
  "backend-status",
  "update-available"
];
const ALLOWED_INVOKE_CHANNELS = [
  "get-app-version",
  "get-system-info",
  "open-external-link"
];
electron.contextBridge.exposeInMainWorld("electronAPI", {
  // 发送消息到主进程 (仅白名单 channel)
  send(channel, ...args) {
    if (ALLOWED_SEND_CHANNELS.includes(channel)) {
      electron.ipcRenderer.send(channel, ...args);
    } else {
      console.warn(`[Preload] Blocked send to unauthorized channel: ${channel}`);
    }
  },
  // 监听主进程消息 (仅白名单 channel)
  on(channel, callback) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel)) {
      const subscription = (_event, ...args) => callback(...args);
      electron.ipcRenderer.on(channel, subscription);
      return () => {
        electron.ipcRenderer.removeListener(channel, subscription);
      };
    } else {
      console.warn(`[Preload] Blocked listen on unauthorized channel: ${channel}`);
      return () => {
      };
    }
  },
  // 调用主进程并等待响应 (仅白名单 channel)
  async invoke(channel, ...args) {
    if (ALLOWED_INVOKE_CHANNELS.includes(channel)) {
      return await electron.ipcRenderer.invoke(channel, ...args);
    } else {
      console.warn(`[Preload] Blocked invoke on unauthorized channel: ${channel}`);
      throw new Error(`Unauthorized IPC channel: ${channel}`);
    }
  },
  // 移除监听器
  removeAllListeners(channel) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel)) {
      electron.ipcRenderer.removeAllListeners(channel);
    }
  }
});
electron.contextBridge.exposeInMainWorld("ipcRenderer", {
  on(channel, listener) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel)) {
      return electron.ipcRenderer.on(channel, (_event, ...args) => listener(_event, ...args));
    }
    console.warn(`[Preload] Legacy API: Blocked channel ${channel}`);
    return { removeListener: () => {
    } };
  },
  off(channel, listener) {
    if (ALLOWED_RECEIVE_CHANNELS.includes(channel)) {
      return electron.ipcRenderer.off(channel, listener);
    }
  },
  send(channel, ...args) {
    if (ALLOWED_SEND_CHANNELS.includes(channel)) {
      return electron.ipcRenderer.send(channel, ...args);
    }
    console.warn(`[Preload] Legacy API: Blocked send to ${channel}`);
  },
  invoke(channel, ...args) {
    if (ALLOWED_INVOKE_CHANNELS.includes(channel)) {
      return electron.ipcRenderer.invoke(channel, ...args);
    }
    console.warn(`[Preload] Legacy API: Blocked invoke on ${channel}`);
    return Promise.reject(new Error(`Unauthorized channel: ${channel}`));
  }
});
