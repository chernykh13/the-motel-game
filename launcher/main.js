const { app, BrowserWindow, ipcMain, shell, Notification, safeStorage } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const extractZip = require('extract-zip');
const GAME_CATALOG = require('./games.json');

if (process.platform === 'win32') {
  app.setAppUserModelId('com.themotel.launcher');
}

const userData = app.getPath('userData');
const gamesRoot = path.join(userData, 'games');
const downloadsRoot = path.join(userData, 'downloads');
const legacyMotelDirectory = path.join(userData, 'game');
const legacyMotelInfoPath = path.join(userData, 'game-install.json');
const ACCESS_API_URL = 'https://playdeck-access-api.onrender.com';
const authTokenPath = path.join(userData, 'auth-token.enc');
const adminTokenPath = path.join(userData, 'admin-token.enc');

let mainWindow;
const installingGames = new Set();
const knownGameUpdates = new Map();
let notifiedLauncherVersion = null;
let launcherUpdateDownloadInProgress = false;
let launcherUpdateInstallStarted = false;
let gameUpdateTimer = null;
let launcherUpdateTimer = null;
let accessPollTimer = null;
const notifiedAccessIds = new Set();

function validateCatalog() {
  if (!Array.isArray(GAME_CATALOG) || GAME_CATALOG.length === 0) {
    throw new Error('Каталог PLAYDECK пуст или имеет неверный формат.');
  }
  const ids = new Set();
  for (const game of GAME_CATALOG) {
    if (!game || !/^[a-z0-9-]+$/.test(String(game.id || ''))) {
      throw new Error('В каталоге найдена игра с неверным идентификатором.');
    }
    if (ids.has(game.id)) throw new Error('В каталоге повторяется идентификатор игры: ' + game.id);
    ids.add(game.id);
    for (const key of ['title', 'repository', 'archiveName', 'executable']) {
      if (typeof game[key] !== 'string' || !game[key].trim()) {
        throw new Error('У игры ' + game.id + ' не заполнено поле ' + key + '.');
      }
    }
    if (!/^[^/\\]+\/[^/\\]+$/.test(game.repository)) {
      throw new Error('У игры ' + game.id + ' неверно указан репозиторий.');
    }
    if (path.basename(game.archiveName) !== game.archiveName || game.archiveName.includes('..')) {
      throw new Error('У игры ' + game.id + ' неверно указано имя архива.');
    }
    const files = [game.executable, ...(game.requiredFiles || [])];
    if (files.some(file => typeof file !== 'string' || path.isAbsolute(file) || file.split(/[\\/]/).includes('..'))) {
      throw new Error('У игры ' + game.id + ' указаны небезопасные пути файлов.');
    }
  }
}

validateCatalog();

function getGameConfig(gameId) {
  const game = GAME_CATALOG.find(item => item.id === gameId);
  if (!game) throw new Error('Этой игры нет в каталоге PLAYDECK.');
  return game;
}

function getGamePaths(game) {
  const legacyMotel = game.id === 'the-motel' && game.legacyInstallPath === true;
  return {
    directory: legacyMotel ? legacyMotelDirectory : path.join(gamesRoot, game.id),
    infoPath: legacyMotel ? legacyMotelInfoPath : path.join(gamesRoot, game.id + '-install.json'),
    stagingDirectory: path.join(gamesRoot, '.' + game.id + '-staging'),
    backupDirectory: path.join(gamesRoot, '.' + game.id + '-backup'),
    archivePath: path.join(downloadsRoot, game.id + '-' + game.archiveName)
  };
}

function getPublicGame(game) {
  return {
    id: game.id,
    title: game.title,
    subtitle: game.subtitle || '',
    description: game.description || '',
    genres: Array.isArray(game.genres) ? game.genres : [],
    platform: game.platform || 'Windows PC',
    developer: game.developer || 'Independent Studio',
    coverStyle: game.coverStyle || 'default',
    featured: Boolean(game.featured)
  };
}

function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload);
}

function status(message, kind = 'info', gameId = null) {
  send('launcher:status', { message, kind, gameId });
}


