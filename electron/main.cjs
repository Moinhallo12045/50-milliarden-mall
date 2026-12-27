const { app, BrowserWindow, Menu, ipcMain, session, shell } = require('electron');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');

const isMac = process.platform === 'darwin';
const isWin = process.platform === 'win32';
const DIST_INDEX_PATH = path.resolve(__dirname, '..', 'dist', 'index.html');
const DIST_INDEX_URL = pathToFileURL(DIST_INDEX_PATH).href;
const ALLOWED_FEEDBACK_HOST = 'mall50b-feedback-webhook.22144.workers.dev';
const ALLOWED_FEEDBACK_PATHS = new Set(['/', '/status', '/reply']);

function getDevUrl() {
  if (app.isPackaged) return '';
  const raw = process.env.VITE_DEV_SERVER_URL || '';
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
    ) {
      return parsed.toString();
    }
  } catch {
    // ungültige Dev-URL ignorieren
  }
  return '';
}

function isAllowedNavigation(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'file:') {
      if (parsed.hostname && parsed.hostname !== 'localhost') return false;
      const targetPath = path.resolve(fileURLToPath(parsed));
      return isWin
        ? targetPath.toLowerCase() === DIST_INDEX_PATH.toLowerCase()
        : targetPath === DIST_INDEX_PATH;
    }
    const devUrl = getDevUrl();
    if (devUrl) {
      return parsed.origin === new URL(devUrl).origin;
    }
    return false;
  } catch {
    return false;
  }
}

function isAllowedExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      parsed.pathname.startsWith('/Moinhallo12045/50-milliarden-mall/')
    );
  } catch {
    return false;
  }
}

function isAllowedWebhookUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (!ALLOWED_FEEDBACK_PATHS.has(parsed.pathname)) {
      return false;
    }
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname === ALLOWED_FEEDBACK_HOST &&
      parsed.port === ''
    ) {
      return true;
    }
    if (
      !app.isPackaged &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isTrustedIpcSender(event) {
  const senderWin = BrowserWindow.fromWebContents(event.sender);
  if (!senderWin || senderWin.isDestroyed()) return null;
  if (!event.senderFrame || event.senderFrame !== senderWin.webContents.mainFrame) {
    return null;
  }
  if (!isAllowedNavigation(event.senderFrame.url || '')) {
    return null;
  }
  return senderWin;
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: '50-Milliarden-Mall',
    backgroundColor: '#14422f',
    autoHideMenuBar: !isMac,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      navigateOnDragDrop: false,
    },
  });

  // Sicherheits-Härtung: Keine Popups oder fremde Navigationen / Redirects zulassen
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedNavigation(targetUrl)) {
      event.preventDefault();
    }
  });
  win.webContents.on('will-redirect', (event, targetUrl) => {
    if (!isAllowedNavigation(targetUrl)) {
      event.preventDefault();
    }
  });

  const devUrl = getDevUrl();
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(DIST_INDEX_PATH);
  }

  return win;
}

