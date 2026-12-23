const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  pin: (on) => ipcRenderer.invoke('pin', on),
  save: (name, data) => ipcRenderer.invoke('export-notes', name, data),
});