async function readEncryptedSecret(filePath) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    const encoded = await fs.readFile(filePath, 'utf8');
    return safeStorage.decryptString(Buffer.from(encoded, 'base64'));
  } catch {
    return null;
  }
}

async function writeEncryptedSecret(filePath, value) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Защищённое хранилище Windows недоступно. Перезапусти PLAYDECK и попробуй снова.');
  }
  const encrypted = safeStorage.encryptString(String(value));
  await fs.writeFile(filePath, encrypted.toString('base64'), 'utf8');
}

async function removeEncryptedSecret(filePath) {
  await fs.rm(filePath, { force: true }).catch(() => {});
}

async function accessApi(route, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = 'Bearer ' + options.token;
  const response = await fetch(ACCESS_API_URL + route, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(60000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && options.token && options.authToken) {
      await removeEncryptedSecret(authTokenPath);
    }
    throw new Error(payload.error || 'Сервис доступа временно недоступен. Код: ' + response.status);
  }
  return payload;
}

function deliverAccessNotifications(notifications) {
  for (const item of notifications || []) {
    const id = String(item.id || '');
    if (!id || notifiedAccessIds.has(id)) continue;
    notifiedAccessIds.add(id);
    send('launcher:access-notification', item);
    showDesktopNotification(item.title || 'PLAYDECK', item.body || 'Статус доступа изменился.');
  }
}

async function fetchAccountState(options = {}) {
  const token = await readEncryptedSecret(authTokenPath);
  if (!token) {
    return {
      user: null,
      access: { status: 'login_required', gameIds: [] },
      notifications: []
    };
  }
  const snapshot = await accessApi('/v1/me', { token, authToken: true });
  if (options.notify !== false) deliverAccessNotifications(snapshot.notifications);
  return snapshot;
}

async function getAccountState() {
  try {
    return await fetchAccountState();
  } catch (error) {
    return {
      user: null,
      access: { status: 'offline', gameIds: [] },
      notifications: [],
      error: error.message || 'Не удалось проверить доступ.'
    };
  }
}

async function authenticateAccount(route, credentials) {
  const result = await accessApi(route, { method: 'POST', body: credentials });
  await writeEncryptedSecret(authTokenPath, result.token);
  const snapshot = await fetchAccountState();
  send('launcher:catalog-refresh', await getCatalog());
  return snapshot;
}

async function logoutAccount() {
  await removeEncryptedSecret(authTokenPath);
  const snapshot = await fetchAccountState();
  send('launcher:catalog-refresh', await getCatalog());
  return snapshot;
}

async function requestAccountAccess() {
  const token = await readEncryptedSecret(authTokenPath);
  if (!token) throw new Error('Сначала войди в аккаунт или создай его.');
  await accessApi('/v1/access/request', { method: 'POST', token, body: {} });
  return fetchAccountState();
}

async function adminLogin(tokenValue) {
  const token = String(tokenValue || '').trim();
  if (token.length < 32) throw new Error('Проверь ключ администратора.');
  await accessApi('/v1/admin/users', { token });
  await writeEncryptedSecret(adminTokenPath, token);
  return { authenticated: true };
}

async function adminLogout() {
  await removeEncryptedSecret(adminTokenPath);
  return { authenticated: false };
}

async function adminListUsers() {
  const token = await readEncryptedSecret(adminTokenPath);
  if (!token) throw new Error('Сначала введи ключ администратора.');
  return accessApi('/v1/admin/users', { token });
}

async function adminSetGrants(userId, gameIds) {
  const token = await readEncryptedSecret(adminTokenPath);
  if (!token) throw new Error('Сначала войди в режим администратора.');
  const result = await accessApi('/v1/admin/users/' + encodeURIComponent(userId) + '/grants', {
    method: 'POST', token, body: { gameIds }
  });
  return result;
}

async function adminRevoke(userId, gameId = null) {
  const token = await readEncryptedSecret(adminTokenPath);
  if (!token) throw new Error('Сначала войди в режим администратора.');
  return accessApi('/v1/admin/users/' + encodeURIComponent(userId) + '/revoke', {
    method: 'POST', token, body: gameId ? { gameId } : {}
  });
}

