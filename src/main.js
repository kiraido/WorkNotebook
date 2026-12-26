'use strict';
const { app, BrowserWindow, Menu, ipcMain, dialog, session, screen, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { createVault } = require('./vault');
// An in-app desktop popup also works for portable installs without a Start menu registration.
let popup = null;
let vault,
  exiting = false;
function showAlarm(title, detail) {
  if (
    typeof title !== 'string' ||
    typeof detail !== 'string' ||
    !title ||
    title.length > 200 ||
    detail.length > 220
  )
    throw Error('Invalid reminder');
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea;
  if (popup && !popup.isDestroyed()) popup.destroy();
  const popupURL = path.join(__dirname, 'reminder.html');
  const current = new BrowserWindow({
    width: 360,
    height: 160,
    x: x + width - 376,
    y: y + height - 176,
    alwaysOnTop: true,
    show: false,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    backgroundColor: '#f6faf7',
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  popup = current;
  current.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  current.webContents.on('will-navigate', (e) => e.preventDefault());
  current.on('closed', () => {
    if (popup === current) popup = null;
  });
  current.webContents.on('page-title-updated', (e, value) => {
    if (value !== 'open-work-notebook') return;
    e.preventDefault();
    if (!win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
      win.webContents.send('open-alerts');
    }
    current.close();
  });
  current.once('ready-to-show', () => {
    if (!current.isDestroyed()) current.showInactive();
  });
  setTimeout(() => {
    if (!current.isDestroyed()) current.close();
  }, 30000);
  return current.loadFile(popupURL, { query: { title, detail } });
}
function registerServices() {
  const folder = path.join(app.getPath('userData'), 'daily-backups');
  vault = createVault(folder);
  const handle = (name, fn) =>
    ipcMain.handle(name, (event, ...args) => {
      checkSender(event);
      return fn(...args);
    });
  handle('backup-write', (json, before) => vault.save(json, before === true));
  handle('backup-list', () => vault.list());
  handle('backup-read', (name) => vault.read(name));
  handle('backup-open', async () => {
    await fs.mkdir(folder, { recursive: true });
    return shell.openPath(folder);
  });
  handle('task-alert', (title, detail) => showAlarm(title, detail));
  app.on('before-quit', (e) => {
    if (exiting || !win.isDestroyed()) return;
    e.preventDefault();
    vault.flush().finally(() => {
      exiting = true;
      app.quit();
    });
  });
  win.on('closed', () => {
    if (popup && !popup.isDestroyed()) popup.destroy();
  });
}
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
  const png = typeof name === 'string' && /^任务流程-\d{4}-\d\d-\d\d\.png$/.test(name);
  if (png) {
    if (
      !(content instanceof Uint8Array) ||
      content.length > 32 * 1024 * 1024 ||
      !Buffer.from(content.subarray(0, 8)).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    )
      throw Error('Invalid flow image');
  } else if (
    typeof name !== 'string' ||
    typeof content !== 'string' ||
    !/^(工作笔记本-\d{4}-\d\d-\d\d\.json|\d{4}-\d\d-\d\d周报\.txt)$/.test(name)
  )
    throw Error('Invalid export request');
  const ext = path.extname(name).slice(1);
  const result = await dialog.showSaveDialog(win, {
    title: '保存到本机',
    defaultPath: name,
    filters: [
      {
        name: png ? '任务流程长图' : ext === 'json' ? '工作笔记本备份' : '周报文本',
        extensions: [ext],
      },
    ],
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
      backgroundThrottling: false,
      sandbox: true,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  registerServices();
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
