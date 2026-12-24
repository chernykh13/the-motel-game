(() => {
  const repository = 'chernykh13/the-motel-game';
  const apiUrl = 'https://api.github.com/repos/' + repository + '/releases?per_page=50';
  const launcherAssetName = 'THE-MOTEL-Launcher-Setup.exe';
  const gameAssetName = 'THE_MOTEL-Windows-x64.zip';
  const download = document.getElementById('download-launcher');
  const status = document.getElementById('release-status');
  const latestVersion = document.getElementById('latest-version');
  const gameVersion = document.getElementById('game-version');
  const releaseDate = document.getElementById('release-date');
  const launcherSize = document.getElementById('launcher-size');
  const notes = document.getElementById('release-notes');
  const releaseLink = document.getElementById('release-link');

  function formatBytes(bytes) {
    if (!bytes) return '—';
    return (bytes / 1024 / 1024).toFixed(1) + ' МБ';
  }

  function formatDate(value) {
    if (!value) return '—';
    try {
      return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date(value));
    } catch {
      return '—';
    }
  }

  function newestRelease(releases, predicate) {
    return releases
      .filter(release => !release.draft && predicate(release))
      .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))[0] || null;
  }

  function readGameVersion(release) {
    if (!release) return '—';
    const bodyMatch = String(release.body || '').match(/GAME_VERSION=([a-f0-9._-]+)/i);
    if (bodyMatch) return bodyMatch[1];
    const tagMatch = String(release.tag_name || '').match(/^game-([a-f0-9]+)-\d+$/i);
    return tagMatch ? tagMatch[1] : '—';
  }

  async function loadRelease() {
    try {
      const response = await fetch(apiUrl, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (!response.ok) throw new Error('Не удалось получить список сборок. Код: ' + response.status);

      const releases = await response.json();
      if (!Array.isArray(releases)) throw new Error('Сервер вернул неверный список релизов.');

      // PLAYDECK and the game use separate release channels.
      const launcherRelease = newestRelease(releases, release =>
        !release.prerelease &&
        Array.isArray(release.assets) &&
        release.assets.some(asset => asset.name === launcherAssetName)
      );
      if (!launcherRelease) throw new Error('Установщик PLAYDECK ещё не опубликован.');

      const gameRelease = newestRelease(releases, release =>
        release.prerelease &&
        /^game-/.test(String(release.tag_name || '')) &&
        Array.isArray(release.assets) &&
        release.assets.some(asset => asset.name === gameAssetName)
      );

      const launcherAsset = launcherRelease.assets.find(asset => asset.name === launcherAssetName);
      download.href = launcherAsset.browser_download_url;
      download.classList.remove('disabled');
      download.setAttribute('aria-disabled', 'false');
      download.textContent = 'СКАЧАТЬ ЛАУНЧЕР';
      download.setAttribute('download', launcherAssetName);

      latestVersion.textContent = gameRelease
        ? (gameRelease.tag_name || '—')
        : (launcherRelease.tag_name || '—');
      gameVersion.textContent = readGameVersion(gameRelease);
      releaseDate.textContent = formatDate(
        gameRelease ? gameRelease.published_at : launcherRelease.published_at
      );
      launcherSize.textContent = formatBytes(launcherAsset.size);

      status.textContent = gameRelease
        ? 'Игра и лаунчер доступны · ' + gameRelease.tag_name
        : 'PLAYDECK доступен · ' + launcherRelease.tag_name;

      releaseLink.href = (gameRelease && gameRelease.html_url) ||
        launcherRelease.html_url ||
        'https://github.com/' + repository + '/releases';

      const notesSource = gameRelease || launcherRelease;
      const body = String(notesSource.body || '')
        .replace(/^GAME_VERSION=[a-f0-9._-]+\s*$/gim, '')
        .trim();
      notes.textContent = body || 'Для этой версии пока нет заметок к обновлению.';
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