async function requireGameAccess(gameId) {
  const snapshot = await fetchAccountState({ notify: true });
  if (!snapshot.user) throw new Error('Для игр нужен аккаунт PLAYDECK. Открой раздел «Доступ и аккаунт».');
  if (!Array.isArray(snapshot.access && snapshot.access.gameIds) || !snapshot.access.gameIds.includes(gameId)) {
    throw new Error('У тебя пока нет разрешения на эту игру. Запроси доступ в разделе «Доступ и аккаунт».');
  }
  return snapshot;
}

async function checkGameWithAccess(gameId) {
  const gameState = await checkGameUpdates(gameId);
  let snapshot;
  try { snapshot = await fetchAccountState(); }
  catch (error) {
    return { ...gameState, accessGranted: false, accessStatus: 'offline', accessError: error.message, canLaunch: false, canInstall: false };
  }
  const allowed = Boolean(snapshot.user && snapshot.access && snapshot.access.gameIds.includes(gameId));
  return {
    ...gameState,
    accessGranted: allowed,
    accessStatus: snapshot.access ? snapshot.access.status : 'login_required',
    canLaunch: allowed && gameState.installed,
    canInstall: allowed && !gameState.installed
  };
}

function startAccessMonitor() {
  let lastAccessKey = null;
  const poll = async () => {
    try {
      const snapshot = await fetchAccountState();
      send('launcher:access-state', snapshot);
      const accessKey = JSON.stringify({
        userId: snapshot.user ? snapshot.user.id : null,
        status: snapshot.access ? snapshot.access.status : 'unknown',
        gameIds: snapshot.access ? snapshot.access.gameIds : []
      });
      if (accessKey !== lastAccessKey) {
        lastAccessKey = accessKey;
        send('launcher:catalog-refresh', await getCatalog());
      }
    } catch (error) {
      const message = error.message || 'Сервис доступа недоступен.';
      send('launcher:access-state', {
        user: null, access: { status: 'offline', gameIds: [] },
        notifications: [], error: message
      });
      if (lastAccessKey !== 'offline') {
        lastAccessKey = 'offline';
        send('launcher:catalog-refresh', await getCatalog());
      }
    }
  };
  setTimeout(poll, 5000);
  accessPollTimer = setInterval(poll, 25000);
  if (accessPollTimer.unref) accessPollTimer.unref();
}


async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readInstallInfo(game) {
  const paths = getGamePaths(game);
  try {
    return JSON.parse(await fs.readFile(paths.infoPath, 'utf8'));
  } catch {
    return null;
  }
}

async function getGameLocalState(game) {
  const paths = getGamePaths(game);
  const requiredFiles = [game.executable, ...(game.requiredFiles || [])];
  const checks = await Promise.all(requiredFiles.map(file => exists(path.join(paths.directory, file))));
  const installInfo = await readInstallInfo(game);
  return {
    installed: checks.every(Boolean),
    gameVersion: installInfo ? installInfo.gameVersion : null,
    gameRelease: installInfo ? installInfo.releaseTag : null,
    gameDirectory: paths.directory
  };
}

