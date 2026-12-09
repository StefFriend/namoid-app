'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('studioHost', {
  saveFile: (name, data, filters) => ipcRenderer.invoke('save-file', { name, data, filters }),
  openFile: (filters, multi) => ipcRenderer.invoke('open-file', { filters, multi }),
  confirm: (message, detail, ok) => ipcRenderer.invoke('confirm', { message, detail, ok }),
  promptSync: (message, def) => ipcRenderer.sendSync('prompt-sync', { message, def }),
  onPickPort: cb => ipcRenderer.on('pick-port', (e, list) => cb(list)),
  portPicked: id => ipcRenderer.send('port-picked', id),
  openExternal: url => ipcRenderer.invoke('open-external', url),
  version: () => ipcRenderer.invoke('app-version'),
  zoomStep: d => ipcRenderer.send('zoom-step', d)
});
