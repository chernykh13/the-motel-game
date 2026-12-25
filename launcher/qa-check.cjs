const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = __dirname;
const mainSource = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const preloadSource = fs.readFileSync(path.join(root, 'preload.js'), 'utf8');
const rendererSource = fs.readFileSync(path.join(root, 'renderer.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const games = JSON.parse(fs.readFileSync(path.join(root, 'games.json'), 'utf8'));
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function extractFunction(source, start, end) {
  const startIndex = source.indexOf(start);
  assert.notEqual(startIndex, -1, 'Expected function was not found: ' + start);
  const endIndex = source.indexOf(end, startIndex);
  assert.notEqual(endIndex, -1, 'Function end marker was not found: ' + end);
  return source.slice(startIndex, endIndex);
}

const fetchLatestReleaseSource = extractFunction(
  mainSource,
  'async function fetchLatestRelease(game) {',
  '\nasync function checkGameUpdates'
);

async function callFetchLatestRelease(releases) {
  const sandbox = {
    fetch: async url => {
      assert.match(url, /api\.github\.com\/repos\/chernykh13\/the-motel-game\/releases\?per_page=50$/);
      return {
        ok: true,
        status: 200,
        json: async () => releases
      };
    }
  };
  vm.runInNewContext(
    fetchLatestReleaseSource + '\nthis.fetchLatestRelease = fetchLatestRelease;',
    sandbox
  );
  return sandbox.fetchLatestRelease({
    repository: 'chernykh13/the-motel-game',
    archiveName: 'THE_MOTEL-Windows-x64.zip'
  });
}

const installerRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'launcher-0.3.98',
  published_at: '2026-12-24T20:51:48Z',
  assets: [{ name: 'THE-MOTEL-Launcher-Setup.exe', browser_download_url: 'https://example.test/PLAYDECK.exe', size: 1200 }]
};

const legacyGameRelease = {
  draft: false,
  prerelease: false,
  tag_name: '0.2.94',
  name: 'Legacy bundled release',
  published_at: '2026-12-24T19:59:47Z',
  html_url: 'https://github.com/chernykh13/the-motel-game/releases/tag/0.2.94',
  body: 'GAME_VERSION=abc1234',
  assets: [{
    name: 'THE_MOTEL-Windows-x64.zip',
    browser_download_url: 'https://example.test/legacy.zip',
    size: 100,
    digest: 'sha256:' + 'a'.repeat(64)
  }]
};

const previewGameRelease = {
  draft: false,
  prerelease: true,
  tag_name: 'game-aaaaaaaa-173',
  name: 'Preview build',
  published_at: '2026-12-25T01:02:34Z',
  html_url: 'https://github.com/chernykh13/the-motel-game/releases/tag/game-aaaaaaaa-173',
  body: 'GAME_VERSION=aaaaaaaa',
  assets: [{
    name: 'THE_MOTEL-Windows-x64.zip',
    browser_download_url: 'https://example.test/preview.zip',
    size: 110,
    digest: 'sha256:' + 'b'.repeat(64)
  }]
};

const stableGameRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'game-bbbbbbbb-174',
  name: 'Stable Windows release',
  published_at: '2026-12-25T01:04:35Z',
  html_url: 'https://github.com/chernykh13/the-motel-game/releases/tag/game-bbbbbbbb-174',
  body: 'Stable release.\n\nGAME_VERSION=bbbbbbbb',
  assets: [{
    name: 'THE_MOTEL-Windows-x64.zip',
    browser_download_url: 'https://example.test/stable.zip',
    size: 120,
    digest: 'sha256:' + 'c'.repeat(64)
  }]
};

test('PLAYDECK selects the newest stable game-* release, ahead of older previews and legacy bundles', async () => {
  const draft = {
    ...stableGameRelease,
    draft: true,
    tag_name: 'game-cccccccc-999',
    published_at: '2026-12-25T03:00:00Z'
  };
  const release = await callFetchLatestRelease([
    legacyGameRelease,
    installerRelease,
    previewGameRelease,
    stableGameRelease,
    draft
  ]);

  assert.equal(release.tag, 'game-bbbbbbbb-174');
  assert.equal(release.gameVersion, 'bbbbbbbb');
  assert.equal(release.asset.url, 'https://example.test/stable.zip');
  assert.equal(release.asset.size, 120);
  assert.equal(release.asset.sha256, 'c'.repeat(64));
  assert.equal(release.releaseUrl, stableGameRelease.html_url);
});

