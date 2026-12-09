const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktopApi', {
  request: (path, method, body) => ipcRenderer.invoke('api:request', path, method, body),
})
