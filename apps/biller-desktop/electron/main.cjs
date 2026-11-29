const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1080,
    minHeight: 700,
    title: 'RestoMe — Biller & Front Desk Desktop',
    backgroundColor: '#F8FAFC',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.ELECTRON_DEV_URL || 'http://localhost:5171';
  const distFile = path.join(__dirname, '..', 'dist', 'index.html');

  if (!app.isPackaged) {
    mainWindow.loadURL(devUrl).catch(() => mainWindow.loadFile(distFile));
  } else {
    mainWindow.loadFile(distFile);
  }
}

ipcMain.handle('restome:print-silent', async () => {
  if (!mainWindow) return false;
  return new Promise((resolve) => {
    mainWindow.webContents.print({ silent: false, printBackground: true }, (success) => {
      resolve(success);
    });
  });
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
