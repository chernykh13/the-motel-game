const page = document.getElementById('page-content');
const search = document.getElementById('global-search');
const updateButton = document.getElementById('launcher-update');
const updateLabel = document.getElementById('launcher-update-label');
const updateDot = document.getElementById('launcher-update-indicator');
const toastRegion = document.getElementById('toast-region');

let state = null;
let games = [];
let view = 'home';
let selectedGameId = null;
let filter = 'all';
let query = '';
let updaterState = 'unknown';
let updaterVersion = null;
let refreshing = false;
let accountState = null;
let adminUsers = [];
let adminAuthenticated = false;
const announcedGameUpdates = new Map();
const downloads = new Map();
const recent = [];

const pageTitles = {
  home: 'Главная',
  catalog: 'Каталог',
  library: 'Библиотека',
  downloads: 'Загрузки',
  updates: 'Обновления',
  settings: 'Настройки',
  detail: 'Об игре',
  access: 'Доступ и аккаунт'
};

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function toast(message, type = 'info') {
  const item = document.createElement('div');
  item.className = 'toast ' + type;
  item.textContent = message;
  toastRegion.appendChild(item);
  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(5px)';
    setTimeout(() => item.remove(), 220);
  }, 3600);
}

function bytes(value) {
  const size = Number(value || 0);
  if (!size) return '—';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const i = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
  return (size / Math.pow(1024, i)).toFixed(i ? 1 : 0) + ' ' + units[i];
}

function date(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '—' :
    new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(parsed);
}

function cleanNotes(value) {
  return String(value || '').replace(/GAME_VERSION=[a-f0-9._-]+/ig, '').replace(/\r/g, '').trim();
}

function game(id) {
  return games.find(item => item.id === id) || null;
}

function busy(id) {
  return downloads.has(id);
}

function actionLabel(item) {
  if (!item.accessGranted) return 'Получить доступ';
  if (busy(item.id)) return 'Загрузка…';
  if (!item.online && !item.installed) return 'Проверить';
  if (item.installed && item.updateAvailable) return 'Обновить';
  return item.installed ? 'Играть' : 'Установить';
}

function status(item) {
  if (!item.accessGranted) return { text: item.accessStatus === 'pending' ? 'Ожидает доступа' : 'Доступ закрыт', cls: 'offline' };
  if (!item.online && !item.installed) return { text: 'Нет связи', cls: 'offline' };
  if (item.installed && item.updateAvailable) return { text: 'Обновление', cls: 'update' };
  if (item.installed) return { text: 'Установлена', cls: 'installed' };
  if (!item.online) return { text: 'Офлайн', cls: 'offline' };
  return { text: 'Доступна', cls: '' };
}

function art(item, extra = '') {
  const motel = item.coverStyle === 'motel';
  const farm = item.coverStyle === 'farm';
  const style = motel ? 'art-motel' : (farm ? 'art-farm' : 'art-default');
  const artwork = motel
    ? '<div class="art-moon"></div><div class="art-building"><div class="art-roof"></div>' +
      '<div class="art-sign">MOTEL<small>VACANCY</small></div><div class="art-windows">' +
      '<span class="art-window lit"></span><span class="art-window"></span><span class="art-window"></span>' +
      '<span class="art-window lit"></span></div></div><div class="art-road"></div><div class="art-grain"></div>'
    : (farm
      ? '<div class="farm-sun"></div><div class="farm-hills"></div><div class="farm-house"><i></i><b></b></div>' +
        '<div class="farm-field"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="farm-tree"><i></i></div><div class="farm-art-title">LITTLE FARM</div>'
      : '<div class="art-default-lines"></div><div class="art-default-shape"></div>' +
        '<span class="art-default-title">' + esc(item.title) + '</span>');
  return '<div class="game-art ' + style + ' ' + esc(extra) +
    '" role="img" aria-label="Обложка игры ' + esc(item.title) + '">' + artwork + '</div>';
}

function primaryAction(item, extra = '') {
  const label = actionLabel(item);
  const icon = !item.accessGranted ? 'key.svg' : (label === 'Играть' ? 'play-outline.svg' : 'download.svg');
  return '<button class="primary-button ' + esc(extra) + '" type="button" data-game-action="' + esc(item.id) +
    '" ' + (busy(item.id) ? 'disabled' : '') + '><img src="assets/icons/' + icon +
    '" alt=""><span>' + esc(label) + '</span></button>';
}

function card(item) {
  const state = status(item);
  const tags = Array.isArray(item.genres) ? item.genres.slice(0, 3).join(' · ') : '';
  return '<article class="game-card" data-game-id="' + esc(item.id) + '">' + art(item) +
    '<div class="game-card-body"><div class="game-card-title-row"><h3>' + esc(item.title) +
    '</h3><span class="game-status ' + state.cls + '">' + esc(state.text) + '</span></div>' +
    '<p>' + esc(item.description || item.subtitle || '') + '</p><div class="game-card-footer">' +
    '<span class="game-card-genres">' + esc(tags) + '</span><button class="game-card-action" type="button" data-open-game="' +
    esc(item.id) + '">Подробнее</button></div><div class="game-card-actions">' + primaryAction(item, 'card-action') +
    '</div></div></article>';
}

function filtered(list = games) {
  let result = list.slice();
  if (filter === 'installed') result = result.filter(item => item.installed);
  if (filter === 'available') result = result.filter(item => !item.installed);
  if (query.trim()) {
    const term = query.trim().toLocaleLowerCase('ru-RU');
    result = result.filter(item => [item.title, item.subtitle, item.description, ...(item.genres || [])]
      .join(' ').toLocaleLowerCase('ru-RU').includes(term));
  }
  return result;
}

