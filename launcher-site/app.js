(() => {
  const repository = 'chernykh13/the-motel-game';
  const apiUrl = 'https://api.github.com/repos/' + repository + '/releases/latest';
  const launcherAssetName = 'THE-MOTEL-Launcher-Setup.exe';
  const download = document.getElementById('download-launcher');
  const status = document.getElementById('release-status');
  const latestVersion = document.getElementById('latest-version');
  const gameVersion = document.getElementById('game-version');
  const releaseDate = document.getElementById('release-date');
  const launcherSize = document.getElementById('launcher-size');
  const notes = document.getElementById('release-notes');

  function formatBytes(bytes) {
    if (!bytes) return '—';
    return (bytes / 1024 / 1024).toFixed(1) + ' МБ';
  }
  function formatDate(value) {
    if (!value) return '—';
    try {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
    } catch { return '—'; }
  }
  async function loadRelease() {
    try {
      const response = await fetch(apiUrl, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error('Сборка пока не опубликована');
      const release = await response.json();
      const assets = release.assets || [];
      const launcher = assets.find(asset => asset.name === launcherAssetName);
      const game = assets.find(asset => asset.name === 'THE_MOTEL-Windows-x64.zip');
      if (!launcher) throw new Error('Установщик лаунчера ещё не загружен');

      download.href = launcher.browser_download_url;
      download.classList.remove('disabled');
      download.setAttribute('aria-disabled', 'false');
      download.textContent = 'СКАЧАТЬ ЛАУНЧЕР';
      download.setAttribute('download', launcherAssetName);

      latestVersion.textContent = release.tag_name || '—';
      const gameMatch = String(release.body || '').match(/GAME_VERSION=([a-f0-9]+)/i);
      gameVersion.textContent = gameMatch ? gameMatch[1] : '—';
      releaseDate.textContent = formatDate(release.published_at);
      launcherSize.textContent = formatBytes(launcher.size);
      status.textContent = 'Последняя версия доступна · ' + (release.tag_name || '');
      document.getElementById('release-link').href = release.html_url || 'https://github.com/' + repository + '/releases';
      const body = String(release.body || '').replace(/GAME_VERSION=[a-f0-9]+/ig, '').trim();
      notes.textContent = body || (game ? 'Последняя сборка игры доступна для установки через лаунчер.' : 'Для этой версии пока нет заметок.');
    } catch (error) {
      latestVersion.textContent = 'СКОРО';
      gameVersion.textContent = '—';
      status.textContent = error.message || 'Не удалось подключиться к серверу обновлений.';
      notes.textContent = 'Новая сборка появится здесь после публикации.';
      download.textContent = 'СБОРКА ГОТОВИТСЯ';
      download.classList.add('disabled');
      download.setAttribute('aria-disabled', 'true');
      download.addEventListener('click', event => event.preventDefault(), { once: true });
    }
  }
  loadRelease();
})();