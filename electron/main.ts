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

  // 生产模式：自动启动 Python 后端
  const resourcesPath = process.resourcesPath
  const pythonPath = path.join(resourcesPath, 'python')
  const pythonScript = path.join(pythonPath, 'api_server.py')

  console.log('[Electron] Starting Python backend...')
  console.log('[Electron] Python script path:', pythonScript)

  // 启动 Python 进程
  pythonProcess = spawn('python', [pythonScript], {
    cwd: pythonPath,
    env: {
      ...process.env,
      PYTHONUNBUFFERED: '1'
    }
  })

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
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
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
