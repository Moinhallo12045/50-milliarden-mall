const { app, BrowserWindow, Menu, ipcMain, session, shell } = require('electron');
const path = require('node:path');

const isMac = process.platform === 'darwin';
const DEV_URL = process.env.VITE_DEV_SERVER_URL || '';

function isAllowedNavigation(url) {
  if (url.startsWith('file://')) return true;
  if (DEV_URL && url.startsWith(DEV_URL)) return true;
  return false;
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

  // Sicherheits-Härtung: Keine Popups oder fremde Navigationen zulassen
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedNavigation(targetUrl)) {
      event.preventDefault();
    }
  });

  if (DEV_URL) {
    win.loadURL(DEV_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  return win;
}

function setupMenu() {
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
        ]
      : []),
    {
      label: 'Ansicht',
      submenu: [
        { role: 'togglefullscreen', label: 'Vollbild umschalten' },
        { role: 'reload', label: 'Neu laden' },
        { type: 'separator' },
        { role: 'toggleDevTools', label: 'Entwicklertools' },
      ],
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

app.whenReady().then(() => {
  // Nur PointerLock-Berechtigung erlauben, alle anderen (Kamera/Mikro/Geo/Push) blocken
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'pointerLock');
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return permission === 'pointerLock';
  });

  // Minimaler whitelisted IPC-Handler für den „Spiel beenden“-Button im Hauptmenü
  ipcMain.on('desktop:quit', () => {
    app.quit();
  });

  // Automatisches PointerLock-Capturing in der Desktop-App (statisch, kein Renderer-Code, nur bei fokussiertem Fenster)
  ipcMain.on('desktop:lockPointer', (event) => {
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    if (!senderWin || senderWin.isDestroyed() || !senderWin.isFocused()) return;
    event.sender
      .executeJavaScript(
        '(() => { const c = document.getElementById("game-canvas"); if (c && document.pointerLockElement !== c && c.requestPointerLock) { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } })()',
        true,
      )
      .catch(() => {});
  });

  // Streng gewhitelisteter Handler für externe GitHub-Issue-Links aus dem Feedback-Modal
  ipcMain.on('desktop:openExternal', (_event, rawUrl) => {
    if (isAllowedExternalUrl(rawUrl)) {
      shell.openExternal(rawUrl);
    }
  });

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