function home() {
  const featured = games.find(item => item.featured) || games[0];
  const installed = games.filter(item => item.installed);
  const others = (installed.length ? installed : games).filter(item => item.id !== featured?.id);
  if (!featured) return catalogUnavailable();
  return '<div class="page-inner"><div class="page-intro"><div><h2>Игры — в одном месте</h2>' +
    '<p>Открывай, устанавливай и обновляй игры из одной библиотеки.</p></div>' +
    '<span class="connection-pill ' + (games.some(item => item.online) ? '' : 'offline') +
    '"><span class="platform-dot"></span>' + (games.some(item => item.online) ? 'Каталог доступен' : 'Офлайн-режим') +
    '</span></div><section class="hero-card"><div class="hero-copy"><span class="hero-kicker">В центре внимания</span>' +
    '<h2>' + esc(featured.title) + '</h2><p>' + esc(featured.description || 'Установи игру и запусти её из PLAYDECK.') +
    '</p><div class="hero-meta"><span class="meta-chip">' + esc(featured.subtitle || 'Игра из каталога') +
    '</span><span class="meta-chip">' + esc(featured.platform || 'Windows PC') + '</span></div>' +
    '<div class="hero-actions">' + primaryAction(featured) +
    '<button class="secondary-button" type="button" data-open-game="' + esc(featured.id) + '">Подробнее</button>' +
    '</div></div><div class="hero-art">' + art(featured, 'hero-artwork') + '</div></section>' +
    (others.length ? '<div class="section-row"><div><h2>' + (installed.length ? 'Другие игры библиотеки' : 'Другие игры каталога') +
    '</h2><p>Открой каталог, чтобы посмотреть все доступные игры.</p></div>' +
    '<button class="text-button" type="button" data-view="catalog">Открыть каталог →</button></div>' +
    '<div class="game-grid">' + others.slice(0, 4).map(card).join('') + '</div>' : '') + '</div>';
}

function catalogUnavailable() {
  return '<div class="page-inner"><div class="empty-state"><span class="empty-mark">' +
    '<img src="assets/icons/game-console.svg" alt=""></span><h3>Каталог пока недоступен</h3>' +
    '<p>Не удалось загрузить список игр. Проверь подключение и повтори попытку.</p>' +
    '<button class="primary-button" type="button" data-refresh>Повторить проверку</button></div></div>';
}

function catalog() {
  const items = filtered();
  return '<div class="page-inner"><div class="page-intro"><div><h2>Каталог игр</h2>' +
    '<p>Все игры, которые можно установить через PLAYDECK.</p></div>' +
    '<span class="connection-pill ' + (games.some(item => item.online) ? '' : 'offline') +
    '"><span class="platform-dot"></span>' + (games.some(item => item.online) ? 'Проверено' : 'Нет соединения') +
    '</span></div><div class="catalog-toolbar" role="group" aria-label="Фильтр игр">' +
    '<button class="filter-chip ' + (filter === 'all' ? 'active' : '') + '" data-filter="all">Все игры</button>' +
    '<button class="filter-chip ' + (filter === 'installed' ? 'active' : '') + '" data-filter="installed">Установленные</button>' +
    '<button class="filter-chip ' + (filter === 'available' ? 'active' : '') + '" data-filter="available">Не установлены</button>' +
    '<span class="catalog-count">' + items.length + ' из ' + games.length + ' · Установлено ' +
    games.filter(item => item.installed).length + '</span></div>' +
    (items.length ? '<div class="game-grid">' + items.map(card).join('') + '</div>' :
      '<div class="empty-state"><span class="empty-mark"><img src="assets/icons/search.svg" alt=""></span>' +
      '<h3>' + (query ? 'Ничего не найдено' : 'Здесь пока пусто') + '</h3>' +
      '<p>' + (query ? 'Попробуй изменить запрос или очистить строку поиска.' : 'Для выбранного фильтра пока нет игр.') + '</p>' +
      (query ? '<button class="secondary-button" data-clear-search>Очистить поиск</button>' : '') + '</div>') +
    '</div>';
}

function library() {
  const installed = games.filter(item => item.installed);
  return '<div class="page-inner"><div class="page-intro"><div><h2>Твоя библиотека</h2>' +
    '<p>Установленные игры и доступные для них обновления.</p></div>' +
    '<span class="catalog-count">' + installed.length + ' игр</span></div>' +
    (installed.length ? '<div class="game-grid">' + installed.map(card).join('') + '</div>' :
      '<div class="empty-state"><span class="empty-mark"><img src="assets/icons/media-library.svg" alt=""></span>' +
      '<h3>Библиотека пока пуста</h3><p>Установи игру из каталога. После загрузки она появится здесь.</p>' +
      '<button class="primary-button" data-view="catalog">Перейти в каталог</button></div>') + '</div>';
}

function phaseName(phase) {
  return ({ download: 'Загрузка', verify: 'Проверка файлов', extract: 'Установка',
    complete: 'Готово', error: 'Ошибка' })[phase] || 'Подготовка';
}

