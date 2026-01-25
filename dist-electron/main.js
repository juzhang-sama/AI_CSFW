import { app as p, BrowserWindow as u } from "electron";
import { fileURLToPath as _ } from "node:url";
import r from "node:path";
import { spawn as y } from "node:child_process";
import d from "node:fs";
const P = r.dirname(_(import.meta.url));
process.env.APP_ROOT = r.join(P, "..");
const E = process.env.VITE_DEV_SERVER_URL, I = r.join(process.env.APP_ROOT, "dist-electron"), w = r.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = E ? r.join(process.env.APP_ROOT, "public") : w;
let o, t = null;
const f = r.join(p.getPath("userData"), "electron-main.log"), R = d.createWriteStream(f, { flags: "a" });
function e(...l) {
  const n = l.join(" "), a = `[${(/* @__PURE__ */ new Date()).toISOString()}] ${n}
`;
  console.log(n), R.write(a);
}
function i(...l) {
  const n = l.join(" "), a = `[${(/* @__PURE__ */ new Date()).toISOString()}] ERROR: ${n}
`;
  console.error(n), R.write(a);
}
function v() {
  var m, g;
  if (E !== void 0) {
    e("[Electron] Development mode: Python backend should be started manually");
    return;
  }
  const n = process.resourcesPath;
  e("[Electron] ========== Starting Python Backend =========="), e("[Electron] process.resourcesPath:", n), e("[Electron] __dirname:", P), e("[Electron] process.cwd():", process.cwd());
  const c = r.join(n, "python", "dt-ai-backend.exe"), a = r.join(n, "python"), h = r.join(a, "api_server.py");
  if (e("[Electron] Expected exe path:", c), e("[Electron] Expected python path:", a), e("[Electron] Checking if exe exists:", d.existsSync(c)), e("[Electron] Checking if script exists:", d.existsSync(h)), d.existsSync(c))
    e("[Electron] ✅ Found packaged exe!"), e("[Electron] Starting Python backend (packaged exe)..."), e("[Electron] Exe path:", c), e("[Electron] Working directory:", a), t = y(c, [], {
      cwd: a,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1"
      }
    }), e("[Electron] Python process spawned with PID:", t.pid);
  else if (d.existsSync(h))
    e("[Electron] ⚠️ Packaged exe not found, using system Python"), e("[Electron] WARNING: Using system Python (not recommended for production)"), e("[Electron] Python script path:", h), t = y("python", [h], {
      cwd: a,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1"
      }
    }), e("[Electron] Python process spawned with PID:", t.pid);
  else {
    i("[Electron] ❌ ERROR: Neither packaged exe nor Python script found!"), i("[Electron] Expected paths:"), i("[Electron]   - Exe:", c), i("[Electron]   - Script:", h), i("[Electron] Listing resources directory:");
    try {
      const s = d.readdirSync(n);
      i("[Electron] Resources directory contents:", s);
    } catch (s) {
      i("[Electron] Failed to read resources directory:", s);
    }
    return;
  }
  (m = t.stdout) == null || m.on("data", (s) => {
    e(`[Python] ${s.toString()}`);
  }), (g = t.stderr) == null || g.on("data", (s) => {
    i(`[Python Error] ${s.toString()}`);
  }), t.on("error", (s) => {
    i("[Electron] Failed to start Python backend:", s), t = null;
  }), t.on("close", (s) => {
    e(`[Python] Process exited with code ${s}`), t = null;
  });
}
function x() {
  t && (e("[Electron] Stopping Python backend..."), t.kill(), t = null);
}
function S() {
  if (o = new u({
    title: "天才群策科技",
    icon: r.join(process.env.VITE_PUBLIC, "img/logo.png"),
    width: 1200,
    height: 800,
    show: !0,
    // 确保窗口显示
    center: !0,
    // 窗口居中显示
    webPreferences: {
      preload: r.join(P, "preload.mjs")
    }
  }), o.webContents.on("did-finish-load", () => {
    o == null || o.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString()), e("[Electron] Window loaded successfully");
  }), o.webContents.on("did-fail-load", (l, n, c) => {
    i("[Electron] Failed to load:", n, c);
  }), o.on("ready-to-show", () => {
    e("[Electron] Window ready to show"), o == null || o.show();
  }), E)
    o.loadURL(E);
  else {
    const l = r.join(w, "index.html");
    e("[Electron] Loading index.html from:", l), o.loadFile(l);
  }
}
p.on("window-all-closed", () => {
  process.platform !== "darwin" && (x(), p.quit(), o = null);
});
p.on("activate", () => {
  u.getAllWindows().length === 0 && S();
});
p.on("before-quit", () => {
  x();
});
p.whenReady().then(() => {
  e("[Electron] App is ready"), e("[Electron] Resources path:", process.resourcesPath), e("[Electron] App root:", process.env.APP_ROOT), e("[Electron] Log file path:", f), e("[Electron] Creating window immediately (test mode)..."), S(), e("[Electron] Starting Python backend in background..."), v();
});
export {
  I as MAIN_DIST,
  w as RENDERER_DIST,
  E as VITE_DEV_SERVER_URL
};