test('PLAYDECK still supports the old stable release format when no game-* tag exists', async () => {
  const release = await callFetchLatestRelease([installerRelease, legacyGameRelease]);
  assert.equal(release.tag, '0.2.94');
  assert.equal(release.gameVersion, 'abc1234');
  assert.equal(release.asset.url, 'https://example.test/legacy.zip');
});

test('PLAYDECK falls back to the legacy release tag when no GAME_VERSION metadata exists', async () => {
  const legacyWithoutMetadata = {
    ...legacyGameRelease,
    tag_name: '0.2.93',
    body: 'Legacy packaged release without explicit game metadata.',
    assets: [{
      name: 'THE_MOTEL-Windows-x64.zip',
      browser_download_url: 'https://example.test/legacy-no-metadata.zip',
      size: 100,
      digest: 'sha256:' + 'd'.repeat(64)
    }]
  };
  const release = await callFetchLatestRelease([installerRelease, legacyWithoutMetadata]);
  assert.equal(release.tag, '0.2.93');
  assert.equal(release.gameVersion, '0.2.93');
});


test('PLAYDECK exposes a missing checksum so the installer can fail closed', async () => {
  const releaseWithoutDigest = {
    ...stableGameRelease,
    assets: [{
      name: 'THE_MOTEL-Windows-x64.zip',
      browser_download_url: 'https://example.test/no-digest.zip',
      size: 120
    }]
  };
  const release = await callFetchLatestRelease([releaseWithoutDigest]);
  assert.equal(release.asset.sha256, null);
  assert.match(mainSource, /Сервер не предоставил контрольную сумму архива/);
});

test('launcher renderer element IDs and preload IPC channels are wired to the main process', () => {
  const rendererIds = [...rendererSource.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)]
    .map(match => match[1]);
  const missingIds = [...new Set(rendererIds)].filter(id => !htmlSource.includes('id="' + id + '"'));
  assert.deepEqual(missingIds, [], 'Renderer expects missing HTML elements');

  const ipcChannels = [...preloadSource.matchAll(/ipcRenderer\.invoke\(['"]([^'"]+)['"]/g)]
    .map(match => match[1]);
  assert.ok(ipcChannels.length >= 8, 'Expected the preload bridge to expose launcher actions');
  for (const channel of ipcChannels) {
    assert.ok(
      mainSource.includes("ipcMain.handle('" + channel + "'") ||
      mainSource.includes('ipcMain.handle("' + channel + '"'),
      'No main-process handler for IPC channel: ' + channel
    );
  }
});

test('launcher self-update is guarded, in-place and restarts the updated app', () => {
  assert.match(mainSource, /autoUpdater\.autoDownload = false/);
  assert.match(mainSource, /launcherUpdateDownloadInProgress/);
  assert.match(mainSource, /autoUpdater\.quitAndInstall\(false, true\)/);
  assert.match(mainSource, /userData.*installDir|stored in app\.getPath\('userData'\)/s);
  assert.match(rendererSource, /Перезапустить и обновить/);
  assert.match(rendererSource, /state === 'downloading'/);
});

test('launcher package uses pinned stable dependencies and preserves the installer identity', () => {
  assert.equal(packageJson.dependencies['electron-updater'], '6.8.12');
  assert.equal(packageJson.dependencies['extract-zip'], '2.0.1');
  assert.equal(packageJson.devDependencies.electron, '45.8.2');
  assert.equal(packageJson.devDependencies['electron-builder'], '26.18.1');
  assert.equal(packageJson.build.appId, 'com.themotel.launcher');
  assert.equal(packageJson.build.artifactName, 'THE-MOTEL-Launcher-Setup.exe');
  assert.equal(packageJson.build.win.target[0].arch[0], 'x64');
  assert.equal(packageJson.build.nsis.deleteAppDataOnUninstall, false);
});

