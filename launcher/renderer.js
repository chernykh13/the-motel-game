const mainAction = document.getElementById('main-action');
const statusLine = document.getElementById('status-line');
const progressWrap = document.getElementById('progress-wrap');
const progressBar = document.getElementById('progress-bar');
const progressValue = document.getElementById('progress-value');
const progressLabel = document.getElementById('progress-label');
const updateButton = document.getElementById('check-updates');

let gameState = null;
let gameCheck = null;
let launcherUpdateState = 'unknown';

function setStatus(message, kind) {
  statusLine.textContent = message;
  statusLine.dataset.kind = kind || 'info';
}
function setProgress(phase, percent, detail) {
  progressWrap.hidden = false;
  progressBar.style.width = percent + '%';
  progressValue.textContent = percent + '%';
  progressLabel.textContent = phase === 'download' ? 'ЗАГРУЗКА ИГРЫ' : phase === 'verify' ? 'ПРОВЕРКА АРХИВА' : phase === 'extract' ? 'РАСПАКОВКА' : phase === 'launcher' ? 'ОБНОВЛЕНИЕ ЛАУНЧЕРА' : 'ГОТОВО';
  if (detail) setStatus(detail);
  if (phase === 'complete') {
    progressValue.textContent = 'ГОТОВО';
    setTimeout(() => { progressWrap.hidden = true; }, 1800);
  }
}
function render() {
  if (!gameState) return;
  document.getElementById('app-version').textContent = 'LAUNCHER ' + gameState.launcherVersion;
  if (!gameCheck) return;
  document.getElementById('game-version').textContent = gameCheck.latestRelease || 'Нет релиза';
  if (gameCheck.installed && !gameCheck.updateAvailable) {
    mainAction.textContent = 'ЗАПУСТИТЬ THE MOTEL';
    mainAction.dataset.mode = 'launch';
    setStatus('Игра установлена и готова к запуску.', 'success');
  } else if (gameCheck.installed && gameCheck.updateAvailable) {
    mainAction.textContent = 'ОБНОВИТЬ ИГРУ';
    mainAction.dataset.mode = 'install';
    setStatus('Доступна новая версия игры.', 'success');
  } else {
    mainAction.textContent = 'УСТАНОВИТЬ ИГРУ';
    mainAction.dataset.mode = 'install';
    setStatus('Скачай игру, чтобы начать смену.');
  }
  mainAction.disabled = false;
}
async function refresh() {
  mainAction.disabled = true;
  mainAction.textContent = 'ПРОВЕРКА…';
  try {
    gameState = await window.launcher.getState();
    gameCheck = await window.launcher.checkGame();
    const notes = String(gameCheck.releaseNotes || '').replace(/GAME_VERSION=[a-f0-9]+/i, '').trim();
    document.getElementById('release-notes').textContent = notes || 'Для этой сборки пока нет заметок.';
    render();
  } catch (error) {
    mainAction.disabled = true;
    mainAction.textContent = 'СЕРВЕР НЕДОСТУПЕН';
    setStatus(error.message || 'Не удалось проверить обновления.', 'error');
  }
}
mainAction.addEventListener('click', async () => {
  if (!gameCheck) return;
  mainAction.disabled = true;
  try {
    if (mainAction.dataset.mode === 'launch') {
      await window.launcher.launchGame();
      setStatus('Игра запускается…', 'success');
    } else {
      mainAction.textContent = 'УСТАНОВКА…';
      await window.launcher.installGame();
      await refresh();
    }
  } catch (error) {
    setStatus(error.message || 'Не удалось выполнить действие.', 'error');
    mainAction.disabled = false;
  }
});
updateButton.addEventListener('click', async () => {
  updateButton.disabled = true;
  try {
    if (launcherUpdateState === 'available') {
      await window.launcher.downloadLauncherUpdate();
      setStatus('Загружаем обновление лаунчера…');
      return;
    }
    if (launcherUpdateState === 'downloaded') {
      await window.launcher.installLauncherUpdate();
      return;
    }
    setStatus('Проверяем игру и лаунчер…');
    await refresh();
    const result = await window.launcher.checkLauncherUpdate();
    if (result.available) setStatus('Доступно обновление лаунчера: ' + result.version, 'success');
    else if (result.development) setStatus('Проверка обновления лаунчера работает в установленной версии.', 'info');
    else setStatus('Игра и лаунчер проверены.', 'success');
  } catch (error) {
    setStatus(error.message || 'Не удалось проверить обновления.', 'error');
  } finally {
    updateButton.disabled = false;
  }
});
window.launcher.onProgress(progress => setProgress(progress.phase, progress.percent, progress.detail));
window.launcher.onStatus(payload => setStatus(payload.message, payload.kind));
window.launcher.onUpdater(payload => {
  if (payload.state === 'available') {
    launcherUpdateState = 'available';
    updateButton.textContent = 'СКАЧАТЬ ОБНОВЛЕНИЕ ЛАУНЧЕРА';
    setStatus('Доступна новая версия лаунчера: ' + payload.version, 'success');
  } else if (payload.state === 'downloaded') {
    launcherUpdateState = 'downloaded';
    updateButton.textContent = 'ПЕРЕЗАПУСТИТЬ И ОБНОВИТЬ';
    setStatus('Обновление лаунчера скачано. Нажми кнопку для установки.', 'success');
  } else if (payload.state === 'current') {
    launcherUpdateState = 'current';
  } else if (payload.state === 'error') {
    setStatus('Обновление лаунчера: ' + payload.message, 'error');
  }
});
window.launcher.onUpdaterProgress(progress => setProgress('launcher', progress.percent, progress.transferred + ' / ' + progress.total));
refresh();