function downloadRow(item, isRecent = false) {
  const percent = Math.max(0, Math.min(100, Number(item.percent || 0)));
  const label = item.phase === 'error' ? 'Не завершено' :
    (item.phase === 'complete' ? 'Установлено' : phaseName(item.phase));
  const thumb = item.phase === 'complete' ? '<span class="download-thumb">OK</span>' :
    '<span class="download-thumb"><img src="assets/icons/download.svg" alt=""></span>';
  return '<article class="download-item">' + thumb + '<div class="download-main">' +
    '<div class="download-title-row"><strong>' + esc(item.title || 'Игра') + '</strong>' +
    '<span class="game-status ' + (item.phase === 'error' ? 'offline' : item.phase === 'complete' ? 'installed' : '') +
    '">' + label + '</span></div><div class="download-caption">' + esc(item.detail || '') + '</div>' +
    (isRecent ? '' : '<div class="download-progress-track"><div class="download-progress-fill" style="width:' + percent + '%"></div></div>') +
    '</div><div class="download-percent">' + (item.phase === 'complete' ? '100%' : item.phase === 'error' ? '—' : percent + '%') +
    '</div></article>';
}

function updatesView() {
  const pendingGames = games.filter(item => item.installed && item.online && item.updateAvailable);
  const hasLauncherUpdate = updaterState === 'available' || updaterState === 'downloading' || updaterState === 'downloaded';
  const gameRows = pendingGames.map(item => {
    return '<article class="update-item"><div class="update-icon game">G</div><div class="update-main">' +
      '<strong>' + esc(item.title) + '</strong><span>Установлена ' + esc(item.gameRelease || 'неизвестная версия') +
      ' · Доступна ' + esc(item.latestRelease || item.latestGameVersion) + '</span>' +
      '<small>Обновление игры — без переустановки PLAYDECK</small></div>' +
      '<button class="primary-button update-action" data-game-action="' + esc(item.id) + '">' +
      '<img src="assets/icons/download.svg" alt=""><span>Обновить игру</span></button></article>';
  }).join('');

  const launcherRow = hasLauncherUpdate
    ? '<article class="update-item"><div class="update-icon launcher">P</div><div class="update-main">' +
      '<strong>PLAYDECK</strong><span>' +
      (updaterState === 'downloaded' ? 'Обновление ' + esc(updaterVersion || '') + ' уже скачано' :
        updaterState === 'downloading' ? 'Загрузка обновления ' + esc(updaterVersion || '') :
          'Доступна версия ' + esc(updaterVersion || '')) +
      '</span><small>' + (updaterState === 'downloaded' ? 'Перезапусти PLAYDECK — обновление установится автоматически.' :
        updaterState === 'downloading' ? 'Можно продолжать пользоваться лаунчером, игры не затрагиваются.' :
          'Загрузи обновление, затем перезапусти лаунчер.') + '</small></div>' +
      '<button class="primary-button update-action" type="button" data-check-launcher-update">' +
      '<img src="assets/icons/update-now.svg" alt=""><span>' +
      (updaterState === 'downloaded' ? 'Перезапустить и обновить' :
        updaterState === 'downloading' ? 'Загрузка…' : 'Скачать обновление') +
      '</span></button></article>'
    : '<article class="update-item launcher-current"><div class="update-icon launcher">P</div>' +
      '<div class="update-main"><strong>PLAYDECK</strong><span>Лаунчер работает отдельно от обновлений игр</span>' +
      '<small>' + (updaterState === 'current' ? 'Установлена актуальная версия' : 'Статус версии будет проверен автоматически') +
      '</small></div><button class="secondary-button update-action" type="button" data-check-launcher-update>Проверить</button></article>';

  const empty = pendingGames.length === 0 && !hasLauncherUpdate;
  return '<div class="page-inner"><div class="page-intro"><div><h2>Обновления</h2>' +
    '<p>Игры и PLAYDECK обновляются независимо друг от друга.</p></div>' +
    '<button class="secondary-button" type="button" data-refresh>Проверить игры</button></div>' +
    '<div class="updates-section"><div class="section-row"><div><h2>Игры</h2><p>Обновление игры не требует обновления лаунчера.</p></div>' +
    '<span class="game-status ' + (pendingGames.length ? 'update' : 'installed') + '">' +
    pendingGames.length + ' доступно</span></div>' +
    (gameRows || '<div class="update-empty">Все установленные игры обновлены.</div>') +
    '</div><div class="updates-section"><div class="section-row"><div><h2>Лаунчер</h2>' +
    '<p>Обновление приложения устанавливается отдельно.</p></div></div>' + launcherRow + '</div>' +
    (empty ? '<div class="updates-footnote">При появлении новой версии PLAYDECK покажет системное уведомление. Проверка выполняется автоматически.</div>' : '') +
    '</div>';
}

function downloadView() {
  const active = Array.from(downloads.values());
  return '<div class="page-inner"><div class="page-intro"><div><h2>Загрузки и обновления</h2>' +
    '<p>Следи за установкой и обновлением игр в одном месте.</p></div><span class="catalog-count">' +
    active.length + ' активных</span></div>' +
    (active.length ? '<div class="download-list">' + active.map(item => downloadRow(item)).join('') + '</div>' :
      '<div class="empty-state"><span class="empty-mark"><img src="assets/icons/download.svg" alt=""></span>' +
      '<h3>Нет активных загрузок</h3><p>Прогресс появится здесь, когда начнётся установка или обновление игры.</p>' +
      '<button class="primary-button" data-view="catalog">Открыть каталог</button></div>') +
    (recent.length ? '<div class="section-row"><div><h2>Недавние операции</h2><p>Последние установки в этом сеансе.</p></div></div>' +
      '<div class="download-list">' + recent.slice(0, 5).map(item => downloadRow(item, true)).join('') + '</div>' : '') +
    '</div>';
}

