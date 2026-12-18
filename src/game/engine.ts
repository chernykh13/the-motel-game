export type RoomState = 'free' | 'occupied' | 'dirty';
export type Guest = { id: string; name: string; room: string; detail: string; document: string; suspicious: boolean; price: number; line: string };
export type GuestRequest = { id: string; title: string; detail: string; cost: number; fulfilledText: string; declinedText: string };
export type Entry = { time: string; text: string; kind: 'normal' | 'warning' | 'good' };
export type Evidence = { id: string; title: string; detail: string; location: string };
export type InventoryItem = { id: string; title: string; detail: string; source: string; usedAt: string | null };
export type GuestMemory = { visits: number; lastOutcome: 'accepted' | 'refused'; lastDay: number; trust: number; wasInspected: boolean; documentsChecked: boolean; lastRoom?: string; };
export type GameState = {
  day: number;
  night: boolean;
  shiftMinute: number;
  money: number;
  rooms: Record<string, RoomState>;
  guestIndex: number;
  guest: Guest | null;
  inspected: boolean;
  docs: boolean;
  eventSeen: boolean;
  nightMinute: number;
  activeEvent: string | null;
  resolvedEvents: string[];
  journal: Entry[];
  flags: string[];
  evidence: Evidence[];
  inventory: InventoryItem[];
  guestMemory: Record<string, GuestMemory>;
};

export const guests: Guest[] = [
  { id: 'evelyn', name: 'Evelyn Harper', room: '04', detail: 'Женщина около сорока. Пальто промокло, хотя дождь закончился час назад. Она всё время смотрит на лестницу.', document: 'Водительское удостоверение · Огайо · фотография выцвела', suspicious: false, price: 28, line: 'Если кто-то будет спрашивать, меня здесь нет. Хорошо?' },
  { id: 'bell', name: 'Мистер Белл', room: '07', detail: 'Высокий мужчина в слишком лёгкой для этой погоды одежде. Вместо удостоверения он положил на стойку сложенный лист бумаги.', document: 'Бумага без фотографии. Имя написано от руки.', suspicious: true, price: 0, line: 'Вы ведь помните меня. Мы вчера разговаривали.' },
  { id: 'miller', name: 'Thomas Miller', room: '02', detail: 'Пожилой дальнобойщик. Пахнет табаком и дешёвым кофе. Выглядит измученным.', document: 'Водительское удостоверение · Пенсильвания · действительно', suspicious: false, price: 24, line: 'Кофе у вас ещё остался? И номер на первом этаже, если можно?' }
];

export const STORAGE_KEY = 'the-motel-save-v04';
const LEGACY_STORAGE_KEY = 'the-motel-save-v03';

export function guestForShift(day: number, index: number): Guest | null {
  if (index < 0 || index >= guests.length) return null;
  return guests[(Math.max(1, day) - 1 + index) % guests.length];
}

