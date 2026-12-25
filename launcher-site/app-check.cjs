const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

function createElement() {
  const attributes = {};
  const listeners = {};
  return {
    textContent: '',
    href: '',
    attributes,
    listeners,
    classList: {
      add(name) { this[name] = true; },
      remove(name) { delete this[name]; }
    },
    setAttribute(name, value) { attributes[name] = value; },
    removeAttribute(name) { delete attributes[name]; },
    addEventListener(name, callback) { listeners[name] = callback; }
  };
}

async function runWebsite(releases, fetchFailure = null) {
  const ids = [
    'download-launcher',
    'release-status',
    'launcher-version',
    'latest-version',
    'game-version',
    'release-date',
    'launcher-size',
    'release-notes',
    'release-link'
  ];
  const elements = Object.fromEntries(ids.map(id => [id, createElement()]));
  let requestedUrl = '';

  const context = {
    document: {
      getElementById(id) {
        assert.ok(elements[id], 'Unexpected website element: ' + id);
        return elements[id];
      }
    },
    fetch: async url => {
      requestedUrl = url;
      if (fetchFailure) throw fetchFailure;
      return { ok: true, status: 200, json: async () => releases };
    }
  };

  vm.runInNewContext(source, context);
  await new Promise(resolve => setImmediate(resolve));
  return { elements, requestedUrl };
}

const launcherRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'launcher-0.3.98',
  published_at: '2026-12-24T20:51:48Z',
  html_url: 'https://github.com/chernykh13/the-motel-game/releases/tag/launcher-0.3.98',
  body: 'PLAYDECK launcher update.',
  assets: [{
    name: 'THE-MOTEL-Launcher-Setup.exe',
    browser_download_url: 'https://example.test/PLAYDECK.exe',
    size: 121874406
  }]
};

const latestGameRelease = {
  draft: false,
  prerelease: true,
  tag_name: 'game-684af90-157',
  published_at: '2026-12-24T23:43:35Z',
  html_url: 'https://github.com/chernykh13/the-motel-game/releases/tag/game-684af90-157',
  body: 'THE MOTEL Windows x64 game build.\n\nGAME_VERSION=684af90\n\nThis is a game-only update.',
  assets: [{ name: 'THE_MOTEL-Windows-x64.zip', browser_download_url: 'https://example.test/game.zip' }]
};

const stableGameRelease = {
  draft: false,
  prerelease: false,
  tag_name: 'game-9444767-174',
  published_at: '2026-12-25T01:04:35Z',
  html_url: 'https://github.com/chernykh13/the-motel-game/releases/tag/game-9444767-174',
  body: 'Stable Windows x64 release of THE MOTEL.\\n\\nGAME_VERSION=9444767\\n\\nThis release includes the game only.',
  assets: [{ name: 'THE_MOTEL-Windows-x64.zip', browser_download_url: 'https://example.test/stable-game.zip', size: 30361732 }]
};

test('website chooses the newest stable or preview game-* build and the stable PLAYDECK installer independently', async () => {
  const olderGameRelease = {
    ...latestGameRelease,
    tag_name: 'game-1111111-150',
    published_at: '2026-12-20T12:00:00Z'
  };
  const draftGameRelease = {
    ...latestGameRelease,
    draft: true,
    tag_name: 'game-9999999-999',
    published_at: '2026-12-25T01:00:00Z'
  };
  const { elements, requestedUrl } = await runWebsite([
    olderGameRelease,
    launcherRelease,
    latestGameRelease,
    stableGameRelease,
    draftGameRelease
  ]);

  assert.match(requestedUrl, /\/releases\?per_page=50$/);
  assert.equal(elements['download-launcher'].href, 'https://example.test/PLAYDECK.exe');
  assert.equal(elements['download-launcher'].textContent, 'СКАЧАТЬ PLAYDECK');
  assert.equal(elements['launcher-version'].textContent, 'launcher-0.3.98');
  assert.equal(elements['latest-version'].textContent, 'game-9444767-174');
  assert.equal(elements['game-version'].textContent, '9444767');
  assert.equal(elements['release-link'].href, stableGameRelease.html_url);
  assert.match(elements['release-notes'].textContent, /Stable Windows x64 release/);
  assert.doesNotMatch(elements['release-notes'].textContent, /GAME_VERSION=/);
  assert.equal(elements['launcher-size'].textContent, '116.2 МБ');
});

test('website remains usable when only the stable launcher release is available', async () => {
  const { elements } = await runWebsite([launcherRelease]);
  assert.equal(elements['download-launcher'].href, 'https://example.test/PLAYDECK.exe');
  assert.equal(elements['launcher-version'].textContent, 'launcher-0.3.98');
  assert.equal(elements['latest-version'].textContent, 'ЕЩЁ НЕТ СБОРКИ');
  assert.equal(elements['game-version'].textContent, '—');
  assert.equal(elements['release-link'].href, launcherRelease.html_url);
});


test('website falls back to the official releases page when the version API is unavailable', async () => {
  const { elements } = await runWebsite([], new Error('network unavailable'));
  const releasesUrl = 'https://github.com/chernykh13/the-motel-game/releases';
  assert.equal(elements['download-launcher'].href, releasesUrl);
  assert.equal(elements['download-launcher'].textContent, 'ОТКРЫТЬ СТРАНИЦУ РЕЛИЗОВ');
  assert.equal(elements['download-launcher'].attributes['aria-disabled'], 'false');
  assert.equal(elements['download-launcher'].classList.disabled, undefined);
  assert.equal(elements['download-launcher'].attributes.target, '_blank');
  assert.equal(elements['release-link'].href, releasesUrl);
  assert.match(elements['release-status'].textContent, /network unavailable/);
});

test('website does not label the launcher as a game build when the game release is missing', async () => {
  const { elements } = await runWebsite([launcherRelease]);
  assert.equal(elements['launcher-version'].textContent, 'launcher-0.3.98');
  assert.equal(elements['latest-version'].textContent, 'ЕЩЁ НЕТ СБОРКИ');
  assert.equal(elements['release-date'].textContent, '24 декабря 2026 г.');
});


test('website also displays a stable game-* release without any prerelease flag', async () => {
  const { elements } = await runWebsite([launcherRelease, stableGameRelease]);
  assert.equal(elements['latest-version'].textContent, 'game-9444767-174');
  assert.equal(elements['game-version'].textContent, '9444767');
  assert.equal(elements['release-link'].href, stableGameRelease.html_url);
  assert.equal(elements['download-launcher'].href, 'https://example.test/PLAYDECK.exe');
});