function settings() {
  return '<div class="page-inner"><div class="page-intro"><div><h2>Настройки PLAYDECK</h2>' +
    '<p>Управление библиотекой и обновлениями приложения.</p></div></div><div class="settings-grid">' +
    '<section class="settings-panel"><div class="settings-panel-head"><span class="settings-icon"><img src="assets/icons/folder.svg" alt=""></span>' +
    '<div><h3>Папка с играми</h3><p class="supporting">Здесь хранятся установленные игры.</p></div></div>' +
    '<div class="path-row"><span class="path-value" title="' + esc(state?.gamesDirectory || '') + '">' +
    esc(state?.gamesDirectory || '—') + '</span><button class="tertiary-button" data-open-games-folder>Открыть</button></div>' +
    '<p class="settings-note">Игры хранятся отдельно от лаунчера. Удаление PLAYDECK не удаляет сохранения и установленные игры.</p></section>' +
    '<section class="settings-panel"><div class="settings-panel-head"><span class="settings-icon"><img src="assets/icons/update-now.svg" alt=""></span>' +
    '<div><h3>Обновления приложения</h3><p class="supporting">Проверка новой версии PLAYDECK.</p></div></div>' +
    '<div class="app-version-large">' + esc(state?.launcherVersion || '—') + '</div>' +
    '<p class="settings-note">Лаунчер проверяет обновления автоматически при запуске. Здесь можно запустить проверку вручную.</p>' +
    '<div class="detail-actions"><button class="secondary-button" data-check-launcher-update>Проверить обновления</button></div></section>' +
    '<section class="settings-panel wide"><div class="settings-panel-head"><span class="settings-icon"><img src="assets/icons/laptop.svg" alt=""></span>' +
    '<div><h3>Система</h3><p class="supporting">Информация о текущем устройстве.</p></div></div><div class="info-list">' +
    '<div class="info-row"><span>Платформа</span><strong>Windows</strong></div>' +
    '<div class="info-row"><span>Архитектура</span><strong>' + esc(state?.architecture || 'x64') + '</strong></div>' +
    '<div class="info-row"><span>Игр в каталоге</span><strong>' + games.length + '</strong></div>' +
    '</div></section></div></div>';
}

function detail() {
  const item = game(selectedGameId);
  if (!item) return catalog();
  const currentStatus = status(item);
  const notes = cleanNotes(item.releaseNotes);
  return '<div class="page-inner"><div class="section-row" style="margin-top:0">' +
    '<button class="text-button" data-view="catalog">← Назад к каталогу</button>' +
    '<span class="game-status ' + currentStatus.cls + '">' + esc(currentStatus.text) + '</span></div>' +
    '<section class="detail-hero"><div class="detail-art">' + art(item) + '</div><div class="detail-info">' +
    '<span class="game-category">' + esc(item.subtitle || 'Игра из каталога') + '</span>' +
    '<h2>' + esc(item.title) + '</h2><p class="detail-description">' + esc(item.description || '') + '</p>' +
    '<div class="detail-meta"><div><strong>Жанры</strong>' + esc((item.genres || []).join(' · ') || '—') + '</div>' +
    '<div><strong>Платформа</strong>' + esc(item.platform || 'Windows PC') + '</div>' +
    '<div><strong>Разработчик</strong>' + esc(item.developer || '—') + '</div>' +
    '<div><strong>Версия</strong>' + esc(item.latestRelease || item.gameRelease || '—') + '</div></div>' +
    '<div class="detail-actions">' + primaryAction(item) +
    (item.installed ? '<button class="secondary-button" data-open-game-folder="' + esc(item.id) + '">Открыть папку</button>' : '') +
    '</div>' + (item.error ? '<p class="settings-note">' + esc(item.error) + '</p>' : '') + '</div></section>' +
    '<div class="detail-support-grid"><section class="content-panel"><h3>Последние изменения</h3>' +
    '<div class="release-notes">' + (notes ? esc(notes) : 'Для этой версии пока нет заметок к обновлению.') + '</div></section>' +
    '<section class="content-panel"><h3>Информация</h3><div class="info-list">' +
    '<div class="info-row"><span>Состояние</span><strong>' + esc(currentStatus.text) + '</strong></div>' +
    '<div class="info-row"><span>Установленная версия</span><strong>' + esc(item.gameRelease || 'Не установлена') + '</strong></div>' +
    '<div class="info-row"><span>Последний релиз</span><strong>' + esc(item.latestRelease || '—') + '</strong></div>' +
    '<div class="info-row"><span>Размер загрузки</span><strong>' + esc(bytes(item.downloadSize)) + '</strong></div>' +
    '<div class="info-row"><span>Дата релиза</span><strong>' + esc(date(item.releasePublishedAt)) + '</strong></div>' +
    '</div></section></div></div>';
}


function accessStatusLabel() {
  const status = accountState && accountState.access ? accountState.access.status : 'login_required';
  return ({
    granted: 'Доступ открыт',
    pending: 'Заявка ожидает рассмотрения',
    denied: 'Заявка отклонена',
    revoked: 'Доступ отозван',
    login_required: 'Войди или создай аккаунт',
    offline: 'Сервис доступа недоступен',
    none: 'Доступ ещё не запрошен'
  })[status] || 'Проверяем доступ';
}

