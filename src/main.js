'use strict';
const { app, BrowserWindow, Menu, ipcMain, dialog, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const page = path.join(__dirname, 'notebook.html');
const trustedURL = pathToFileURL(page).href;
let win;
function checkSender(event) {
  if (
    !win ||
    win.isDestroyed() ||
    event.sender !== win.webContents ||
    event.senderFrame !== win.webContents.mainFrame ||
    event.senderFrame.url !== trustedURL
  )
    throw Error('Untrusted window');
}
async function exportNotes(event, name, content) {
  checkSender(event);
  if (
    typeof name !== 'string' ||
    typeof content !== 'string' ||
    !/^(工作笔记本-\d{4}-\d\d-\d\d\.json|\d{4}-\d\d-\d\d周报\.txt)$/.test(name)
  )
    throw Error('Invalid export request');
  const ext = path.extname(name).slice(1);
  const result = await dialog.showSaveDialog(win, {
    title: '保存到本机',
    defaultPath: name,
    filters: [{ name: ext === 'json' ? '工作笔记本备份' : '周报文本', extensions: [ext] }],
  });
  if (result.canceled || !result.filePath) return { cancel: true };
  if (path.extname(result.filePath).toLowerCase() !== '.' + ext)
    throw Error('Unexpected export type');
  // Write the entire file before replacing any previous export.
  const temp = path.join(path.dirname(result.filePath), '.notebook-' + randomUUID() + '.tmp');
  const file = await fs.open(temp, 'wx');
  try {
    try {
      await file.writeFile(content, 'utf8');
      await file.sync();
    } finally {
      await file.close();
    }
    await fs.rename(temp, result.filePath);
  } catch (error) {
    await fs.unlink(temp).catch(() => {});
    throw error;
  }
  return { path: result.filePath };
}
function createWindow() {
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, answer) => answer(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  win = new BrowserWindow({
    width: 1080,
    height: 820,
    minWidth: 440,
    minHeight: 520,
    show: false,
    icon: path.join(__dirname, 'notebook.ico'),
    backgroundColor: '#f8f9f6',
    webPreferences: {
      nodeIntegration: false,
      sandbox: true,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  ipcMain.handle('pin', (event, on) => {
    checkSender(event);
    if (typeof on !== 'boolean') throw Error('Invalid pin setting');
    win.setAlwaysOnTop(on);
    return win.isAlwaysOnTop();
  });
  ipcMain.handle('export-notes', exportNotes);
  win.loadFile(page).catch(() => {
    dialog.showErrorBox('无法启动工作笔记本', '请将整个压缩包解压后再打开，保留所有配套文件。');
    app.quit();
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
