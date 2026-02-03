import { app, BrowserWindow, ipcMain } from "electron";
import { join } from "path";
import { autoUpdater } from "electron-updater";
import { exec } from "child_process";
import db from "./database/db.js";
import { launchAccount } from "./automation/browser.js";
import fs from "fs";

// Configure autoUpdater
autoUpdater.autoDownload = true;
autoUpdater.allowPrerelease = false;

let mainWindow;

async function installBrowsers() {
  return new Promise((resolve) => {
    mainWindow.webContents.send(
      "browser:installing",
      "Đang tải trình duyệt hệ thống (khoảng 150MB)...",
    );
    exec("npx playwright install chromium", (error) => {
      if (error) {
        console.error("Lỗi tải trình duyệt:", error);
        mainWindow.webContents.send(
          "browser:error",
          "Không thể tải trình duyệt. Hãy kiểm tra kết nối mạng.",
        );
        resolve(false);
      } else {
        mainWindow.webContents.send("browser:ready");
        resolve(true);
      }
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    show: false,
    autoHideMenuBar: true,
    icon: join(__dirname, "../../icon.ico"),
    webPreferences: {
      preload: join(app.getAppPath(), "out/preload/index.js"),
      sandbox: false,
    },
  });

  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
  });

  if (process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(app.getAppPath(), "out/renderer/index.html"));
  }
}

app.whenReady().then(() => {
  // Accounts
  ipcMain.handle("accounts:get", () => {
    return db.all("SELECT * FROM accounts ORDER BY created_at DESC");
  });

  ipcMain.handle("accounts:add-bulk", (event, accounts) => {
    const insert = db.prepare(
      "INSERT OR IGNORE INTO accounts (email, password, recovery_email, note) VALUES (?, ?, ?, ?)",
    );
    const transaction = db.getDb().transaction((accs) => {
      for (const acc of accs) {
        insert.run(
          acc.email,
          acc.password,
          acc.recoveryEmail || "",
          acc.note || "",
        );
      }
    });
    transaction(accounts);
    return { success: true };
  });

  ipcMain.handle("accounts:delete", (event, id) => {
    db.run("DELETE FROM accounts WHERE id = ?", id);
    return { success: true };
  });

  // Proxies
  ipcMain.handle("proxies:get", () => {
    return db.all("SELECT * FROM proxies ORDER BY created_at DESC");
  });

  ipcMain.handle("proxies:add-bulk", (event, proxies) => {
    const insert = db.prepare(
      "INSERT INTO proxies (host, port, username, password, type) VALUES (?, ?, ?, ?, ?)",
    );
    const transaction = db.getDb().transaction((pxs) => {
      for (const px of pxs) {
        insert.run(
          px.host,
          px.port,
          px.username || "",
          px.password || "",
          px.type || "http",
        );
      }
    });
    transaction(proxies);
    return { success: true };
  });

  ipcMain.handle("proxies:delete", (event, id) => {
    db.run("DELETE FROM proxies WHERE id = ?", id);
    return { success: true };
  });

  ipcMain.handle("accounts:update-proxy", (event, { accountId, proxyId }) => {
    db.run(
      "UPDATE accounts SET proxy_id = ? WHERE id = ?",
      proxyId || null,
      accountId,
    );
    return { success: true };
  });

  // --- AUTOMATION IPC ---
  ipcMain.handle("accounts:launch", async (event, accountId) => {
    const account = db.get("SELECT * FROM accounts WHERE id = ?", accountId);
    const proxy = account.proxy_id
      ? db.get("SELECT * FROM proxies WHERE id = ?", account.proxy_id)
      : null;
    await launchAccount(account, proxy);
    return { success: true };
  });

  ipcMain.handle("browser:check", async () => {
    // Check if chromium exists in playwright cache
    const playwrightPath = join(app.getPath("userData"), "..", "ms-playwright");
    if (!fs.existsSync(playwrightPath)) {
      return installBrowsers();
    }
    return true;
  });

  // --- AUTO UPDATER EVENTS ---
  autoUpdater.on("checking-for-update", () => {
    console.log("Checking for update...");
  });
  autoUpdater.on("update-available", (info) => {
    console.log("Update available.");
    mainWindow.webContents.send("update:available", info);
  });
  autoUpdater.on("update-not-available", (info) => {
    console.log("Update not available.");
  });
  autoUpdater.on("error", (err) => {
    console.error("Error in auto-updater:", err);
  });
  autoUpdater.on("download-progress", (progressObj) => {
    mainWindow.webContents.send("update:progress", progressObj);
  });
  autoUpdater.on("update-downloaded", (info) => {
    console.log("Update downloaded");
    mainWindow.webContents.send("update:downloaded");
    // Auto install after 5 seconds or when user clicks
    autoUpdater.quitAndInstall();
  });

  createWindow();

  // Check for updates after window is ready
  if (app.isPackaged) {
    autoUpdater.checkForUpdatesAndNotify();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