function adminUserCard(user) {
  const selected = new Set(user.gameIds || []);
  const statusText = user.requestStatus === 'pending' ? 'Ожидает решения' :
    (selected.size ? 'Доступ выдан' : user.requestStatus === 'revoked' ? 'Отозван' : 'Без доступа');
  return '<article class="access-user-card" data-admin-user-card="' + esc(user.id) + '">' +
    '<div class="access-user-head"><div><strong>' + esc(user.displayName || user.username) +
    '</strong><span>@' + esc(user.username) + ' · ' + esc(statusText) + '</span></div>' +
    '<small>' + esc(date(user.createdAt)) + '</small></div>' +
    '<div class="access-game-options">' +
    '<label><input type="checkbox" data-grant-game="the-motel" ' + (selected.has('the-motel') ? 'checked' : '') +
    '> THE MOTEL</label><label><input type="checkbox" data-grant-game="little-farm" ' +
    (selected.has('little-farm') ? 'checked' : '') + '> LITTLE FARM</label></div>' +
    '<div class="access-user-actions"><button class="primary-button" type="button" data-admin-save="' + esc(user.id) +
    '">Сохранить права</button><button class="secondary-button" type="button" data-admin-revoke="' + esc(user.id) +
    '">Отозвать все</button></div></article>';
}

function accessView() {
  const signedIn = Boolean(accountState && accountState.user);
  const granted = new Set(accountState?.access?.gameIds || []);
  const profile = signedIn
    ? '<section class="access-panel"><div class="access-panel-head"><div><span class="access-eyebrow">АККАУНТ PLAYDECK</span>' +
      '<h2>' + esc(accountState.user.displayName || accountState.user.username) + '</h2>' +
      '<p>@' + esc(accountState.user.username) + '</p></div><span class="access-pill ' +
      (granted.size ? 'is-granted' : accountState.access?.status === 'pending' ? 'is-pending' : '') + '">' +
      esc(accessStatusLabel()) + '</span></div><div class="access-entitlements">' +
      games.map(item => '<div class="access-entitlement"><span>' + esc(item.title) + '</span><strong class="' +
        (granted.has(item.id) ? 'allowed' : 'locked') + '">' +
        (granted.has(item.id) ? 'Разрешено' : 'Нет разрешения') + '</strong></div>').join('') +
      '</div>' +
      (granted.size ? '<p class="access-note">Разрешённые игры появятся доступными в каталоге и библиотеке.</p>' :
        accountState.access?.status === 'pending'
          ? '<p class="access-note">Заявка отправлена. Когда администратор откроет доступ, PLAYDECK покажет уведомление. Приложение можно не перезапускать.</p>'
          : '<p class="access-note">Создай заявку. Администратор увидит твой логин и сможет отдельно разрешить каждую игру.</p>' +
            '<button class="primary-button" type="button" data-request-access>Запросить доступ</button>') +
      '<div class="access-panel-foot"><button class="secondary-button" type="button" data-account-logout>Выйти из аккаунта</button></div>' +
      '</section>'
    : '<div class="access-grid"><section class="access-panel"><span class="access-eyebrow">УЖЕ ЕСТЬ АККАУНТ?</span>' +
      '<h2>Войти</h2><p>Используй свой логин PLAYDECK.</p><form class="access-form" data-auth-form="login">' +
      '<label>Логин<input name="username" autocomplete="username" minlength="3" maxlength="24" required></label>' +
      '<label>Пароль<input name="password" type="password" autocomplete="current-password" minlength="8" required></label>' +
      '<button class="primary-button" type="submit">Войти</button></form></section>' +
      '<section class="access-panel"><span class="access-eyebrow">НОВЫЙ ПОЛЬЗОВАТЕЛЬ?</span><h2>Создать аккаунт</h2>' +
      '<p>После регистрации нужно дождаться разрешения администратора.</p><form class="access-form" data-auth-form="register">' +
      '<label>Как тебя называть<input name="displayName" autocomplete="nickname" maxlength="48" required></label>' +
      '<label>Логин<input name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" required></label>' +
      '<label>Пароль<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>' +
      '<button class="primary-button" type="submit">Создать аккаунт</button></form></section></div>';

  const adminPanel = adminAuthenticated
    ? '<section class="access-panel access-admin"><div class="access-panel-head"><div><span class="access-eyebrow">ПАНЕЛЬ ВЛАДЕЛЬЦА</span>' +
      '<h2>Управление доступом</h2><p>Выдавай разрешения отдельно для каждой игры.</p></div>' +
      '<div class="access-panel-tools"><button class="secondary-button" type="button" data-admin-refresh>Обновить</button>' +
      '<button class="secondary-button" type="button" data-admin-logout>Выйти из режима</button></div></div>' +
      (adminUsers.length ? '<div class="access-user-list">' + adminUsers.map(adminUserCard).join('') + '</div>' :
        '<div class="access-empty">Пока нет зарегистрированных пользователей.</div>') +
      '</section>'
    : '<section class="access-panel access-admin"><span class="access-eyebrow">ТОЛЬКО ДЛЯ ВЛАДЕЛЬЦА</span>' +
      '<h2>Администрирование</h2><p>Введи личный ключ администратора, чтобы видеть заявки и выдавать разрешения.</p>' +
      '<div class="access-admin-login"><input id="admin-token" type="password" autocomplete="off" placeholder="Ключ администратора">' +
      '<button class="secondary-button" type="button" data-admin-login>Открыть панель</button></div></section>';

  return '<div class="page-inner"><div class="page-intro"><div><h2>Аккаунт и разрешения</h2>' +
    '<p>Доступ к играм открывается только после одобрения владельцем PLAYDECK.</p></div>' +
    '<span class="connection-pill ' + (accountState?.access?.status === 'offline' ? 'offline' : '') +
    '"><span class="platform-dot"></span>' + (accountState?.access?.status === 'offline' ? 'Нет связи' : 'Защищённый доступ') +
    '</span></div>' + (accountState?.error ? '<div class="access-warning">' + esc(accountState.error) + '</div>' : '') +
    profile + adminPanel + '</div>';
}

