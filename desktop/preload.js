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
  fwBackup: (name, data) => ipcRenderer.invoke('fw-backup', { name, data }), md5: data => ipcRenderer.invoke('md5', data), revealFile: f => ipcRenderer.invoke('reveal-file', f),
  zoomStep: d => ipcRenderer.send('zoom-step', d),
  lib: {
    root: () => ipcRenderer.invoke('lib-root'), chooseRoot: () => ipcRenderer.invoke('lib-choose-root'), list: () => ipcRenderer.invoke('lib-list'),
    read: rel => ipcRenderer.invoke('lib-read', rel), write: (rel, data, overwrite) => ipcRenderer.invoke('lib-write', { rel, data, overwrite }),
    mkdir: rel => ipcRenderer.invoke('lib-mkdir', rel), rename: (rel, name) => ipcRenderer.invoke('lib-rename', { rel, name }), move: (rel, dir) => ipcRenderer.invoke('lib-move', { rel, dir }),
    trash: rel => ipcRenderer.invoke('lib-trash', rel), reveal: rel => ipcRenderer.invoke('lib-reveal', rel), addFiles: (dir, files) => ipcRenderer.invoke('lib-add-files', { dir, files }),
    notes: () => ipcRenderer.invoke('lib-notes-get'), setNotes: o => ipcRenderer.invoke('lib-notes-set', o)
  },
  upd: { check: () => ipcRenderer.invoke('upd-check'), download: (url, name, digest) => ipcRenderer.invoke('upd-download', { url, name, digest }), install: f => ipcRenderer.invoke('upd-install', f) }
});
