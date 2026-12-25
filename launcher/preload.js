const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('launcher', {
  getState: () => ipcRenderer.invoke('launcher:get-state'),
  getCatalog: () => ipcRenderer.invoke('launcher:get-catalog'),
  getAccountState: () => ipcRenderer.invoke('launcher:get-account-state'),
  register: credentials => ipcRenderer.invoke('launcher:register', credentials),
  login: credentials => ipcRenderer.invoke('launcher:login', credentials),
  logout: () => ipcRenderer.invoke('launcher:logout'),
  requestAccess: () => ipcRenderer.invoke('launcher:request-access'),
  adminLogin: token => ipcRenderer.invoke('launcher:admin-login', token),
  adminLogout: () => ipcRenderer.invoke('launcher:admin-logout'),
  adminListUsers: () => ipcRenderer.invoke('launcher:admin-list-users'),
  adminSetGrants: (userId, gameIds) => ipcRenderer.invoke('launcher:admin-set-grants', userId, gameIds),
  adminRevoke: (userId, gameId) => ipcRenderer.invoke('launcher:admin-revoke', userId, gameId),
  checkGame: gameId => ipcRenderer.invoke('launcher:check-game', gameId),
  installGame: gameId => ipcRenderer.invoke('launcher:install-game', gameId),
  launchGame: gameId => ipcRenderer.invoke('launcher:launch-game', gameId),
  openGamesFolder: () => ipcRenderer.invoke('launcher:open-games-folder'),
  openGameFolder: gameId => ipcRenderer.invoke('launcher:open-game-folder', gameId),
  checkLauncherUpdate: () => ipcRenderer.invoke('launcher:check-launcher-update'),
  downloadLauncherUpdate: () => ipcRenderer.invoke('launcher:download-launcher-update'),
  installLauncherUpdate: () => ipcRenderer.invoke('launcher:install-launcher-update'),
  onProgress: callback => subscribe('launcher:progress', callback),
  onStatus: callback => subscribe('launcher:status', callback),
  onUpdater: callback => subscribe('launcher:updater', callback),
  onUpdaterProgress: callback => subscribe('launcher:updater-progress', callback),
  onGameUpdateFound: callback => subscribe('launcher:game-update-found', callback),
  onCatalogRefresh: callback => subscribe('launcher:catalog-refresh', callback),
  onOpenGame: callback => subscribe('launcher:open-game', callback),
  onAccessState: callback => subscribe('launcher:access-state', callback),
  onAccessNotification: callback => subscribe('launcher:access-notification', callback)
});