async function loadAccessPage() {
  try {
    accountState = await window.launcher.getAccountState();
    try {
      const result = await window.launcher.adminListUsers();
      adminUsers = result.users || [];
      adminAuthenticated = true;
    } catch {
      adminAuthenticated = false;
      adminUsers = [];
    }
    if (view === 'access') render();
  } catch (error) {
    toast(error.message || 'Не удалось загрузить доступ.', 'error');
  }
}

async function refreshAdminUsers() {
  const result = await window.launcher.adminListUsers();
  adminUsers = result.users || [];
  adminAuthenticated = true;
  if (view === 'access') render();
}

function render() {
  document.getElementById('page-title').textContent = pageTitles[view] || 'PLAYDECK';
  document.getElementById('breadcrumb-current').textContent = view === 'detail'
    ? (game(selectedGameId)?.title || 'Об игре') : (pageTitles[view] || 'Главная');

  document.querySelectorAll('.nav-item[data-view]').forEach(button => {
    const active = button.dataset.view === view || (view === 'detail' && button.dataset.view === 'catalog');
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  document.getElementById('library-count').textContent = String(games.filter(item => item.installed).length);
  const count = document.getElementById('download-count');
  count.hidden = downloads.size === 0;
  count.textContent = String(downloads.size);

  const updatesCount = games.filter(item => item.installed && item.online && item.updateAvailable).length +
    ((updaterState === 'available' || updaterState === 'downloaded') ? 1 : 0);
  const updateCount = document.getElementById('update-count');
  updateCount.hidden = updatesCount === 0;
  updateCount.textContent = String(updatesCount);

  if (view === 'home') page.innerHTML = home();
  else if (view === 'catalog') page.innerHTML = games.length ? catalog() : catalogUnavailable();
  else if (view === 'library') page.innerHTML = library();
  else if (view === 'downloads') page.innerHTML = downloadView();
  else if (view === 'updates') page.innerHTML = updatesView();
  else if (view === 'settings') page.innerHTML = settings();
  else if (view === 'access') page.innerHTML = accessView();
  else if (view === 'detail') page.innerHTML = detail();
  else page.innerHTML = home();
}

function setView(next) {
  view = pageTitles[next] ? next : 'home';
  selectedGameId = null;
  query = '';
  search.value = '';
  render();
  page.scrollTop = 0;
  if (view === 'access') loadAccessPage();
}

function openDetail(id) {
  if (!game(id)) return;
  selectedGameId = id;
  view = 'detail';
  query = '';
  search.value = '';
  render();
  page.scrollTop = 0;
}

async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const result = await Promise.all([window.launcher.getState(), window.launcher.getCatalog(), window.launcher.getAccountState()]);
    state = result[0];
    games = Array.isArray(result[1]) ? result[1] : [];
    accountState = result[2];
    document.getElementById('sidebar-version').textContent = state.launcherVersion || '—';
    document.getElementById('connection-label').textContent =
      accountState?.access?.status === 'offline' ? 'Сервис доступа недоступен — запуск заблокирован' :
      games.length && games.every(item => !item.online)
        ? 'Офлайн — установленные игры доступны'
        : 'Библиотека синхронизирована';
    announcePendingGameUpdates();
    render();
  } catch (error) {
    toast(error.message || 'Не удалось подключиться к библиотеке.', 'error');
    page.innerHTML = catalogUnavailable();
  } finally {
    refreshing = false;
  }
}

async function refreshGame(id) {
  const item = game(id);
  if (!item) return;
  try {
    Object.assign(item, await window.launcher.checkGame(id));
    render();
  } catch (error) {
    item.online = false;
    item.error = error.message || 'Не удалось проверить игру.';
    render();
    toast(item.error, 'error');
  }
}

async function runAction(id) {
  const item = game(id);
  if (!item || busy(id)) return;
  if (!item.accessGranted) {
    setView('access');
    toast('Для этой игры нужно разрешение. Войди в аккаунт и запроси доступ.', 'info');
    return;
  }
  if (!item.online && !item.installed) {
    await refreshGame(id);
    return;
  }
  if (item.installed && (!item.updateAvailable || !item.online)) {
    try {
      await window.launcher.launchGame(id);
      toast(item.title + ' запускается.', 'success');
    } catch (error) {
      toast(error.message || 'Не удалось запустить игру.', 'error');
    }
    return;
  }

  downloads.set(id, { gameId: id, title: item.title, phase: 'download', percent: 0, detail: 'Подготовка загрузки…' });
  render();
  try {
    await window.launcher.installGame(id);
    await refreshGame(id);
    toast(item.title + ' установлена и готова к запуску.', 'success');
  } catch (error) {
    downloads.delete(id);
    recent.unshift({ gameId: id, title: item.title, phase: 'error', percent: 0, detail: error.message || 'Не удалось завершить установку.' });
    recent.splice(5);
    render();
    toast(error.message || 'Не удалось установить игру.', 'error');
  }
}

function onProgress(payload) {
  const item = game(payload.gameId);
  const entry = {
    gameId: payload.gameId,
    title: item?.title || 'Игра',
    phase: payload.phase || 'download',
    percent: Number(payload.percent || 0),
    detail: payload.detail || ''
  };
  if (entry.phase === 'complete' || entry.phase === 'error') {
    downloads.delete(payload.gameId);
    recent.unshift(entry);
    recent.splice(5);
  } else {
    downloads.set(payload.gameId, entry);
  }
  render();
}

