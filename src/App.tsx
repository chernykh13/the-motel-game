import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { INTRO_PAGES, getTutorialHint } from './game/onboarding';
import { getBrowserStorageSafely, isUsableSave, readStoredGame, persistGameSafely, SAVE_BACKUP_SUFFIX } from './game/saveStorage';
import AmbientAudio from './components/AmbientAudio';
import LobbyScene from './scenes/LobbyScene';
import CampaignProgress from './components/CampaignProgress';
import NightWatchPanel from './components/NightWatchPanel';
import SceneErrorBoundary from './components/SceneErrorBoundary';
const GuestRoomScene = lazy(() => import('./scenes/GuestRoomScene'));
const LaundryRoom = lazy(() => import('./scenes/LaundryRoom'));
const Room08Scene = lazy(() => import('./scenes/Room08Scene'));
const OwnerRoomScene = lazy(() => import('./scenes/OwnerRoomScene'));
const WorldExits = lazy(() => import('./scenes/WorldExits'));
const CameraRoom = lazy(() => import('./scenes/CameraRoom'));
const CorridorScene = lazy(() => import('./scenes/CorridorScene'));
const ParkingScene = lazy(() => import('./scenes/ParkingScene'));
import { BookOpen, Camera, FileText, Moon, Phone, Save, ShieldAlert, Sun, Wallet, X, ArrowLeft, ArrowRight, ArrowUpRight, DoorOpen } from 'lucide-react';
import {
  STORAGE_KEY, createInitialState, advanceShift, advanceDayTime, advanceNightTime, appendJournal, cleanRoom, formatNightTime, inspectGuest, questionGuestAboutObservation, pressGuestContradiction, getGuestRequest, resolveGuestRequest, getRoomServiceIssue, resolveRoomServiceIssue, getResidentForRoom, getResidentDialogue, resolveResidentConversation, getResidentCorridorRoom, resolveResidentCorridorEncounter, isRoomLightOn, toggleRoomLight, checkResidentRoomDoor,
  loadGame, resolveGuest, resolveNightEvent, resolveGuestNightIncident, resolveGuestRetaliation, resolveMaintenanceNightEvent, resolveConfessionEcho, resolveCorridorIntruder, resolveGuestMimic, resolveEmptyRoomVisitor, isRegularGuest, serializeGame, verifyGuestDocuments, washLaundry, inspectLaundryShelf, LAUNDRY_WASH_MINUTES, getShiftForecast, getLastShiftReport, getActiveNightEvent, resolveRoom08NightEvent, repairMaintenance, MAINTENANCE_REPAIR_COST, MAINTENANCE_PATCH_COST, ROOM_CLEANING_MINUTES, MAINTENANCE_PATCH_MINUTES, MAINTENANCE_REPAIR_MINUTES, getMaintenanceWarnings, isCameraSignalLost, recordNightPatrol, type NightPatrolLocation, type MaintenanceSystem,
  discoverEvidence, askOpeningQuestion, askRegularGuestQuestion, inspectRoom08, inspectCamera, recordCameraFigure, recordResidentMovement, recordResidentCorridorMovement, takeInventoryItem, useInventoryItem, canUseInventoryItem, resolvePhoneWhisper, resolveParkingFigure, guestGreeting, guestDocumentAssessment, confrontGuestLie, type Evidence, type Entry, type GameState, type InventoryItem, type RoomServiceIssue
} from './game/engine';


