import { app, BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { spawn } from "node:child_process";
const __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
let pythonProcess = null;
function startPythonBackend() {
  var _a, _b;
  const isDev = VITE_DEV_SERVER_URL !== void 0;
  if (isDev) {
    console.log("[Electron] Development mode: Python backend should be started manually");
    return;
  }
  const resourcesPath = process.resourcesPath;
  const pythonPath = path.join(resourcesPath, "python");
  const pythonScript = path.join(pythonPath, "api_server.py");
  console.log("[Electron] Starting Python backend...");
  console.log("[Electron] Python script path:", pythonScript);
  pythonProcess = spawn("python", [pythonScript], {
    cwd: pythonPath,
    env: {
      ...process.env,
      PYTHONUNBUFFERED: "1"
    }
  });
  (_a = pythonProcess.stdout) == null ? void 0 : _a.on("data", (data) => {
    console.log(`[Python] ${data.toString()}`);
  });
  (_b = pythonProcess.stderr) == null ? void 0 : _b.on("data", (data) => {
    console.error(`[Python Error] ${data.toString()}`);
  });
  pythonProcess.on("close", (code) => {
    console.log(`[Python] Process exited with code ${code}`);
    pythonProcess = null;
  });
}
function stopPythonBackend() {
  if (pythonProcess) {
    console.log("[Electron] Stopping Python backend...");
    pythonProcess.kill();
    pythonProcess = null;
  }
}
function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname$1, "preload.mjs")
    }
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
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
  startPythonBackend();
  setTimeout(() => {
    createWindow();
  }, 2e3);
});
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
