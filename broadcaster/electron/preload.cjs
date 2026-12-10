const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  selectVideo: () => ipcRenderer.invoke('select-video'),
  startBroadcast: (options) => ipcRenderer.invoke('broadcast:start', options),
  stopBroadcast: () => ipcRenderer.invoke('broadcast:stop'),
  getBroadcastStatus: () => ipcRenderer.invoke('broadcast:status'),
  onBroadcastStatus: (callback) => {
    const listener = (_event, status) => callback(status)
    ipcRenderer.on('broadcast-status', listener)
    return () => ipcRenderer.removeListener('broadcast-status', listener)
  },
})
