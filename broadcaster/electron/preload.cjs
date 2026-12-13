const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  selectVideo: () => ipcRenderer.invoke('select-video'),
  startBroadcast: (options) => ipcRenderer.invoke('broadcast:start', options),
  stopBroadcast: (id) => ipcRenderer.invoke('broadcast:stop', id),
  listBroadcasts: () => ipcRenderer.invoke('broadcast:list'),
  onBroadcastStatus: (callback) => {
    const listener = (_event, status) => callback(status)
    ipcRenderer.on('broadcast-status', listener)
    return () => ipcRenderer.removeListener('broadcast-status', listener)
  },
})
