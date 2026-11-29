const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronPOS', {
  isElectron: true,
  printReceipt: () => ipcRenderer.invoke('restome:print-silent'),
});