function setUpdaterStatus(next, version) {
  updaterState = next;
  updaterVersion = version || updaterVersion;
  updateDot.hidden = next !== 'available' && next !== 'downloaded';
  updateLabel.textContent = next === 'available'
    ? 'Скачать обновление ' + (version || '')
    : next === 'downloading' ? 'Загрузка обновления…'
      : next === 'downloaded' ? 'Перезапустить и обновить' : 'Обновить лаунчер';
  if (typeof render === 'function') render();
}

async function checkUpdater() {
  updateButton.disabled = true;
  try {
    if (updaterState === 'available') {
      setUpdaterStatus('downloading', updaterVersion);
      await window.launcher.downloadLauncherUpdate();
      toast('Началась загрузка обновления PLAYDECK. Игры и сохранения не затрагиваются.');
      return;
    }
    if (updaterState === 'downloading') {
      toast('Обновление PLAYDECK уже загружается.');
      return;
    }
    if (updaterState === 'downloaded') {
      await window.launcher.installLauncherUpdate();
      return;
    }
    const result = await window.launcher.checkLauncherUpdate();
    if (result.development) toast('Проверка обновлений доступна в установленной версии PLAYDECK.');
    else if (result.available) {
      setUpdaterStatus('available', result.version);
      toast('Доступно обновление PLAYDECK: ' + result.version, 'success');
    } else toast('Установлена последняя версия PLAYDECK.', 'success');
  } catch (error) {
    toast(error.message || 'Не удалось проверить обновления лаунчера.', 'error');
  } finally {
    updateButton.disabled = false;
  }
}

document.querySelectorAll('.nav-item[data-view]').forEach(button => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

page.addEventListener('submit', async event => {
  const form = event.target.closest('[data-auth-form]');
  if (!form) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form).entries());
  const mode = form.dataset.authForm;
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  try {
    accountState = mode === 'register'
      ? await window.launcher.register(values)
      : await window.launcher.login(values);
    await refresh();
    setView('access');
    toast(mode === 'register' ? 'Аккаунт создан. Теперь дождись разрешения владельца.' : 'Вход выполнен.', 'success');
  } catch (error) {
    toast(error.message || 'Не удалось выполнить вход.', 'error');
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

page.addEventListener('click', async event => {
  if (event.target.closest('[data-request-access]')) {
    try {
      accountState = await window.launcher.requestAccess();
      toast('Заявка отправлена. Уведомление придёт, когда доступ откроют.', 'success');
      render();
    } catch (error) { toast(error.message || 'Не удалось отправить заявку.', 'error'); }
    return;
  }
  if (event.target.closest('[data-account-logout]')) {
    try {
      accountState = await window.launcher.logout();
      adminAuthenticated = false;
      adminUsers = [];
      await refresh();
      setView('access');
      toast('Ты вышел из аккаунта.', 'success');
    } catch (error) { toast(error.message || 'Не удалось выйти.', 'error'); }
    return;
  }
  if (event.target.closest('[data-admin-login]')) {
    const field = document.getElementById('admin-token');
    try {
      await window.launcher.adminLogin(field ? field.value : '');
      adminAuthenticated = true;
      if (field) field.value = '';
      await refreshAdminUsers();
      toast('Режим администратора включён.', 'success');
    } catch (error) { toast(error.message || 'Не удалось войти в панель.', 'error'); }
    return;
  }
  if (event.target.closest('[data-admin-refresh]')) {
    try { await refreshAdminUsers(); toast('Список пользователей обновлён.', 'success'); }
    catch (error) { toast(error.message || 'Не удалось обновить список.', 'error'); }
    return;
  }
  if (event.target.closest('[data-admin-logout]')) {
    try {
      await window.launcher.adminLogout();
      adminAuthenticated = false;
      adminUsers = [];
      render();
      toast('Режим администратора выключен.', 'success');
    } catch (error) { toast(error.message || 'Не удалось выйти из режима.', 'error'); }
    return;
  }
  const saveGrantsButton = event.target.closest('[data-admin-save]');
  if (saveGrantsButton) {
    const userId = saveGrantsButton.dataset.adminSave;
    const userCard = [...page.querySelectorAll('[data-admin-user-card]')].find(item => item.dataset.adminUserCard === userId);
    const gameIds = userCard ? [...userCard.querySelectorAll('[data-grant-game]:checked')].map(input => input.dataset.grantGame) : [];
    if (!gameIds.length) { toast('Чтобы закрыть весь доступ, используй кнопку «Отозвать все».', 'info'); return; }
    try {
      await window.launcher.adminSetGrants(userId, gameIds);
      await refreshAdminUsers();
      toast('Разрешения сохранены. Пользователь получит уведомление.', 'success');
    } catch (error) { toast(error.message || 'Не удалось сохранить разрешения.', 'error'); }
    return;
  }
  const revokeButton = event.target.closest('[data-admin-revoke]');
  if (revokeButton) {
    const userId = revokeButton.dataset.adminRevoke;
    if (!window.confirm('Отозвать у этого пользователя доступ ко всем играм?')) return;
    try {
      await window.launcher.adminRevoke(userId);
      await refreshAdminUsers();
      toast('Доступ отозван. Пользователь получит уведомление.', 'success');
    } catch (error) { toast(error.message || 'Не удалось отозвать доступ.', 'error'); }
    return;
  }
  const action = event.target.closest('[data-game-action]');
  if (action) {
    event.stopPropagation();
    await runAction(action.dataset.gameAction);
    return;
  }
  const folder = event.target.closest('[data-open-game-folder]');
  if (folder) {
    try { await window.launcher.openGameFolder(folder.dataset.openGameFolder); }
    catch (error) { toast(error.message || 'Не удалось открыть папку игры.', 'error'); }
    return;
  }
  if (event.target.closest('[data-open-games-folder]')) {
    try { await window.launcher.openGamesFolder(); }
    catch (error) { toast(error.message || 'Не удалось открыть папку с играми.', 'error'); }
    return;
  }
  if (event.target.closest('[data-check-launcher-update]')) {
    await checkUpdater();
    return;
  }
  if (event.target.closest('[data-refresh]')) {
    await refresh();
    return;
  }
  if (event.target.closest('[data-clear-search]')) {
    query = '';
    search.value = '';
    render();
    search.focus();
    return;
  }
  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    filter = filterButton.dataset.filter;
    render();
    return;
  }
  const viewButton = event.target.closest('[data-view]');
  if (viewButton && !viewButton.classList.contains('nav-item')) {
    setView(viewButton.dataset.view);
    return;
  }
  const openButton = event.target.closest('[data-open-game]');
  if (openButton) openDetail(openButton.dataset.openGame);
});

page.addEventListener('keydown', event => {
  if (event.target.closest('button, input, a')) return;
  if (event.key === 'Enter' || event.key === ' ') {
    const cardElement = event.target.closest('[data-game-id]');
    if (cardElement) {
      event.preventDefault();
      openDetail(cardElement.dataset.gameId);
    }
  }
});

search.addEventListener('input', () => {
  query = search.value;
  view = 'catalog';
  selectedGameId = null;
  filter = 'all';
  render();
});

search.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    view = 'catalog';
    render();
    page.focus();
  } else if (event.key === 'Escape') {
    query = '';
    search.value = '';
    render();
    search.blur();
  }
});