async function fetchLatestRelease(game) {
  const releaseApi = 'https://api.github.com/repos/' + game.repository + '/releases?per_page=50';
  const response = await fetch(releaseApi, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'PLAYDECK-Launcher'
    }
  });

  if (!response.ok) {
    if (response.status === 404) throw new Error('Для этой игры пока нет опубликованной сборки.');
    if (response.status === 403 || response.status === 429) {
      throw new Error('Сервер ограничил частоту запросов. Попробуй проверить игру немного позже.');
    }
    throw new Error('Не удалось получить данные о версии игры. Код: ' + response.status);
  }

  const releases = await response.json();
  const hasGameArchive = release =>
    !release.draft &&
    Array.isArray(release.assets) &&
    release.assets.some(asset => asset.name === game.archiveName);

  // Game builds use a dedicated game-* tag namespace. A build may start
  // as a prerelease candidate and later be published as a stable release.
  // Select the newest tagged game build regardless of its prerelease flag.
  const gameRelease = releases
    .filter(release => /^game-/.test(release.tag_name || '') && hasGameArchive(release))
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))[0];

  // Backward-compatible fallback for installations made before game-* tags existed.
  const legacyRelease = releases
    .filter(release => !release.prerelease && !/^game-/.test(release.tag_name || '') && hasGameArchive(release))
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))[0];

  const release = gameRelease || legacyRelease;
  if (!release) throw new Error('Для этой игры пока нет опубликованной сборки.');

  const asset = release.assets.find(item => item.name === game.archiveName);
  const versionMatch = String(release.body || '').match(/GAME_VERSION=([a-f0-9._-]+)/i);
  return {
    tag: release.tag_name,
    name: release.name || release.tag_name,
    gameVersion: versionMatch ? versionMatch[1] : release.tag_name,
    asset: {
      name: asset.name,
      url: asset.browser_download_url,
      size: asset.size,
      sha256: typeof asset.digest === 'string' && asset.digest.startsWith('sha256:')
        ? asset.digest.slice('sha256:'.length)
        : null
    },
    releaseUrl: release.html_url,
    publishedAt: release.published_at,
    notes: release.body || ''
  };
}

function showDesktopNotification(title, body, action = null) {
  if (!Notification.isSupported()) return;
  const notification = new Notification({ title, body, silent: false });
  notification.on('failed', (_event, error) => {
    status('Системное уведомление не удалось показать: ' + (error && error.message ? error.message : 'неизвестная ошибка'), 'error');
  });
  if (action) {
    notification.on('click', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      send('launcher:open-game', action);
    });
  }
  notification.show();
}

function notifyGameUpdates(entries) {
  for (const game of entries) {
    if (!game.installed || !game.online || !game.updateAvailable || !game.latestGameVersion) continue;
    const version = String(game.latestGameVersion);
    if (knownGameUpdates.get(game.id) === version) continue;
    knownGameUpdates.set(game.id, version);

    const payload = {
      gameId: game.id,
      title: game.title,
      version,
      release: game.latestRelease || version
    };
    send('launcher:game-update-found', payload);
    showDesktopNotification(
      'Доступно обновление игры',
      game.title + ' — версия ' + payload.release + '. Игру можно обновить отдельно от PLAYDECK.',
      { gameId: game.id }
    );
  }
}

async function getLauncherState() {
  await fs.mkdir(gamesRoot, { recursive: true });
  return {
    launcherVersion: app.getVersion(),
    gamesDirectory: gamesRoot,
    platform: process.platform,
    architecture: process.arch
  };
}

async function checkGameUpdates(gameId) {
  const game = getGameConfig(gameId);
  const localState = await getGameLocalState(game);
  const release = await fetchLatestRelease(game);
  return {
    ...localState,
    latestGameVersion: release.gameVersion,
    latestRelease: release.tag,
    releaseName: release.name,
    releaseUrl: release.releaseUrl,
    releaseNotes: release.notes,
    releasePublishedAt: release.publishedAt,
    downloadSize: release.asset.size,
    updateAvailable: localState.installed && localState.gameVersion !== release.gameVersion,
    installAvailable: !localState.installed,
    canLaunch: localState.installed,
    online: true,
    error: null
  };
}