export function createInitialState(): GameState {
  return {
    day: 1, night: false, shiftMinute: 18 * 60 + 40, money: 126,
    rooms: { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' },
    guestIndex: 0, guest: guestForShift(1, 0), inspected: false, docs: false, eventSeen: false,
    nightMinute: 22 * 60, activeEvent: null, resolvedEvents: [],
    journal: [{ time:'18:40', text:'Вы открыли мотель и приняли ключи от стойки. В книге остались записи прежнего владельца.', kind:'normal' }],
    flags: [], evidence: [], inventory: [], guestMemory: {}
  };
}

export function loadGame(raw: string | null, legacyRaw: string | null = null): GameState {
  const fallback = createInitialState();
  try {
    const parsed = JSON.parse(raw ?? legacyRaw ?? 'null') as Partial<GameState> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    const merged: GameState = {
      ...fallback,
      ...parsed,
      rooms: { ...fallback.rooms, ...(parsed.rooms ?? {}) },
      journal: Array.isArray(parsed.journal) ? parsed.journal.slice(0, 40) : fallback.journal,
      flags: Array.isArray(parsed.flags) ? parsed.flags : [],
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence.filter((item): item is Evidence => !!item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.detail === 'string' && typeof item.location === 'string') : [],
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory.filter((item): item is InventoryItem => !!item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.detail === 'string' && typeof item.source === 'string').map(item => ({ ...item, usedAt: typeof item.usedAt === 'string' ? item.usedAt : null })) : [],
      guestMemory: parsed.guestMemory && typeof parsed.guestMemory === 'object' ? Object.fromEntries(Object.entries(parsed.guestMemory as Record<string, unknown>).flatMap(([id, value]) => {
        if (!value || typeof value !== 'object') return [];
        const memory = value as Partial<GuestMemory>;
        if (typeof memory.visits !== 'number' || (memory.lastOutcome !== 'accepted' && memory.lastOutcome !== 'refused')) return [];
        return [[id, {
          visits: Math.max(0, Math.floor(memory.visits)),
          lastOutcome: memory.lastOutcome,
          lastDay: Number.isFinite(memory.lastDay) ? Number(memory.lastDay) : 1,
          trust: Number.isFinite(memory.trust) ? Math.max(-3, Math.min(3, Number(memory.trust))) : 0,
          wasInspected: memory.wasInspected === true,
          documentsChecked: memory.documentsChecked === true,
          ...(typeof memory.lastRoom === 'string' ? { lastRoom: memory.lastRoom } : {})
        } satisfies GuestMemory]];
      })) : {},
      shiftMinute: Number.isFinite(parsed.shiftMinute) ? Math.min(21 * 60 + 59, Math.max(18 * 60 + 40, Number(parsed.shiftMinute))) : 18 * 60 + 40,
      nightMinute: Number.isFinite(parsed.nightMinute) ? Math.min(29 * 60 + 59, Math.max(22 * 60, Number(parsed.nightMinute))) : 22 * 60,
      activeEvent: typeof parsed.activeEvent === 'string' ? parsed.activeEvent : null,
      resolvedEvents: Array.isArray(parsed.resolvedEvents) ? parsed.resolvedEvents : []
    };
    if (!Number.isFinite(merged.day) || merged.day < 1) merged.day = 1;
    if (!Number.isFinite(merged.guestIndex) || merged.guestIndex < 0) merged.guestIndex = 0;
    if (!merged.night && !merged.guest && merged.guestIndex < guests.length) {
      merged.guest = guestForShift(merged.day, merged.guestIndex);
      merged.inspected = false;
      merged.docs = false;
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function inspectCamera(state: GameState, cameraId: string): GameState {
  const valid: string[] = ['parking', 'hall', 'laundry', 'stairs'];
  if (!valid.includes(cameraId)) return state;
  const flag = 'camera-viewed-' + cameraId;
  if (state.flags.includes(flag)) return state;
  return { ...state, flags: [...state.flags, flag] };
}

export function recordCameraFigure(state: GameState): GameState {
  if (!state.night || !state.flags.includes('parking-figure') || !state.flags.includes('camera-viewed-parking') || state.flags.includes('camera-recorded-figure')) return state;
  const evidence: Evidence = {
    id: 'camera-parking-figure',
    title: 'Фигура на записи камеры',
    detail: 'На записи парковки стоит неподвижный человек. В журнале наблюдения нет соответствующего события, а на следующем кадре место уже пусто.',
    location: 'Комната наблюдения · камера 01'
  };
  return {
    ...state,
    flags: [...state.flags, 'camera-recorded-figure'],
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: 'Сохранена запись с камеры 01: фигура на парковке.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function discoverEvidence(state: GameState, evidence: Evidence): GameState {
  if (state.evidence.some(item => item.id === evidence.id)) return state;
  return { ...state, evidence: [evidence, ...state.evidence] };
}

export function takeInventoryItem(state: GameState, item: Omit<InventoryItem, 'usedAt'>): GameState {
  if (state.inventory.some(existing => existing.id === item.id)) return state;
  return { ...state, inventory: [{ ...item, usedAt: null }, ...state.inventory] };
}

export function canUseInventoryItem(state: GameState, itemId: string, targetId: string): boolean {
  const item = state.inventory.find(existing => existing.id === itemId && !existing.usedAt);
  if (!item) return false;
  const validTargets: Record<string, string[]> = {
    'warning-card': ['phone'],
    'dry-cigarette': ['car']
  };
  return validTargets[itemId]?.includes(targetId) ?? false;
}

export function useInventoryItem(state: GameState, itemId: string, targetId: string, targetLabel: string): GameState {
  if (!canUseInventoryItem(state, itemId, targetId)) return state;
  const item = state.inventory.find(existing => existing.id === itemId)!;
  const usedAt = targetLabel + ' · ' + (state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute));
  const flag = 'used-item-' + item.id + '-' + targetId;
  const flags = state.flags.includes(flag) ? state.flags : [...state.flags, flag];
  if (itemId === 'warning-card' && !flags.includes('warning-card-prepared')) flags.push('warning-card-prepared');
  if (itemId === 'dry-cigarette') {
    if (!flags.includes('cigarette-car-match')) flags.push('cigarette-car-match');
    const clue: Evidence = {
      id: 'car-ashtray-cigarette',
      title: 'Пепельница в машине',
      detail: 'В пепельнице лежит такой же окурок, как сигарета у водостока. Но салон машины сухой, а двигатель давно остыл. Кто-то оставил здесь сигарету уже после того, как дождь начался.',
      location: 'Парковка · автомобиль'
    };
    return {
      ...state,
      inventory: state.inventory.map(existing => existing.id === itemId ? { ...existing, usedAt } : existing),
      flags,
      evidence: state.evidence.some(existing => existing.id === clue.id) ? state.evidence : [clue, ...state.evidence]
    };
  }
  return {
    ...state,
    inventory: state.inventory.map(existing => existing.id === itemId ? { ...existing, usedAt } : existing),
    flags
  };
}

export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

export function appendJournal(state: GameState, text: string, kind: Entry['kind'] = 'normal'): GameState {
  const entry: Entry = { time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute), text, kind };
  return { ...state, journal: [entry, ...state.journal].slice(0, 40) };
}

export function inspectGuest(state: GameState): GameState {
  if (!state.guest) return state;
  return { ...state, inspected: true };
}

export function verifyGuestDocuments(state: GameState): GameState {
  if (!state.guest) return state;
  return { ...state, docs: true };
}

export function guestDocumentAssessment(guest: Guest): string {
  if (guest.id === 'bell') return 'Несоответствие: это не удостоверение личности. На листе нет фотографии, даты рождения и номера документа. Имя вписано от руки.';
  if (guest.id === 'evelyn') return 'Документ настоящий, но фотография выцвела. Сверить лицо можно, хотя уверенности это не добавляет.';
  return 'Документ выглядит подлинным. Фотография, имя и срок действия не вызывают вопросов.';
}

export function confrontGuestLie(state: GameState): GameState {
  const guest = state.guest;
  if (!guest || !state.docs || guest.id !== 'bell' || state.flags.includes('guest-bell-exposed')) return state;
  const evidence: Evidence = {
    id: 'bell-document-anomaly',
    title: 'Документ мистера Белла',
    detail: 'Белл назвал сложенный лист удостоверением, но на нём нет фотографии, даты рождения или номера. Имя написано от руки. Подтвердить личность по этой бумаге невозможно.',
    location: 'Ресепшен · проверка документов'
  };
  return {
    ...state,
    flags: [...state.flags, 'guest-bell-exposed'],
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute), text: 'Ты указал мистеру Беллу, что его бумага не является удостоверением личности. Он перестал улыбаться.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveGuest(state: GameState, decision: 'accept' | 'refuse'): { state: GameState; error?: string } {
  const guest = state.guest;
  if (!guest) return { state, error: 'Сейчас никто не стоит у стойки.' };
  if (decision === 'accept' && !state.docs) return { state, error: 'Сначала проверь документы гостя.' };
  if (decision === 'accept' && state.rooms[guest.room] !== 'free') return { state, error: 'Назначенный номер не готов. Освободи или убери его.' };

  const previous = state.guestMemory[guest.id];
  const nextIndex = state.guestIndex + 1;
  const request = getGuestRequest(guest);
  const requestFulfilled = !!request && state.flags.includes('guest-request-' + guest.id + '-' + request.id + '-fulfilled');
  const requestDeclined = !!request && state.flags.includes('guest-request-' + guest.id + '-' + request.id + '-declined');
  const trustChange = (decision === 'refuse' ? -1 : state.inspected ? 1 : 0) + (requestFulfilled ? 1 : 0) - (requestDeclined ? 1 : 0);
  const memory: GuestMemory = {
    visits: (previous?.visits ?? 0) + 1,
    lastOutcome: decision === 'accept' ? 'accepted' : 'refused',
    lastDay: state.day,
    trust: Math.max(-3, Math.min(3, (previous?.trust ?? 0) + trustChange)),
    wasInspected: state.inspected,
    documentsChecked: state.docs,
    lastRoom: decision === 'accept' ? guest.room : previous?.lastRoom
  };
  const flags = [...state.flags];
  const outcomeFlag = 'guest-' + guest.id + '-' + (decision === 'accept' ? 'admitted' : 'refused');
  if (!flags.includes(outcomeFlag)) flags.push(outcomeFlag);
  if (guest.id === 'bell' && flags.includes('guest-bell-exposed')) {
    const exposedOutcome = 'guest-bell-exposed-' + (decision === 'accept' ? 'admitted' : 'refused');
    if (!flags.includes(exposedOutcome)) flags.push(exposedOutcome);
  }
  if (state.docs && !flags.includes('guest-' + guest.id + '-documents-checked')) flags.push('guest-' + guest.id + '-documents-checked');
  const next: GameState = {
    ...state,
    guestIndex: nextIndex,
    guest: guestForShift(state.day, nextIndex),
    inspected: false,
    docs: false,
    rooms: decision === 'accept' ? { ...state.rooms, [guest.room]: 'occupied' } : state.rooms,
    money: decision === 'accept' ? state.money + guest.price : state.money,
    flags: decision === 'refuse' && guest.suspicious && !flags.includes('refused-stranger') ? [...flags, 'refused-stranger'] : flags,
    guestMemory: { ...state.guestMemory, [guest.id]: memory }
  };
  return { state: next };
}


export function getGuestRequest(guest: Guest): GuestRequest | null {
  if (guest.id === 'evelyn') return {
    id: 'discretion',
    title: 'Не говорите обо мне',
    detail: '«Если кто-нибудь спросит, была ли я здесь, скажите, что не видели меня. Я заплачу за молчание… хотя нет. Просто пообещайте».',
    cost: 0,
    fulfilledText: 'Ты пообещал Эвелин не раскрывать её присутствие посторонним.',
    declinedText: 'Ты отказался обещать Эвелин полную секретность.'
  };
  if (guest.id === 'miller') return {
    id: 'coffee',
    title: 'Кофе для дальнобойщика',
    detail: '«Долгая дорога. Если у вас найдётся горячий кофе, я доплачу за номер завтра». Приготовить кофе можно за $3.',
    cost: 3,
    fulfilledText: 'Для Томаса приготовлен горячий кофе. Расходы на продукты: $3.',
    declinedText: 'Ты сказал Томасу, что кофе закончился.'
  };
  if (guest.id === 'bell') return {
    id: 'no-ledger',
    title: 'Не записывайте меня',
    detail: '«Давайте без книги регистрации. Просто дайте ключ. Никто не должен знать, что я здесь».',
    cost: 0,
    fulfilledText: 'Ты согласился не вносить просьбу Белла в обычную запись о посетителях.',
    declinedText: 'Ты отказался заселять человека без записи в книге.'
  };
  return null;
}

export function resolveGuestRequest(state: GameState, decision: 'fulfill' | 'decline'): { state: GameState; error?: string } {
  const guest = state.guest;
  if (!guest) return { state, error: 'Сейчас некому адресовать эту просьбу.' };
  const request = getGuestRequest(guest);
  if (!request) return { state, error: 'У этого гостя нет особой просьбы.' };
  const fulfilledFlag = 'guest-request-' + guest.id + '-' + request.id + '-fulfilled';
  const declinedFlag = 'guest-request-' + guest.id + '-' + request.id + '-declined';
  if (state.flags.includes(fulfilledFlag) || state.flags.includes(declinedFlag)) return { state, error: 'Ты уже ответил на эту просьбу.' };
  if (decision === 'fulfill' && state.money < request.cost) return { state, error: 'Не хватает денег. Для выполнения просьбы нужно 
  if (guest.id === 'bell' && state.flags.includes('guest-bell-exposed')) return 'Я не говорил, что это удостоверение. Вы сами решили, что я хотел вас обмануть.';
  const memory = state.guestMemory[guest.id];
  if (!memory) return guest.line;
  if (memory.lastOutcome === 'refused') {
    if (memory.trust <= -2) return 'Вы уже дважды дали понять, что мне здесь не рады. Я всё равно вернулся.';
    return 'В прошлый раз вы отказали мне. Сегодня всё будет иначе?';
  }
  if (memory.trust >= 2) return 'Я помню, что вы мне помогли. Здесь хотя бы можно немного выдохнуть.';
  if (memory.documentsChecked) return 'Вы снова будете сверять мои документы? В прошлый раз вы проверяли каждую строчку.';
  if (memory.wasInspected) return 'Вы снова будете меня разглядывать? В прошлый раз вы долго изучали меня.';
  return 'Спасибо, что тогда не задавали лишних вопросов. Мне снова нужен номер.';
}

export const ROOM_CLEANING_COST = 6;
export const DAILY_BASE_COST = 18;
export const OCCUPIED_ROOM_COST = 4;

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST) return state;
  return { ...state, money: state.money - ROOM_CLEANING_COST, rooms: { ...state.rooms, [roomId]: 'free' } };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const money = state.money - dailyCost;
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];


export function advanceDayTime(state: GameState, minutes = 5): GameState {
  if (state.night || minutes <= 0) return state;
  return { ...state, shiftMinute: Math.min(21 * 60 + 59, state.shiftMinute + minutes) };
}

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted') && state.flags.includes('guest-request-bell-no-ledger-fulfilled')
        ? { ...due.event, title: 'Стук без записи', description: 'Три коротких удара доносятся из номера 07. Ты согласился не вносить Белла в обычную запись о посетителях. Теперь в книге нет ни имени, ни объяснения, кому принадлежит этот номер.' }
        : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
          ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
          : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + dailyCost + ' (базовые расходы 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + DAILY_BASE_COST + ' + 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + (occupied * OCCUPIED_ROOM_COST) + ' за занятые номера). Остаток: 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + money + '.',
    kind: money < 0 ? 'warning' : 'normal'
  };
  return {
    ...state, rooms, day, money, night: false, shiftMinute: 18 * 60 + 40, guestIndex: 0, nightMinute: 22 * 60, activeEvent: null, resolvedEvents: [],
    guest: guestForShift(day, 0), inspected: false, docs: false, eventSeen: false,
    journal: [balanceEntry, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + request.cost + '.' };
  const flag = decision === 'fulfill' ? fulfilledFlag : declinedFlag;
  const amount = decision === 'fulfill' ? request.cost : 0;
  const entry: Entry = {
    time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute),
    text: decision === 'fulfill' ? request.fulfilledText : request.declinedText,
    kind: decision === 'fulfill' ? 'good' : 'warning'
  };
  return {
    state: {
      ...state,
      money: state.money - amount,
      flags: [...state.flags, flag],
      journal: [entry, ...state.journal].slice(0, 40)
    }
  };
}

