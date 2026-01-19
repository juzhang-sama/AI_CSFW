import { app, BrowserWindow } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { spawn, ChildProcess } from 'node:child_process'


const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null
let pythonProcess: ChildProcess | null = null

// 启动 Python 后端服务
function startPythonBackend() {
  // 判断是开发模式还是生产模式
  const isDev = VITE_DEV_SERVER_URL !== undefined

  if (isDev) {
    console.log('[Electron] Development mode: Python backend should be started manually')
    return
  }

  // ========== P0 修复: 生产模式使用打包后的可执行文件 ==========
  const resourcesPath = process.resourcesPath

  // 优先查找 PyInstaller 打包的可执行文件
  const exePath = path.join(resourcesPath, 'python', 'dt-ai-backend.exe')
  const pythonPath = path.join(resourcesPath, 'python')
  const pythonScript = path.join(pythonPath, 'api_server.py')

  // 检查是否存在打包后的可执行文件
  const fs = require('fs')

  if (fs.existsSync(exePath)) {
    // 方案A: 使用 PyInstaller 打包的 exe
    console.log('[Electron] Starting Python backend (packaged exe)...')
    console.log('[Electron] Exe path:', exePath)

    pythonProcess = spawn(exePath, [], {
      cwd: pythonPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: '1'
      }
    })
  } else if (fs.existsSync(pythonScript)) {
    // 方案B: 回退到系统 Python (开发/测试用)
    console.log('[Electron] WARNING: Using system Python (not recommended for production)')
    console.log('[Electron] Python script path:', pythonScript)

    pythonProcess = spawn('python', [pythonScript], {
      cwd: pythonPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: '1'
      }
    })
  } else {
    console.error('[Electron] ERROR: Neither packaged exe nor Python script found!')
    console.error('[Electron] Expected paths:')
    console.error('[Electron]   - Exe:', exePath)
    console.error('[Electron]   - Script:', pythonScript)
    return
  }

  pythonProcess.stdout?.on('data', (data) => {
    console.log(`[Python] ${data.toString()}`)
  })

  pythonProcess.stderr?.on('data', (data) => {
    console.error(`[Python Error] ${data.toString()}`)
  })

  pythonProcess.on('close', (code) => {
    console.log(`[Python] Process exited with code ${code}`)
    pythonProcess = null
  })
}

// 停止 Python 后端服务
function stopPythonBackend() {
  if (pythonProcess) {
    console.log('[Electron] Stopping Python backend...')
    pythonProcess.kill()
    pythonProcess = null
  }
}

function createWindow() {
  win = new BrowserWindow({
    title: '天才群策科技',
    icon: path.join(process.env.VITE_PUBLIC, 'img/logo.png'),
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    stopPythonBackend()
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

// 应用退出前清理
app.on('before-quit', () => {
  stopPythonBackend()
})

app.whenReady().then(() => {
  // 先启动 Python 后端
  startPythonBackend()

  // 等待 2 秒让后端启动
  setTimeout(() => {
    createWindow()
  }, 2000)
})
