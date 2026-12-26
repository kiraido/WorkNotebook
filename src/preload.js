const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  backup: (json, before = false) => ipcRenderer.invoke('backup-write', json, before),
  snapshots: () => ipcRenderer.invoke('backup-list'),
  readSnapshot: (name) => ipcRenderer.invoke('backup-read', name),
  openSnapshots: () => ipcRenderer.invoke('backup-open'),
  alertTask: (title, detail) => ipcRenderer.invoke('task-alert', title, detail),
  onAlerts: (fn) => ipcRenderer.on('open-alerts', () => fn()),
  pin: (on) => ipcRenderer.invoke('pin', on),
  saveFlow: (name, bytes) => ipcRenderer.invoke('export-notes', name, bytes),
  save: (name, data) => ipcRenderer.invoke('export-notes', name, data),
});