async function getCatalog() {
  const entries = await Promise.all(GAME_CATALOG.map(async game => {
    try {
      return {
        ...getPublicGame(game),
        ...(await checkGameUpdates(game.id))
      };
    } catch (error) {
      const localState = await getGameLocalState(game).catch(() => ({
        installed: false,
        gameVersion: null,
        gameRelease: null,
        gameDirectory: getGamePaths(game).directory
      }));
      return {
        ...getPublicGame(game),
        ...localState,
        latestGameVersion: null,
        latestRelease: null,
        releaseName: null,
        releaseUrl: null,
        releaseNotes: '',
        releasePublishedAt: null,
        downloadSize: null,
        updateAvailable: false,
        canLaunch: localState.installed,
        online: false,
        error: error && error.message ? error.message : 'Не удалось проверить игру.'
      };
    }
  }));
  let snapshot = null;
  let accessError = null;
  try { snapshot = await fetchAccountState(); }
  catch (error) { accessError = error.message || 'Сервис доступа недоступен.'; }
  const allowed = new Set(snapshot && snapshot.access ? snapshot.access.gameIds : []);
  const securedEntries = entries.map(entry => {
    const accessGranted = allowed.has(entry.id);
    return {
      ...entry,
      accessGranted,
      accessStatus: snapshot && snapshot.access ? snapshot.access.status : (accessError ? 'offline' : 'login_required'),
      accessError,
      canLaunch: accessGranted && entry.installed,
      canInstall: accessGranted && !entry.installed
    };
  });
  notifyGameUpdates(securedEntries);
  return securedEntries;
}

function reportProgress(gameId, phase, percent, detail = '') {
  send('launcher:progress', {
    gameId,
    phase,
    percent: Math.max(0, Math.min(100, percent)),
    detail
  });
}

function formatBytes(bytes) {
  if (!bytes) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1) + ' ' + units[index];
}

async function downloadArchive(game, release, destination) {
  const expectedSha256 = release.asset.sha256;
  if (!expectedSha256 || !/^[a-f0-9]{64}$/i.test(expectedSha256)) {
    throw new Error('Сервер не предоставил контрольную сумму архива. Установка остановлена для безопасности.');
  }

  const response = await fetch(release.asset.url, {
    headers: { 'User-Agent': 'PLAYDECK-Launcher' },
    redirect: 'follow'
  });
  if (!response.ok || !response.body) {
    throw new Error('Не удалось скачать игру. Код: ' + response.status);
  }

  const total = Number(response.headers.get('content-length')) || release.asset.size || 0;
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
      reportProgress(game.id, 'download', percent, total
        ? formatBytes(received) + ' / ' + formatBytes(total)
        : formatBytes(received));
    }

    output.end();
    await finished;
    reportProgress(game.id, 'verify', 0, 'Проверяем целостность архива…');

    if (release.asset.size && received !== release.asset.size) {
      throw new Error('Размер загруженного архива не совпадает с опубликованным.');
    }
    const actualSha256 = hash.digest('hex');
    if (actualSha256.toLowerCase() !== expectedSha256.toLowerCase()) {
      throw new Error('Проверка целостности архива не пройдена. Файл будет удалён.');
    }
    reportProgress(game.id, 'verify', 100, 'Архив проверен. Подготавливаем установку…');
  } catch (error) {
    output.destroy();
    await reader.cancel().catch(() => {});
    throw error;
  }
}

