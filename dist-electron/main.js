import { app, BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { spawn } from "node:child_process";
import fs from "node:fs";
const __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
let pythonProcess = null;
const logFilePath = path.join(app.getPath("userData"), "electron-main.log");
function appendLog(logMessage) {
  try {
    fs.appendFileSync(logFilePath, logMessage, "utf-8");
  } catch {
  }
}
function log(...args) {
  const message = args.join(" ");
  const timestamp = (/* @__PURE__ */ new Date()).toISOString();
  console.log(message);
  appendLog(`[${timestamp}] ${message}
`);
}
function logError(...args) {
  const message = args.join(" ");
  const timestamp = (/* @__PURE__ */ new Date()).toISOString();
  console.error(message);
  appendLog(`[${timestamp}] ERROR: ${message}
`);
}
function startPythonBackend() {
  var _a, _b;
  const isDev = VITE_DEV_SERVER_URL !== void 0;
  if (isDev) {
    log("[Electron] Development mode: Python backend should be started manually");
    return;
  }
  const resourcesPath = process.resourcesPath;
  log("[Electron] ========== Starting Python Backend ==========");
  log("[Electron] process.resourcesPath:", resourcesPath);
  log("[Electron] __dirname:", __dirname$1);
  log("[Electron] process.cwd():", process.cwd());
  const exePath = path.join(resourcesPath, "python", "dt-ai-backend.exe");
  const pythonPath = path.join(resourcesPath, "python");
  const pythonScript = path.join(pythonPath, "api_server.py");
  log("[Electron] Expected exe path:", exePath);
  log("[Electron] Expected python path:", pythonPath);
  log("[Electron] Checking if exe exists:", fs.existsSync(exePath));
  log("[Electron] Checking if script exists:", fs.existsSync(pythonScript));
  if (fs.existsSync(exePath)) {
    log("[Electron] ✅ Found packaged exe!");
    log("[Electron] Starting Python backend (packaged exe)...");
    log("[Electron] Exe path:", exePath);
    log("[Electron] Working directory:", pythonPath);
    pythonProcess = spawn(exePath, [], {
      cwd: pythonPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        PYTHONUTF8: "1"
        // 强制 Python 全局使用 UTF-8，解决中文 Windows 编码问题
      }
    });
    log("[Electron] Python process spawned with PID:", pythonProcess.pid);
  } else if (fs.existsSync(pythonScript)) {
    log("[Electron] ⚠️ Packaged exe not found, using system Python");
    log("[Electron] WARNING: Using system Python (not recommended for production)");
    log("[Electron] Python script path:", pythonScript);
    pythonProcess = spawn("python", [pythonScript], {
      cwd: pythonPath,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        PYTHONUTF8: "1"
        // 强制 Python 全局使用 UTF-8，解决中文 Windows 编码问题
      }
    });
    log("[Electron] Python process spawned with PID:", pythonProcess.pid);
  } else {
    logError("[Electron] ❌ ERROR: Neither packaged exe nor Python script found!");
    logError("[Electron] Expected paths:");
    logError("[Electron]   - Exe:", exePath);
    logError("[Electron]   - Script:", pythonScript);
    logError("[Electron] Listing resources directory:");
    try {
      const resourcesContents = fs.readdirSync(resourcesPath);
      logError("[Electron] Resources directory contents:", resourcesContents);
    } catch (err) {
      logError("[Electron] Failed to read resources directory:", err);
    }
    return;
  }
  (_a = pythonProcess.stdout) == null ? void 0 : _a.on("data", (data) => {
    log(`[Python] ${data.toString()}`);
  });
  (_b = pythonProcess.stderr) == null ? void 0 : _b.on("data", (data) => {
    logError(`[Python Error] ${data.toString()}`);
  });
  pythonProcess.on("error", (err) => {
    logError("[Electron] Failed to start Python backend:", err);
    pythonProcess = null;
  });
  pythonProcess.on("close", (code) => {
    log(`[Python] Process exited with code ${code}`);
    pythonProcess = null;
  });
}
function stopPythonBackend() {
  if (pythonProcess) {
    log("[Electron] Stopping Python backend...");
    pythonProcess.kill();
    pythonProcess = null;
  }
}
function createWindow() {
  win = new BrowserWindow({
    title: "天才群策科技",
    icon: path.join(process.env.VITE_PUBLIC, "img/logo.png"),
    width: 1200,
    height: 800,
    show: true,
    // 确保窗口显示
    center: true,
    // 窗口居中显示
    webPreferences: {
      preload: path.join(__dirname$1, "preload.mjs")
    }
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
    log("[Electron] Window loaded successfully");
  });
  win.webContents.on("did-fail-load", (_event, errorCode, errorDescription) => {
    logError("[Electron] Failed to load:", errorCode, errorDescription);
  });
  win.on("ready-to-show", () => {
    log("[Electron] Window ready to show");
    win == null ? void 0 : win.show();
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    const indexPath = path.join(RENDERER_DIST, "index.html");
    log("[Electron] Loading index.html from:", indexPath);
    win.loadFile(indexPath);
  }
}
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    stopPythonBackend();
    app.quit();
    win = null;
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.on("before-quit", () => {
  stopPythonBackend();
});
app.whenReady().then(() => {
  log("[Electron] App is ready");
  log("[Electron] Resources path:", process.resourcesPath);
  log("[Electron] App root:", process.env.APP_ROOT);
  log("[Electron] Log file path:", logFilePath);
  log("[Electron] Creating window immediately (test mode)...");
  createWindow();
  log("[Electron] Starting Python backend in background...");
  startPythonBackend();
});
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
