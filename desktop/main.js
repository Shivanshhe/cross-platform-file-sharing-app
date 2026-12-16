// Orbit Share desktop app (Windows + Mac): runs the offline hub and shows the app.
const { app, BrowserWindow, shell, dialog, session, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

// In dev the hub/web live in ../server and ../web; in the packaged app they're copied in (see scripts/sync).
const hubPath = fs.existsSync(path.join(__dirname, 'hub', 'hub.js')) ? path.join(__dirname, 'hub', 'hub.js') : path.join(__dirname, '..', 'server', 'hub.js');
const webDir = fs.existsSync(path.join(__dirname, 'web', 'index.html')) ? path.join(__dirname, 'web') : path.join(__dirname, '..', 'web');
const { startHub } = require(hubPath);

if (!app.requestSingleInstanceLock()) app.quit();
let win;

async function listen() {
  for (const port of [8765, 8766, 8767, 8768, 0]) {
    try { return await startHub({ port, webDir }); } catch (e) { if (e.code !== 'EADDRINUSE') throw e; }
  }
}

async function create() {
  const { port } = await listen();
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);

  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 420, minHeight: 600,
    backgroundColor: '#0b0920', title: 'Orbit Share', show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true },
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL(`http://localhost:${port}/`);

  // Received files go straight to Downloads/Orbit Share and are revealed.
  session.defaultSession.on('will-download', (_e, item) => {
    const dir = path.join(app.getPath('downloads'), 'Orbit Share');
    fs.mkdirSync(dir, { recursive: true });
    let target = path.join(dir, item.getFilename()), n = 1;
    const { name, ext } = path.parse(target);
    while (fs.existsSync(target)) target = path.join(dir, `${name} (${n++})${ext}`);
    item.setSavePath(target);
    item.once('done', (_e, state) => { if (state === 'completed') shell.showItemInFolder(target); });
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(create).catch(e => { dialog.showErrorBox('Orbit Share', String(e)); app.quit(); });
app.on('window-all-closed', () => app.quit());
