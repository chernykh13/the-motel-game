const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('launcher', {
  getState: () => ipcRenderer.invoke('launcher:get-state'),
  checkGame: () => ipcRenderer.invoke('launcher:check-game'),
  installGame: () => ipcRenderer.invoke('launcher:install-game'),
  launchGame: () => ipcRenderer.invoke('launcher:launch-game'),
  checkLauncherUpdate: () => ipcRenderer.invoke('launcher:check-launcher-update'),
  downloadLauncherUpdate: () => ipcRenderer.invoke('launcher:download-launcher-update'),
  installLauncherUpdate: () => ipcRenderer.invoke('launcher:install-launcher-update'),
  onProgress: callback => subscribe('launcher:progress', callback),
  onStatus: callback => subscribe('launcher:status', callback),
  onUpdater: callback => subscribe('launcher:updater', callback),
  onUpdaterProgress: callback => subscribe('launcher:updater-progress', callback)
});