export function guestGreeting(state: GameState, guest: Guest): string {
  if (guest.id === 'bell' && state.flags.includes('guest-bell-exposed')) return 'Я не говорил, что это удостоверение. Вы сами решили, что я хотел вас обмануть.';
  const memory = state.guestMemory[guest.id];
  if (!memory) return guest.line;
  if (memory.lastOutcome === 'refused') {
    if (memory.trust <= -2) return 'Вы уже дважды дали понять, что мне здесь не рады. Я всё равно вернулся.';
    return 'В прошлый раз вы отказали мне. Сегодня всё будет иначе?';
  }
  if (memory.trust >= 2) return 'Я помню, что вы мне помогли. Здесь хотя бы можно немного выдохнуть.';
  if (memory.documentsChecked) return 'Вы снова будете сверять мои документы? В прошлый раз вы проверяли каждую строчку.';
  if (memory.wasInspected) return 'Вы снова будете меня разглядывать? В прошлый раз вы долго изучали меня.';
  return 'Спасибо, что тогда не задавали лишних вопросов. Мне снова нужен номер.';
}

export const ROOM_CLEANING_COST = 6;
export const DAILY_BASE_COST = 18;
export const OCCUPIED_ROOM_COST = 4;

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST) return state;
  return { ...state, money: state.money - ROOM_CLEANING_COST, rooms: { ...state.rooms, [roomId]: 'free' } };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const money = state.money - dailyCost;
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + dailyCost + ' (базовые расходы 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + DAILY_BASE_COST + ' + 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + (occupied * OCCUPIED_ROOM_COST) + ' за занятые номера). Остаток: 

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
 + money + '.',
    kind: money < 0 ? 'warning' : 'normal'
  };
  return {
    ...state, rooms, day, money, night: false, guestIndex: 0, nightMinute: 22 * 60, activeEvent: null, resolvedEvents: [],
    guest: guestForShift(day, 0), inspected: false, docs: false, eventSeen: false,
    journal: [balanceEntry, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.rooms).some(room => room === 'occupied') }
];

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule.find(item => item.minute > state.nightMinute && item.minute <= nextMinute && !state.resolvedEvents.includes(item.event.id) && (!item.requires || item.requires(state)));
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const event = due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
    ? { ...due.event, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' }
    : due.event.id === 'parking-figure' && state.flags.includes('guest-bell-refused')
      ? { ...due.event, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')
        ? { ...due.event, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' }
      : due.event.id === 'room-knock' && state.flags.includes('guest-bell-admitted')
        ? { ...due.event, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' }
        : due.event;
  const nextState: GameState = {
    ...state, nightMinute: due.minute, activeEvent: event.id, eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure') ? [...state.flags, 'parking-figure'] : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  if (decision === 'follow-note' && !state.inventory.some(item => item.id === 'warning-card')) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
