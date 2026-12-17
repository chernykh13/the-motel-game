export type RoomState = 'free' | 'occupied' | 'dirty';
export type Guest = { id: string; name: string; room: string; detail: string; document: string; suspicious: boolean; price: number; line: string };
export type Entry = { time: string; text: string; kind: 'normal' | 'warning' | 'good' };
export type GameState = {
  day: number;
  night: boolean;
  money: number;
  rooms: Record<string, RoomState>;
  guestIndex: number;
  guest: Guest | null;
  inspected: boolean;
  docs: boolean;
  eventSeen: boolean;
  journal: Entry[];
  flags: string[];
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
    day: 1, night: false, money: 126,
    rooms: { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' },
    guestIndex: 0, guest: guestForShift(1, 0), inspected: false, docs: false, eventSeen: false,
    journal: [{ time:'18:40', text:'Вы открыли мотель и приняли ключи от стойки. В книге остались записи прежнего владельца.', kind:'normal' }],
    flags: []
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
      flags: Array.isArray(parsed.flags) ? parsed.flags : []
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

export function serializeGame(state: GameState): string {
  return JSON.stringify(state);
}

export function appendJournal(state: GameState, text: string, kind: Entry['kind'] = 'normal'): GameState {
  const entry: Entry = { time: state.night ? '02:17' : '18:40', text, kind };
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

export function resolveGuest(state: GameState, decision: 'accept' | 'refuse'): { state: GameState; error?: string } {
  const guest = state.guest;
  if (!guest) return { state, error: 'Сейчас никто не стоит у стойки.' };
  if (decision === 'accept' && !state.docs) return { state, error: 'Сначала проверь документы гостя.' };
  if (decision === 'accept' && state.rooms[guest.room] !== 'free') return { state, error: 'Назначенный номер не готов. Освободи или убери его.' };

  const nextIndex = state.guestIndex + 1;
  const next: GameState = {
    ...state,
    guestIndex: nextIndex,
    guest: guestForShift(state.day, nextIndex),
    inspected: false,
    docs: false,
    rooms: decision === 'accept' ? { ...state.rooms, [guest.room]: 'occupied' } : state.rooms,
    money: decision === 'accept' ? state.money + guest.price : state.money,
    flags: decision === 'refuse' && guest.suspicious ? [...state.flags, 'refused-stranger'] : state.flags
  };
  return { state: next };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty') return state;
  return { ...state, rooms: { ...state.rooms, [roomId]: 'free' } };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false };
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  return {
    ...state, rooms, day, night: false, guestIndex: 0,
    guest: guestForShift(day, 0), inspected: false, docs: false, eventSeen: false
  };
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return { ...state, eventSeen: true, flags: state.flags.includes('parking-figure') ? state.flags : [...state.flags, 'parking-figure'] };
}