export default function App() {
  const storage = getBrowserStorageSafely();
  const [initialSave] = useState(() => readStoredGame(storage, STORAGE_KEY, 'the-motel-save-v03'));
  const [game, setGame] = useState<GameState>(() => initialSave.state);
  const importFileRef = useRef<HTMLInputElement>(null);
  const [hasExistingSave] = useState(() => {
    if (!storage) return false;
    try {
      return Boolean(storage.getItem(STORAGE_KEY) || storage.getItem(STORAGE_KEY + SAVE_BACKUP_SUFFIX) || storage.getItem('the-motel-save-v03'));
    } catch {
      return false;
    }
  });
  const [startView, setStartView] = useState<'title' | 'intro' | null>('title');
  const [introPage, setIntroPage] = useState(0);
  const [introIsNewGame, setIntroIsNewGame] = useState(true);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [dismissedTutorials, setDismissedTutorials] = useState<string[]>([]);
  const [screen, setScreen] = useState('desk');
  const [selectedRoom, setSelectedRoom] = useState('04');
  const [modal, setModal] = useState<'guest'|'phone'|'event'|'saves'|'dawn-report'|'game-over'|null>(null);
  const [notice, setNotice] = useState(initialSave.recovered ? 'Основное сохранение повреждено. Прохождение восстановлено из резервной копии или старого формата.' : '');
  const [selectedInventoryId, setSelectedInventoryId] = useState<string | null>(null);
  const [pendingSaveSlot, setPendingSaveSlot] = useState<number | null>(null);
  const [pendingImport, setPendingImport] = useState<GameState | null>(null);
  const [saveSlots, setSaveSlots] = useState<Array<{ savedAt: string; state: GameState } | null>>(() => [1, 2, 3].map(slot => {
    try {
      const raw = storage?.getItem('the-motel-manual-save-' + slot) ?? null;
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt?: string; state?: unknown };
      if (typeof parsed.savedAt !== 'string' || !parsed.state || typeof parsed.state !== 'object') return null;
      const serialized = JSON.stringify(parsed.state);
      if (!serialized || !isUsableSave(serialized)) return null;
      return { savedAt: parsed.savedAt, state: loadGame(serialized) };
    } catch { return null; }
  }));
  const startNewGame = () => {
    setGame(createInitialState());
    setScreen('desk');
    setSelectedRoom('04');
    setModal(null);
    setNotice('');
    setSelectedInventoryId(null);
    setIntroPage(0);
    setIntroIsNewGame(true);
    setDismissedTutorials([]);
    setConfirmNewGame(false);
    setStartView('intro');
  };
  const continueGame = () => {
    setStartView(null);
    setConfirmNewGame(false);
  };
  const advanceIntro = () => {
    if (introPage < INTRO_PAGES.length - 1) setIntroPage(page => page + 1);
    else {
      try {
        storage?.setItem('the-motel-intro-seen-v1', '1');
      } catch {
        // Tutorial replay remains available even when storage is disabled.
      }
      setStartView(introIsNewGame ? null : 'title');
    }
  };
  const selectedInventoryItem = game.inventory.find(item => item.id === selectedInventoryId && !item.usedAt) ?? null;
  const time = game.night ? formatNightTime(game.nightMinute) : formatNightTime(game.shiftMinute);
  const shiftForecast = getShiftForecast(game);
  const lastShiftReport = getLastShiftReport(game);
  const activeNightEvent = getActiveNightEvent(game);
  const financeDays = [...new Set(game.finance.map(entry => entry.day))].slice(0, 7).map(day => {
    const entries = game.finance.filter(entry => entry.day === day);
    const income = entries.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
    const expenses = entries.reduce((sum, entry) => sum + Math.max(0, -entry.amount), 0);
    return { day, entries, income, expenses, net: income - expenses };
  });
  const log = (text: string, kind: Entry['kind'] = 'normal') => setGame(g => appendJournal(g, text, kind));
  // Ordinary work takes a little time during the night; scheduled incidents can interrupt it.
  const timed = (state: GameState, minutes = 5) => state.night ? advanceNightTime(state, minutes).state : advanceDayTime(state, minutes);
  const closeModal = () => { if (game.gameOver) return; if (modal === 'event' && game.activeEvent && ['phone-whisper','corridor-intruder','guest-mimic','empty-room-visitor','parking-figure','room-08-camera','room-08-knock','room-08-call','room-08-aftercall','electrical-failure','plumbing-leak','heating-failure','june-suitcase','frank-engine','nora-knock','bell-reflection','silas-ticket','confession-echo','guest-retaliation'].includes(game.activeEvent)) { setNotice('Сначала выбери, как поступить в этой ситуации.'); return; } if (modal === 'event') { setGame(g => resolveNightEvent(g)); if (game.activeEvent === 'resident-corridor') setScreen('rooms'); } setModal(null); };

  useEffect(() => {
    const telegram = (window as Window & { Telegram?: { WebApp?: {
      ready?: () => void;
      expand?: () => void;
      disableVerticalSwipes?: () => void;
      setHeaderColor?: (color: string) => void;
      setBackgroundColor?: (color: string) => void;
    } } }).Telegram?.WebApp;
    telegram?.ready?.();
    telegram?.expand?.();
    telegram?.disableVerticalSwipes?.();
    telegram?.setHeaderColor?.('#10110f');
    telegram?.setBackgroundColor?.('#10110f');
    document.documentElement.classList.add('motel-game-mode');
  }, []);

  // Diegetic scene transitions and light haptic feedback in Telegram.
  useEffect(() => {
    const shell = document.querySelector('.shell');
    shell?.classList.remove('scene-entering');
    void shell?.getBoundingClientRect();
    shell?.classList.add('scene-entering');
    const transitionEnd = window.setTimeout(() => shell?.classList.remove('scene-entering'), 520);
    return () => window.clearTimeout(transitionEnd);
  }, [screen]);

  useEffect(() => {
    const telegram = (window as Window & { Telegram?: { WebApp?: {
      HapticFeedback?: { impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void };
    } } }).Telegram?.WebApp;
    const onGameTap = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest('button, [role="button"], .corridor-door, .hotspot, .scene-portal, [data-hotspot]')) return;
      telegram?.HapticFeedback?.impactOccurred?.('light');
    };
    document.addEventListener('click', onGameTap, true);
    return () => document.removeEventListener('click', onGameTap, true);
  }, []);

  useEffect(() => {
    const result = persistGameSafely(storage, STORAGE_KEY, game);
    if (!result.saved) setNotice('Не удалось записать автосохранение: хранилище браузера недоступно или заполнено. Пока игра открыта, экспортируй прохождение в файл.');
  }, [game]);
  useEffect(() => { if (game.activeEvent) setModal('event'); }, [game.activeEvent]);
  useEffect(() => {
    if (game.gameOver && modal !== 'dawn-report') setModal('game-over');
  }, [game.gameOver, modal]);

  useEffect(() => {
    if (!game.night) return;
    const patrolLocations: Record<string, NightPatrolLocation | undefined> = {
      desk: 'reception',
      rooms: 'corridor',
      'guest-room': 'corridor',
      'room-08': 'corridor',
      parking: 'parking',
      laundry: 'laundry',
      'owner-room': 'owner-room'
    };
    const location = patrolLocations[screen];
    if (location) setGame(current => recordNightPatrol(current, location));
  }, [screen, game.night, game.day]);

  const recordEvidence = (evidence: Evidence) => {
    setGame(g => {
      if (g.evidence.some(item => item.id === evidence.id)) return g;
      const next = timed(discoverEvidence(g, evidence), 5);
      return appendJournal(next, 'Найдена улика: ' + evidence.title + ' (' + evidence.location + ').', 'warning');
    });
    setNotice('Новая улика добавлена в книгу расследования.');
  };
  const takeItem = (item: Omit<InventoryItem, 'usedAt'>) => {
    setGame(g => takeInventoryItem(g, item)); setSelectedInventoryId(item.id);
    setNotice('Предмет добавлен в инвентарь. Теперь выбери объект, к которому хочешь его применить.');
  };
  const applyItem = (itemId: string, targetId: string, targetLabel: string) => {
    const item = game.inventory.find(entry => entry.id === itemId);
    if (!item || item.usedAt) return;
    if (!canUseInventoryItem(game, itemId, targetId)) {
      setNotice('Этот предмет здесь бесполезен. Попробуй применить его к другому объекту.');
      return;
    }
    setGame(g => {
      const used = useInventoryItem(g, itemId, targetId, targetLabel);
      const next = appendJournal(used, 'Использован предмет «' + item.title + '»: ' + targetLabel + '.', 'warning');
      return itemId === 'dry-cigarette'
        ? appendJournal(next, 'В пепельнице автомобиля найден такой же окурок. Улика добавлена в дело.', 'warning')
        : next;
    });
    setSelectedInventoryId(null);
    if (itemId === 'room-08-key' && targetId === 'room-08-door') {
      setScreen('room-08');
      setNotice('Ключ повернулся. Ты вошёл в номер 08.');
      return;
    }
    setNotice(itemId === 'dry-cigarette' ? 'Совпадение найдено. Новая улика добавлена в дело.' : 'Ты оставил карточку рядом с телефоном, чтобы не забыть предупреждение.');
  };
  const save = () => setModal('saves');
  const writeSaveToSlot = (slot: number) => {
    const record = { savedAt: new Date().toISOString(), state: game };
    try {
      if (!storage) throw new Error('Хранилище браузера недоступно.');
      storage.setItem('the-motel-manual-save-' + slot, JSON.stringify(record));
      setSaveSlots(current => current.map((entry, index) => index === slot - 1 ? record : entry));
      setNotice('Сохранение записано в слот ' + String(slot).padStart(2, '0') + '.');
    } catch {
      setNotice('Не удалось записать ручное сохранение: память браузера заполнена или недоступна. Экспортируй прохождение в файл через это меню.');
    }
  };
  const saveToSlot = (slot: number) => {
    if (saveSlots[slot - 1]) {
      setPendingSaveSlot(slot);
      return;
    }
    writeSaveToSlot(slot);
  };
  const applyImportedSave = (restored: GameState) => {
    setGame(restored);
    setScreen('desk');
    setSelectedRoom('04');
    setSelectedInventoryId(null);
    setPendingImport(null);
    setModal(null);
    setNotice('Прохождение восстановлено. Предыдущее автосохранение сохранено в резервной копии.');
  };
  const loadFromSlot = (slot: number) => {
    const record = saveSlots[slot - 1];
    if (!record) return;
    setGame(loadGame(JSON.stringify(record.state)));
    setModal(null);
    setNotice('Загружено сохранение из слота ' + String(slot).padStart(2, '0') + '.');
  };

  const exportSave = () => {
    const payload = {
      format: 'the-motel-save',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: game
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'the-motel-day-' + game.day + '-save.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice('Файл сохранения подготовлен. Не удаляй его, если хочешь перенести прохождение.');
  };

  const importSave = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('Файл слишком большой.');
      const parsed = JSON.parse(await file.text()) as { format?: string; version?: number; state?: unknown };
      if (parsed.format !== 'the-motel-save' || parsed.version !== 1 || !parsed.state || typeof parsed.state !== 'object') {
        throw new Error('Это не файл сохранения THE MOTEL или его версия не поддерживается.');
      }
      const candidate = parsed.state as Partial<GameState>;
      const serialized = JSON.stringify(candidate);
      if (!serialized || !isUsableSave(serialized)) {
        throw new Error('Файл повреждён или содержит неполное сохранение.');
      }
      const restored = loadGame(serialized);
      if (!Number.isFinite(restored.day) || !restored.rooms || !Array.isArray(restored.journal)) {
        throw new Error('Не удалось восстановить это сохранение.');
      }
      if (hasExistingSave) {
        setPendingImport(restored);
        setNotice('Файл проверен. Подтверди замену текущего прохождения.');
      } else {
        applyImportedSave(restored);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Не удалось прочитать файл сохранения.');
    } finally {
      if (importFileRef.current) importFileRef.current.value = '';
    }
  };
  const askOpening = (topic: 'stairs' | 'journey' | 'owner') => {
    const result = askOpeningQuestion(game, topic);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice(result.response);
  };
  const askRegular = (topic: 'route' | 'coffee' | 'sister' | 'headphones') => {
    const result = askRegularGuestQuestion(game, topic);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice(result.response);
  };
  const inspect = () => {
    if (!game.guest) return;
    setGame(g => timed(inspectGuest(g), 5));
    setNotice('Ты заметил деталь, которую стоит сохранить в деле.');
  };
  const checkDocs = () => {
    const guest = game.guest;
    if (!guest) return;
    setGame(g => timed(verifyGuestDocuments(g), 5));
    log('Проверены документы: ' + guest.document, guest.suspicious ? 'warning' : 'good');
    setNotice(guest.suspicious ? 'Документ не подтверждает личность. Решение остаётся за тобой.' : 'Документы выглядят подлинными.');
  };
  const askAboutObservation = () => {
    const result = questionGuestAboutObservation(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice(result.response);
  };
  const pressContradiction = () => {
    const result = pressGuestContradiction(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice(result.response);
  };
  const confront = () => {
    if (!game.guest || !game.docs || game.guest.id !== 'bell' || game.flags.includes('guest-bell-exposed')) return;
    setGame(g => confrontGuestLie(g));
    setNotice('Несоответствие зафиксировано в деле. Белл больше не выглядит дружелюбным.');
  };
  const respondToRequest = (decision: 'fulfill' | 'decline') => {
    const guest = game.guest;
    const request = guest ? getGuestRequest(guest) : null;
    const result = resolveGuestRequest(game, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    setNotice(decision === 'fulfill'
      ? 'Просьба выполнена. Доверие гостя выросло.' + (request?.cost ? ' Расходы: $' + request.cost + '.' : '')
      : 'Ты отказал. Гость это запомнит.');
  };
  const accept = () => {
    const guest = game.guest;
    const result = resolveGuest(game, 'accept');
    if (result.error) { setNotice(result.error); return; }
    setGame(result.state);
    if (guest) log(guest.name + ' получил ключ от номера ' + guest.room + '. Оплата: $' + guest.price + '.', guest.suspicious ? 'warning' : 'good');
    setModal(null);
  };
  const refuse = () => {
    const guest = game.guest;
    const result = resolveGuest(game, 'refuse');
    if (result.error) { setNotice(result.error); return; }
    setGame(result.state);
    if (guest) log('Вы отказали ' + guest.name + ' в заселении.', guest.suspicious ? 'good' : 'warning');
    setModal(null);
  };
  const nextShift = () => {
    if (game.night && (game.nightMinute < 29 * 60 + 59 || game.activeEvent)) return;
    setGame(g => advanceShift(g));
    if (!game.night) {
      log('Наступила ночь. Вы закрыли входную дверь и включили мониторы.');
      setScreen('cameras');
    } else {
      log('Смена закончилась. Утренний свет медленно заполнил парковку. Гости покинули номера — пора убрать комнаты.', 'good');
      setScreen('desk');
      setModal('dawn-report');
    }
  };
  const continueAfterDawn = () => {
    // A negative closing balance is already a persisted terminal game state.
    // Closing this report lets the game-over effect show the final entry.
    setModal(null);
  };
  const triggerEvent = () => {
    const result = advanceNightTime(game, 20);
    setGame(result.state);
    if (result.event) setModal('event');
    else setNotice('На записи ничего необычного. Время: ' + formatNightTime(result.state.nightMinute) + '.');
  };
  const handleRoom = (id: string, status: string) => {
    if (status !== 'dirty') return;
    if (game.cleanLaundry < 1) {
      setNotice('Нет чистого белья. Сначала зайди в прачечную и запусти стирку.');
      return;
    }
    if (game.money < 6) {
      setNotice('Недостаточно денег на уборку. Нужно $6, сейчас у мотеля $' + game.money + '.');
      return;
    }
    setGame(g => timed(cleanRoom(g, id), ROOM_CLEANING_MINUTES));
    setNotice('Номер ' + id + ' убран за ' + ROOM_CLEANING_MINUTES + ' минут. Использован один комплект чистого белья и $6.');
    log('Проведена уборка номера ' + id + '. Работа заняла ' + ROOM_CLEANING_MINUTES + ' минут. Использован комплект белья. Расходы: $6.', 'good');
  };
  const handleRepairMaintenance = (system: MaintenanceSystem, mode: 'temporary' | 'full') => {
    const result = repairMaintenance(game, system, mode);
    if (result.error) { setNotice(result.error); return; }
    const workMinutes = mode === 'temporary' ? MAINTENANCE_PATCH_MINUTES : MAINTENANCE_REPAIR_MINUTES;
    setGame(timed(result.state, workMinutes));
    const labels: Record<MaintenanceSystem,string> = { heating:'отопление', plumbing:'водопровод', electrical:'электрику' };
    setNotice((mode === 'temporary' ? 'Временная починка завершена: ' : 'Полный ремонт завершён: ') + labels[system] + '. Состояние улучшено на ' + (mode === 'temporary' ? '15' : '45') + '%. Работа заняла ' + workMinutes + ' минут.');
  };
  const handleInspectLaundryShelf = () => {
    const result = inspectLaundryShelf(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(g => timed(result.state, 5));
    setNotice('Ты нашёл старую хозяйственную карточку. Запись добавлена в журнал.');
  };
  const handleWashLaundry = () => {
    const result = washLaundry(game);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, LAUNDRY_WASH_MINUTES));
    setNotice('Цикл стирки завершён. Чистое бельё готово для уборки номера.');
  };
  const activeGuestRequest = game.guest ? getGuestRequest(game.guest) : null;
  const enterRoom = (roomId: string) => {
    if (!Object.prototype.hasOwnProperty.call(game.rooms, roomId)) return;
    if (roomId === '08') {
      if (!game.flags.includes('room-08-unlocked')) {
        setNotice('Номер 08 закрыт. Нужен латунный ключ без бирки.');
        return;
      }
      setSelectedRoom(roomId);
      setScreen('room-08');
      setGame(current => timed(current, 5));
      setNotice('Ты вошёл в закрытый номер 08. Дверь осталась открытой, но коридора за ней больше не видно.');
      return;
    }
    setSelectedRoom(roomId);
    setScreen('guest-room');
    setGame(current => timed(current, 5));
    setNotice('Ты вошёл в номер ' + roomId + '. Осмотрись и проверь, всё ли здесь в порядке.');
  };
  const handleRoomDoor = (roomId: string) => {
    const result = checkResidentRoomDoor(game, roomId);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    setNotice('Ты проверил дверь. Что-то снаружи ответило на прикосновение.');
  };
  const handleRoomLight = (roomId: string) => {
    if (!game.night) { setNotice('Выключатель пока ничего не меняет при дневном свете.'); return; }
    setGame(g => timed(toggleRoomLight(g, roomId), 5));
    setNotice(isRoomLightOn(game, roomId) ? 'Свет погас. Из темноты доносится тихий звук.' : 'Свет снова загорелся.');
  };
  const handleResidentEncounter = (roomId: string, decision: 'approach' | 'wait') => {
    const result = resolveResidentCorridorEncounter(game, roomId, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(result.state);
    setNotice(decision === 'approach' ? 'Ты окликнул силуэт. Встреча записана в журнал.' : 'Ты не стал приближаться. Силуэт исчез в темноте.');
  };

  const handleRoom08Inspection = () => {
    const result = inspectRoom08(game);
    if (result.error) { setNotice(result.error); return; }
    if (!result.discovered) { setNotice('Ты уже осматривал дверь номера 08.'); return; }
    setGame(result.state);
    setNotice('Что-то ответило из-за двери. Улика добавлена в дело.');
  };
  const handleResidentDecision = (roomId: string, decision: 'ask' | 'leave') => {
    const result = resolveResidentConversation(game, roomId, decision);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 5));
    setNotice(decision === 'ask' ? 'Ты уделил постояльцу время. Доверие немного выросло.' : 'Ты решил не беспокоить постояльца.');
  };
  const resolveServiceIssue = (roomId: string) => {
    const result = resolveRoomServiceIssue(game, roomId);
    if (result.error) { setNotice(result.error); return; }
    setGame(timed(result.state, 10));
    const issue = game.serviceIssues.find(item => item.roomId === roomId && item.status === 'pending');
    setNotice(issue ? 'Проблема в номере ' + roomId + ' устранена. Постоялец это оценит.' : 'Проблема устранена.');
  };
  const activeMaintenanceWarnings = getMaintenanceWarnings(game.maintenance);
  const coldScene = activeMaintenanceWarnings.includes('heating') && ['rooms', 'guest-room'].includes(screen);
  const leakScene = activeMaintenanceWarnings.includes('plumbing') && ['laundry', 'guest-room'].includes(screen);
  const powerScene = activeMaintenanceWarnings.includes('electrical') && ['desk', 'rooms', 'guest-room', 'laundry', 'cameras'].includes(screen);
  const maintenanceLabels = [coldScene ? 'ОТОПЛЕНИЕ НЕ СПРАВЛЯЕТСЯ' : '', leakScene ? 'ПРОТЕЧКА · ВОДА НА ПОЛУ' : '', powerScene ? 'ПЕРЕБОИ ЭЛЕКТРИЧЕСТВА' : ''].filter(Boolean);
  const locationTitles: Record<string,string> = {
    desk:'Ресепшен', rooms:'Гостевой коридор', 'guest-room':'Номер '+selectedRoom,
    parking:'Парковка', laundry:'Прачечная', 'owner-room':'Комната владельца', cameras:'Комната наблюдения', phone:'Телефон', journal:'Книга регистрации'
  };


  const tutorialHint = getTutorialHint({ game, modal, screen, dismissedIds: dismissedTutorials });

  return <SceneErrorBoundary><main className="shell">
    {startView === 'title' && <section className="start-overlay" role="dialog" aria-modal="true" aria-label="THE MOTEL — главное меню">
      <div className="start-grain" aria-hidden="true"/>
      <div className="start-content">
        <div className="start-emblem">M</div>
        <small className="start-kicker">ROUTE 9 · PENNSYLVANIA · 1989</small>
        <h1>THE MOTEL</h1>
        <p className="start-subtitle">Некоторые места не отпускают своих постояльцев.</p>
        <div className="start-rule"><span/></div>
        {hasExistingSave
          ? <div className="start-actions">
              <button className="start-primary" onClick={continueGame}>Продолжить <ArrowRight size={16}/></button>
              {!confirmNewGame
                ? <button className="start-secondary" onClick={() => setConfirmNewGame(true)}>Новая игра</button>
                : <div className="start-confirm"><p>Начать заново? Текущее автосохранение будет заменено. Ручные слоты останутся нетронутыми.</p><div><button onClick={() => setConfirmNewGame(false)}>Отмена</button><button className="start-danger" onClick={startNewGame}>Начать заново</button></div></div>}
              <button className="start-secondary" onClick={() => { setIntroPage(0); setIntroIsNewGame(false); setStartView('intro'); }}>Вступление и обучение</button>
            </div>
          : <button className="start-primary start-single" onClick={startNewGame}>Начать игру <ArrowRight size={16}/></button>}
      </div>
      <div className="start-bottom"><span>AN INDEPENDENT HORROR STORY</span><span>НАЖМИ, ЧТОБЫ НАЧАТЬ</span></div>
    </section>}
    {startView === 'intro' && <section className="start-overlay intro-overlay" role="dialog" aria-modal="true" aria-label="Вступление THE MOTEL">
      <div className="start-grain" aria-hidden="true"/>
      <div className="intro-top"><span>THE MOTEL</span><span>1989</span></div>
      <div className="intro-content">
        <div className="intro-progress">{INTRO_PAGES.map((page, index) => <i key={page.kicker} className={index <= introPage ? 'active' : ''}/>)}</div>
        <small className="start-kicker">{INTRO_PAGES[introPage].kicker}</small>
        <h2>{INTRO_PAGES[introPage].title}</h2>
        {introPage < 3
          ? <p>{INTRO_PAGES[introPage].body}</p>
          : <div className="intro-guide-grid">
              <article><b>01 · ПОСТОЯЛЬЦЫ</b><p>Нажми на гостя у стойки. Проверь документы, осмотри его и реши — заселить или отказать.</p></article>
              <article><b>02 · МОТЕЛЬ</b><p>Исследуй комнаты и служебные помещения. Уборка требует денег и чистого белья, а ремонт помогает поддерживать системы.</p></article>
              <article><b>03 · НОЧЬ</b><p>После закрытия следи за камерами и телефоном. Сканирование двигает время, а некоторые события потребуют решения.</p></article>
              <article><b>04 · КНИГА И СОХРАНЕНИЯ</b><p>В книге собраны журнал, улики, финансы и цели расследования. Игра сохраняется автоматически; три ручных слота — в кнопке сохранения.</p></article>
            </div>}
      </div>
      <div className="intro-footer"><span>0{introPage + 1} / 04</span><button className="start-primary" onClick={advanceIntro}>{introPage === INTRO_PAGES.length - 1 ? (introIsNewGame ? 'Начать смену' : 'Вернуться') : 'Далее'} <ArrowRight size={16}/></button></div>
    </section>}
    <header className="topbar game-hud"><div className="brand"><span className="mark">M</span><div><b>THE MOTEL</b><small>ROUTE 9 · PENNSYLVANIA</small></div></div><div className="topbar-tools"><AmbientAudio night={game.night} phoneRinging={game.activeEvent === 'phone-whisper'} cameraInterference={screen === 'cameras' && game.night && ((game.nightMinute >= 23 * 60 + 50 && game.nightMinute < 23 * 60 + 55) || (game.nightMinute >= 24 * 60 + 40 && game.nightMinute < 25 * 60) || (game.nightMinute >= 27 * 60 + 40 && game.nightMinute < 27 * 60 + 50))}/><div className="status"><span><Wallet size={14}/> ${game.money}</span><span>{time}</span></div><button className="icon top-save" onClick={save} aria-label="Сохранить"><Save size={17}/></button></div></header>
    <section className="content"><div className="heading" aria-hidden="true"><div><small>{game.night ? 'НОЧНАЯ СМЕНА' : 'СЕМЕЙНЫЙ МОТЕЛЬ · СМЕНА'}</small><h1>{locationTitles[screen] ?? 'THE MOTEL'}</h1></div></div>
      {maintenanceLabels.length > 0 && <div className={'maintenance-effects'+(coldScene?' cold':'')+(leakScene?' leaking':'')+(powerScene?' failing-power':'')} aria-hidden="true"><span>{maintenanceLabels.join(' · ')}</span></div>}
      {game.night && <NightWatchPanel game={game} screen={screen} onNavigate={(target)=>{setScreen(target);setNotice('');}}/>}
      {screen === 'desk' && <><LobbyScene time={time} night={game.night} hasGuest={!!game.guest} guestId={game.guest?.id ?? null} suspicious={!!game.guest?.suspicious} guestMood={game.guest?.id === 'bell' && game.flags.includes('guest-bell-exposed') || game.guest && (game.guestMemory[game.guest.id]?.trust ?? 0) <= -2 ? 'guarded' : game.guest && (game.inspected || game.docs) ? 'wary' : 'neutral'} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onGuest={() => game.guest ? setModal('guest') : setNotice('У стойки никого нет. В мотеле тихо.')} onPhone={() => { setScreen('phone'); setModal(null); }} onBook={() => setScreen('journal')}/><div className="scene-caption"><span className="live-dot"/>{game.guest && (game.guestMemory[game.guest.id]?.trust ?? 0) <= -2 ? 'ПОСТОЯЛЕЦ ПОМНИТ ПРОШЛЫЕ ОБИДЫ · БУДЬ ОСТОРОЖЕН' : game.guest ? 'ГОСТЬ ОЖИДАЕТ У СТОЙКИ · НАЖМИ, ЧТОБЫ ПОГОВОРИТЬ' : game.nextGuestMinute !== null ? 'СЛЕДУЮЩАЯ МАШИНА ОЖИДАЕТСЯ · ' + formatNightTime(game.nextGuestMinute) : 'МОТЕЛЬ · НИКОГО У СТОЙКИ'}</div>{!game.guest && game.nextGuestMinute !== null && <div className="arrival-wait"><div><small>ДО СЛЕДУЮЩЕЙ МАШИНЫ</small><b>Ориентировочно {formatNightTime(game.nextGuestMinute)}</b><p>Трасса затихла. До следующего приезда можно заняться делами мотеля.</p></div><button onClick={()=>setGame(g=>advanceDayTime(g, Math.max(1, (g.nextGuestMinute ?? g.shiftMinute) - g.shiftMinute), true))}>Подождать прибытия <ArrowRight size={14}/></button></div>}</>}
      {screen === 'rooms' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА КОРИДОРА…</div>}><CorridorScene game={game} onEnter={enterRoom} onEncounter={handleResidentEncounter} onInspectRoom08={handleRoom08Inspection} selectedItem={selectedInventoryItem} onUseItem={applyItem} onNavigate={(target)=>{setScreen(target);setNotice('');}}/></Suspense>}
      {screen === 'guest-room' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА НОМЕРА…</div>}><GuestRoomScene game={game} roomId={selectedRoom} onNavigate={(target)=>{setScreen(target);setNotice('');}} onClean={()=>{handleRoom(selectedRoom,'dirty');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem} serviceIssue={getRoomServiceIssue(game, selectedRoom)} onResolveServiceIssue={()=>resolveServiceIssue(selectedRoom)} onResidentDecision={(decision)=>handleResidentDecision(selectedRoom,decision)} onToggleLight={()=>handleRoomLight(selectedRoom)} onCheckDoor={()=>handleRoomDoor(selectedRoom)}/></Suspense>}
       {screen === 'room-08' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА ЗАКРЫТОГО КРЫЛА…</div>}><Room08Scene game={game} onNotice={setNotice} onEvidence={recordEvidence} onNavigate={(target)=>{setScreen(target);setNotice('');}}/></Suspense>}
      {screen === 'owner-room' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА КОМНАТЫ ВЛАДЕЛЬЦА…</div>}><OwnerRoomScene game={game} onEvidence={recordEvidence} onNotice={setNotice} onRepair={handleRepairMaintenance} onNavigate={(target)=>{setScreen(target);setNotice('');}}/></Suspense>}
       {screen === 'laundry' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА ПРАЧЕЧНОЙ…</div>}><LaundryRoom game={game} onWash={handleWashLaundry} onInspectShelf={handleInspectLaundryShelf} onNavigate={(target)=>{setScreen(target);setNotice('');}}/></Suspense>}
      {screen === 'parking' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА ПАРКОВКИ…</div>}><ParkingScene game={game} onNavigate={(target)=>{setScreen(target);setNotice('');}} onNotice={setNotice} onEvidence={recordEvidence} onTakeItem={takeItem} inventory={game.inventory} selectedItem={selectedInventoryItem} onUseItem={applyItem}/></Suspense>}
      {['rooms','guest-room','parking','room-08'].includes(screen) && <div className="inventory-overlay"><div className="inventory-label"><span>ИНВЕНТАРЬ</span><small>{game.inventory.filter(item=>!item.usedAt).length} ПРЕДМ.</small></div><div className="inventory-slots">{game.inventory.length === 0 ? <span className="inventory-empty">Пока пусто</span> : game.inventory.map(item=><button key={item.id} className={'inventory-item'+(item.usedAt?' used':'')+(selectedInventoryId===item.id?' active':'')} disabled={!!item.usedAt} onClick={()=>setSelectedInventoryId(selectedInventoryId===item.id?null:item.id)}><b>{item.title}</b><small>{item.usedAt?'ИСПОЛЬЗОВАНО':selectedInventoryId===item.id?'ВЫБРАНО':'ВЫБРАТЬ'}</small></button>)}</div>{selectedInventoryItem && <p className="inventory-hint">{selectedInventoryItem.detail} Коснись объекта и выбери «Применить».</p>}</div>}
       {screen === 'cameras' && <Suspense fallback={<div className="scene-caption">ЗАГРУЗКА МОНИТОРОВ…</div>}><CameraRoom game={game} time={time} onAdvance={triggerEvent} onNotice={setNotice} onInspect={(cameraId)=>setGame(g=>inspectCamera(g,cameraId))} onRecord={()=>setGame(g=>recordCameraFigure(g))} onRecordMovement={()=>setGame(g=>{const room=g.flags.find(flag=>flag.startsWith('resident-movement-room-'))?.slice('resident-movement-room-'.length);return room?recordResidentMovement(g,room):g;})} onRecordCorridor={()=>setGame(g=>{const room=getResidentCorridorRoom(g);return room?recordResidentCorridorMovement(g,room):g;})}/></Suspense>}
      {screen === 'phone' && <section className="phone-room"><div className="phone-heading"><small>МЕЖДУГОРОДНЯЯ ЛИНИЯ · 01</small><span className={game.activeEvent === 'phone-whisper' ? 'phone-led ringing' : 'phone-led'}>{game.activeEvent === 'phone-whisper' ? 'INCOMING' : 'STANDBY'}</span></div><div className="phone-table"><div className="phone-shadow"/><div className="phone-handset"><i/><b/><i/></div><div className="phone-base"><div className="phone-speaker"/><div className="phone-dial"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>*</span><span>0</span><span>#</span></div><div className="phone-label">BELL SYSTEM · 1989</div></div></div><div className="phone-status"><b>{game.activeEvent === 'phone-whisper' ? 'ЛИНИЯ ЗАНЯТА' : 'НЕТ ВХОДЯЩИХ ЗВОНКОВ'}</b><p>{game.activeEvent === 'phone-whisper' ? 'Телефон звонит, хотя никто не набирал номер. Трубка слегка дрожит на рычаге.' : 'В трубке слышен ровный гудок. На корпусе пожелтела наклейка с номером мотеля.'}</p><button className="primary wide" onClick={() => setNotice(game.activeEvent === 'phone-whisper' ? 'Звонок ещё не закончился. Решение нужно принять в появившемся окне.' : 'Гудок обрывается. На линии никого нет.')}>Проверить линию</button></div><p className="phone-footnote">НЕ ОСТАВЛЯЙ ТРУБКУ СНЯТОЙ НА НОЧЬ.</p></section>}
      {screen === 'journal' && <div className="journal-screen"><CampaignProgress game={game}/>{!game.night && <section className="shift-forecast"><div className="forecast-heading"><span>ВЕЧЕРНИЙ ОТЧЁТ · ROUTE 9</span><b>ДЕНЬ {game.day}</b></div><div className="forecast-balance"><small>ПРОГНОЗ БАЛАНСА К УТРУ</small><strong className={shiftForecast.projectedBalance<0?'negative':''}>${shiftForecast.projectedBalance}</strong><span>если больше не принимать гостей и не совершать расходов</span></div><div className="forecast-grid"><div><small>ПОЛУЧЕНО ЗА СМЕНУ</small><b>+${shiftForecast.incomeToday}</b></div><div><small>УЖЕ ПОТРАЧЕНО</small><b>−${shiftForecast.expensesToday}</b></div><div><small>СОДЕРЖАНИЕ НОЧЬЮ</small><b>−${shiftForecast.projectedNightCost}</b></div><div><small>ЗАНЯТО НОМЕРОВ</small><b>{shiftForecast.occupiedRooms} / 8</b></div></div>{shiftForecast.potentialGuestPrice !== null && <div className="forecast-offer"><div><small>ПРЕДЛОЖЕНИЕ У СТОЙКИ · НЕ ПОЛУЧЕННЫЙ ДОХОД</small><b>+${shiftForecast.potentialGuestPrice} за ночь</b><span>Прогноз после заселения: <strong>${shiftForecast.projectedBalanceIfAccepted}</strong></span></div><p>Заселение добавит $4 к расходам на ночь. Возможные происшествия и дополнительные траты не включены.</p></div>}{shiftForecast.projectedBalance<0 && <p className="forecast-warning">ВНИМАНИЕ: при текущем положении дел мотель уйдёт в минус к утру.</p>}<div className="forecast-stock"><span>СВОБОДНЫЕ НОМЕРА <b>{shiftForecast.freeRooms}</b></span><span>ТРЕБУЮТ УБОРКИ <b>{shiftForecast.dirtyRooms}</b></span><span>ЧИСТОЕ БЕЛЬЁ <b>{shiftForecast.cleanLaundry}</b></span><span>ГРЯЗНОЕ БЕЛЬЁ <b>{shiftForecast.dirtyLaundry}</b></span></div>{shiftForecast.dirtyRooms>shiftForecast.cleanLaundry && <p className="forecast-warning">Не хватает {shiftForecast.dirtyRooms-shiftForecast.cleanLaundry} комплектов чистого белья, чтобы подготовить все грязные номера.</p>}</section>}{financeDays.length > 0 && <section className="finance-file"><div className="finance-heading"><span>ROUTE 9 · КАССОВАЯ КНИГА</span><b>ТЕКУЩИЙ БАЛАНС · ${game.money}</b></div>{financeDays.map(day => <article className="finance-day" key={day.day}><header><strong>ДЕНЬ {day.day}</strong><span>Доход $ {day.income} · Расход $ {day.expenses} · Итог {day.net >= 0 ? '+' : '−'}$ {Math.abs(day.net)}</span></header>{day.entries.map(entry => <div className={entry.amount > 0 ? 'finance-row income' : 'finance-row expense'} key={entry.id}><time>{entry.time}</time><span>{entry.description}</span><b>{entry.amount > 0 ? '+' : '−'}${Math.abs(entry.amount)}</b></div>)}</article>)}</section>}{game.evidence.length > 0 && <section className="evidence-file"><div className="evidence-heading"><span>CASE FILE · ROUTE 9</span><b>НАЙДЕННЫЕ УЛИКИ · {game.evidence.length}</b></div>{game.evidence.map(item=><article className="evidence-item" key={item.id}><small>{item.location}</small><b>{item.title}</b><p>{item.detail}</p></article>)}</section>}<div className="journal">{game.journal.map((e, i) => <article className={e.kind} key={i}><time>{e.time}</time><p>{e.text}</p></article>)}</div></div>}
      {screen === 'plan' && <div className="plan">{['РЕСЕПШЕН|Стойка, книга, телефон','ГОСТЕВЫЕ НОМЕРА|Коридор и восемь комнат','ПРАЧЕЧНАЯ|Служебное помещение','КОМНАТА НАБЛЮДЕНИЯ|Мониторы камер','КОМНАТА ВЛАДЕЛЬЦА|Личные вещи прежнего хозяина','ПАРКОВКА|Въезд с трассы 9'].map((v, i) => <button key={v} className="plan-place" onClick={()=>{if(i===0)setScreen('desk');else if(i===1)setScreen('rooms');else if(i===2)setScreen('laundry');else if(i===3)setScreen('cameras');else if(i===4)setScreen('owner-room');else if(i===5)setScreen('parking');else setNotice('Эта локация появится в следующем этапе разработки.')}}><b>0{i+1}</b><strong>{v.split('|')[0]}</strong><small>{v.split('|')[1]}</small></button>)}</div>}
      {['phone','journal','plan','cameras','owner-room'].includes(screen) && <Suspense fallback={null}><WorldExits screen={screen} onNavigate={(target) => { setScreen(target); setModal(null); setNotice(''); }}/></Suspense>}
      <div className="shift"><div><b>{game.night ? 'НОЧНАЯ СМЕНА' : 'ВЕЧЕРНЯЯ СМЕНА'}</b><small>{game.night ? 'До рассвета' : 'До закрытия мотеля'}</small></div><button className="primary" disabled={game.night ? (game.nightMinute < 29 * 60 + 59 || !!game.activeEvent) : game.guestIndex < 6} onClick={nextShift}>{game.night ? <Sun size={16}/> : <Moon size={16}/>} {game.night ? (game.nightMinute < 29 * 60 + 59 ? 'Дождаться рассвета' : 'Закончить смену') : (game.guest ? 'Сначала обслужить гостя' : game.guestIndex < 6 ? 'Ожидать посетителя' : 'Закончить день')}</button></div>
    </section>
    {tutorialHint && <aside className="tutorial-guide" role="status" aria-live="polite">
      <span className="tutorial-mark">M</span>
      <div className="tutorial-copy"><small>ПЕРВАЯ СМЕНА · ПОДСКАЗКА</small><b>{tutorialHint.title}</b><p>{tutorialHint.body}</p></div>
      <button aria-label="Скрыть подсказку" onClick={() => setDismissedTutorials(items => [...items, tutorialHint!.id])}>{tutorialHint.action === 'ОТКРЫТЬ ПОЗЖЕ' ? '×' : 'ПОНЯТНО'}</button>
    </aside>}
    {notice && <button className="toast" onClick={() => setNotice('')}>{notice}<X size={14}/></button>}
    {modal && <div className="backdrop" onClick={closeModal}><div className="modal" onClick={e => e.stopPropagation()}><button className="close" onClick={closeModal}><X/></button>
      {modal === 'saves' && <div className="save-manager"><small className="eyebrow">LOCAL STORAGE · ROUTE 9</small><h2>Сохранения</h2><p>Автосохранение работает отдельно. Здесь можно хранить три ручные точки прогресса и загружать любую из них.</p><div className="save-slots">{saveSlots.map((slot,index)=><article className="save-slot" key={index}><div className="save-slot-info"><b>СЛОТ 0{index+1}</b><small>{slot ? new Date(slot.savedAt).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : 'ПУСТО'}</small>{slot && <small>ДЕНЬ {slot.state.day} · {slot.state.night ? 'НОЧЬ' : 'ВЕЧЕР'} · ${slot.state.money}</small>}</div><div className="save-slot-actions"><button onClick={()=>saveToSlot(index+1)}>{slot ? 'Перезаписать' : 'Сохранить'}</button><button disabled={!slot} onClick={()=>loadFromSlot(index+1)}>Загрузить</button></div></article>)}</div>{pendingSaveSlot !== null && <div className="save-transfer save-confirm"><small className="eyebrow">ПЕРЕЗАПИСЬ · СЛОТ 0{pendingSaveSlot}</small><p>В этом слоте уже есть прохождение. Заменить его текущим состоянием игры?</p><div className="save-slot-actions"><button onClick={()=>setPendingSaveSlot(null)}>Отмена</button><button className="primary" onClick={()=>{const slot=pendingSaveSlot;setPendingSaveSlot(null);writeSaveToSlot(slot);}}>Перезаписать слот</button></div></div>}<div className="save-transfer"><small className="eyebrow">ПЕРЕНОС ПРОХОЖДЕНИЯ</small><p>Автосохранение хранит предыдущую исправную версию отдельно и попробует восстановить её, если основной файл повредится. Экспортируй файл на старом устройстве, затем открой его здесь на новом. Перед заменой текущего прохождения игра попросит подтверждение.</p>{pendingImport && <div className="save-confirm"><b>ЗАМЕНИТЬ ТЕКУЩЕЕ ПРОХОЖДЕНИЕ?</b><p>Файл проверен. Импорт: день {pendingImport.day}, ${pendingImport.money}. Сейчас в игре: день {game.day}, ${game.money}. Предыдущее автосохранение останется в резервной копии.</p><div className="save-slot-actions"><button onClick={()=>setPendingImport(null)}>Отмена</button><button className="primary" onClick={()=>applyImportedSave(pendingImport)}>Подтвердить импорт</button></div></div>}<div className="save-slot-actions"><button onClick={exportSave}>Экспортировать файл</button><button onClick={()=>importFileRef.current?.click()}>Импортировать файл</button></div><input ref={importFileRef} type="file" accept="application/json,.json" hidden onChange={event=>void importSave(event.target.files?.[0])}/></div></div>}
      {modal === 'game-over' && game.gameOver && <section className="game-over-screen"><small className="eyebrow">ROUTE 9 · FINAL ENTRY</small><div className="game-over-art"><span>NO SIGNAL</span><i/><b/></div><h2>Смена окончена</h2><p>Ты продержался до {game.gameOver.day}-го дня.</p><blockquote>{game.gameOver.cause}</blockquote><p className="game-over-note">Эта запись останется последней в журнале.</p><button className="primary wide" onClick={startNewGame}>Начать новую попытку</button></section>}
      {modal === 'dawn-report' && lastShiftReport && <section className="dawn-report"><small className="eyebrow">УТРЕННИЙ РАСЧЁТ · ROUTE 9 · ДЕНЬ {lastShiftReport.day}</small><h2>Смена завершена</h2><p>Гости покинули мотель. Сводка за прошедшую ночь готова.</p><div className="dawn-report-balance"><small>БАЛАНС ПОСЛЕ РАСЧЁТА</small><strong className={lastShiftReport.closingBalance<0?'negative':''}>${lastShiftReport.closingBalance}</strong><span>Было ${lastShiftReport.openingBalance} · Изменение {lastShiftReport.net>=0?'+':''}${lastShiftReport.net}</span></div><div className="dawn-report-grid"><div><small>ДОХОД</small><b>+${lastShiftReport.income}</b></div><div><small>РАСХОДЫ</small><b>−${lastShiftReport.expenses}</b></div><div><small>СОДЕРЖАНИЕ МОТЕЛЯ</small><b>−${lastShiftReport.operatingCost}</b></div><div><small>НОМЕРА К УБОРКЕ</small><b>{lastShiftReport.roomsToClean}</b></div><div><small>ГРЯЗНОЕ БЕЛЬЁ</small><b>{lastShiftReport.dirtyLaundry}</b></div><div><small>ЧИСТОЕ БЕЛЬЁ</small><b>{lastShiftReport.cleanLaundry}</b></div></div>{lastShiftReport.maintenanceWarnings.length>0 && <p className="dawn-report-warning">ТРЕБУЮТ ВНИМАНИЯ: {lastShiftReport.maintenanceWarnings.map(system=>system==='heating'?'ОТОПЛЕНИЕ':system==='plumbing'?'ВОДОПРОВОД':'ЭЛЕКТРИКА').join(' · ')}</p>}<p className="dawn-report-note">Проверь номера, подготовь бельё и реши, какие системы требуют ремонта до следующей ночи.</p>{lastShiftReport.closingBalance < 0 && <p className="dawn-report-warning">ОТРИЦАТЕЛЬНЫЙ БАЛАНС · Касса не покрывает обязательные расходы. Мотель не сможет открыть следующую смену.</p>}<button className="primary wide" onClick={continueAfterDawn}>{lastShiftReport.closingBalance < 0 ? 'Принять последствия' : 'Продолжить смену'}</button></section>}
      {modal === 'guest' && game.guest && <div className="guest-dialog"><div className={`guest-dialog-portrait reaction-${game.flags.includes('guest-bell-exposed') ? 'exposed' : game.docs ? 'documents' : game.inspected ? 'inspected' : 'idle'}`}><img src={game.guest.id === 'bell' ? (game.flags.includes('guest-bell-exposed') || game.inspected || game.docs ? '/assets/characters/mr-bell-guarded.svg' : '/assets/characters/mr-bell-neutral.svg') : game.guest.id === 'miller' ? (game.inspected || game.docs ? '/assets/characters/thomas-miller-wary.svg' : '/assets/characters/thomas-miller-neutral.svg') : game.guest.id === 'june' ? '/assets/characters/june-holloway.svg' : game.guest.id === 'frank' ? '/assets/characters/frank-dwyer.svg' : game.guest.id === 'nora' ? '/assets/characters/nora-whitcomb.svg' : game.guest.id === 'regular-margaret' ? '/assets/characters/regular-margaret.svg' : game.guest.id === 'regular-daniel' ? '/assets/characters/regular-daniel.svg' : game.guest.id === 'regular-robert' ? '/assets/characters/regular-robert.svg' : game.guest.id === 'regular-susan' ? '/assets/characters/regular-susan.svg' : game.guest.id === 'regular-linda' ? '/assets/characters/regular-linda.svg' : game.guest.id === 'regular-peter' ? '/assets/characters/regular-peter.svg' : game.guest.id === 'silas' ? '/assets/characters/silas-reed.svg' : (game.inspected || game.docs ? '/assets/characters/evelyn-harper-wary.svg' : '/assets/characters/evelyn-harper-neutral.svg')} className={game.inspected || game.docs || game.flags.includes('guest-bell-exposed') ? 'wary' : 'neutral'} alt={game.guest.name} /><span className="guest-reaction-caption">{game.flags.includes('guest-bell-exposed') ? 'НЕ ОТВОДИТ ВЗГЛЯД' : game.docs ? 'СЛЕДИТ ЗА ТВОИМИ РУКАМИ' : game.inspected ? 'НАПРЯЖЁН' : 'ЖДЁТ'}</span></div><div className="guest-dialog-content"><small className="eyebrow">РЕГИСТРАЦИЯ · НОМЕР {game.guest.room}</small><h2>{game.guest.name}</h2><p>{game.guest.detail}</p><blockquote>«{guestGreeting(game, game.guest)}»</blockquote>{game.day === 1 && !game.night && game.guest.id === 'miller' && <section className="opening-guest-questions"><small>НЕБОЛЬШОЙ РАЗГОВОР</small><div className="opening-question-actions"><button disabled={game.flags.includes('first-shift-miller-route')} onClick={()=>askRegular('route')}>{game.flags.includes('first-shift-miller-route')?'О трассе · СПРОШЕНО':'Давно ездите по этой трассе?'}</button><button disabled={game.flags.includes('first-shift-miller-coffee')} onClick={()=>askRegular('coffee')}>{game.flags.includes('first-shift-miller-coffee')?'О кофе · СПРОШЕНО':'Кофе всегда такой крепкий?'}</button></div></section>}{game.day === 1 && !game.night && game.guest.id === 'regular-margaret' && <section className="opening-guest-questions"><small>НЕБОЛЬШОЙ РАЗГОВОР</small><div className="opening-question-actions"><button disabled={game.flags.includes('first-shift-margaret-sister')} onClick={()=>askRegular('sister')}>{game.flags.includes('first-shift-margaret-sister')?'О сестре · СПРОШЕНО':'Далеко ещё ехать к вашей сестре?'}</button></div></section>}{game.day === 1 && !game.night && game.guest.id === 'regular-daniel' && <section className="opening-guest-questions"><small>НЕБОЛЬШОЙ РАЗГОВОР</small><div className="opening-question-actions"><button disabled={game.flags.includes('first-shift-daniel-headphones')} onClick={()=>askRegular('headphones')}>{game.flags.includes('first-shift-daniel-headphones')?'О наушниках · СПРОШЕНО':'Почему вы сняли наушники?'}</button></div></section>}{game.day === 1 && !game.night && game.guest.id === 'evelyn' && <section className="opening-guest-questions"><small>СПРОСИТЬ ЭВЕЛИН</small><div className="opening-question-actions"><button disabled={game.flags.includes('opening-question-evelyn-stairs')} onClick={()=>askOpening('stairs')}>{game.flags.includes('opening-question-evelyn-stairs')?'О лестнице · СПРОШЕНО':'Кого вы ждёте у лестницы?'}</button><button disabled={game.flags.includes('opening-question-evelyn-journey')} onClick={()=>askOpening('journey')}>{game.flags.includes('opening-question-evelyn-journey')?'О дороге · СПРОШЕНО':'Откуда вы приехали?'}</button><button disabled={game.flags.includes('opening-question-evelyn-owner')} onClick={()=>askOpening('owner')}>{game.flags.includes('opening-question-evelyn-owner')?'О прежнем владельце · СПРОШЕНО':'Вы знали прежнего владельца?'}</button></div>{game.evidence.filter(item=>item.id.startsWith('opening-evelyn-')).map(item=><p className="opening-question-answer" key={item.id}><b>{item.title}</b><br/>{item.detail}</p>)}</section>}<section className="guest-economy"><div className="guest-economy-main"><small>ОПЛАТА ЗА НОЧЬ</small><strong>+${game.guest.price}</strong></div><div className="guest-economy-stats"><span>СОДЕРЖАНИЕ НОМЕРА <b>−$4 / НОЧЬ</b></span><span>ПРОГНОЗ К УТРУ <b>{shiftForecast.projectedBalanceIfAccepted === null ? 'НЕТ СВОБОДНОГО НОМЕРА' : '$' + shiftForecast.projectedBalanceIfAccepted}</b></span></div><p>Оплата поступит при заселении. Каждый занятый номер добавляет $4 к ночным расходам.</p></section>{game.guest.suspicious && <section className="document-assessment"><small>ПОДОЗРИТЕЛЬНЫЙ ГОСТЬ · ПОВЫШЕННАЯ ОПЛАТА</small><p>{game.guest.id === 'bell' ? 'Личность не подтверждена: вместо удостоверения — листок с именем от руки. Он платит необычно много за тишину.' : game.guest.id === 'june' ? 'Документы настоящие, но багаж не соответствует обстоятельствам: гостья промокла под дождём, а чемодан совершенно сухой. Она предлагает повышенную оплату и просит не открывать его.' : 'Документы выглядят подлинными, но гостья знает о шестом номере до того, как ты предложил комнаты. У неё есть старый ключ без номера, и она предлагает необычно высокую оплату.'} Заселение принесёт деньги, но ночью возможны последствия. Отказ означает потерю всей предложенной суммы.</p></section>}{game.guestMemory[game.guest.id] && <p className="note">ПОВТОРНЫЙ ВИЗИТ · {game.guestMemory[game.guest.id].visits} · {game.guestMemory[game.guest.id].lastOutcome === 'refused' ? 'В ПРОШЛЫЙ РАЗ ЕМУ ОТКАЗАЛИ' : 'В ПРОШЛЫЙ РАЗ ЕГО ЗАСЕЛИЛИ'} · {Math.max(0, game.day - game.guestMemory[game.guest.id].lastDay)} ДН. С ПОСЛЕДНЕЙ ВСТРЕЧИ</p>}<div className="document"><FileText/><span><b>Документ</b><small>{game.docs ? game.guest.document : 'Документ ещё не проверен'}</small></span><button onClick={checkDocs}>Проверить</button></div>{game.docs && <div className="document-assessment"><small>РЕЗУЛЬТАТ ПРОВЕРКИ</small><p>{guestDocumentAssessment(game.guest)}</p>{game.guest.id === 'bell' && !game.flags.includes('guest-bell-exposed') && <button className="warning-choice" onClick={confront}>Предъявить несоответствие</button>}{game.guest.id === 'bell' && game.flags.includes('guest-bell-exposed') && <p className="note">Белл отрицает, что выдавал эту бумагу за удостоверение.</p>}</div>}{activeGuestRequest && <section className="guest-request"><small>ПРОСЬБА ГОСТЯ</small><b>{activeGuestRequest.title}</b><p>{activeGuestRequest.detail}</p>{game.flags.includes('guest-request-' + game.guest!.id + '-' + activeGuestRequest.id + '-fulfilled') ? <span className="request-result fulfilled">ПРОСЬБА ВЫПОЛНЕНА</span> : game.flags.includes('guest-request-' + game.guest!.id + '-' + activeGuestRequest.id + '-declined') ? <span className="request-result">ТЫ ОТКАЗАЛ · ГОСТЬ ЗАПОМНИТ</span> : <div className="request-actions"><button onClick={()=>respondToRequest('decline')}>Отказать</button><button className="primary" disabled={game.money < activeGuestRequest.cost} onClick={()=>respondToRequest('fulfill')}>{activeGuestRequest.cost > 0 ? 'Выполнить (стоимость: ' + activeGuestRequest.cost + ')' : 'Пообещать'}</button></div>}</section>}{!isRegularGuest(game.guest) && game.inspected && <section className="document-assessment"><small>ЗАМЕЧЕННАЯ ДЕТАЛЬ</small><p>{game.evidence.find(item => item.id === 'guest-observed-' + game.guest!.id + '-' + game.day)?.detail ?? 'Ты уже осматривал этого гостя.'}</p>{game.flags.includes('guest-questioned-' + game.guest!.id + '-' + game.day) ? <><p className="note">{game.evidence.find(item => item.id === 'guest-response-' + game.guest!.id + '-' + game.day)?.detail}</p>{game.flags.includes('guest-confronted-' + game.guest!.id + '-' + game.day) ? <p className="note">РАЗГОВОР ЗАВЕРШЁН · {game.evidence.some(item => item.id === 'guest-confession-' + game.guest!.id + '-' + game.day) ? 'ПРИЗНАНИЕ ДОБАВЛЕНО В ДЕЛО' : 'ГОСТЬ ОТКАЗАЛСЯ ОТВЕЧАТЬ'}</p> : <button className="warning-choice" onClick={pressContradiction}>Потребовать объяснений</button>}</> : <button className="warning-choice" onClick={askAboutObservation}>Спросить о странности</button>}</section>}<div className="modal-actions">{!isRegularGuest(game.guest) && <button onClick={inspect}>Осмотреть</button>}<button onClick={refuse}>Отказать</button><button className="primary" disabled={shiftForecast.potentialGuestPrice===null} onClick={accept}>{shiftForecast.potentialGuestPrice===null ? 'НЕТ СВОБОДНОГО НОМЕРА' : 'Заселить · +$' + game.guest.price}</button></div></div></div>}
      {modal === 'phone' && <><small className="eyebrow">ВХОДЯЩИЙ ЗВОНОК</small><h2>02:17</h2><blockquote>«Не открывайте дверь, когда увидите меня на парковке».</blockquote><p>На линии слышно дыхание. Затем женский голос произносит эти слова. Связь обрывается.</p><button className="primary wide" onClick={() => { log('Звонок в 02:17: женский голос предупредил не открывать дверь, если на парковке появится женщина.', 'warning'); setModal(null); }}>Записать в журнал</button></>}
      {modal === 'event' && <><small className="eyebrow">НОЧНОЕ СОБЫТИЕ · {time}</small><h2>{activeNightEvent?.title ?? 'Ночное событие'}</h2><div className="figure">{game.activeEvent === 'phone-whisper' ? 'INCOMING CALL' : game.activeEvent === 'room-knock' ? 'ROOM · 3 KNOCKS'  : game.activeEvent === 'resident-movement' ? 'ROOM · FOOTSTEPS' : game.activeEvent === 'resident-corridor' ? 'HALLWAY · FIGURE' : game.activeEvent === 'room-08-camera' ? 'CAM 04 · ROOM 08' : game.activeEvent === 'room-08-knock' ? 'CAM 04 · AUDIO' : game.activeEvent === 'room-08-call' ? 'PHONE LINE · ROOM 08' : game.activeEvent === 'room-08-aftercall' ? (game.flags.includes('room-08-call-answered') ? 'OWNER ROOM · 3 KNOCKS' : 'DISCONNECTED · PHONE LINE') : game.activeEvent === 'june-suitcase' ? 'ROOM · SUITCASE' : game.activeEvent === 'frank-engine' ? 'PARKING · ENGINE' : game.activeEvent === 'nora-knock' ? 'ROOM 06 · VOICE' : game.activeEvent === 'electrical-failure' ? 'RECEPTION · BREAKER' : game.activeEvent === 'plumbing-leak' ? 'LAUNDRY · WATER' : game.activeEvent === 'heating-failure' ? 'ROOM · NO HEAT' : game.activeEvent === 'confession-echo' ? 'MOTEL · ECHO' : game.activeEvent === 'guest-mimic' ? 'LOBBY · TWO LOCATIONS' : game.activeEvent === 'empty-room-visitor' ? 'CAM 04 · EMPTY ROOM' : game.activeEvent === 'bell-reflection' ? 'RECEPTION · BRASS PLAQUE' : game.activeEvent === 'silas-ticket' ? 'PARKING · TOMORROW' : game.activeEvent === 'guest-retaliation' ? 'STAFF HALL · HOSTILE GUEST' : 'CAM 01 · NO SIGNAL'}</div>{game.activeEvent === 'empty-room-visitor' && <div className="empty-room-sighting" aria-label="Высокая фигура в пустом номере"><div className="empty-room-door"><span>04</span><i/><b/></div><small>CAM 04 · OCCUPANCY: NONE</small></div>}{game.activeEvent === 'guest-mimic' && <div className="mimic-portrait" aria-label="Отражение постояльца в стекле"><div className="mimic-glass"><span className="mimic-lobby-light" /><span className="mimic-person"><i /><b /></span><span className="mimic-reflection"><i /><b /></span><small>CAM 01 · LIVE</small></div><div className="mimic-caption">ОДИН ЧЕЛОВЕК · ДВА МЕСТА</div></div>}{game.activeEvent === 'bell-reflection' && <div className="bell-reflection-visual" aria-label="Отражение мистера Белла в латунной табличке"><div className="brass-plaque"><span>RECEPTION</span><i/><b/></div><small>REFLECTION DOES NOT MATCH THE ROOM</small></div>}{game.activeEvent === 'silas-ticket' && <div className="silas-ticket-visual"><div className="bus-ticket"><small>ONE WAY · TOMORROW</small><strong>SILAS REED</strong><span>DEPARTURE: THE MOTEL</span><b>03:30</b></div></div>}<p>{activeNightEvent?.description ?? 'В мотеле происходит что-то странное.'}</p>{game.activeEvent === 'phone-whisper' ? <div className="phone-event-actions"><button onClick={() => { setGame(g => resolvePhoneWhisper(g, 'answer')); setModal(null); setScreen('phone'); }}>Поднять трубку</button><button className="primary" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'ignore')); setModal(null); }}>Не отвечать</button>{(game.inventory.some(item => item.id === 'warning-card' && !item.usedAt) || game.flags.includes('warning-card-prepared') || game.flags.includes('night-patrol-' + game.day + '-reception')) && <button className="warning-choice" onClick={() => { setGame(g => resolvePhoneWhisper(g, 'follow-note')); setModal(null); }}>Вспомнить предупреждение</button>}</div> : game.activeEvent === 'empty-room-visitor' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveEmptyRoomVisitor(g, 'check')); setModal(null); setScreen('cameras'); }}>Увеличить запись</button><button onClick={() => { setGame(g => resolveEmptyRoomVisitor(g, 'ignore')); setModal(null); }}>Не проверять</button></div> : game.activeEvent === 'guest-mimic' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestMimic(g, 'check-register')); setModal(null); setScreen('journal'); }}>Проверить книгу регистрации</button><button onClick={() => { setGame(g => resolveGuestMimic(g, 'check-cameras')); setModal(null); setScreen('cameras'); }}>Сравнить камеры 01 и 02</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestMimic(g, 'open-door')); setModal(null); }}>Открыть дверь</button></div> : game.activeEvent === 'corridor-intruder' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveCorridorIntruder(g, 'approach')); setModal(null); setScreen('rooms'); }}>Выйти в коридор</button><button onClick={() => { setGame(g => resolveCorridorIntruder(g, 'lock')); setModal(null); setScreen('desk'); }}>Запереть дверь изнутри</button></div> : game.activeEvent === 'parking-figure' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveParkingFigure(g, 'record')); setModal(null); setScreen('cameras'); }}>Сохранить запись</button><button onClick={() => { setGame(g => resolveParkingFigure(g, 'look-away')); setModal(null); }}>Отвести взгляд</button></div> : game.activeEvent === 'room-08-camera' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'record')); setModal(null); }}>Сохранить кадр</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'switch')); setModal(null); }}>Переключить камеру</button></div> : game.activeEvent === 'room-08-knock' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'listen')); setModal(null); }}>Усилить звук</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'leave')); setModal(null); }}>Выключить звук</button></div> : game.activeEvent === 'room-08-call' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'answer')); setModal(null); }}>Ответить</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'hangup')); setModal(null); }}>Оборвать соединение</button></div> : game.activeEvent === 'room-08-aftercall' ? <div className="phone-event-actions">{game.flags.includes('room-08-call-answered') ? <><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'inspect-owner-room')); setModal(null); }}>Войти в комнату владельца</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'stay-owner-room')); setModal(null); }}>Не входить</button></> : <><button className="primary" onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'check-line')); setModal(null); }}>Проверить телефонный кабель</button><button onClick={() => { setGame(g => resolveRoom08NightEvent(g, 'leave-line')); setModal(null); }}>Оставить всё как есть</button></>}</div> : game.activeEvent === 'electrical-failure' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'inspect')); setModal(null); }}>Проверить щиток</button><button onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'stay')); setModal(null); }}>Остаться за стойкой</button></div> : game.activeEvent === 'plumbing-leak' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'shut')); setModal(null); }}>Перекрыть вентиль</button><button className="warning-choice" onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'inspect')); setModal(null); }}>Осмотреть прачечную</button></div> : game.activeEvent === 'heating-failure' ? <div className="phone-event-actions"><button className="primary" disabled={game.money < 3} onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'blanket')); setModal(null); }}>Отнести одеяло · $3</button><button onClick={() => { setGame(g => resolveMaintenanceNightEvent(g, 'ignore')); setModal(null); }}>Не вмешиваться</button></div> : game.activeEvent === 'june-suitcase' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'keep')); setModal(null); }}>Сдержать обещание · не открывать</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'open')); setModal(null); }}>Открыть чемодан</button></div> : game.activeEvent === 'frank-engine' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'wake')); setModal(null); }}>Разбудить Фрэнка</button><button onClick={() => { setGame(g => resolveGuestNightIncident(g, 'ignore')); setModal(null); }}>Не вмешиваться</button></div> : game.activeEvent === 'bell-reflection' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'keep')); setModal(null); }}>Накрыть табличку</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'open')); setModal(null); }}>Коснуться отражения</button></div> : game.activeEvent === 'silas-ticket' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'check')); setModal(null); setScreen('journal'); }}>Сверить билет и записи</button><button onClick={() => { setGame(g => resolveGuestNightIncident(g, 'leave')); setModal(null); }}>Оставить билет</button></div> : game.activeEvent === 'confession-echo' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveConfessionEcho(g, 'investigate')); setModal(null); }}>Проверить источник</button><button onClick={() => { setGame(g => resolveConfessionEcho(g, 'stay')); setModal(null); }}>Остаться за стойкой</button></div> : game.activeEvent === 'nora-knock' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'leave')); setModal(null); }}>Не открывать дверь</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestNightIncident(g, 'check')); setModal(null); }}>Проверить голос</button></div> : game.activeEvent === 'guest-retaliation' ? <div className="phone-event-actions"><button className="primary" onClick={() => { setGame(g => resolveGuestRetaliation(g, 'lock')); setModal(null); setScreen('desk'); }}>Запереться и переждать</button><button className="warning-choice" onClick={() => { setGame(g => resolveGuestRetaliation(g, 'approach')); setModal(null); }}>Выйти к нему</button></div> : <button className="primary wide" onClick={() => { setGame(g => resolveNightEvent(g)); setModal(null); setScreen(game.activeEvent === 'resident-corridor' ? 'rooms' : 'journal'); }}>Закрыть запись</button>}</>}
    </div></div>}
  </main></SceneErrorBoundary>;
}