async function installGame(gameId) {
  const game = getGameConfig(gameId);
  await requireGameAccess(gameId);
  if (installingGames.has(gameId)) {
    throw new Error('Загрузка или обновление этой игры уже выполняется.');
  }
  installingGames.add(gameId);

  const paths = getGamePaths(game);
  try {
    await fs.mkdir(downloadsRoot, { recursive: true });
    await fs.mkdir(gamesRoot, { recursive: true });

    // Recover the previous installation if PLAYDECK was interrupted between
    // moving the live folder to backup and promoting the staged update.
    if (!(await exists(paths.directory)) && await exists(paths.backupDirectory)) {
      await fs.rename(paths.backupDirectory, paths.directory);
    }

    await fs.rm(paths.stagingDirectory, { recursive: true, force: true });
    await fs.rm(paths.backupDirectory, { recursive: true, force: true });

    status('Подготавливаем ' + game.title + ' к загрузке…', 'info', gameId);
    reportProgress(gameId, 'download', 0, 'Подключение к серверу');

    const release = await fetchLatestRelease(game);
    await downloadArchive(game, release, paths.archivePath);

    reportProgress(gameId, 'extract', 0, 'Распаковываем файлы игры…');
    await fs.mkdir(paths.stagingDirectory, { recursive: true });
    await extractZip(paths.archivePath, { dir: paths.stagingDirectory });

    const requiredFiles = [game.executable, ...(game.requiredFiles || [])];
    for (const file of requiredFiles) {
      if (!(await exists(path.join(paths.stagingDirectory, file)))) {
        throw new Error('В архиве отсутствует обязательный файл: ' + file);
      }
    }

    await fs.mkdir(path.dirname(paths.infoPath), { recursive: true });
    await fs.writeFile(
      path.join(paths.stagingDirectory, 'playdeck-game.json'),
      JSON.stringify({
        id: game.id,
        gameVersion: release.gameVersion,
        releaseTag: release.tag
      }, null, 2),
      'utf8'
    );

    const previousInfo = await fs.readFile(paths.infoPath).catch(() => null);
    const hadPreviousInstall = await exists(paths.directory);
    if (hadPreviousInstall) {
      await fs.rename(paths.directory, paths.backupDirectory);
    }

    try {
      await fs.rename(paths.stagingDirectory, paths.directory);
      await fs.writeFile(
        paths.infoPath,
        JSON.stringify({
          gameVersion: release.gameVersion,
          releaseTag: release.tag,
          installedAt: new Date().toISOString()
        }, null, 2),
        'utf8'
      );

      const installedState = await getGameLocalState(game);
      if (!installedState.installed) {
        throw new Error('Проверка установленной игры не пройдена. Предыдущая версия будет восстановлена.');
      }

      // Keep the previous install until the new files and install metadata
      // have both been committed and the required files have been rechecked.
      await fs.rm(paths.backupDirectory, { recursive: true, force: true });
    } catch (error) {
      await fs.rm(paths.directory, { recursive: true, force: true }).catch(() => {});
      if (hadPreviousInstall && await exists(paths.backupDirectory)) {
        await fs.rename(paths.backupDirectory, paths.directory).catch(() => {});
      }
      if (previousInfo) {
        await fs.writeFile(paths.infoPath, previousInfo).catch(() => {});
      } else {
        await fs.rm(paths.infoPath, { force: true }).catch(() => {});
      }
      throw error;
    }

    reportProgress(gameId, 'complete', 100, game.title + ' установлена');
    status(game.title + ' готова к запуску.', 'success', gameId);
    const installedState = await getGameLocalState(game);
    return {
      ...installedState,
      latestGameVersion: release.gameVersion,
      latestRelease: release.tag,
      releaseName: release.name,
      releaseUrl: release.releaseUrl,
      releaseNotes: release.notes,
      releasePublishedAt: release.publishedAt,
      downloadSize: release.asset.size,
      updateAvailable: false,
      installAvailable: false,
      canLaunch: installedState.installed,
      online: true,
      error: null
    };
  } catch (error) {
    reportProgress(gameId, 'error', 0, error && error.message ? error.message : 'Не удалось установить игру.');
    throw error;
  } finally {
    await fs.rm(paths.archivePath, { force: true }).catch(() => {});
    await fs.rm(paths.stagingDirectory, { recursive: true, force: true }).catch(() => {});
    installingGames.delete(gameId);
  }
}

async function launchGame(gameId) {
  const game = getGameConfig(gameId);
  await requireGameAccess(gameId);
  const paths = getGamePaths(game);
  const requiredFiles = [game.executable, ...(game.requiredFiles || [])];
  for (const file of requiredFiles) {
    if (!fsSync.existsSync(path.join(paths.directory, file))) {
      throw new Error('Установка игры повреждена: отсутствует файл ' + file + '. Переустанови игру из библиотеки PLAYDECK.');
    }
  }
  const executable = path.join(paths.directory, game.executable);

  const authToken = await readEncryptedSecret(authTokenPath);
  if (!authToken) throw new Error('Сначала войди в аккаунт PLAYDECK.');
  const launch = await accessApi('/v1/launch-tickets', {
    method: 'POST', token: authToken, body: { gameId }
  });
  const child = spawn(executable, [], {
    cwd: paths.directory,
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
    env: {
      ...process.env,
      PLAYDECK_LAUNCH_TICKET: launch.ticket,
      PLAYDECK_GAME_ID: gameId,
      PLAYDECK_ACCESS_API_URL: ACCESS_API_URL
    }
  });
  child.once('error', error => status('Не удалось запустить ' + game.title + ': ' + error.message, 'error', gameId));
  child.unref();
  return { launched: true };
}

