export type RoomState = 'free' | 'occupied' | 'dirty';
export type MaintenanceSystem = 'heating' | 'plumbing' | 'electrical';
export type MaintenanceState = Record<MaintenanceSystem, number>;
export type Guest = { id: string; name: string; room: string; detail: string; document: string; suspicious: boolean; price: number; line: string };
export type GuestRequest = { id: string; title: string; detail: string; cost: number; fulfilledText: string; declinedText: string };
export type Entry = { time: string; text: string; kind: 'normal' | 'warning' | 'good' };
export type Evidence = { id: string; title: string; detail: string; location: string };
export type InventoryItem = { id: string; title: string; detail: string; source: string; usedAt: string | null };
export type GuestMemory = { visits: number; lastOutcome: 'accepted' | 'refused'; lastDay: number; trust: number; wasInspected: boolean; documentsChecked: boolean; lastRoom?: string; };
export type RoomServiceIssue = { id: string; roomId: string; guestId: string; title: string; detail: string; targetObject: 'bed' | 'phone' | 'table' | 'bath'; cost: number; status: 'pending' | 'resolved' | 'missed' };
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
  serviceIssues: RoomServiceIssue[];
  roomResidents: Record<string, string>;
  dirtyLaundry: number;
  cleanLaundry: number;
  maintenance: MaintenanceState;
};

export const guests: Guest[] = [
  { id: 'evelyn', name: 'Evelyn Harper', room: '04', detail: 'Женщина около сорока. Пальто промокло, хотя дождь закончился час назад. Она всё время смотрит на лестницу.', document: 'Водительское удостоверение · Огайо · фотография выцвела', suspicious: false, price: 28, line: 'Если кто-то будет спрашивать, меня здесь нет. Хорошо?' },
  { id: 'bell', name: 'Мистер Белл', room: '07', detail: 'Высокий мужчина в слишком лёгкой для этой погоды одежде. Вместо удостоверения он положил на стойку сложенный лист бумаги. За одну ночь предлагает сумму, заметно превышающую обычную цену номера.', document: 'Бумага без фотографии. Имя написано от руки.', suspicious: true, price: 65, line: 'Вы ведь помните меня. Мы вчера разговаривали. Я хорошо заплачу за тишину.' },
  { id: 'miller', name: 'Thomas Miller', room: '02', detail: 'Пожилой дальнобойщик. Пахнет табаком и дешёвым кофе. Выглядит измученным.', document: 'Водительское удостоверение · Пенсильвания · действительно', suspicious: false, price: 24, line: 'Кофе у вас ещё остался? И номер на первом этаже, если можно?' },
  { id: 'june', name: 'June Holloway', room: '05', detail: 'Молодая женщина в красном шарфе. Волосы и плечи мокрые от дождя, но её чемодан совершенно сухой. Она предлагает $58 за ночь и просит не открывать багаж, даже если внутри что-то зашевелится.', document: 'Водительское удостоверение · Калифорния · действительно', suspicious: true, price: 58, line: 'Мне нужен номер подальше от лестницы. И, пожалуйста, не заносите лишнего в книгу. Я заплачу больше, если вы не будете задавать вопросов.' },
  { id: 'frank', name: 'Frank Dwyer', room: '03', detail: 'Крепкий мужчина в рабочей куртке. На пальцах въевшаяся машинная смазка, а на рукаве — свежая полоса белой краски.', document: 'Водительское удостоверение · Индиана · действительно', suspicious: false, price: 22, line: 'Машина у въезда заглохла. Утром разберусь. Нужна только кровать.' },
  { id: 'nora', name: 'Nora Whitcomb', room: '06', detail: 'Пожилая женщина с аккуратно сложенным зонтом. Она называет шестой номер ещё до того, как ты успеваешь предложить свободные комнаты. В ладони она прячет старый ключ без номера и предлагает $52 за ночь.', document: 'Водительское удостоверение · Вермонт · действительно', suspicious: true, price: 52, line: 'Шестой номер всё ещё свободен? Я заплатила бы вдвое больше, если вы не станете спрашивать, откуда у меня ключ.' },
  { id: 'regular-margaret', name: 'Margaret Collins', room: '01', detail: 'Аккуратная женщина лет пятидесяти. В руках дорожная сумка и бумажный пакет с едой. Она выглядит уставшей после долгой поездки.', document: 'Водительское удостоверение · Мичиган · действительно', suspicious: false, price: 22, line: 'Добрый вечер. Мне бы тихий номер на одну ночь, пожалуйста.' },
  { id: 'regular-daniel', name: 'Daniel Brooks', room: '02', detail: 'Молодой мужчина в джинсовой куртке. На плече висит спортивная сумка, наушники он снимает только у стойки.', document: 'Водительское удостоверение · Иллинойс · действительно', suspicious: false, price: 20, line: 'Привет. Просто переночевать и утром снова в дорогу.' },
  { id: 'regular-robert', name: 'Robert Hayes', room: '03', detail: 'Мужчина средних лет в рабочей форме. На груди нашивка дорожной службы, ботинки покрыты обычной дорожной пылью.', document: 'Водительское удостоверение · Огайо · действительно', suspicious: false, price: 24, line: 'Есть свободная комната? Завтра рано на смену.' },
  { id: 'regular-susan', name: 'Susan Parker', room: '08', detail: 'Женщина с короткими светлыми волосами и небольшой сумкой. Она вежливо улыбается и достаёт кошелёк.', document: 'Водительское удостоверение · Кентукки · действительно', suspicious: false, price: 21, line: 'Здравствуйте. Нужна обычная комната на ночь.' }
];

export const STORAGE_KEY = 'the-motel-save-v04';
const LEGACY_STORAGE_KEY = 'the-motel-save-v03';

export function isRegularGuest(guest: Guest | null | undefined): boolean {
  return !!guest?.id.startsWith('regular-');
}

const storyGuests = guests.filter(guest => !isRegularGuest(guest));
const regularGuests = guests.filter(isRegularGuest);

export function guestForShift(day: number, index: number, rooms?: Record<string, RoomState>): Guest | null {
  if (index < 0 || index >= 6) return null;
  const shiftDay = Math.max(1, day);
  const guest = index < 3
    ? storyGuests[(shiftDay - 1 + index) % storyGuests.length]
    : regularGuests[(shiftDay - 1 + index - 3) % regularGuests.length];
  if (!rooms) return guest;
  const preferred = rooms[guest.room] === 'free' ? guest.room : Object.entries(rooms).find(([, status]) => status === 'free')?.[0];
  return preferred ? { ...guest, room: preferred } : guest;
}

