const { app, BrowserWindow, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const extractZip = require('extract-zip');

const OWNER = 'chernykh13';
const REPOSITORY = 'the-motel-game';
const RELEASE_API = 'https://api.github.com/repos/' + OWNER + '/' + REPOSITORY + '/releases/latest';
const GAME_ARCHIVE_NAME = 'THE_MOTEL-Windows-x64.zip';

let mainWindow;
let installInProgress = false;
const userData = app.getPath('userData');
const gameDirectory = path.join(userData, 'game');
const installInfoPath = path.join(userData, 'game-install.json');

function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload);
}
function status(message, kind = 'info') {
  send('launcher:status', { message, kind });
}
async function exists(filePath) {
  try { await fs.access(filePath); return true; } catch { return false; }
}
async function readInstallInfo() {
  try { return JSON.parse(await fs.readFile(installInfoPath, 'utf8')); } catch { return null; }
}
async function getGameFiles() {
  const executable = path.join(gameDirectory, 'THE_MOTEL.exe');
  const dataFile = path.join(gameDirectory, 'THE_MOTEL.pck');
  return { installed: await exists(executable) && await exists(dataFile), executable, directory: gameDirectory };
}
async function fetchLatestRelease() {
  const response = await fetch(RELEASE_API, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'THE-MOTEL-Launcher' }
  });
  if (!response.ok) {
    if (response.status === 404) throw new Error('Пока нет опубликованной сборки. Попробуй немного позже.');
    throw new Error('Не удалось получить данные о версии игры. Код: ' + response.status);
  }
  const release = await response.json();
  const gameAsset = (release.assets || []).find(asset => asset.name === GAME_ARCHIVE_NAME);
  if (!gameAsset) throw new Error('В последнем релизе пока нет архива игры.');
  const match = String(release.body || '').match(/GAME_VERSION=([a-f0-9]+)/i);
  return {
    tag: release.tag_name,
    name: release.name || release.tag_name,
    gameVersion: match ? match[1] : release.tag_name,
    gameAsset: {
      name: gameAsset.name,
      url: gameAsset.browser_download_url,
      size: gameAsset.size,
      sha256: typeof gameAsset.digest === 'string' && gameAsset.digest.startsWith('sha256:')
        ? gameAsset.digest.slice('sha256:'.length)
        : null
    },
    releaseUrl: release.html_url,
    publishedAt: release.published_at,
    notes: release.body || ''
  };
}
async function getLauncherState() {
  const gameFiles = await getGameFiles();
  const installInfo = await readInstallInfo();
  return {
    launcherVersion: app.getVersion(),
    installed: gameFiles.installed,
    gameVersion: installInfo ? installInfo.gameVersion : null,
    gameRelease: installInfo ? installInfo.releaseTag : null,
    gameDirectory: gameFiles.directory
  };
}
async function checkGameUpdates() {
  const [release, state] = await Promise.all([fetchLatestRelease(), getLauncherState()]);
  return {
    ...state,
    latestGameVersion: release.gameVersion,
    latestRelease: release.tag,
    releaseName: release.name,
    releaseUrl: release.releaseUrl,
    releaseNotes: release.notes,
    updateAvailable: !state.installed || state.gameVersion !== release.gameVersion,
    canLaunch: state.installed
  };
}
function reportProgress(phase, percent, detail = '') {
  send('launcher:progress', { phase, percent: Math.max(0, Math.min(100, percent)), detail });
}
function formatBytes(bytes) {
  if (!bytes) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1) + ' ' + units[index];
}
async function downloadArchive(url, destination, expectedSize, expectedSha256) {
  if (!expectedSha256 || !/^[a-f0-9]{64}$/i.test(expectedSha256)) {
    throw new Error('Сервер не предоставил контрольную сумму архива. Установка остановлена для безопасности.');
  }
  const response = await fetch(url, { headers: { 'User-Agent': 'THE-MOTEL-Launcher' }, redirect: 'follow' });
  if (!response.ok || !response.body) throw new Error('Не удалось скачать архив игры. Код: ' + response.status);
  const total = Number(response.headers.get('content-length')) || 0;
  let received = 0;
  const hash = crypto.createHash('sha256');
  const output = fsSync.createWriteStream(destination);
  const finished = new Promise((resolve, reject) => {
    output.once('finish', resolve);
    output.once('error', reject);
  });
  const reader = response.body.getReader();
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      const buffer = Buffer.from(chunk.value);
      received += buffer.length;
      hash.update(buffer);
      if (!output.write(buffer)) {
        await new Promise((resolve, reject) => {
          output.once('drain', resolve);
          output.once('error', reject);
        });
      }
      const percent = total ? Math.round((received / total) * 100) : 0;
      reportProgress('download', percent, total ? formatBytes(received) + ' / ' + formatBytes(total) : formatBytes(received));
    }
    output.end();
    await finished;
    reportProgress('verify', 0, 'Проверяем целостность загруженного архива…');
    if (expectedSize && received !== expectedSize) {
      throw new Error('Размер загруженного архива не совпадает с опубликованным. Попробуй скачать игру ещё раз.');
    }
    const actualSha256 = hash.digest('hex');
    if (actualSha256.toLowerCase() !== expectedSha256.toLowerCase()) {
      throw new Error('Проверка целостности архива не пройдена. Файл удалён, попробуй повторить загрузку.');
    }
    reportProgress('verify', 100, 'Архив проверен. Начинаем установку…');
  } catch (error) {
    output.destroy();
    throw error;
  }
}
async function installGame() {
  if (installInProgress) throw new Error('Установка или обновление игры уже выполняется.');
  installInProgress = true;
  try {
  const release = await fetchLatestRelease();
  const downloadDirectory = path.join(userData, 'downloads');
  const archivePath = path.join(downloadDirectory, GAME_ARCHIVE_NAME);
  const stagingDirectory = path.join(userData, 'game-staging');
  const backupDirectory = path.join(userData, 'game-backup');

  await fs.mkdir(downloadDirectory, { recursive: true });
  await fs.rm(stagingDirectory, { recursive: true, force: true });
  await fs.rm(backupDirectory, { recursive: true, force: true });
  status('Подготовка загрузки игры…');
  reportProgress('download', 0, 'Подключение к серверу');

  try {
    await downloadArchive(release.gameAsset.url, archivePath, release.gameAsset.size, release.gameAsset.sha256);
    reportProgress('extract', 0, 'Распаковка файлов');
    await fs.mkdir(stagingDirectory, { recursive: true });
    await extractZip(archivePath, { dir: stagingDirectory });

    const stagedExe = path.join(stagingDirectory, 'THE_MOTEL.exe');
    const stagedPck = path.join(stagingDirectory, 'THE_MOTEL.pck');
    if (!(await exists(stagedExe)) || !(await exists(stagedPck))) {
      throw new Error('Архив повреждён или в нём отсутствуют файлы игры.');
    }

    await fs.writeFile(
      path.join(stagingDirectory, 'game-version.json'),
      JSON.stringify({ gameVersion: release.gameVersion, releaseTag: release.tag }, null, 2),
      'utf8'
    );

    if (await exists(gameDirectory)) await fs.rename(gameDirectory, backupDirectory);
    try {
      await fs.rename(stagingDirectory, gameDirectory);
      await fs.rm(backupDirectory, { recursive: true, force: true });
    } catch (error) {
      if (await exists(backupDirectory) && !(await exists(gameDirectory))) {
        await fs.rename(backupDirectory, gameDirectory);
      }
      throw error;
    }

    await fs.writeFile(
      installInfoPath,
      JSON.stringify({
        gameVersion: release.gameVersion,
        releaseTag: release.tag,
        installedAt: new Date().toISOString()
      }, null, 2),
      'utf8'
    );

    reportProgress('complete', 100, 'Игра установлена');
    status('THE MOTEL готов к запуску.', 'success');
    return await checkGameUpdates();
  } finally {
    await fs.rm(archivePath, { force: true }).catch(() => {});
    await fs.rm(stagingDirectory, { recursive: true, force: true }).catch(() => {});
  }
  } finally {
    installInProgress = false;
  }
}
function launchGame() {
  const executable = path.join(gameDirectory, 'THE_MOTEL.exe');
  if (!fsSync.existsSync(executable)) throw new Error('Игра ещё не установлена.');
  const child = spawn(executable, [], {
    cwd: gameDirectory, detached: true, stdio: 'ignore', windowsHide: false
  });
  child.once('error', error => status('Не удалось запустить игру: ' + error.message, 'error'));
  child.unref();
  return { launched: true };
}
function configureAutoUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;
  autoUpdater.on('checking-for-update', () => status('Проверка обновления лаунчера…'));
  autoUpdater.on('update-available', info => {
    send('launcher:updater', { state: 'available', version: info.version });
    status('Доступно обновление лаунчера: ' + info.version, 'success');
  });
  autoUpdater.on('update-not-available', () => {
    send('launcher:updater', { state: 'current' });
    status('Лаунчер обновлён до последней версии.');
  });
  autoUpdater.on('download-progress', progress => {
    send('launcher:updater-progress', {
      percent: Math.round(progress.percent || 0),
      transferred: formatBytes(progress.transferred || 0),
      total: formatBytes(progress.total || 0)
    });
  });
  autoUpdater.on('update-downloaded', info => {
    send('launcher:updater', { state: 'downloaded', version: info.version });
    status('Обновление лаунчера скачано. Перезапусти его для установки.', 'success');
  });
  autoUpdater.on('error', error => send('launcher:updater', { state: 'error', message: error.message }));
}
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1120, height: 760, minWidth: 850, minHeight: 620,
    backgroundColor: '#111311', title: 'THE MOTEL Launcher', autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}
app.whenReady().then(() => {
  configureAutoUpdater();
  createWindow();
  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(error => send('launcher:updater', { state: 'error', message: error.message }));
    }, 3500);
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('launcher:get-state', getLauncherState);
ipcMain.handle('launcher:check-game', checkGameUpdates);
ipcMain.handle('launcher:install-game', installGame);
ipcMain.handle('launcher:launch-game', launchGame);
ipcMain.handle('launcher:check-launcher-update', async () => {
  if (!app.isPackaged) return { available: false, development: true };
  const result = await autoUpdater.checkForUpdates();
  return {
    available: Boolean(result && result.isUpdateAvailable),
    version: result && result.updateInfo ? result.updateInfo.version : null
  };
});
ipcMain.handle('launcher:download-launcher-update', async () => {
  await autoUpdater.downloadUpdate();
  return { started: true };
});
ipcMain.handle('launcher:install-launcher-update', () => {
  autoUpdater.quitAndInstall();
  return { started: true };
});