async function openGamesFolder() {
  await fs.mkdir(gamesRoot, { recursive: true });
  const result = await shell.openPath(gamesRoot);
  if (result) throw new Error(result);
  return { opened: true };
}

async function openGameFolder(gameId) {
  const game = getGameConfig(gameId);
  const directory = getGamePaths(game).directory;
  if (!(await exists(directory))) throw new Error('Папка этой игры ещё не создана.');
  const result = await shell.openPath(directory);
  if (result) throw new Error(result);
  return { opened: true };
}

async function prepareLauncherUpdateFeed() {
  const apiUrl = 'https://api.github.com/repos/chernykh13/the-motel-game/releases?per_page=100';
  const response = await fetch(apiUrl, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'PLAYDECK-Launcher'
    }
  });
  if (!response.ok) {
    throw new Error('Не удалось получить список релизов PLAYDECK. Код: ' + response.status);
  }

  const releases = await response.json();
  const release = releases
    .filter(item =>
      !item.draft &&
      /^launcher-\\d+\\.\\d+\\.\\d+$/.test(item.tag_name || '') &&
      Array.isArray(item.assets) &&
      item.assets.some(asset => asset.name === 'latest.yml') &&
      item.assets.some(asset => asset.name === 'THE-MOTEL-Launcher-Setup.exe')
    )
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))[0];

  if (!release) throw new Error('Не найден опубликованный релиз PLAYDECK с файлами обновления.');
  autoUpdater.setFeedURL({
    provider: 'generic',
    url: 'https://github.com/chernykh13/the-motel-game/releases/download/' + release.tag_name + '/'
  });
  return release;
}

async function checkLauncherForUpdates() {
  await prepareLauncherUpdateFeed();
  return autoUpdater.checkForUpdates();
}

function configureAutoUpdater() {
  // Download only after the user chooses to update. The installer then replaces
  // PLAYDECK in place; games and userData live outside the application directory.
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;

  autoUpdater.on('checking-for-update', () => status('Проверяем обновления PLAYDECK…'));
  autoUpdater.on('update-available', info => {
    send('launcher:updater', { state: 'available', version: info.version });
    status('Доступно обновление PLAYDECK: ' + info.version, 'success');
    if (notifiedLauncherVersion !== info.version) {
      notifiedLauncherVersion = info.version;
      showDesktopNotification(
        'Доступно обновление PLAYDECK',
        'Новая версия ' + info.version + ' готова. Игры и их сохранения останутся на месте.'
      );
    }
  });
  autoUpdater.on('update-not-available', () => {
    send('launcher:updater', { state: 'current' });
    status('Установлена последняя версия PLAYDECK.', 'success');
  });
  autoUpdater.on('download-progress', progress => {
    send('launcher:updater', { state: 'downloading' });
    send('launcher:updater-progress', {
      percent: Math.round(progress.percent || 0),
      transferred: formatBytes(progress.transferred || 0),
      total: formatBytes(progress.total || 0)
    });
  });
  autoUpdater.on('update-downloaded', info => {
    launcherUpdateDownloadInProgress = false;
    send('launcher:updater', { state: 'downloaded', version: info.version });
    status('Обновление PLAYDECK скачано. Перезапусти лаунчер для установки.', 'success');
  });
  autoUpdater.on('error', error => {
    send('launcher:updater', { state: 'error', message: error.message });
    status('Ошибка обновления лаунчера: ' + error.message, 'error');
  });
}


