(() => {
  const repository = 'chernykh13/the-motel-game';
  const releasesUrl = 'https://github.com/' + repository + '/releases';
  const apiUrl = 'https://api.github.com/repos/' + repository + '/releases?per_page=50';
  const launcherAssetName = 'THE-MOTEL-Launcher-Setup.exe';
  const gameAssetName = 'THE_MOTEL-Windows-x64.zip';

  const download = document.getElementById('download-launcher');
  const status = document.getElementById('release-status');
  const launcherVersion = document.getElementById('launcher-version');
  const latestVersion = document.getElementById('latest-version');
  const gameVersion = document.getElementById('game-version');
  const releaseDate = document.getElementById('release-date');
  const launcherSize = document.getElementById('launcher-size');
  const notes = document.getElementById('release-notes');
  const releaseLink = document.getElementById('release-link');

  function formatBytes(bytes) {
    if (!Number.isFinite(Number(bytes)) || Number(bytes) <= 0) return '—';
    return (Number(bytes) / 1024 / 1024).toFixed(1) + ' МБ';
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  }

  function newestRelease(releases, predicate) {
    return releases
      .filter(release => !release.draft && predicate(release))
      .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))[0] || null;
  }

  function assetFor(release, name) {
    return release && Array.isArray(release.assets)
      ? release.assets.find(asset => asset.name === name) || null
      : null;
  }

  function readGameVersion(release) {
    if (!release) return '—';
    const bodyMatch = String(release.body || '').match(/GAME_VERSION=([a-f0-9._-]+)/i);
    if (bodyMatch) return bodyMatch[1];
    const tagMatch = String(release.tag_name || '').match(/^game-([a-f0-9]+)-\d+$/i);
    return tagMatch ? tagMatch[1] : '—';
  }

  function cleanNotes(value) {
    return String(value || '')
      .replace(/^GAME_VERSION=[a-f0-9._-]+\s*$/gim, '')
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/^\s*[-*]\s+/gm, '• ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\r\n/g, '\n')
      .trim()
      .slice(0, 2400);
  }

  function setDownloadLink(url, label, isFile) {
    download.href = url;
    download.classList.remove('disabled');
    download.setAttribute('aria-disabled', 'false');
    download.textContent = label;
    if (isFile) {
      download.setAttribute('download', launcherAssetName);
      download.removeAttribute('target');
    } else {
      download.removeAttribute('download');
      download.setAttribute('target', '_blank');
      download.setAttribute('rel', 'noopener noreferrer');
    }
  }

  async function loadRelease() {
    try {
      const response = await fetch(apiUrl, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (!response.ok) {
        throw new Error('Сервис версий временно недоступен. Код: ' + response.status);
      }

      const releases = await response.json();
      if (!Array.isArray(releases)) {
        throw new Error('Сервис версий вернул неверный ответ.');
      }

      // PLAYDECK and the game are published independently.
      const launcherRelease = newestRelease(releases, release =>
        !release.prerelease && Boolean(assetFor(release, launcherAssetName))
      );
      // A game-* release remains the game channel whether it is a
      // prerelease candidate or a stable public release.
      const gameRelease = newestRelease(releases, release =>
        /^game-/.test(String(release.tag_name || '')) &&
        Boolean(assetFor(release, gameAssetName))
      );

      if (!launcherRelease) {
        throw new Error('Пока не найден опубликованный установщик PLAYDECK.');
      }

      const launcherAsset = assetFor(launcherRelease, launcherAssetName);
      setDownloadLink(launcherAsset.browser_download_url, 'СКАЧАТЬ PLAYDECK', true);

      launcherVersion.textContent = launcherRelease.tag_name || '—';
      latestVersion.textContent = gameRelease ? (gameRelease.tag_name || '—') : 'ЕЩЁ НЕТ СБОРКИ';
      gameVersion.textContent = readGameVersion(gameRelease);
      releaseDate.textContent = formatDate(
        (gameRelease && gameRelease.published_at) || launcherRelease.published_at
      );
      launcherSize.textContent = formatBytes(launcherAsset.size);

      status.textContent = gameRelease
        ? 'PLAYDECK и THE MOTEL доступны для установки · ' + launcherRelease.tag_name
        : 'PLAYDECK доступен · сборка игры появится отдельно';

      releaseLink.href = (gameRelease && gameRelease.html_url) ||
        launcherRelease.html_url || releasesUrl;
      notes.textContent = cleanNotes((gameRelease && gameRelease.body) || launcherRelease.body) ||
        'Для этой версии пока нет заметок к обновлению.';
    } catch (error) {
      launcherVersion.textContent = 'ПРОВЕРКА НЕДОСТУПНА';
      latestVersion.textContent = '—';
      gameVersion.textContent = '—';
      releaseDate.textContent = '—';
      launcherSize.textContent = '—';
      status.textContent = error.message || 'Не удалось проверить последнюю версию.';
      notes.textContent = 'Автоматическая проверка временно недоступна. Открой страницу релизов GitHub: там размещаются официальные установщики и архивы игры.';
      setDownloadLink(releasesUrl, 'ОТКРЫТЬ СТРАНИЦУ РЕЛИЗОВ', false);
      releaseLink.href = releasesUrl;
    }
  }

  loadRelease();
})();