export function createInitialState(): GameState {
  return {
    day: 1, night: false, shiftMinute: 18 * 60 + 40, money: 126,
    rooms: { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' },
    guestIndex: 0, guest: guestForShift(1, 0, { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' }), inspected: false, docs: false, eventSeen: false,
    nightMinute: 22 * 60, activeEvent: null, resolvedEvents: [],
    journal: [{ time:'18:40', text:'Вы открыли мотель и приняли ключи от стойки. В книге остались записи прежнего владельца.', kind:'normal' }],
    flags: [], evidence: [], inventory: [], guestMemory: {}, serviceIssues: [], roomResidents: {}, dirtyLaundry: 0, cleanLaundry: 2, maintenance: { heating: 100, plumbing: 100, electrical: 100 }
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
      serviceIssues: Array.isArray(parsed.serviceIssues) ? parsed.serviceIssues.filter((item): item is RoomServiceIssue => !!item && typeof item.id === 'string' && typeof item.roomId === 'string' && typeof item.guestId === 'string' && typeof item.title === 'string' && typeof item.detail === 'string' && ['bed','phone','table','bath'].includes(item.targetObject) && Number.isFinite(item.cost) && item.cost >= 0 && ['pending','resolved','missed'].includes(item.status)) : guests.filter(guest => !isRegularGuest(guest) && !!parsed.rooms && typeof parsed.rooms === 'object' && (parsed.rooms as Record<string, unknown>)[guest.room] === 'occupied').map(guest => ({ ...residentIssueForGuest(guest, Number.isFinite(parsed.day) ? Number(parsed.day) : 1), status: 'resolved' as const })),
      shiftMinute: Number.isFinite(parsed.shiftMinute) ? Math.min(21 * 60 + 59, Math.max(18 * 60 + 40, Number(parsed.shiftMinute))) : 18 * 60 + 40,
      nightMinute: Number.isFinite(parsed.nightMinute) ? Math.min(29 * 60 + 59, Math.max(22 * 60, Number(parsed.nightMinute))) : 22 * 60,
      activeEvent: typeof parsed.activeEvent === 'string' ? parsed.activeEvent : null,
      resolvedEvents: Array.isArray(parsed.resolvedEvents) ? parsed.resolvedEvents : [],
      roomResidents: parsed.roomResidents && typeof parsed.roomResidents === 'object' && !Array.isArray(parsed.roomResidents)
        ? Object.fromEntries(Object.entries(parsed.roomResidents as Record<string, unknown>)
          .filter(([roomId, guestId]) => Object.prototype.hasOwnProperty.call(fallback.rooms, roomId) && typeof guestId === 'string' && guests.some(guest => guest.id === guestId))
          .map(([roomId, guestId]) => [roomId, guestId as string]))
        : {},
      dirtyLaundry: typeof parsed.dirtyLaundry === 'number' && Number.isFinite(parsed.dirtyLaundry) ? Math.max(0, Math.floor(parsed.dirtyLaundry)) : 0,
      cleanLaundry: typeof parsed.cleanLaundry === 'number' && Number.isFinite(parsed.cleanLaundry) ? Math.max(0, Math.floor(parsed.cleanLaundry)) : 2,
      maintenance: {
        heating: Number.isFinite(parsed.maintenance?.heating) ? Math.max(0, Math.min(100, Number(parsed.maintenance?.heating))) : 100,
        plumbing: Number.isFinite(parsed.maintenance?.plumbing) ? Math.max(0, Math.min(100, Number(parsed.maintenance?.plumbing))) : 100,
        electrical: Number.isFinite(parsed.maintenance?.electrical) ? Math.max(0, Math.min(100, Number(parsed.maintenance?.electrical))) : 100
      }
    };
    for (const [roomId, roomState] of Object.entries(merged.rooms)) {
      if (roomState !== 'occupied' || merged.roomResidents[roomId]) continue;
      const latestIssue = [...merged.serviceIssues].reverse().find(issue => issue.roomId === roomId);
      if (latestIssue && guests.some(guest => guest.id === latestIssue.guestId)) merged.roomResidents[roomId] = latestIssue.guestId;
    }
    if (!Number.isFinite(merged.day) || merged.day < 1) merged.day = 1;
    if (!Number.isFinite(merged.guestIndex) || merged.guestIndex < 0) merged.guestIndex = 0;
    if (!merged.night && !merged.guest && merged.guestIndex < guests.length) {
      merged.guest = guestForShift(merged.day, merged.guestIndex, merged.rooms);
      merged.inspected = false;
      merged.docs = false;
    }
    if (!merged.night && merged.guest && merged.rooms[merged.guest.room] !== 'free') {
      const availableRoom = Object.entries(merged.rooms).find(([, status]) => status === 'free')?.[0];
      if (availableRoom) merged.guest = { ...merged.guest, room: availableRoom };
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


export function recordResidentCorridorMovement(state: GameState, roomId: string): GameState {
  const presenceFlag = 'resident-corridor-room-' + roomId;
  if (!state.night || !state.flags.includes(presenceFlag) || !state.flags.includes('camera-viewed-hall') || state.flags.includes('camera-recorded-resident-corridor')) return state;
  const evidence: Evidence = {
    id: 'camera-resident-corridor-' + roomId,
    title: 'Силуэт в коридоре · номер ' + roomId,
    detail: 'Камера показывает постояльца в конце коридора. Он стоит лицом к стене, хотя дверь его номера остаётся закрытой. На следующем кадре коридор пуст.',
    location: 'Комната наблюдения · камера 02'
  };
  return {
    ...state,
    flags: [...state.flags, 'camera-recorded-resident-corridor'],
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: 'Сохранён кадр с силуэтом постояльца в коридоре у номера ' + roomId + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function isRoomLightOn(state: GameState, roomId: string): boolean {
  return !state.flags.includes('room-light-off-' + roomId);
}

export function toggleRoomLight(state: GameState, roomId: string): GameState {
  if (!state.night || !state.rooms[roomId]) return state;
  const flag = 'room-light-off-' + roomId;
  const turningOff = !state.flags.includes(flag);
  const flags = turningOff ? [...state.flags, flag] : state.flags.filter(item => item !== flag);
  const guest = getResidentForRoom(state, roomId);
  const trust = guest ? state.guestMemory[guest.id]?.trust ?? 0 : 0;
  const text = turningOff
    ? trust >= 2
      ? 'Ты выключил свет в номере ' + roomId + '. Постоялец тихо произнёс: «Так лучше. Теперь он не увидит нас».'
      : trust < 0
        ? 'Свет в номере ' + roomId + ' погас. За дверью немедленно раздался короткий удар, будто кто-то проверил, заперта ли она.'
        : 'Ты выключил свет в номере ' + roomId + '. Из темноты донёсся звук босых шагов, хотя постоялец не двигался.'
    : 'Свет в номере ' + roomId + ' снова загорелся. На мгновение показалось, что у окна стоял кто-то ещё.';
  return {
    ...state,
    flags,
    journal: [{ time: formatNightTime(state.nightMinute), text, kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function checkResidentRoomDoor(state: GameState, roomId: string): { state: GameState; error?: string } {
  const guest = getResidentForRoom(state, roomId);
  if (!state.night || !guest) return { state, error: 'За дверью номера никого нет.' };
  const handled = 'room-door-checked-' + state.day + '-' + roomId;
  if (state.flags.includes(handled)) return { state, error: 'Ты уже проверял эту дверь сегодня ночью.' };
  const trust = state.guestMemory[guest.id]?.trust ?? 0;
  const dark = !isRoomLightOn(state, roomId);
  const text = dark
    ? trust >= 2
      ? 'Ты коснулся дверной ручки в темноте. Из комнаты постоялец прошептал: «Не открывай. Он стоит с другой стороны».'
      : trust < 0
        ? 'Дверная ручка медленно повернулась снаружи, хотя коридор за дверью должен быть пуст.'
        : 'Ты приложил ладонь к двери. С другой стороны кто-то трижды повторил это движение — точно в том же ритме.'
    : trust < 0
      ? 'Ты проверил замок. Снаружи кто-то тихо провёл ключом по скважине и отступил.'
      : 'Когда ты коснулся ручки, цепочка на двери натянулась сама собой. Постоялец не произнёс ни слова.';
  return {
    state: {
      ...state,
      flags: [...state.flags, handled],
      journal: [{ time: formatNightTime(state.nightMinute), text, kind: 'warning' as const }, ...state.journal].slice(0, 40)
    }
  };
}

export function getResidentCorridorRoom(state: GameState): string | null {
  if (!state.night) return null;
  const flag = state.flags.find(item => item.startsWith('resident-corridor-room-') && !state.flags.includes('resident-corridor-handled-' + state.day + '-' + item.slice('resident-corridor-room-'.length)));
  if (!flag) return null;
  const roomId = flag.slice('resident-corridor-room-'.length);
  return state.rooms[roomId] === 'occupied' ? roomId : null;
}

export function resolveResidentCorridorEncounter(state: GameState, roomId: string, decision: 'approach' | 'wait'): { state: GameState; error?: string } {
  const presenceFlag = 'resident-corridor-room-' + roomId;
  const handledFlag = 'resident-corridor-handled-' + state.day + '-' + roomId;
  const guest = getResidentForRoom(state, roomId);
  if (!state.night || !guest || !state.flags.includes(presenceFlag)) return { state, error: 'В коридоре сейчас никого нет.' };
  if (state.flags.includes(handledFlag)) return { state, error: 'Ты уже пережил эту встречу.' };
  const trust = state.guestMemory[guest.id]?.trust ?? 0;
  const text = decision === 'wait'
    ? 'Ты остался на месте. Силуэт медленно повернул голову, а затем исчез за поворотом. Когда ты подошёл к двери номера ' + roomId + ', она всё ещё была заперта.'
    : trust >= 2
      ? 'Ты тихо позвал постояльца. Он обернулся и прошептал: «Хорошо, что это ты». Потом отступил в темноту, не издав ни звука.'
      : trust < 0
        ? 'Ты сделал шаг навстречу. Силуэт резко отпрянул и исчез за поворотом. Из-за двери номера ' + roomId + ' донёсся звук поворачивающегося ключа.'
        : 'Ты окликнул постояльца. Он медленно повернулся, но вместо лица ты увидел только тёмный провал. Через мгновение коридор оказался пуст.';
  const memory = state.guestMemory[guest.id];
  const nextTrust = decision === 'approach' ? Math.max(-3, Math.min(3, trust + (trust >= 2 ? 1 : trust < 0 ? -1 : 0))) : trust;
  return {
    state: {
      ...state,
      flags: [...state.flags, handledFlag, 'resident-corridor-' + decision + '-' + roomId],
      guestMemory: memory ? { ...state.guestMemory, [guest.id]: { ...memory, trust: nextTrust } } : state.guestMemory,
      journal: [{ time: formatNightTime(state.nightMinute), text, kind: decision === 'approach' && trust < 0 ? 'warning' as const : 'normal' as const }, ...state.journal].slice(0, 40)
    }
  };
}

export function recordResidentMovement(state: GameState, roomId: string): GameState {
  const flag = 'resident-movement-room-' + roomId;
  if (!state.night || !state.flags.includes(flag) || !state.flags.includes('camera-viewed-hall') || state.flags.includes('camera-recorded-resident-movement')) return state;
  const evidence: Evidence = {
    id: 'camera-resident-movement-' + roomId,
    title: 'Ночная запись · номер ' + roomId,
    detail: 'На записи коридора дверь номера ' + roomId + ' остаётся закрытой, но тень под ней движется так, будто кто-то ходит по комнате. На исходной записи звука нет.',
    location: 'Комната наблюдения · камера 02'
  };
  return {
    ...state,
    flags: [...state.flags, 'camera-recorded-resident-movement'],
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: 'Сохранена запись движения за дверью номера ' + roomId + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function discoverEvidence(state: GameState, evidence: Evidence): GameState {
  if (state.evidence.some(item => item.id === evidence.id)) return state;
  return { ...state, evidence: [evidence, ...state.evidence] };
}

export function inspectRoom08(state: GameState): { state: GameState; error?: string; discovered: boolean } {
  if (!state.evidence.some(item => item.id === 'owner-letter-sealed')) {
    return { state, error: 'Ты вспоминаешь предупреждение прежнего владельца. Пока лучше не трогать эту дверь.', discovered: false };
  }
  const evidenceId = 'room-08-door-anomaly';
  if (state.evidence.some(item => item.id === evidenceId)) return { state, discovered: false };
  const clue: Evidence = {
    id: evidenceId,
    title: 'Ответ из-за двери 08',
    detail: 'Ты приложил ладонь к холодной ручке. Изнутри донёсся тихий щелчок — словно кто-то повернул замок с другой стороны. Но в книге учёта номер 08 отмечен как закрытый, а ключа от него нет.',
    location: 'Гостевой коридор · номер 08'
  };
  const next = discoverEvidence(state, clue);
  return { state: appendJournal(next, 'У двери номера 08 кто-то ответил на прикосновение. Ты не стал проверять замок.', 'warning'), discovered: true };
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
  const guest = state.guest;
  if (!guest) return state;
  if (isRegularGuest(guest)) return { ...state, inspected: true };
  const flag = 'guest-observed-' + guest.id + '-' + state.day;
  if (state.flags.includes(flag)) return { ...state, inspected: true };
  const observations: Record<string, { title: string; detail: string }> = {
    evelyn: {
      title: 'Следы у стойки',
      detail: 'Подол пальто Эвелин мокрый, но на ковре перед стойкой нет ни одного влажного следа. Вода словно перестаёт капать, не доходя до пола.'
    },
    bell: {
      title: 'Отражение мистера Белла',
      detail: 'Когда Белл убирает руку со стойки, отражение его пальцев в потёртой латунной табличке ещё мгновение остаётся на месте.'
    },
    miller: {
      title: 'Часы Томаса Миллера',
      detail: 'На старых наручных часах Миллера застыли стрелки: 02:17. Он замечает твой взгляд и поспешно прячет запястье под рукав.'
    },
    june: {
      title: 'Сухой чемодан Джун',
      detail: 'Волосы и одежда Джун мокрые от дождя, но ткань чемодана совершенно сухая. На ручке остался тёмный отпечаток, похожий на след маленькой ладони.'
    },
    frank: {
      title: 'Белая краска на рукаве',
      detail: 'Полоса белой краски на куртке Фрэнка ещё липкая. В её поверхности видны мелкие чёрные волокна, будто краска нанесена поверх ткани совсем недавно.'
    },
    nora: {
      title: 'Ключ в ладони Норы',
      detail: 'Нора сжимает старый латунный ключ. На нём нет номера, но насечка на головке совпадает с формой ключей от закрытых помещений мотеля.'
    }
  };
  const observation = observations[guest.id] ?? {
    title: 'Странная деталь',
    detail: 'Во время осмотра ты замечаешь деталь, которую гость предпочёл бы оставить без внимания.'
  };
  const evidence: Evidence = {
    id: flag,
    title: observation.title,
    detail: observation.detail,
    location: 'Ресепшен · осмотр гостя'
  };
  return {
    ...state,
    inspected: true,
    flags: [...state.flags, flag],
    evidence: [evidence, ...state.evidence.filter(item => item.id !== evidence.id)],
    journal: [{ time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute), text: 'Во время осмотра ' + guest.name + ' ты заметил: ' + observation.detail, kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function verifyGuestDocuments(state: GameState): GameState {
  if (!state.guest) return state;
  return { ...state, docs: true };
}

export function questionGuestAboutObservation(state: GameState): { state: GameState; response: string; error?: string } {
  const guest = state.guest;
  if (!guest) return { state, response: '', error: 'У стойки сейчас никого нет.' };
  const clueFlag = 'guest-observed-' + guest.id + '-' + state.day;
  if (!state.inspected || !state.flags.includes(clueFlag)) return { state, response: '', error: 'Сначала нужно внимательно осмотреть гостя.' };
  const askedFlag = 'guest-questioned-' + guest.id + '-' + state.day;
  if (state.flags.includes(askedFlag)) return { state, response: '', error: 'Ты уже спрашивал об этой детали.' };
  const trust = state.guestMemory[guest.id]?.trust ?? 0;
  const answers: Record<string, { trusted: string; neutral: string; wary: string }> = {
    evelyn: {
      trusted: '«Я не приходила с парковки. Я уже была внутри, когда вы посмотрели на дверь. Не спрашивайте, как это возможно».',
      neutral: '«Я не обязана объяснять вам, где была до приезда. Просто дайте мне ключ».',
      wary: '«Не смотрите на пол. Там ничего нет. И не пытайтесь найти следы».'
    },
    bell: {
      trusted: '«Латунь помнит дольше людей. Прежний хозяин знал об этом. Спросите его, если ещё можете».',
      neutral: '«Старая табличка. В таких местах отражения искажаются. Вы слишком много читаете в мелочах».',
      wary: '«Вы трогали табличку? Тогда не удивляйтесь тому, что она вам показывает».'
    },
    miller: {
      trusted: '«02:17 — время, когда диспетчер перестал отвечать. Я всё ещё слышу радио, хотя давно выключил его».',
      neutral: '«Часы сломаны. Я не помню, когда они остановились. Это не имеет отношения к номеру».',
      wary: '«Это не ваше дело. Сначала научитесь не подглядывать за чужими руками».'
    },
    june: {
      trusted: '«Чемодан не мой. Я нашла его у дороги. Внутри кто-то шевелился, когда я приехала сюда».',
      neutral: '«Я промокла, вот и всё. Не понимаю, почему вас так интересует мой багаж».',
      wary: '«Не открывайте его. Даже если услышите, что внутри кто-то зовёт на помощь».'
    },
    frank: {
      trusted: '«Краска появилась не на моей куртке. Я закрашивал дверь, на которой кто-то изнутри царапал дерево».',
      neutral: '«Рабочая одежда. На стройке пачкаются, ничего странного».',
      wary: '«Не трогайте рукав. И не спрашивайте, откуда эта краска».'
    },
    nora: {
      trusted: '«Этот ключ оставил прежний хозяин. Он сказал, что шестой номер иногда помнит постояльцев, которых в нём никогда не было».',
      neutral: '«Старый ключ от старого дома. Я просто храню его на память».',
      wary: '«Не пытайтесь отнять его. Он не для вас и не для этой двери».'
    }
  };
  const answer = answers[guest.id] ?? {
    trusted: '«Я думал, вы тоже это заметили. Не уверен, что стоит говорить об этом здесь».',
    neutral: '«Вы ошиблись. Ничего необычного не произошло».',
    wary: '«Больше не задавайте мне таких вопросов».'
  };
  const response = trust >= 2 ? answer.trusted : trust < 0 ? answer.wary : answer.neutral;
  const evidence: Evidence = {
    id: 'guest-response-' + guest.id + '-' + state.day,
    title: 'Ответ ' + guest.name,
    detail: response,
    location: 'Ресепшен · разговор после осмотра'
  };
  const time = state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute);
  const next = {
    ...state,
    flags: [...state.flags, askedFlag],
    evidence: [evidence, ...state.evidence.filter(item => item.id !== evidence.id)],
    journal: [{ time, text: guest.name + ' ответил на вопрос о странной детали: ' + response, kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return { state: next, response };
}

export function pressGuestContradiction(state: GameState): { state: GameState; response: string; error?: string } {
  const guest = state.guest;
  if (!guest) return { state, response: '', error: 'У стойки сейчас никого нет.' };
  const dayFlag = 'guest-questioned-' + guest.id + '-' + state.day;
  const resultFlag = 'guest-confronted-' + guest.id + '-' + state.day;
  if (!state.inspected || !state.flags.includes(dayFlag)) return { state, response: '', error: 'Сначала осмотри гостя и спроси о замеченной детали.' };
  if (state.flags.includes(resultFlag)) return { state, response: '', error: 'Ты уже потребовал объяснений.' };
  const memory = state.guestMemory[guest.id];
  const trust = memory?.trust ?? 0;
  const time = state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute);
  const disclosures: Record<string, { title: string; detail: string; response: string }> = {
    evelyn: { title: 'Следы Эвелин', detail: 'Эвелин призналась, что не входила через дверь. Она оказалась в холле раньше, чем ты включил свет на стойке. На мокром подоле нет ни одной капли, которая могла бы упасть на ковёр.', response: '«Я не приехала сюда. Я просто однажды оказалась внутри. Не заставляйте меня вспоминать, как это случилось».' },
    bell: { title: 'Латунная табличка', detail: 'Белл утверждает, что прежний владелец однажды стёр своё отражение с таблички. После этого в книге регистрации начали появляться записи о людях, которых никто не видел.', response: '«Вы уже нашли его комнату. Не делайте вид, что не знаете, о чём я».' },
    miller: { title: 'Последний вызов диспетчера', detail: 'Миллер признался: в 02:17 он услышал по рации собственный голос, который просил не останавливаться у мотеля. После этого диспетчер исчез из эфира.', response: '«Я не ехал сюда в ту ночь. Я проснулся уже на этой дороге. Часы с тех пор не идут».' },
    june: { title: 'Чемодан у обочины', detail: 'Джун нашла чемодан возле трассы. Она утверждает, что внутри был не человек, а голос, который повторял её имя голосом её матери.', response: '«Я не знаю, что внутри. Но оно знает, как меня звали в детстве».' },
    frank: { title: 'Дверь под белой краской', detail: 'Фрэнк признался, что закрашивал дверь в старом крыле мотеля. Царапины шли изнутри, хотя помещение за дверью давно заложено кирпичом.', response: '«Я слышал, как кто-то просил выпустить его. А потом услышал собственный голос с той стороны».' },
    nora: { title: 'Ключ без номера', detail: 'Нора получила ключ от прежнего владельца. Он не подходит ни к одной двери, пока в мотеле не остаётся свободным шестой номер.', response: '«Он сказал, что шестой номер не пустует. Даже когда в книге никого нет».' }
  };
  const disclosure = disclosures[guest.id] ?? { title: 'Признание постояльца', detail: 'Гость признал, что скрыл от тебя часть своей истории.', response: '«Я не хотел, чтобы вы узнали это так рано».' };
  const flags = [...state.flags, resultFlag];
  if (trust < 1) {
    const response = '«Вы уже решили, что я лгу. Тогда мне больше нечего вам сказать».';
    return {
      state: {
        ...state,
        flags,
        guestMemory: memory ? { ...state.guestMemory, [guest.id]: { ...memory, trust: Math.max(-3, memory.trust - 1) } } : state.guestMemory,
        journal: [{ time, text: guest.name + ' замкнулся после настойчивых вопросов. Доверие снизилось.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
      },
      response
    };
  }
  const evidence: Evidence = { id: 'guest-confession-' + guest.id + '-' + state.day, title: disclosure.title, detail: disclosure.detail, location: 'Ресепшен · признание постояльца' };
  return {
    state: {
      ...state,
      flags,
      evidence: [evidence, ...state.evidence.filter(item => item.id !== evidence.id)],
      journal: [{ time, text: guest.name + ' рассказал правду: ' + disclosure.detail, kind: 'warning' as const }, ...state.journal].slice(0, 40)
    },
    response: disclosure.response
  };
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

function residentIssueForGuest(guest: Guest, day: number): RoomServiceIssue {
  const common = { id: 'resident-' + guest.id + '-' + day, roomId: guest.room, guestId: guest.id, status: 'pending' as const };
  if (guest.id === 'evelyn') return { ...common, title: 'В номере холодно', detail: 'Эвелин просит принести дополнительное одеяло. В комнате заметно тянет от окна.', targetObject: 'bed', cost: 2 };
  if (guest.id === 'miller') return { ...common, title: 'Не работает лампа', detail: 'Томас говорит, что настольная лампа у кровати не включается. Нужна новая лампочка.', targetObject: 'table', cost: 3 };
  if (guest.id === 'june') return { ...common, title: 'Скрипит дверца шкафа', detail: 'Джун просит проверить дверцу шкафа: она открывается сама, даже когда окно закрыто.', targetObject: 'bed', cost: 2 };
  if (guest.id === 'frank') return { ...common, title: 'Телефон не отключается', detail: 'Фрэнк говорит, что телефон в номере продолжает щёлкать, даже если вынуть провод из розетки.', targetObject: 'phone', cost: 3 };
  if (guest.id === 'nora') return { ...common, title: 'Свет в ванной', detail: 'Нора просит заменить лампу в ванной. Она уверяет, что свет включается сам по себе.', targetObject: 'bath', cost: 2 };
  return { ...common, title: 'Свет в ванной', detail: 'Белл сообщает, что свет в ванной мигает. Он просит не заходить внутрь, пока неисправность не устранена.', targetObject: 'bath', cost: 4 };
}

export function getRoomServiceIssue(state: GameState, roomId: string): RoomServiceIssue | null {
  return state.serviceIssues.find(issue => issue.roomId === roomId && issue.status === 'pending') ?? null;
}

export function resolveRoomServiceIssue(state: GameState, roomId: string): { state: GameState; error?: string } {
  const issue = getRoomServiceIssue(state, roomId);
  if (!issue) return { state, error: 'В этом номере нет нерешённых просьб.' };
  if (state.money < issue.cost) return { state, error: 'Не хватает денег на обслуживание. Нужно $' + issue.cost + '.' };
  const memory = state.guestMemory[issue.guestId];
  const entry: Entry = {
    time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute),
    text: 'Обслуживание номера ' + roomId + ': ' + issue.title.toLowerCase() + '. ' + (issue.cost ? 'Расходы: $' + issue.cost + '.' : 'Проблема устранена без расходов.'),
    kind: 'good'
  };
  return {
    state: {
      ...state,
      money: state.money - issue.cost,
      serviceIssues: state.serviceIssues.map(item => item.id === issue.id ? { ...item, status: 'resolved' } : item),
      guestMemory: memory ? { ...state.guestMemory, [issue.guestId]: { ...memory, trust: Math.min(3, memory.trust + 1) } } : state.guestMemory,
      journal: [entry, ...state.journal].slice(0, 40)
    }
  };
}


export function getResidentForRoom(state: GameState, roomId: string): Guest | null {
  if (state.rooms[roomId] !== 'occupied') return null;
  const guestId = state.roomResidents[roomId];
  return guestId ? guests.find(guest => guest.id === guestId) ?? null : null;
}

export function getResidentDialogue(state: GameState, roomId: string): string {
  const guest = getResidentForRoom(state, roomId);
  if (!guest) return '';
  const key = 'resident-talked-' + state.day + '-' + roomId;
  if (state.flags.includes(key)) return 'Мы уже говорили сегодня. Спасибо, что заглянули.';
  const issue = getRoomServiceIssue(state, roomId);
  const trust = state.guestMemory[guest.id]?.trust ?? 0;
  const movementFlag = 'resident-movement-room-' + roomId;
  const movementEvidence = state.evidence.some(item => item.id === movementFlag);
  if (state.flags.includes(movementFlag) && movementEvidence) {
    if (trust >= 2) return 'Вы нашли следы. Я тоже слышал шаги, но они шли не от кровати. Они были под ней. Пожалуйста, не оставляйте меня здесь одного.';
    if (trust < 0) return 'Это ничего не доказывает. Не надо делать вид, будто вы знаете, что здесь происходит. Просто закройте дверь.';
    return 'Это не мои следы. Я не вставал с кровати. Я слышал, как кто-то ходил по комнате, но дверь всё время была заперта.';
  }
  if (state.flags.includes(movementFlag)) return 'Ночью кто-то ходил по комнате. Я слышал шаги совсем рядом, но когда включил свет, никого не было.';
  if (trust <= -2) return 'Не нужно было приходить. После прошлого раза я не уверен, что могу вам доверять.';
  if (trust < 0) return 'Вы уже однажды подвели меня. Надеюсь, сегодня всё будет иначе.';
  if (trust >= 2) return 'Я знал, что вы заглянете. Здесь легче оставаться, когда кто-то помнит, что ты не просто номер в книге.';
  if (guest.id === 'evelyn') return issue
    ? 'Я почти не спала. У окна будто кто-то стоял всю ночь. Вы ведь проверите, что там никого нет?'
    : 'Спасибо, что пришли. Иногда мне кажется, что в коридоре кто-то останавливается у моей двери.';
  if (guest.id === 'miller') return issue
    ? 'Лампа так и не загорелась. Странно, но когда я выключаю свет, из розетки слышно тихое дыхание.'
    : 'Дорога сегодня была пустой. Слишком пустой для трассы в пятницу.';
  return issue
    ? 'Не стоило приходить. Я просил не заходить, пока свет не починят.'
    : 'Вы проверяете, всё ли в порядке? Это разумно. Особенно в таком месте.';
}

export function resolveResidentConversation(state: GameState, roomId: string, decision: 'ask' | 'leave'): { state: GameState; error?: string } {
  const guest = getResidentForRoom(state, roomId);
  if (!guest) return { state, error: 'В этом номере сейчас никого нет.' };
  const key = 'resident-talked-' + state.day + '-' + roomId;
  if (state.flags.includes(key)) return { state, error: 'Сегодня вы уже навещали этого постояльца.' };
  const memory = state.guestMemory[guest.id];
  const movementFlag = 'resident-movement-room-' + roomId;
  const hasMovementEvidence = state.evidence.some(item => item.id === movementFlag);
  const discussedFlag = 'resident-movement-discussed-' + state.day + '-' + roomId;
  const isConfrontation = decision === 'ask' && state.flags.includes(movementFlag) && hasMovementEvidence;
  const trust = memory?.trust ?? 0;
  const reactionFlag = trust >= 2 ? 'resident-movement-admitted-' + roomId : 'resident-movement-denied-' + roomId;
  const entry: Entry = {
    time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute),
    text: isConfrontation
      ? 'Ты показал ' + guest.name + ' следы из номера ' + roomId + '. ' + (trust >= 2 ? 'Постоялец признался, что слышал шаги под кроватью.' : 'Постоялец отверг объяснение и попросил больше не вмешиваться.')
      : decision === 'ask'
        ? 'Ты навестил ' + guest.name + ' в номере ' + roomId + ' и поинтересовался, всё ли в порядке.'
        : 'Ты заглянул к ' + guest.name + ' в номер ' + roomId + ', но решил не беспокоить его.',
    kind: isConfrontation && trust < 0 ? 'warning' : decision === 'ask' ? 'good' : 'normal'
  };
  const flags = [...state.flags, key];
  if (isConfrontation && !flags.includes(discussedFlag)) flags.push(discussedFlag);
  if (isConfrontation && !flags.includes(reactionFlag)) flags.push(reactionFlag);
  const guestReactionFlag = trust >= 2 ? 'resident-movement-admitted-guest-' + guest.id : 'resident-movement-denied-guest-' + guest.id;
  if (isConfrontation && !flags.includes(guestReactionFlag)) flags.push(guestReactionFlag);
  return {
    state: {
      ...state,
      flags,
      guestMemory: memory && decision === 'ask'
        ? { ...state.guestMemory, [guest.id]: { ...memory, trust: Math.min(3, memory.trust + 1) } }
        : state.guestMemory,
      journal: [entry, ...state.journal].slice(0, 40)
    }
  };
}

export function resolveGuest(state: GameState, decision: 'accept' | 'refuse'): { state: GameState; error?: string } {
  const guest = state.guest;
  if (!guest) return { state, error: 'Сейчас никто не стоит у стойки.' };
  if (decision === 'accept' && !state.docs) return { state, error: 'Сначала проверь документы гостя.' };
  if (decision === 'accept' && !Object.values(state.rooms).some(status => status === 'free')) return { state, error: 'Свободных подготовленных номеров нет. Сначала освободи или убери один из номеров.' };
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
    guest: guestForShift(state.day, nextIndex, decision === 'accept' ? { ...state.rooms, [guest.room]: 'occupied' } : state.rooms),
    inspected: false,
    docs: false,
    rooms: decision === 'accept' ? { ...state.rooms, [guest.room]: 'occupied' } : state.rooms,
    roomResidents: decision === 'accept' ? { ...state.roomResidents, [guest.room]: guest.id } : state.roomResidents,
    serviceIssues: decision === 'accept' && !isRegularGuest(guest) ? [...state.serviceIssues, residentIssueForGuest(guest, state.day)].slice(-60) : state.serviceIssues,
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
  if (guest.id === 'june') return {
    id: 'keep-luggage-closed',
    title: 'Не открывайте чемодан',
    detail: '«Если из чемодана что-нибудь заскребётся, не открывайте его. Просто оставьте всё как есть. Пообещайте».',
    cost: 0,
    fulfilledText: 'Ты пообещал Джун не открывать её чемодан, что бы ни услышал.',
    declinedText: 'Ты отказался давать обещание насчёт чемодана Джун.'
  };
  if (guest.id === 'frank') return {
    id: 'wake-early',
    title: 'Разбудить до рассвета',
    detail: '«Разбудите меня до четырёх. Мне нужно проверить машину, пока не начался дождь».',
    cost: 0,
    fulfilledText: 'Ты пообещал разбудить Фрэнка до четырёх утра.',
    declinedText: 'Ты отказался брать на себя обязанность будить Фрэнка.'
  };
  if (guest.id === 'nora') return {
    id: 'room-six',
    title: 'Не менять номер',
    detail: '«Если ночью кто-то попросит переселить меня из шестого номера, не соглашайтесь. Даже если это буду я».',
    cost: 0,
    fulfilledText: 'Ты пообещал Норе оставить её в шестом номере при любых обстоятельствах.',
    declinedText: 'Ты отказался обещать, что Нора останется в шестом номере.'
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
  if (decision === 'fulfill' && state.money < request.cost) return { state, error: 'Не хватает денег. Для выполнения просьбы нужно $' + request.cost + '.' };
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
  if (isRegularGuest(guest)) return guest.line;
  const memory = state.guestMemory[guest.id];
  if (!memory) return guest.line;
  const daysAway = Math.max(0, state.day - memory.lastDay);
  if (guest.id === 'june' && state.flags.includes('june-promise-broken')) return 'Я ведь просила не открывать его. Теперь он знает, как вы выглядите. Я не уверена, что он останется в чемодане.';
  if (guest.id === 'frank' && state.flags.includes('frank-promise-broken')) return 'Вы не разбудили меня. Машина снова стояла у въезда. Только на этот раз ключ был у меня в кармане.';
  if (guest.id === 'nora' && state.flags.includes('nora-promise-broken')) return 'Вы открыли дверь тому голосу. Я слышала, как он вошёл. Не говорите, что никого не было.';
  if (guest.id === 'nora' && state.flags.includes('nora-door-left')) return 'Спасибо, что не открыли. Я слышала, как кто-то пытался повернуть ручку снаружи. Он ушёл только под утро.';
  if (guest.id === 'frank' && state.flags.includes('frank-woken')) return 'Вы всё-таки разбудили меня. Я проверил машину. Под капотом было тепло, а двигатель снят уже много лет.';
  if (guest.id === 'june' && state.flags.includes('june-suitcase-kept')) return 'Вы не открыли чемодан. Хорошо. Ночью он снова стучал, но теперь я знаю, что он вас не тронет.';
  if (guest.id === 'bell' && state.flags.includes('guest-bell-exposed')) return 'Я не говорил, что это удостоверение. Вы сами решили, что я хотел вас обмануть.';
  if (state.flags.includes('resident-movement-admitted-guest-' + guest.id)) return 'Я вернулся, потому что вы поверили мне в прошлый раз. Только, пожалуйста, не спрашивайте, что было под кроватью.';
  if (state.flags.includes('resident-movement-denied-guest-' + guest.id)) return 'Я уже объяснял вам: в номере ничего не было. Неужели вы до сих пор думаете, что я что-то скрываю?';
  if (memory.lastOutcome === 'refused') {
    if (memory.trust <= -2) return daysAway >= 2 ? 'Прошло ' + daysAway + ' дня, а вы всё ещё не рады меня видеть. Я всё равно вернулся.' : 'Вы уже дали понять, что мне здесь не рады. Я всё равно вернулся.';
    return daysAway >= 2 ? 'Давно не виделись. Надеюсь, на этот раз вы хотя бы выслушаете меня.' : 'В прошлый раз вы отказали мне. Сегодня всё будет иначе?';
  }
  if (memory.trust >= 2) return daysAway >= 2 ? 'Я специально вернулся сюда. Вы оказались единственным человеком, которому я могу доверять.' : 'Я помню, что вы мне помогли. Здесь хотя бы можно немного выдохнуть.';
  if (memory.documentsChecked) return 'Вы снова будете сверять мои документы? В прошлый раз вы проверяли каждую строчку.';
  if (memory.wasInspected) return 'Вы снова будете меня разглядывать? В прошлый раз вы долго изучали меня.';
  return 'Спасибо, что тогда не задавали лишних вопросов. Мне снова нужен номер.';
}

export const ROOM_CLEANING_COST = 6;
export const DAILY_BASE_COST = 18;
export const OCCUPIED_ROOM_COST = 4;

export const MAINTENANCE_REPAIR_COST: Record<MaintenanceSystem, number> = { heating: 24, plumbing: 20, electrical: 18 };
export const MAINTENANCE_REPAIR_GAIN = 45;

export function getMaintenanceSurcharge(maintenance: MaintenanceState): number {
  return (maintenance.heating < 50 ? 8 : 0) + (maintenance.plumbing < 50 ? 7 : 0) + (maintenance.electrical < 50 ? 6 : 0);
}

export function repairMaintenance(state: GameState, system: MaintenanceSystem): { state: GameState; error?: string } {
  if (!['heating', 'plumbing', 'electrical'].includes(system)) return { state, error: 'Неизвестная система мотеля.' };
  const condition = state.maintenance[system];
  if (condition >= 100) return { state, error: 'Эта система уже в хорошем состоянии.' };
  const cost = MAINTENANCE_REPAIR_COST[system];
  if (state.money < cost) return { state, error: 'Не хватает денег. Ремонт обойдётся в 

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const maintenance: MaintenanceState = {
    heating: Math.max(0, state.maintenance.heating - 8),
    plumbing: Math.max(0, state.maintenance.plumbing - 6),
    electrical: Math.max(0, state.maintenance.electrical - 5)
  };
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(maintenance);
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — 
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    maintenance,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.' };
  const nextCondition = Math.min(100, condition + MAINTENANCE_REPAIR_GAIN);
  const next = { ...state, money: state.money - cost, maintenance: { ...state.maintenance, [system]: nextCondition } };
  const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
  return { state: appendJournal(next, 'Проведён ремонт: ' + labels[system] + '. Состояние системы — ' + nextCondition + '%. Расходы: 

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.', 'good') };
}

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(state.maintenance);
}

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + dailyCost + ' (база $18, занятые номера 
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    maintenance,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.' };
  const nextCondition = Math.min(100, condition + MAINTENANCE_REPAIR_GAIN);
  const next = { ...state, money: state.money - cost, maintenance: { ...state.maintenance, [system]: nextCondition } };
  const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
  return { state: appendJournal(next, 'Проведён ремонт: ' + labels[system] + '. Состояние системы — ' + nextCondition + '%. Расходы: 

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.', 'good') };
}

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(state.maintenance);
}

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + occupied * OCCUPIED_ROOM_COST + ', износ систем 
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    maintenance,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.' };
  const nextCondition = Math.min(100, condition + MAINTENANCE_REPAIR_GAIN);
  const next = { ...state, money: state.money - cost, maintenance: { ...state.maintenance, [system]: nextCondition } };
  const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
  return { state: appendJournal(next, 'Проведён ремонт: ' + labels[system] + '. Состояние системы — ' + nextCondition + '%. Расходы: 

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.', 'good') };
}

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(state.maintenance);
}

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + getMaintenanceSurcharge(maintenance) + ').',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    maintenance,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.' };
  const nextCondition = Math.min(100, condition + MAINTENANCE_REPAIR_GAIN);
  const next = { ...state, money: state.money - cost, maintenance: { ...state.maintenance, [system]: nextCondition } };
  const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
  return { state: appendJournal(next, 'Проведён ремонт: ' + labels[system] + '. Состояние системы — ' + nextCondition + '%. Расходы: 

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
 + cost + '.', 'good') };
}

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(state.maintenance);
}

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...state,
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...state, money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) return { ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null };
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1) };
  }
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (базовые расходы $18 плюс $4 за каждый занятый номер).',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));
  return {
    ...state,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    night: false,
    shiftMinute: 18 * 60 + 40,
    guestIndex: 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: guestForShift(day, 0, rooms),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    journal: [balanceEntry, ...missedEntries, ...state.journal].slice(0, 40)
  };
}

export type NightEvent = {
  id: string;
  title: string;
  description: string;
  time: string;
  kind: Entry['kind'];
};

const confessionEchoOrder = ['evelyn', 'bell', 'miller', 'june', 'frank', 'nora'] as const;

function pendingConfessionEcho(state: GameState): typeof confessionEchoOrder[number] | null {
  return confessionEchoOrder.find(id =>
    state.flags.some(flag => flag.startsWith('guest-confession-' + id + '-')) &&
    !state.flags.includes('confession-echo-' + id)
  ) ?? null;
}

export function getConfessionEchoEvent(state: GameState): NightEvent | null {
  if (state.activeEvent !== 'confession-echo') return null;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return null;
  const echoes: Record<typeof confessionEchoOrder[number], { title: string; description: string }> = {
    evelyn: { title: 'Кто-то вошёл раньше тебя', description: 'В холле тихо щёлкает входной замок. На записи камеры дверь не открывается, но силуэт Эвелин уже стоит за стойкой — спиной к объективу.' },
    bell: { title: 'Отражение на табличке', description: 'Латунная табличка за стойкой отражает комнату, которой здесь нет. В отражении прежний владелец стирает с металла чьё-то лицо.' },
    miller: { title: 'Вызов в 02:17', description: 'Из старого радиоприёмника звучит твой голос. Он спокойно сообщает диспетчеру, что мотель уже закрыт. Ты ещё не произносил этих слов.' },
    june: { title: 'Голос из пустого номера', description: 'Из пустого коридора доносится тихая колыбельная. Последняя строчка произносится голосом, которым Джун назвала свою мать.' },
    frank: { title: 'Царапины под краской', description: 'За стеной старого крыла трижды скребут по дереву. На белой краске у служебной двери проступают свежие борозды — изнутри наружу.' },
    nora: { title: 'Ключ на шестом крючке', description: 'На доске ключей появляется старый ключ без номера. Он висит на крючке комнаты 06, хотя ты помнишь, что оставил его в запертом ящике.' }
  };
  const echo = echoes[guestId];
  return { id: 'confession-echo', title: echo.title, description: echo.description, time: '23:50', kind: 'warning' };
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') }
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
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => storyGuests.some(guest => guest.id === guestId))?.[0] : undefined;
  const movementGuest = movementRoom ? getResidentForRoom(state, movementRoom) : null;
  const movementTrust = movementGuest ? state.guestMemory[movementGuest.id]?.trust ?? 0 : 0;
  const corridorGuest = corridorRoom ? getResidentForRoom(state, corridorRoom) : null;
  const corridorTrust = corridorGuest ? state.guestMemory[corridorGuest.id]?.trust ?? 0 : 0;
  const event = due.event.id === 'resident-corridor' && corridorRoom
    ? { ...due.event, title: 'Силуэт в коридоре · номер ' + corridorRoom, description: corridorTrust >= 2
      ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
      : corridorTrust < 0
        ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
        : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    }
    : due.event.id === 'resident-movement' && movementRoom
    ? { ...due.event, title: 'Шаги за дверью · номер ' + movementRoom, description: movementTrust >= 2
      ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
      : movementTrust < 0
        ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
        : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.' }
    : due.event.id === 'parking-figure' && state.flags.includes('followed-warning')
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
              : due.event.id === 'confession-echo'
                ? getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? due.event
                : due.event;
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : 'nora';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : decision === 'leave' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : 'Голос у номера ' + (memory?.lastRoom ?? '06');
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : decision === 'leave'
        ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.'
        : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : 'Гостевой коридор'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : decision === 'leave' ? 'nora-door-left' : 'nora-door-checked';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: memory.trust + trustDelta } : memory;
  return {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveConfessionEcho(state: GameState, decision: 'investigate' | 'stay'): GameState {
  if (state.activeEvent !== 'confession-echo' || (decision !== 'investigate' && decision !== 'stay')) return state;
  const guestId = pendingConfessionEcho(state);
  if (!guestId) return state;
  const event = getConfessionEchoEvent(state);
  if (!event) return state;
  const flag = 'confession-echo-' + guestId;
  const evidence: Evidence = {
    id: flag,
    title: 'Отголосок признания · ' + guests.find(guest => guest.id === guestId)!.name,
    detail: decision === 'investigate'
      ? event.description + ' Ты проверил источник и нашёл подтверждение: это не было воспоминанием или помехой. Событие произошло в мотеле, хотя никто не входил и не выходил.'
      : 'Ты остался за стойкой и не стал искать источник звука. Когда всё стихло, на записи камер не оказалось ни одного движения.',
    location: 'Мотель · ночное наблюдение'
  };
  const flags = [...state.flags, flag, decision === 'investigate' ? 'confession-echo-investigated-' + guestId : 'confession-echo-avoided-' + guestId];
  const next: GameState = {
    ...state,
    flags,
    evidence: decision === 'investigate' ? [evidence, ...state.evidence.filter(item => item.id !== evidence.id)] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: decision === 'investigate' ? evidence.detail : 'Ты не стал искать источник отголоска признания ' + guests.find(guest => guest.id === guestId)!.name + '.', kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
  return resolveNightEvent(next);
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