window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    search.focus();
    search.select();
  }
  if (event.key === 'Escape' && view === 'detail') setView('catalog');
});

updateButton.addEventListener('click', checkUpdater);
function handleGameUpdateFound(payload, showMessage = true) {
  if (!payload || !payload.gameId || !payload.version) return;
  if (announcedGameUpdates.get(payload.gameId) === payload.version) return;
  announcedGameUpdates.set(payload.gameId, payload.version);
  if (showMessage) {
    toast((payload.title || 'Игра') + ': доступно обновление ' + (payload.release || payload.version) +
      '. Его можно установить без обновления PLAYDECK.', 'success');
  }
}

function announcePendingGameUpdates() {
  for (const item of games) {
    if (item.installed && item.online && item.updateAvailable && item.latestGameVersion) {
      handleGameUpdateFound({
        gameId: item.id,
        title: item.title,
        version: String(item.latestGameVersion),
        release: item.latestRelease || item.latestGameVersion
      });
    }
  }
}

window.launcher.onAccessState(payload => {
  if (!payload) return;
  const previousKey = JSON.stringify({
    userId: accountState && accountState.user ? accountState.user.id : null,
    status: accountState && accountState.access ? accountState.access.status : 'unknown',
    gameIds: accountState && accountState.access ? accountState.access.gameIds : [],
    error: accountState ? accountState.error || null : null
  });
  const nextKey = JSON.stringify({
    userId: payload.user ? payload.user.id : null,
    status: payload.access ? payload.access.status : 'unknown',
    gameIds: payload.access ? payload.access.gameIds : [],
    error: payload.error || null
  });
  accountState = payload;
  if (view === 'access' && previousKey !== nextKey) render();
});
window.launcher.onAccessNotification(payload => {
  if (!payload) return;
  toast((payload.title || 'PLAYDECK') + ': ' + (payload.body || 'Статус доступа изменился.'), 'success');
  if (view === 'access') loadAccessPage();
});
window.launcher.onGameUpdateFound(payload => handleGameUpdateFound(payload));
window.launcher.onCatalogRefresh(payload => {
  if (!Array.isArray(payload)) return;
  games = payload;
  document.getElementById('connection-label').textContent =
    games.length && games.every(item => !item.online)
      ? 'Офлайн — установленные игры доступны'
      : 'Библиотека синхронизирована';
  announcePendingGameUpdates();
  render();
});
window.launcher.onOpenGame(payload => {
  if (payload && payload.gameId) openDetail(payload.gameId);
});

window.launcher.onProgress(onProgress);
window.launcher.onStatus(payload => {
  if (payload?.message && payload.kind === 'error') toast(payload.message, 'error');
});
window.launcher.onUpdater(payload => {
  if (payload.state === 'available') {
    setUpdaterStatus('available', payload.version);
    toast('Доступно обновление PLAYDECK: ' + payload.version + '. Его установка не затрагивает игры.', 'success');
  } else if (payload.state === 'downloading') {
    setUpdaterStatus('downloading', payload.version);
  } else if (payload.state === 'downloaded') {
    setUpdaterStatus('downloaded', payload.version);
    toast('Обновление скачано. Перезапусти PLAYDECK для установки.', 'success');
  } else if (payload.state === 'current') setUpdaterStatus('current');
  else if (payload.state === 'error') toast('Обновление PLAYDECK: ' + payload.message, 'error');
});
window.launcher.onUpdaterProgress(payload => {
  const percent = Math.max(0, Math.min(100, Math.round(payload.percent || 0)));
  updateLabel.textContent = 'Загрузка ' + percent + '%';
});

refresh();