test('catalog rejects unsafe file names and game installation remains rollback-capable', () => {
  assert.match(mainSource, /path\.basename\(game\.archiveName\) !== game\.archiveName/);
  assert.ok(mainSource.includes("file.split(/[\\\\/]/).includes('..')"), 'Catalog must reject parent-directory paths');
  assert.match(mainSource, /Проверка установленной игры не пройдена/);
  const installStart = mainSource.indexOf('const previousInfo = await fs.readFile(paths.infoPath)');
  const requiredVerification = mainSource.indexOf('const installedState = await getGameLocalState(game)', installStart);
  const backupRemoval = mainSource.indexOf('await fs.rm(paths.backupDirectory', installStart);
  assert.ok(installStart >= 0, 'Installer should snapshot previous install metadata');
  assert.ok(requiredVerification > installStart, 'New installation must be checked before promotion is final');
  assert.ok(backupRemoval > requiredVerification, 'Previous install backup must remain until the new install verifies');
});

test('game catalogue maps each game to its own Windows executable and data file', () => {
  assert.ok(Array.isArray(games) && games.length > 0);
  const expected = {
    'the-motel': { executable: 'THE_MOTEL.exe', data: 'THE_MOTEL.pck' },
    'little-farm': { executable: 'LITTLE_FARM.exe', data: 'LITTLE_FARM.pck' }
  };
  const ids = new Set();
  for (const game of games) {
    assert.ok(game.id && !ids.has(game.id), 'Game IDs must be unique');
    ids.add(game.id);
    assert.ok(game.repository && game.archiveName && game.executable);
    assert.ok(Array.isArray(game.requiredFiles));
    assert.ok(expected[game.id], 'Unexpected game in the public catalogue: ' + game.id);
    assert.equal(game.executable, expected[game.id].executable);
    assert.ok(game.requiredFiles.includes(expected[game.id].data));
  }
});

test('server-side access checks protect install and launch actions', () => {
  assert.match(mainSource, /async function requireGameAccess\(gameId\)/);
  assert.match(mainSource, /await requireGameAccess\(gameId\)/);
  assert.match(mainSource, /\/v1\/launch-tickets/);
  assert.match(mainSource, /PLAYDECK_LAUNCH_TICKET/);
  assert.match(preloadSource, /launcher:admin-set-grants/);
  assert.match(preloadSource, /launcher:access-notification/);
  assert.match(rendererSource, /onAccessNotification/);
  assert.match(rendererSource, /data-admin-save/);
  assert.match(htmlSource, /data-view="access"/);
});

test('both exported games require a short-lived single-use PLAYDECK launch ticket', () => {
  const motelGate = fs.readFileSync(path.join(root, '..', 'godot', 'scripts', 'access_gate.gd'), 'utf8');
  const farmGate = fs.readFileSync(path.join(root, '..', 'little-farm', 'scripts', 'access_gate.gd'), 'utf8');
  assert.match(motelGate, /EXPECTED_GAME_ID := "the-motel"/);
  assert.match(farmGate, /EXPECTED_GAME_ID := "little-farm"/);
  assert.match(motelGate, /\/v1\/launch-tickets\/consume/);
  assert.match(farmGate, /\/v1\/launch-tickets\/consume/);
  assert.match(motelGate, /PLAYDECK_LAUNCH_TICKET/);
  assert.match(farmGate, /PLAYDECK_LAUNCH_TICKET/);
  assert.match(fs.readFileSync(path.join(root, '..', 'access-api', 'server.js'), 'utf8'), /used_at IS NULL AND expires_at > now\(\)/);
});


test('PLAYDECK self-updater selects launcher-tagged releases instead of the newest game release', () => {
  assert.ok(mainSource.includes('async function prepareLauncherUpdateFeed()'));
  assert.ok(mainSource.includes('/^launcher-\\\\d+\\\\.\\\\d+\\\\.\\\\d+$/'));
  assert.ok(mainSource.includes("provider: 'generic'"));
  assert.ok(mainSource.includes("asset.name === 'latest.yml'"));
  assert.ok(mainSource.includes("asset.name === 'THE-MOTEL-Launcher-Setup.exe'"));
  assert.ok(mainSource.includes('async function checkLauncherForUpdates()'));
  assert.equal([...mainSource.matchAll(/autoUpdater\\.checkForUpdates\\(\\)/g)].length, 1);
});