function setupMenu() {
  const viewSubmenu = [{ role: 'togglefullscreen', label: 'Vollbild umschalten' }];
  if (!app.isPackaged) {
    viewSubmenu.push(
      { role: 'reload', label: 'Neu laden' },
      { type: 'separator' },
      { role: 'toggleDevTools', label: 'Entwicklertools' },
    );
  }

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about', label: 'Über 50-Milliarden-Mall' },
              { type: 'separator' },
              { role: 'hide', label: 'Ausblenden' },
              { role: 'hideOthers', label: 'Andere ausblenden' },
              { role: 'unhide', label: 'Alle einblenden' },
              { type: 'separator' },
              { role: 'quit', label: 'Beenden' },
            ],
          },
          {
            label: 'Bearbeiten',
            submenu: [
              { role: 'undo', label: 'Widerrufen' },
              { role: 'redo', label: 'Wiederholen' },
              { type: 'separator' },
              { role: 'cut', label: 'Ausschneiden' },
              { role: 'copy', label: 'Kopieren' },
              { role: 'paste', label: 'Einsetzen' },
              { role: 'selectAll', label: 'Alles auswählen' },
            ],
          },
        ]
      : []),
    {
      label: 'Ansicht',
      submenu: viewSubmenu,
    },
    {
      label: 'Fenster',
      submenu: [
        { role: 'minimize', label: 'Minimieren' },
        { role: 'close', label: 'Fenster schließen' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

let lastPointerLockAt = 0;

app.whenReady().then(() => {
  // Nur PointerLock-Berechtigung für vertrauenswürdige Origins erlauben
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(permission === 'pointerLock' && isAllowedNavigation(webContents.getURL()));
  });
  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    return permission === 'pointerLock' && isAllowedNavigation(webContents?.getURL?.() || '');
  });

  // Minimaler whitelisted IPC-Handler für den „Spiel beenden“-Button im Hauptmenü
  ipcMain.on('desktop:quit', (event) => {
    if (!isTrustedIpcSender(event)) return;
    app.quit();
  });

  // Automatisches PointerLock-Capturing in der Desktop-App (statisch, gedrosselt, nur Haupt-Frame & Fokus)
  ipcMain.on('desktop:lockPointer', (event) => {
    const senderWin = isTrustedIpcSender(event);
    if (!senderWin || !senderWin.isFocused() || event.sender.isDevToolsFocused?.()) return;
    const now = Date.now();
    if (now - lastPointerLockAt < 80) return;
    lastPointerLockAt = now;
    event.sender
      .executeJavaScript(
        '(() => { const c = document.getElementById("game-canvas"); if (!c || document.pointerLockElement === c || !c.requestPointerLock) return; try { const p = c.requestPointerLock(); if (p && typeof p.catch === "function") p.catch(() => {}); } catch {} })()',
        true,
      )
      .catch(() => {});
  });

  // Streng gewhitelisteter Handler für externe GitHub-Links (Feedback & Update-Check)
  ipcMain.on('desktop:openExternal', (event, rawUrl) => {
    if (!isTrustedIpcSender(event)) return;
    if (isAllowedExternalUrl(rawUrl)) {
      shell.openExternal(rawUrl).catch(() => {});
    }
  });

  // Sicherer Main-Process-Feedback-Versand (POST /, /status, /reply ohne `Origin: null`!)
  async function performFeedbackPost(event, webhookUrl, payload) {
    if (!isTrustedIpcSender(event)) {
      return { ok: false, error: 'Nicht autorisierte Anfrage.' };
    }
    if (!isAllowedWebhookUrl(webhookUrl)) {
      return { ok: false, error: 'Webhook-Ziel ist nicht zugelassen.' };
    }
    let bodyStr;
    try {
      bodyStr = JSON.stringify(payload);
    } catch {
      return { ok: false, error: 'Ungültige Feedback-Daten.' };
    }
    if (typeof bodyStr !== 'string') {
      return { ok: false, error: 'Ungültige Feedback-Daten.' };
    }
    if (Buffer.byteLength(bodyStr, 'utf8') > 16_384) {
      return { ok: false, error: 'Feedback-Anfrage ist zu groß.' };
    }
    try {
      const res = await fetch(new URL(webhookUrl).toString(), {
        method: 'POST',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: bodyStr,
        signal: AbortSignal.timeout(10_000),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          status: res.status,
          error: data?.error || `Webhook-Antwort fehlgeschlagen (HTTP ${res.status}).`,
        };
      }
      return data;
    } catch (err) {
      return {
        ok: false,
        error:
          err?.name === 'TimeoutError' || err?.name === 'AbortError'
            ? 'Zeitüberschreitung beim Webhook.'
            : 'Webhook aktuell nicht erreichbar.',
      };
    }
  }

  ipcMain.handle('desktop:submitFeedback', (event, webhookUrl, payload) =>
    performFeedbackPost(event, webhookUrl, payload),
  );
  ipcMain.handle('desktop:feedbackRequest', (event, endpointUrl, payload) =>
    performFeedbackPost(event, endpointUrl, payload),
  );

  setupMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (!isMac) {
    app.quit();
  }
});