function startUpdateMonitors() {
  const checkGames = async () => {
    try {
      const entries = await getCatalog();
      send('launcher:catalog-refresh', entries);
    } catch (error) {
      status('Не удалось проверить обновления игр: ' + error.message, 'error');
    }
  };

  // The renderer performs the first check. This one refreshes the catalog
  // after startup, then repeats while PLAYDECK is open.
  setTimeout(checkGames, 12000);
  gameUpdateTimer = setInterval(checkGames, 15 * 60 * 1000);
  if (gameUpdateTimer.unref) gameUpdateTimer.unref();

  if (app.isPackaged) {
    launcherUpdateTimer = setInterval(() => {
      checkLauncherForUpdates().catch(error => {
        send('launcher:updater', { state: 'error', message: error.message });
      });
    }, 30 * 60 * 1000);
    if (launcherUpdateTimer.unref) launcherUpdateTimer.unref();
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 980,
    minHeight: 650,
    backgroundColor: '#171a1f',
    title: 'PLAYDECK',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  await fs.mkdir(gamesRoot, { recursive: true });
  await fs.mkdir(downloadsRoot, { recursive: true });
  configureAutoUpdater();
  createWindow();

  if (app.isPackaged) {
    setTimeout(() => {
      checkLauncherForUpdates().catch(error => {
        send('launcher:updater', { state: 'error', message: error.message });
      });
    }, 3500);
  }
  startUpdateMonitors();
  startAccessMonitor();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('launcher:get-state', getLauncherState);
ipcMain.handle('launcher:get-catalog', getCatalog);
ipcMain.handle('launcher:check-game', (_event, gameId) => checkGameWithAccess(gameId));
ipcMain.handle('launcher:get-account-state', getAccountState);
ipcMain.handle('launcher:register', (_event, credentials) => authenticateAccount('/v1/auth/register', credentials));
ipcMain.handle('launcher:login', (_event, credentials) => authenticateAccount('/v1/auth/login', credentials));
ipcMain.handle('launcher:logout', logoutAccount);
ipcMain.handle('launcher:request-access', requestAccountAccess);
ipcMain.handle('launcher:admin-login', (_event, token) => adminLogin(token));
ipcMain.handle('launcher:admin-logout', adminLogout);
ipcMain.handle('launcher:admin-list-users', adminListUsers);
ipcMain.handle('launcher:admin-set-grants', (_event, userId, gameIds) => adminSetGrants(userId, gameIds));
ipcMain.handle('launcher:admin-revoke', (_event, userId, gameId) => adminRevoke(userId, gameId));
ipcMain.handle('launcher:install-game', (_event, gameId) => installGame(gameId));
ipcMain.handle('launcher:launch-game', (_event, gameId) => launchGame(gameId));
ipcMain.handle('launcher:open-games-folder', openGamesFolder);
ipcMain.handle('launcher:open-game-folder', (_event, gameId) => openGameFolder(gameId));

ipcMain.handle('launcher:check-launcher-update', async () => {
  if (!app.isPackaged) return { available: false, development: true };
  const result = await checkLauncherForUpdates();
  return {
    available: Boolean(result && result.isUpdateAvailable),
    version: result && result.updateInfo ? result.updateInfo.version : null
  };
});

ipcMain.handle('launcher:download-launcher-update', async () => {
  if (!app.isPackaged) throw new Error('Обновление доступно только в установленной версии PLAYDECK.');
  if (launcherUpdateInstallStarted) throw new Error('Установка обновления уже началась.');
  if (launcherUpdateDownloadInProgress) return { started: false, alreadyRunning: true };
  launcherUpdateDownloadInProgress = true;
  try {
    await autoUpdater.downloadUpdate();
    return { started: true };
  } catch (error) {
    launcherUpdateDownloadInProgress = false;
    throw error;
  }
});

ipcMain.handle('launcher:install-launcher-update', () => {
  if (!app.isPackaged) throw new Error('Обновление доступно только в установленной версии PLAYDECK.');
  if (launcherUpdateInstallStarted) return { started: false, alreadyRunning: true };
  launcherUpdateInstallStarted = true;
  // NSIS applies the update over the current installation and starts PLAYDECK again.
  // The game library and saves are stored in app.getPath('userData'), not in installDir.
  autoUpdater.quitAndInstall(false, true);
  return { started: true };
});
