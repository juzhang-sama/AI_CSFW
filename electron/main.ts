import { app, BrowserWindow } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { spawn, ChildProcess } from 'node:child_process'
import fs from 'node:fs'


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

// 创建日志文件（按需写入，避免长期持有文件锁）
const logFilePath = path.join(app.getPath('userData'), 'electron-main.log')

function appendLog(logMessage: string) {
  try {
    fs.appendFileSync(logFilePath, logMessage, 'utf-8')
  } catch {
    // 写入失败时静默忽略，避免影响主流程
  }
}

function log(...args: any[]) {
  const message = args.join(' ')
  const timestamp = new Date().toISOString()
  console.log(message)
  appendLog(`[${timestamp}] ${message}\n`)
}

function logError(...args: any[]) {
  const message = args.join(' ')
  const timestamp = new Date().toISOString()
  console.error(message)
  appendLog(`[${timestamp}] ERROR: ${message}\n`)
}

// 启动 Python 后端服务
function startPythonBackend() {
  // 判断是开发模式还是生产模式
  const isDev = VITE_DEV_SERVER_URL !== undefined

  if (isDev) {
    log('[Electron] Development mode: Python backend should be started manually')
    return
  }

  // ========== P0 修复: 生产模式使用打包后的可执行文件 ==========
  const resourcesPath = process.resourcesPath

  // 添加详细日志
  log('[Electron] ========== Starting Python Backend ==========')
  log('[Electron] process.resourcesPath:', resourcesPath)
  log('[Electron] __dirname:', __dirname)
  log('[Electron] process.cwd():', process.cwd())

  // 优先查找 PyInstaller 打包的可执行文件
  const exePath = path.join(resourcesPath, 'python', 'dt-ai-backend.exe')
  const pythonPath = path.join(resourcesPath, 'python')
  const pythonScript = path.join(pythonPath, 'api_server.py')

  log('[Electron] Expected exe path:', exePath)
  log('[Electron] Expected python path:', pythonPath)

  // 检查是否存在打包后的可执行文件
  log('[Electron] Checking if exe exists:', fs.existsSync(exePath))
  log('[Electron] Checking if script exists:', fs.existsSync(pythonScript))

  if (fs.existsSync(exePath)) {
    // 方案A: 使用 PyInstaller 打包的 exe
    log('[Electron] ✅ Found packaged exe!')
    log('[Electron] Starting Python backend (packaged exe)...')
    log('[Electron] Exe path:', exePath)
    log('[Electron] Working directory:', pythonPath)

    pythonProcess = spawn(exePath, [], {
      cwd: pythonPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: '1',
        PYTHONUTF8: '1',        // 强制 Python 全局使用 UTF-8，解决中文 Windows 编码问题
      }
    })

    log('[Electron] Python process spawned with PID:', pythonProcess.pid)
  } else if (fs.existsSync(pythonScript)) {
    // 方案B: 回退到系统 Python (开发/测试用)
    log('[Electron] ⚠️ Packaged exe not found, using system Python')
    log('[Electron] WARNING: Using system Python (not recommended for production)')
    log('[Electron] Python script path:', pythonScript)

    pythonProcess = spawn('python', [pythonScript], {
      cwd: pythonPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: '1',
        PYTHONUTF8: '1',        // 强制 Python 全局使用 UTF-8，解决中文 Windows 编码问题
      }
    })

    log('[Electron] Python process spawned with PID:', pythonProcess.pid)
  } else {
    logError('[Electron] ❌ ERROR: Neither packaged exe nor Python script found!')
    logError('[Electron] Expected paths:')
    logError('[Electron]   - Exe:', exePath)
    logError('[Electron]   - Script:', pythonScript)
    logError('[Electron] Listing resources directory:')
    try {
      const resourcesContents = fs.readdirSync(resourcesPath)
      logError('[Electron] Resources directory contents:', resourcesContents)
    } catch (err) {
      logError('[Electron] Failed to read resources directory:', err)
    }
    return
  }

  pythonProcess.stdout?.on('data', (data) => {
    log(`[Python] ${data.toString()}`)
  })

  pythonProcess.stderr?.on('data', (data) => {
    logError(`[Python Error] ${data.toString()}`)
  })

  // 添加错误捕获防止崩溃
  pythonProcess.on('error', (err) => {
    logError('[Electron] Failed to start Python backend:', err)
    pythonProcess = null
  })

  pythonProcess.on('close', (code) => {
    log(`[Python] Process exited with code ${code}`)
    pythonProcess = null
  })
}

// 停止 Python 后端服务
function stopPythonBackend() {
  if (pythonProcess) {
    log('[Electron] Stopping Python backend...')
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
    show: true,  // 确保窗口显示
    center: true,  // 窗口居中显示
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
    log('[Electron] Window loaded successfully')
  })

  // 添加错误处理
  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    logError('[Electron] Failed to load:', errorCode, errorDescription)
  })

  win.on('ready-to-show', () => {
    log('[Electron] Window ready to show')
    win?.show()
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    const indexPath = path.join(RENDERER_DIST, 'index.html')
    log('[Electron] Loading index.html from:', indexPath)
    win.loadFile(indexPath)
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
  log('[Electron] App is ready')
  log('[Electron] Resources path:', process.resourcesPath)
  log('[Electron] App root:', process.env.APP_ROOT)
  log('[Electron] Log file path:', logFilePath)

  // 🔧 测试修改：立即创建窗口，不等待后端
  log('[Electron] Creating window immediately (test mode)...')
  createWindow()

  // 后台启动 Python 后端
  log('[Electron] Starting Python backend in background...')
  startPythonBackend()
})
