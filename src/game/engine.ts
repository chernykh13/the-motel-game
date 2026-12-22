export type RoomState = 'free' | 'occupied' | 'dirty';
export type MaintenanceSystem = 'heating' | 'plumbing' | 'electrical';
export type MaintenanceState = Record<MaintenanceSystem, number>;
export type Guest = { id: string; name: string; room: string; detail: string; document: string; suspicious: boolean; price: number; line: string };
export type GuestRequest = { id: string; title: string; detail: string; cost: number; fulfilledText: string; declinedText: string };
export type Entry = { time: string; text: string; kind: 'normal' | 'warning' | 'good' };
export type FinanceEntry = { id: string; day: number; time: string; category: 'income' | 'operations' | 'housekeeping' | 'laundry' | 'maintenance' | 'service'; description: string; amount: number };
export type Evidence = { id: string; title: string; detail: string; location: string };
export type InventoryItem = { id: string; title: string; detail: string; source: string; usedAt: string | null };
export type GuestMemory = { visits: number; lastOutcome: 'accepted' | 'refused'; lastDay: number; trust: number; wasInspected: boolean; documentsChecked: boolean; lastRoom?: string; lastServiceOutcome?: 'resolved' | 'missed'; };
export type RoomServiceIssue = { id: string; roomId: string; guestId: string; title: string; detail: string; targetObject: 'bed' | 'phone' | 'table' | 'bath'; cost: number; status: 'pending' | 'resolved' | 'missed' };
export type GameState = {
  day: number;
  night: boolean;
  shiftMinute: number;
  nextGuestMinute: number | null;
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
  finance: FinanceEntry[];
  flags: string[];
  evidence: Evidence[];
  inventory: InventoryItem[];
  guestMemory: Record<string, GuestMemory>;
  serviceIssues: RoomServiceIssue[];
  roomResidents: Record<string, string>;
  dirtyLaundry: number;
  cleanLaundry: number;
  maintenance: MaintenanceState;
  gameOver: { day: number; cause: string } | null;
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
  { id: 'regular-susan', name: 'Susan Parker', room: '08', detail: 'Женщина с короткими светлыми волосами и небольшой сумкой. Она вежливо улыбается и достаёт кошелёк.', document: 'Водительское удостоверение · Кентукки · действительно', suspicious: false, price: 21, line: 'Здравствуйте. Нужна обычная комната на ночь.' },
  { id: 'regular-linda', name: 'Linda Shaw', room: '05', detail: 'Женщина в выцветшей джинсовой куртке. На пассажирском сиденье её машины лежат коробки с посудой, аккуратно завёрнутой в полотенца. Она переезжает к сестре и устала вести машину.', document: 'Водительское удостоверение · Западная Вирджиния · действительно', suspicious: false, price: 23, line: 'Добрый вечер. Я везу вещи к сестре и совсем выбилась из сил. Есть что-нибудь тихое?' },
  { id: 'regular-peter', name: 'Peter Cole', room: '07', detail: 'Мужчина лет тридцати в простой зелёной куртке. Он держит бумажный стаканчик кофе и карту трасс, испещрённую карандашными отметками. Никакой спешки или тревоги в нём нет.', document: 'Водительское удостоверение · Нью-Йорк · действительно', suspicious: false, price: 22, line: 'Я объезжаю ремонт на трассе. Если есть свободный номер, останусь до утра.' },
  { id: 'silas', name: 'Silas Reed', room: '06', detail: 'Худой мужчина в сером пальто. Он поставил у стойки небольшой чемодан, но продолжает держать в руке билет на автобус с сегодняшней датой. На вопрос о машине спокойно отвечает, что приехал пешком — хотя ближайшая остановка в нескольких милях.', document: 'Водительское удостоверение · Мэн · действительно', suspicious: true, price: 31, line: 'Мне сказали, что здесь можно переночевать. Не помню, кто именно сказал. Наверное, это неважно.' }
];

export const STORAGE_KEY = 'the-motel-save-v04';
const LEGACY_STORAGE_KEY = 'the-motel-save-v03';

export function isRegularGuest(guest: Guest | null | undefined): boolean {
  return !!guest?.id.startsWith('regular-');
}

const storyGuests = guests.filter(guest => !isRegularGuest(guest));
const regularGuests = guests.filter(isRegularGuest);

export function guestArrivalMinute(day: number, index: number, currentMinute = 18 * 60 + 40): number | null {
  const schedule = [18 * 60 + 40, 19 * 60 + 25, 20 * 60 + 15, 20 * 60 + 55, 21 * 60 + 30, 21 * 60 + 55];
  if (!Number.isInteger(index) || index < 1 || index >= schedule.length) return null;
  const dayOffset = [0, 5, -5][(Math.max(1, Math.floor(day)) - 1) % 3];
  const planned = Math.min(21 * 60 + 59, schedule[index] + dayOffset);
  return Math.min(21 * 60 + 59, Math.max(planned, currentMinute + 5));
}

export function guestForShift(day: number, index: number, rooms?: Record<string, RoomState>, guestMemory: Record<string, GuestMemory> = {}): Guest | null {
  if (index < 0 || index >= 6) return null;
  const shiftDay = Math.max(1, day);
  const guest = index < 3
    ? storyGuests[(shiftDay - 1 + index) % storyGuests.length]
    : regularGuests[(shiftDay - 1 + index - 3) % regularGuests.length];
  if (!rooms) return guest;
  const rememberedRoom = guestMemory[guest.id]?.lastOutcome === 'accepted' ? guestMemory[guest.id]?.lastRoom : undefined;
  const preferred = rememberedRoom && rooms[rememberedRoom] === 'free'
    ? rememberedRoom
    : rooms[guest.room] === 'free'
      ? guest.room
      : Object.entries(rooms).find(([, status]) => status === 'free')?.[0];
  return preferred ? { ...guest, room: preferred } : null;
}

export function createInitialState(): GameState {
  return {
    day: 1, night: false, shiftMinute: 18 * 60 + 40, nextGuestMinute: null, money: 126,
    rooms: { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' },
    guestIndex: 0, guest: guestForShift(1, 0, { '01':'free','02':'free','03':'dirty','04':'free','05':'free','06':'free','07':'free','08':'free' }), inspected: false, docs: false, eventSeen: false,
    nightMinute: 22 * 60, activeEvent: null, resolvedEvents: [],
    journal: [{ time:'18:40', text:'Вы открыли мотель и приняли ключи от стойки. В книге остались записи прежнего владельца.', kind:'normal' }],
    finance: [],
    flags: [], evidence: [], inventory: [], guestMemory: {}, serviceIssues: [], roomResidents: {}, dirtyLaundry: 0, cleanLaundry: 2, maintenance: { heating: 100, plumbing: 100, electrical: 100 }, gameOver: null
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
      finance: Array.isArray(parsed.finance) ? parsed.finance.filter((item): item is FinanceEntry => !!item && typeof item.id === 'string' && Number.isFinite(item.day) && typeof item.time === 'string' && typeof item.category === 'string' && typeof item.description === 'string' && Number.isFinite(item.amount) && item.amount !== 0).slice(0, 120) : [],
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
          ...(typeof memory.lastRoom === 'string' ? { lastRoom: memory.lastRoom } : {}),
          ...(memory.lastServiceOutcome === 'resolved' || memory.lastServiceOutcome === 'missed' ? { lastServiceOutcome: memory.lastServiceOutcome } : {})
        } satisfies GuestMemory]];
      })) : {},
      serviceIssues: Array.isArray(parsed.serviceIssues) ? parsed.serviceIssues.filter((item): item is RoomServiceIssue => !!item && typeof item.id === 'string' && typeof item.roomId === 'string' && typeof item.guestId === 'string' && typeof item.title === 'string' && typeof item.detail === 'string' && ['bed','phone','table','bath'].includes(item.targetObject) && Number.isFinite(item.cost) && item.cost >= 0 && ['pending','resolved','missed'].includes(item.status)) : guests.filter(guest => !isRegularGuest(guest) && !!parsed.rooms && typeof parsed.rooms === 'object' && (parsed.rooms as Record<string, unknown>)[guest.room] === 'occupied').map(guest => ({ ...residentIssueForGuest(guest, Number.isFinite(parsed.day) ? Number(parsed.day) : 1), status: 'resolved' as const })),
      shiftMinute: Number.isFinite(parsed.shiftMinute) ? Math.min(21 * 60 + 59, Math.max(18 * 60 + 40, Number(parsed.shiftMinute))) : 18 * 60 + 40,
      nextGuestMinute: Number.isFinite(parsed.nextGuestMinute) ? Math.min(21 * 60 + 59, Math.max(18 * 60 + 40, Number(parsed.nextGuestMinute))) : null,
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
      },
      gameOver: parsed.gameOver && typeof parsed.gameOver === 'object' && Number.isFinite(parsed.gameOver.day) && typeof parsed.gameOver.cause === 'string'
        ? { day: Math.max(1, Math.floor(Number(parsed.gameOver.day))), cause: parsed.gameOver.cause.slice(0, 240) }
        : null
    };
    for (const [roomId, roomState] of Object.entries(merged.rooms)) {
      if (roomState !== 'occupied' || merged.roomResidents[roomId]) continue;
      const latestIssue = [...merged.serviceIssues].reverse().find(issue => issue.roomId === roomId);
      if (latestIssue && guests.some(guest => guest.id === latestIssue.guestId)) merged.roomResidents[roomId] = latestIssue.guestId;
    }
    if (!Number.isFinite(merged.day) || merged.day < 1) merged.day = 1;
    if (!Number.isFinite(merged.guestIndex) || merged.guestIndex < 0) merged.guestIndex = 0;
    if (merged.money < 0 && !merged.gameOver) {
      merged.gameOver = {
        day: merged.day,
        cause: 'После ночного расчёта касса ушла в минус. Мотель не смог оплатить обязательные расходы и подготовить номера к следующей смене. Его пришлось закрыть.'
      };
    }
    const scheduleRecoveryArrival = () => {
      const recoveryArrivalMinute = Math.min(21 * 60 + 59, Math.max(20 * 60 + 15, merged.shiftMinute + 5));
      merged.guest = null;
      merged.nextGuestMinute = recoveryArrivalMinute;
      merged.inspected = false;
      merged.docs = false;
      merged.journal = [{
        time: formatNightTime(merged.shiftMinute),
        text: 'Сохранение восстановлено: свободных подготовленных номеров пока нет. Первую машину задержали до ' + formatNightTime(recoveryArrivalMinute) + '. Подготовь хотя бы одну комнату, иначе гости проедут мимо.',
        kind: 'warning' as const
      }, ...merged.journal].slice(0, 40);
    };
    if (!merged.night && !merged.guest && merged.nextGuestMinute === null && merged.guestIndex < 6) {
      const guest = guestForShift(merged.day, merged.guestIndex, merged.rooms, merged.guestMemory);
      if (guest) merged.guest = guest;
      else scheduleRecoveryArrival();
      merged.inspected = false;
      merged.docs = false;
    }
    if (!merged.night && merged.guest && merged.rooms[merged.guest.room] !== 'free') {
      const reassigned = guestForShift(merged.day, merged.guestIndex, merged.rooms, merged.guestMemory);
      if (reassigned) merged.guest = reassigned;
      else scheduleRecoveryArrival();
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function inspectCamera(state: GameState, cameraId: string): GameState {
  const valid: string[] = ['parking', 'hall', 'laundry', 'stairs'];
  if (!valid.includes(cameraId)) return state;
  const legacyFlag = 'camera-viewed-' + cameraId;
  const dailyFlag = 'camera-viewed-' + state.day + '-' + cameraId;
  if (state.flags.includes(dailyFlag) && state.flags.includes(legacyFlag)) return state;
  const flags = [...state.flags];
  if (!flags.includes(legacyFlag)) flags.push(legacyFlag);
  if (!flags.includes(dailyFlag)) flags.push(dailyFlag);
  return { ...state, flags };
}

export type NightPatrolLocation = 'reception' | 'corridor' | 'parking' | 'laundry' | 'owner-room';

export function recordNightPatrol(state: GameState, location: NightPatrolLocation): GameState {
  if (!state.night || !['reception', 'corridor', 'parking', 'laundry', 'owner-room'].includes(location)) return state;
  const flag = 'night-patrol-' + state.day + '-' + location;
  if (state.flags.includes(flag)) return state;
  const labels: Record<NightPatrolLocation, string> = {
    reception: 'ресепшен',
    corridor: 'гостевой коридор',
    parking: 'парковка',
    laundry: 'прачечная',
    'owner-room': 'комната прежнего владельца'
  };
  return {
    ...state,
    flags: [...state.flags, flag],
    journal: [{ time: formatNightTime(state.nightMinute), text: 'Ночной обход: проверено помещение — ' + labels[location] + '.', kind: 'normal' as const }, ...state.journal].slice(0, 40)
  };
}

export function recordCameraFigure(state: GameState): GameState {
  if (!state.night || !state.flags.includes('parking-figure') || !state.flags.includes('camera-viewed-' + state.day + '-parking') || state.flags.includes('camera-recorded-figure')) return state;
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
  if (!state.night || !state.flags.includes(presenceFlag) || !state.flags.includes('camera-viewed-' + state.day + '-hall') || state.flags.includes('camera-recorded-resident-corridor')) return state;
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
  if (!state.night || !state.flags.includes(flag) || !state.flags.includes('camera-viewed-' + state.day + '-hall') || state.flags.includes('camera-recorded-resident-movement')) return state;
  const guest = getResidentForRoom(state, roomId);
  const cameraDetails: Record<string, string> = {
    'regular-margaret': 'На записи дверь номера остаётся закрытой. Полоска света под ней пульсирует, будто кто-то ходит с фонарём, но тень от человека всё время остаётся на месте. На последнем кадре бумажный пакет за дверью оказывается мокрым с внутренней стороны.',
    'regular-daniel': 'На записи под дверью виден провод наушников. Он медленно втягивается в комнату, хотя дверь не открывается. В течение нескольких кадров провод движется в такт музыке, которую микрофон камеры не записал.',
    'regular-robert': 'На записи тень от двери делает три тяжёлых шага к окну и три обратно. В конце записи тень остаётся стоять, а свет под дверью продолжает двигаться, словно смена внутри ещё не закончилась.',
    'regular-susan': 'На записи отражение в стекле пожарного шкафа поворачивает голову раньше, чем фигура за дверью. На последнем кадре отражение смотрит прямо в объектив, хотя коридор перед камерой пуст.',
    'regular-linda': 'На записи дверь не открывается, но коробка с посудой за стеклом коридорной ниши медленно раскрывается. Каждый предмет внутри смещается дважды, будто кто-то повторяет движение из-под пола.'
  };
  const evidence: Evidence = {
    id: 'camera-resident-movement-' + roomId,
    title: 'Ночная запись · номер ' + roomId,
    detail: guest && cameraDetails[guest.id]
      ? cameraDetails[guest.id]
      : 'На записи коридора дверь номера ' + roomId + ' остаётся закрытой, но тень под ней движется так, будто кто-то ходит по комнате. На исходной записи звука нет.',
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
  const evidenceList = [evidence, ...state.evidence];
  const room08Clues = ['room-08-window', 'room-08-mirror', 'room-08-lamp', 'room-08-bed', 'room-08-door-writing'];
  const hasAllRoom08Clues = room08Clues.every(id => evidenceList.some(item => item.id === id));
  if (hasAllRoom08Clues && !state.flags.includes('room-08-all-clues')) {
    const synthesis: Evidence = {
      id: 'room-08-layout-match',
      title: 'Комната из фотографии',
      detail: 'Ты сравнил окно, зеркало, кровать, лампу и дверь с семейной фотографией прежнего владельца. Номер 08 повторяет композицию снимка почти до сантиметра. Но на фотографии нет кровати — только пустое место, где она стоит сейчас.',
      location: 'Номер 08 · сопоставление улик'
    };
    return appendJournal({
      ...state,
      evidence: [synthesis, ...evidenceList],
      flags: [...state.flags, 'room-08-all-clues']
    }, 'Пять деталей номера 08 совпали с композицией старой семейной фотографии. В снимке отсутствует только кровать.', 'warning');
  }
  return { ...state, evidence: evidenceList };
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
    'dry-cigarette': ['car'],
    'room-08-key': ['room-08-door']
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
  if (itemId === 'room-08-key') {
    if (!flags.includes('room-08-unlocked')) flags.push('room-08-unlocked');
    const clue: Evidence = {
      id: 'room-08-key-fit',
      title: 'Замок номера 08',
      detail: 'Латунный ключ вошёл в замок без усилия. Дверь открылась внутрь, хотя с другой стороны никто не отодвинул цепочку. За порогом пахнет тёплой пылью и свежим дождём.',
      location: 'Коридор · дверь номера 08'
    };
    return {
      ...state,
      inventory: state.inventory.map(existing => existing.id === itemId ? { ...existing, usedAt } : existing),
      flags,
      evidence: state.evidence.some(existing => existing.id === clue.id) ? state.evidence : [clue, ...state.evidence],
      journal: [{ time: formatNightTime(state.night ? state.nightMinute : state.shiftMinute), text: clue.detail, kind: 'warning' as const }, ...state.journal].slice(0, 40)
    };
  }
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

function recordFinance(state: GameState, category: FinanceEntry['category'], description: string, amount: number, day = state.day): GameState {
  if (!amount) return state;
  const entry: FinanceEntry = {
    id: 'finance-' + day + '-' + state.journal.length + '-' + state.finance.length + '-' + category,
    day,
    time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute),
    category,
    description,
    amount
  };
  return { ...state, finance: [entry, ...state.finance].slice(0, 120) };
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

export type OpeningQuestion = 'stairs' | 'journey' | 'owner';
export type RegularGuestQuestion = 'route' | 'coffee' | 'sister' | 'headphones';

export function askOpeningQuestion(state: GameState, topic: OpeningQuestion): { state: GameState; response: string; error?: string } {
  const guest = state.guest;
  if (!guest || guest.id !== 'evelyn' || state.day !== 1 || state.night) {
    return { state, response: '', error: 'Эвелин уже ушла. Сейчас этот разговор невозможен.' };
  }
  const flag = 'opening-question-evelyn-' + topic;
  if (state.flags.includes(flag)) return { state, response: '', error: 'Ты уже задавал этот вопрос.' };
  const responses: Record<OpeningQuestion, { title: string; response: string; detail: string }> = {
    stairs: {
      title: 'Эвелин смотрит на лестницу',
      response: '«Я не на лестницу смотрю. Я жду, когда кто-нибудь спустится. В прошлый раз он так и не дошёл до стойки».',
      detail: 'Эвелин сказала, что ждёт человека, который должен спуститься по лестнице, но однажды так и не дошёл до стойки. Она не уточнила, кого имеет в виду.'
    },
    journey: {
      title: 'Дорога Эвелин',
      response: '«Я не ехала сюда. Я просто вышла под дождь, а потом увидела вывеску. Иногда дорога сама выбирает, где тебе остановиться».',
      detail: 'Эвелин утверждает, что не ехала к мотелю: она вышла под дождь и увидела вывеску. На вопрос о том, откуда она пришла, больше не отвечает.'
    },
    owner: {
      title: 'Две чашки прежнего владельца',
      response: '«Я знала его не очень хорошо. Он всегда ставил на стойку две чашки, хотя работал один. Говорил: “Никогда не знаешь, кто зайдёт первым — человек или его дорога”. Я думала, это просто одна из его странных поговорок».',
      detail: 'По словам Эвелин, прежний владелец каждый вечер ставил на стойку две чашки, хотя работал один. Он объяснял это тем, что не всегда знаешь, кто войдёт первым — человек или его дорога.'
    }
  };
  const answer = responses[topic];
  const time = formatNightTime(state.shiftMinute);
  const evidence: Evidence = {
    id: 'opening-evelyn-' + topic,
    title: answer.title,
    detail: answer.detail,
    location: 'Ресепшен · первый разговор'
  };
  return {
    state: {
      ...state,
      flags: [...state.flags, flag],
      evidence: [evidence, ...state.evidence.filter(item => item.id !== evidence.id)],
      journal: [{ time, text: 'Ты спросил Эвелин: ' + ({ stairs: '«Кого вы ждёте у лестницы?»', journey: '«Откуда вы приехали?»', owner: '«Вы знали прежнего владельца?»' }[topic]) + ' ' + answer.response, kind: 'warning' as const }, ...state.journal].slice(0, 40)
    },
    response: answer.response
  };
}

export function askRegularGuestQuestion(state: GameState, topic: RegularGuestQuestion): { state: GameState; response: string; error?: string } {
  const guest = state.guest;
  const isThomas = guest?.id === 'miller' && (topic === 'route' || topic === 'coffee');
  const isMargaret = guest?.id === 'regular-margaret' && topic === 'sister';
  const isDaniel = guest?.id === 'regular-daniel' && topic === 'headphones';
  if (!guest || (!isThomas && !isMargaret && !isDaniel) || state.day !== 1 || state.night) {
    return { state, response: '', error: 'Сейчас этот разговор невозможен. Гость уже ушёл или занят своими делами.' };
  }
  const flag = isThomas ? 'first-shift-miller-' + topic : isMargaret ? 'first-shift-margaret-sister' : 'first-shift-daniel-headphones';
  if (state.flags.includes(flag)) return { state, response: '', error: 'Ты уже спрашивал об этом.' };
  const responses: Record<RegularGuestQuestion, string> = {
    route: '«Лет десять езжу по этой дороге. Раньше здесь была заправка с круглосуточной кухней. Лучший кофе на всём маршруте — и совершенно ужасные пироги».',
    coffee: '«Крепкий — самое то. Когда ведёшь всю ночь, уже не важно, какой он на вкус. Главное, чтобы был горячим».',
    sister: '«Если без пробок, часа три. Она сказала, что оставила свет на кухне, чтобы я не искала ключи. Я уже неделю собираюсь к ней переехать. Всё откладывала, а сегодня просто села в машину».',
    headphones: '«Плейлист закончился где-то за городом. Я не стал включать новый — иногда приятно немного проехать в тишине. Хотя здесь, у стойки, часы почему-то слышнее, чем в машине».'
  };
  const response = responses[topic];
  const question = topic === 'route' ? '«Давно ездите по этой трассе?»' : topic === 'coffee' ? '«Кофе всегда такой крепкий?»' : topic === 'sister' ? '«Далеко ещё ехать к вашей сестре?»' : '«Почему вы сняли наушники?»';
  const guestName = isThomas ? 'Томаса' : isMargaret ? 'Маргарет' : 'Дэниела';
  const time = formatNightTime(state.shiftMinute);
  return {
    state: {
      ...state,
      flags: [...state.flags, flag],
      journal: [{ time, text: 'Ты спросил ' + guestName + ': ' + question + ' ' + response, kind: 'normal' as const }, ...state.journal].slice(0, 40)
    },
    response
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
  if (guest.id === 'silas') {
    answers.silas = {
      trusted: '«Билет куплен на завтра. Только я не помню, чтобы сегодня садился в автобус. Может быть, я просто очень устал».',
      neutral: '«Я уже сказал: пришёл пешком. Не думаю, что расстояние имеет значение».',
      wary: '«Вы задаёте слишком много вопросов о дороге. Лучше оставим это».'
    };
  }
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

function maintenanceIssuesForGuest(guest: Guest, day: number, maintenance: MaintenanceState): RoomServiceIssue[] {
  const common = { roomId: guest.room, guestId: guest.id, status: 'pending' as const };
  const issues: RoomServiceIssue[] = [];
  if (maintenance.heating < 50) {
    issues.push({
      ...common,
      id: 'maintenance-heating-' + guest.id + '-' + day,
      title: 'В номере слишком холодно',
      detail: 'Отопление мотеля работает с перебоями. Постоялец просит принести переносной обогреватель и дополнительное одеяло. Это временная мера — основная система отопления всё ещё требует ремонта.',
      targetObject: 'bed',
      cost: 4
    });
  }
  if (maintenance.plumbing < 50) {
    issues.push({
      ...common,
      id: 'maintenance-plumbing-' + guest.id + '-' + day,
      title: 'Протечка под раковиной',
      detail: 'Из-за изношенного водопровода под раковиной собирается вода. Можно временно устранить течь, но это не заменит полноценный ремонт системы.',
      targetObject: 'bath',
      cost: 5
    });
  }
  return issues;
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
      ...recordFinance(state, 'service', 'Обслуживание номера ' + roomId + ': ' + issue.title, -issue.cost),
      money: state.money - issue.cost,
      serviceIssues: state.serviceIssues.map(item => item.id === issue.id ? { ...item, status: 'resolved' } : item),
      guestMemory: memory ? { ...state.guestMemory, [issue.guestId]: { ...memory, trust: Math.min(3, memory.trust + 1), lastServiceOutcome: 'resolved' } } : state.guestMemory,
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
  const movementEvidence = state.evidence.some(item => item.id === movementFlag || item.id === 'camera-resident-movement-' + roomId);
  if (state.flags.includes(movementFlag) && movementEvidence) {
    if (guest.id === 'regular-margaret') return trust >= 2
      ? 'Вы видели пакет? Я оставила его у двери сухим. И песню я не пела. Не этой ночью.'
      : trust < 0
        ? 'Вы опять следите за мной? Пакет мокрый, потому что протекает крыша. А песню вы сами придумали.'
        : 'Я не пела этой ночью. И пакет не выносила в коридор. Вы уверены, что запись не перепутала номера?';
    if (guest.id === 'regular-daniel') return trust >= 2
      ? 'Второй голос? Я тоже слышал его в наушниках. Он произносил слова раньше, чем я успевал их подумать.'
      : trust < 0
        ? 'Это обычный провод. Не надо придумывать историю про музыку. Просто оставьте меня в покое.'
        : 'Я снял наушники ещё до полуночи. Если камера записала провод, значит, кто-то был у моей двери.';
    if (guest.id === 'regular-robert') return trust >= 2
      ? 'Три шага туда и обратно. Я знаю этот ритм. Так ходит человек, который проверяет, не заперли ли его снаружи.'
      : trust < 0
        ? 'Я не ходил по комнате. И не надо показывать мне тени вместо доказательств.'
        : 'Я снял ботинки. На записи не может быть моих шагов — разве что кто-то надел их после меня.';
    if (guest.id === 'regular-susan') return trust >= 2
      ? 'Отражение смотрело в камеру? Тогда оно уже знает, что вы его заметили. Не смотрите в стекло, когда будете уходить.'
      : trust < 0
        ? 'Зеркало старое. Оно искажает всё. Вы пришли обвинить меня или проверить номер?'
        : 'Я не подходила к пожарному шкафу. И моё отражение не могло повернуться отдельно от меня.';
    if (guest.id === 'regular-linda') return trust >= 2
      ? 'Коробка была закрыта. Я сама заворачивала каждую тарелку. Кто-то достаёт их снизу, но я не знаю откуда.'
      : trust < 0
        ? 'Не трогайте мои вещи. Если что-то разбилось, это не значит, что я выходила из номера.'
        : 'Я не открывала коробку. Все тарелки были целы, когда я легла. Пожалуйста, не выбрасывайте осколки.';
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
  const hasMovementEvidence = state.evidence.some(item => item.id === movementFlag || item.id === 'camera-resident-movement-' + roomId);
  const discussedFlag = 'resident-movement-discussed-' + state.day + '-' + roomId;
  const isConfrontation = decision === 'ask' && state.flags.includes(movementFlag) && hasMovementEvidence;
  const trust = memory?.trust ?? 0;
  const reactionFlag = trust >= 2 ? 'resident-movement-admitted-' + roomId : 'resident-movement-denied-' + roomId;
  const entry: Entry = {
    time: state.night ? formatNightTime(state.nightMinute) : formatNightTime(state.shiftMinute),
    text: isConfrontation
      ? 'Ты показал ' + guest.name + ' запись из номера ' + roomId + '. ' + (trust >= 2
        ? guest.id === 'regular-margaret' ? 'Маргарет призналась, что песня звучала ещё до её приезда.' : guest.id === 'regular-daniel' ? 'Дэниел признался, что второй голос иногда отвечает ему в наушниках.' : guest.id === 'regular-robert' ? 'Роберт узнал ритм шагов и попросил не оставлять его одного.' : guest.id === 'regular-susan' ? 'Сьюзен прошептала, что отражение не всегда повторяет её движения.' : guest.id === 'regular-linda' ? 'Линда подтвердила, что коробка была закрыта изнутри.' : 'Постоялец признался, что слышал шаги под кроватью.'
        : 'Постоялец отверг объяснение и попросил больше не вмешиваться.')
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
  const nextGuestMinute = guestArrivalMinute(state.day, nextIndex, state.shiftMinute);
  const maintenanceIssues = decision === 'accept' ? maintenanceIssuesForGuest(guest, state.day, state.maintenance) : [];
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
    guest: null,
    nextGuestMinute,
    inspected: false,
    docs: false,
    rooms: decision === 'accept' ? { ...state.rooms, [guest.room]: 'occupied' } : state.rooms,
    roomResidents: decision === 'accept' ? { ...state.roomResidents, [guest.room]: guest.id } : state.roomResidents,
    serviceIssues: [
      ...state.serviceIssues,
      ...(decision === 'accept' && !isRegularGuest(guest) ? [residentIssueForGuest(guest, state.day)] : []),
      ...maintenanceIssues
    ].slice(-60),
    finance: decision === 'accept' ? recordFinance(state, 'income', 'Оплата номера ' + guest.room + ' · ' + guest.name, guest.price).finance : state.finance,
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
  if (guest.id === 'regular-robert') return {
    id: 'borrow-a-pen',
    title: 'Одолжить ручку',
    detail: '«Извините, у вас не найдётся ручки? Хочу записать адрес мастерской, пока не забыл. Завтра опять весь день на дороге».',
    cost: 0,
    fulfilledText: 'Ты одолжил Роберту ручку. Он записал адрес мастерской на обороте старого чека и аккуратно вернул её.',
    declinedText: 'Ты сказал Роберту, что сейчас не можешь найти свободную ручку.'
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
  const journalEntries: Entry[] = [entry];
  const firstCoffee = guest.id === 'miller' && state.day === 1 && decision === 'fulfill' && request.id === 'coffee' && !state.flags.includes('first-shift-two-cups');
  if (firstCoffee) {
    journalEntries.unshift({
      time: entry.time,
      text: 'Пока Томас пил кофе, ты убрал кофейник. На стойке остались две чашки. Одну ты поставил сам — вторую, кажется, никто не приносил.',
      kind: 'warning'
    });
  }
  return {
    state: {
      ...state,
      ... (amount > 0 ? recordFinance(state, 'service', 'Просьба гостя: ' + request.title, -amount) : {}),
      money: state.money - amount,
      flags: [...state.flags, flag, ...(firstCoffee ? ['first-shift-two-cups'] : [])],
      journal: [...journalEntries, ...state.journal].slice(0, 40)
    }
  };
}

export function guestGreeting(state: GameState, guest: Guest): string {
  const memory = state.guestMemory[guest.id];
  if (isRegularGuest(guest)) {
    if (!memory || memory.visits < 1) return guest.line;
    const daysAway = Math.max(0, state.day - memory.lastDay);
    if (memory.lastOutcome === 'refused') {
      return memory.trust <= -2
        ? 'В прошлый раз вы не пустили меня. Я нашёл другое место, но сегодня снова оказался здесь.'
        : 'В прошлый раз вы отказали мне. Надеюсь, сегодня найдётся свободный номер.';
    }
    if (memory.trust >= 2) return 'Снова у вас. В прошлый раз всё прошло спокойно. Я бы хотел тот же номер.';
    if (memory.documentsChecked) return 'Я уже останавливался здесь. Надеюсь, документы не придётся проверять так долго, как в прошлый раз.';
    return daysAway >= 2 ? 'Прошло несколько дней. Я снова на ROUTE 9 — здесь всё так же тихо?' : 'Я уже был у вас. Здесь всё так же тихо?';
  }
  if (guest.id === 'silas' && memory?.lastOutcome === 'accepted') return 'Я снова шёл по этой дороге. На этот раз я точно помнил, где свернуть. Кажется, это хороший знак.';
  if (guest.id === 'silas' && memory?.lastOutcome === 'refused') return 'Я не стану спорить. В прошлый раз вы уже сказали, что мест нет. Просто хотел убедиться, что правильно запомнил.';
  if (guest.id === 'bell' && state.flags.includes('guest-bell-exposed')) return 'Я не говорил, что это удостоверение. Вы сами решили, что я хотел вас обмануть.';
  if (guest.id === 'miller' && memory?.lastOutcome === 'accepted' && memory.lastDay === state.day - 1 && (state.flags.includes('parking-figure-' + memory.lastDay + '-record') || state.flags.includes('parking-figure-' + memory.lastDay + '-look-away'))) {
    return state.flags.includes('parking-figure-' + memory.lastDay + '-record')
      ? 'Вчера ночью у въезда что-то долго стояло под фонарём. Я видел, как в окне мониторов отражался свет. Вы ведь тоже это заметили?'
      : 'Я проснулся от шагов у входа. Потом стало тихо. Утром на парковке не было ни одного следа. Вы что-нибудь видели?';
  }
  if (!memory) return guest.line;
  const daysAway = Math.max(0, state.day - memory.lastDay);
  if (guest.id === 'june' && state.flags.includes('june-promise-broken')) return 'Я ведь просила не открывать его. Теперь он знает, как вы выглядите. Я не уверена, что он останется в чемодане.';
  if (guest.id === 'frank' && state.flags.includes('frank-promise-broken')) return 'Вы не разбудили меня. Машина снова стояла у въезда. Только на этот раз ключ был у меня в кармане.';
  if (guest.id === 'nora' && state.flags.includes('nora-promise-broken')) return 'Вы открыли дверь тому голосу. Я слышала, как он вошёл. Не говорите, что никого не было.';
  if (guest.id === 'nora' && state.flags.includes('nora-door-left')) return 'Спасибо, что не открыли. Я слышала, как кто-то пытался повернуть ручку снаружи. Он ушёл только под утро.';
  if (guest.id === 'frank' && state.flags.includes('frank-woken')) return 'Вы всё-таки разбудили меня. Я проверил машину. Под капотом было тепло, а двигатель снят уже много лет.';
  if (guest.id === 'june' && state.flags.includes('june-suitcase-kept')) return 'Вы не открыли чемодан. Хорошо. Ночью он снова стучал, но теперь я знаю, что он вас не тронет.';
  if (state.flags.includes('resident-movement-admitted-guest-' + guest.id)) return 'Я вернулся, потому что вы поверили мне в прошлый раз. Только, пожалуйста, не спрашивайте, что было под кроватью.';
  if (state.flags.includes('resident-movement-denied-guest-' + guest.id)) return 'Я уже объяснял вам: в номере ничего не было. Неужели вы до сих пор думаете, что я что-то скрываю?';
  if (memory.lastServiceOutcome === 'missed') return 'В прошлый раз я просил помочь с номером. Вы так и не пришли. Я не уверен, что в этот раз стоит на вас рассчитывать.';
  if (memory.lastServiceOutcome === 'resolved') return 'Я помню, что вы тогда не оставили меня с этой проблемой. Не каждый владелец стал бы возвращаться ночью.';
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
export const ROOM_CLEANING_MINUTES = 20;
export const MAINTENANCE_PATCH_MINUTES = 15;
export const MAINTENANCE_REPAIR_MINUTES = 45;
export const DAILY_BASE_COST = 18;
export const OCCUPIED_ROOM_COST = 4;

export const MAINTENANCE_REPAIR_COST: Record<MaintenanceSystem, number> = { heating: 24, plumbing: 20, electrical: 18 };
export const MAINTENANCE_REPAIR_GAIN = 45;
export const MAINTENANCE_PATCH_COST: Record<MaintenanceSystem, number> = { heating: 8, plumbing: 7, electrical: 6 };
export const MAINTENANCE_PATCH_GAIN = 15;

export function getMaintenanceSurcharge(maintenance: MaintenanceState): number {
  return (maintenance.heating < 50 ? 8 : 0) + (maintenance.plumbing < 50 ? 7 : 0) + (maintenance.electrical < 50 ? 6 : 0);
}

export function getMaintenanceWarnings(maintenance: MaintenanceState): MaintenanceSystem[] {
  return (['heating', 'plumbing', 'electrical'] as const).filter(system => maintenance[system] < 50);
}

function applyIncidentWear(state: GameState, system: MaintenanceSystem, amount: number, source: string): GameState {
  const before = state.maintenance[system];
  const after = Math.max(0, before - amount);
  const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
  const next = { ...state, maintenance: { ...state.maintenance, [system]: after } };
  return appendJournal(next, source + ' Повреждение затронуло ' + labels[system] + ': состояние снизилось с ' + before + '% до ' + after + '%. Если не починить систему, содержание мотеля обойдётся дороже.', 'warning');
}

export function isCameraSignalLost(state: GameState, cameraId: string): boolean {
  if (!state.night) return false;
  const minute = state.nightMinute;
  const scheduledBackDoorOutage = cameraId === 'stairs' && minute >= 24 * 60 + 40 && minute < 25 * 60;
  const electricalCondition = state.maintenance.electrical;
  const criticalElectricalFailure = electricalCondition < 25 && minute >= 25 * 60 + 10 && minute < 26 * 60 + 20;
  const electricalFailure = electricalCondition < 50 && minute >= 25 * 60 + 30 && minute < 25 * 60 + 50;
  return scheduledBackDoorOutage || criticalElectricalFailure || electricalFailure;
}

export function repairMaintenance(state: GameState, system: MaintenanceSystem, mode: 'temporary' | 'full' = 'full'): { state: GameState; error?: string } {
  if (!['heating', 'plumbing', 'electrical'].includes(system)) return { state, error: 'Неизвестная система мотеля.' };
  const condition = state.maintenance[system];
  if (condition >= 100) return { state, error: 'Эта система уже в хорошем состоянии.' };
  if (mode !== 'temporary' && mode !== 'full') return { state, error: 'Неизвестный тип ремонта.' };
  const cost = mode === 'temporary' ? MAINTENANCE_PATCH_COST[system] : MAINTENANCE_REPAIR_COST[system];
  const gain = mode === 'temporary' ? MAINTENANCE_PATCH_GAIN : MAINTENANCE_REPAIR_GAIN;
  if (state.money < cost) return { state, error: 'Не хватает денег. ' + (mode === 'temporary' ? 'Временная починка' : 'Полный ремонт') + ' обойдётся в $' + cost + '.' };
  const nextCondition = Math.min(100, condition + gain);
  const description = (mode === 'temporary' ? 'Временная починка системы: ' : 'Полный ремонт системы: ') + system;
  const next = { ...recordFinance(state, 'maintenance', description, -cost), money: state.money - cost, maintenance: { ...state.maintenance, [system]: nextCondition } };
  const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
  const repairLabel = mode === 'temporary' ? 'Временная починка' : 'Проведён полный ремонт';
  return { state: appendJournal(next, repairLabel + ': ' + labels[system] + '. Состояние системы — ' + nextCondition + '%. Расходы: $' + cost + '.', mode === 'temporary' ? 'warning' : 'good') };
}

export function getDailyOperatingCost(state: GameState): number {
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  return DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(state.maintenance);
}

export type ShiftForecast = {
  incomeToday: number;
  expensesToday: number;
  occupiedRooms: number;
  freeRooms: number;
  dirtyRooms: number;
  projectedMaintenance: MaintenanceState;
  projectedNightCost: number;
  projectedBalance: number;
  potentialGuestPrice: number | null;
  projectedBalanceIfAccepted: number | null;
  projectedSurcharge: number;
  cleanLaundry: number;
  dirtyLaundry: number;
};

export function getShiftForecast(state: GameState): ShiftForecast {
  const todayEntries = state.finance.filter(entry => entry.day === state.day);
  const incomeToday = todayEntries.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
  const expensesToday = todayEntries.reduce((sum, entry) => sum + Math.max(0, -entry.amount), 0);
  const occupiedRooms = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const freeRooms = Object.values(state.rooms).filter(status => status === 'free').length;
  const dirtyRooms = Object.values(state.rooms).filter(status => status === 'dirty').length;
  const projectedMaintenance: MaintenanceState = {
    heating: Math.max(0, state.maintenance.heating - 8),
    plumbing: Math.max(0, state.maintenance.plumbing - 6),
    electrical: Math.max(0, state.maintenance.electrical - 5)
  };
  const projectedSurcharge = getMaintenanceSurcharge(projectedMaintenance);
  const projectedNightCost = DAILY_BASE_COST + occupiedRooms * OCCUPIED_ROOM_COST + projectedSurcharge;
  const canOfferCurrentGuest = !!state.guest && freeRooms > 0 && state.rooms[state.guest.room] === 'free';
  const potentialGuestPrice = canOfferCurrentGuest ? state.guest!.price : null;
  const projectedBalanceIfAccepted = potentialGuestPrice === null
    ? null
    : state.money + potentialGuestPrice - projectedNightCost - OCCUPIED_ROOM_COST;
  return {
    incomeToday, expensesToday, occupiedRooms, freeRooms, dirtyRooms,
    projectedMaintenance, projectedNightCost, projectedBalance: state.money - projectedNightCost,
    potentialGuestPrice, projectedBalanceIfAccepted, projectedSurcharge,
    cleanLaundry: state.cleanLaundry, dirtyLaundry: state.dirtyLaundry
  };
}

export type ShiftReport = {
  day: number;
  income: number;
  expenses: number;
  net: number;
  operatingCost: number;
  openingBalance: number;
  closingBalance: number;
  roomsToClean: number;
  dirtyLaundry: number;
  cleanLaundry: number;
  maintenanceWarnings: MaintenanceSystem[];
};

export function getLastShiftReport(state: GameState): ShiftReport | null {
  if (state.day <= 1) return null;
  const day = state.day - 1;
  const entries = state.finance.filter(entry => entry.day === day);
  const income = entries.reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
  const expenses = entries.reduce((sum, entry) => sum + Math.max(0, -entry.amount), 0);
  const net = income - expenses;
  const operatingCost = entries
    .filter(entry => entry.category === 'operations')
    .reduce((sum, entry) => sum + Math.max(0, -entry.amount), 0);
  return {
    day, income, expenses, net, operatingCost,
    openingBalance: state.money - net,
    closingBalance: state.money,
    roomsToClean: Object.values(state.rooms).filter(status => status === 'dirty').length,
    dirtyLaundry: state.dirtyLaundry,
    cleanLaundry: state.cleanLaundry,
    maintenanceWarnings: getMaintenanceWarnings(state.maintenance)
  };
}

export const LAUNDRY_WASH_COST = 3;
export const LAUNDRY_WASH_MINUTES = 30;

export function inspectLaundryShelf(state: GameState): { state: GameState; error?: string } {
  if (state.day !== 1 || state.night) return { state, error: 'На полке больше нечего искать.' };
  if (state.flags.includes('first-shift-laundry-note')) return { state, error: 'Ты уже осмотрел полку.' };
  return {
    state: {
      ...state,
      flags: [...state.flags, 'first-shift-laundry-note'],
      journal: [{
        time: formatNightTime(state.shiftMinute),
        text: 'На полке под банкой порошка лежит выцветшая карточка с почерком прежнего владельца: «Одна мерная ложка. Не перегружать барабан — ремень опять придётся менять». Обычная хозяйственная заметка, оставленная на видном месте.',
        kind: 'normal' as const
      }, ...state.journal].slice(0, 40)
    }
  };
}

export function washLaundry(state: GameState): { state: GameState; error?: string } {
  if (state.dirtyLaundry < 1) return { state, error: 'Корзина пуста. Грязного белья для стирки нет.' };
  if (state.money < LAUNDRY_WASH_COST) return { state, error: 'Не хватает денег на моющее средство и электричество.' };
  const next = {
    ...recordFinance(state, 'laundry', 'Стирка одной загрузки белья', -LAUNDRY_WASH_COST),
    dirtyLaundry: state.dirtyLaundry - 1,
    cleanLaundry: state.cleanLaundry + 1,
    money: state.money - LAUNDRY_WASH_COST
  };
  return { state: appendJournal(next, 'Постирана одна загрузка белья. Расходы: $' + LAUNDRY_WASH_COST + '.', 'normal') };
}

export function cleanRoom(state: GameState, roomId: string): GameState {
  if (state.rooms[roomId] !== 'dirty' || state.money < ROOM_CLEANING_COST || state.cleanLaundry < 1) return state;
  const rooms = { ...state.rooms, [roomId]: 'free' as const };
  return { ...recordFinance(state, 'housekeeping', 'Уборка номера ' + roomId, -ROOM_CLEANING_COST), money: state.money - ROOM_CLEANING_COST, cleanLaundry: state.cleanLaundry - 1, rooms, guest: state.guest ? guestForShift(state.day, state.guestIndex, rooms, state.guestMemory) : null };
}

export function advanceShift(state: GameState): GameState {
  if (!state.night) {
    const warnings = getMaintenanceWarnings(state.maintenance);
    const labels: Record<MaintenanceSystem, string> = { heating: 'отопление', plumbing: 'водопровод', electrical: 'электрика' };
    const warningText = warnings.length
      ? 'Перед ночным дежурством стоит проверить ' + warnings.map(system => labels[system] + ' (' + state.maintenance[system] + '%)').join(', ') + '. Изношенные системы могут вызвать отдельные аварии этой ночью.'
      : null;
    return {
      ...state, night: true, eventSeen: false, nightMinute: 22 * 60, activeEvent: null,
      ...(warningText ? { journal: [{ time: '22:00', text: warningText, kind: 'warning' as const }, ...state.journal].slice(0, 40) } : {})
    };
  }
  const occupied = Object.values(state.rooms).filter(status => status === 'occupied').length;
  const maintenance: MaintenanceState = {
    heating: Math.max(0, state.maintenance.heating - 8),
    plumbing: Math.max(0, state.maintenance.plumbing - 6),
    electrical: Math.max(0, state.maintenance.electrical - 5)
  };
  const dailyCost = DAILY_BASE_COST + occupied * OCCUPIED_ROOM_COST + getMaintenanceSurcharge(maintenance);
  const insolvencyCause = state.money - dailyCost < 0
    ? 'После ночного расчёта касса ушла в минус. Мотель не смог оплатить обязательные расходы и подготовить номера к следующей смене. Его пришлось закрыть.'
    : null;
  const motelClosed = !!state.gameOver || !!insolvencyCause;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([id, status]) => [id, status === 'occupied' ? 'dirty' : status])) as Record<string, RoomState>;
  const day = state.day + 1;
  const missed = state.serviceIssues.filter(issue => issue.status === 'pending');
  const serviceIssues = state.serviceIssues.map(issue => issue.status === 'pending' ? { ...issue, status: 'missed' as const } : issue);
  const guestMemory = { ...state.guestMemory };
  for (const issue of missed) {
    const memory = guestMemory[issue.guestId];
    if (memory) guestMemory[issue.guestId] = { ...memory, trust: Math.max(-3, memory.trust - 1), lastServiceOutcome: 'missed' };
  }
  const firstGuest = guestForShift(day, 0, rooms, guestMemory);
  const noPreparedRoomAtOpening = !firstGuest;
  const openingRoomWarning: Entry | null = noPreparedRoomAtOpening
    ? {
        time: '18:40',
        text: 'К началу вечерней смены не осталось ни одного подготовленного номера. Первую машину задержали до 20:15. Подготовь хотя бы одну комнату, иначе гости проедут мимо.',
        kind: 'warning'
      }
    : null;
  const settledState = recordFinance(state, 'operations', 'Содержание мотеля за ночь', -dailyCost, state.day);
  const balanceEntry: Entry = {
    time: '06:00',
    text: 'Утренний расчёт: коммунальные услуги и содержание мотеля — $' + dailyCost + ' (база $18, занятые номера $' + occupied * OCCUPIED_ROOM_COST + ', износ систем $' + getMaintenanceSurcharge(maintenance) + ').',
    kind: 'warning'
  };
  const missedEntries: Entry[] = missed.map(issue => ({
    time: '06:00',
    text: 'Жалоба из номера ' + issue.roomId + ' осталась без ответа: «' + issue.title + '». Доверие постояльца снизилось.',
    kind: 'warning'
  }));

  const chapterOneComplete = state.day === 1 && !state.flags.includes('chapter-1-complete');
  const parkingRecorded = state.flags.includes('parking-figure-' + state.day + '-record');
  const parkingIgnored = state.flags.includes('parking-figure-' + state.day + '-look-away');
  const parkingAftermath = parkingRecorded
    ? state.flags.includes('answered-phone')
      ? 'На последнем кадре отражение женщины стоит по эту сторону входной двери. В стекле нет отражения камеры.'
      : state.flags.includes('ignored-phone')
        ? 'На последнем кадре ладонь, оставившая след на стекле, видна изнутри. Снаружи парковка пуста.'
        : 'На записи нет фигуры. Но в последнем кадре все часы в кадре показывают 01:08.'
    : parkingIgnored
      ? state.flags.includes('answered-phone')
        ? 'Ты не сохранил запись. На рассвете замок входной двери оказывается повёрнут изнутри.'
        : state.flags.includes('ignored-phone')
          ? 'Ты не сохранил запись. Под стеклом лежит мокрая карточка с цифрами «08».'
          : 'Ты отвёл взгляд. Парковка пуста, но фонарь продолжает освещать мокрый след, ведущий к двери.'
      : null;
  const chapterOneText = parkingAftermath
    ? 'К рассвету телефон умолк. ' + parkingAftermath
    : state.flags.includes('answered-phone')
      ? 'К рассвету линия наконец стихла. Ты не помнишь, чтобы открывал книгу регистрации, но напротив пустой строки появилась запись: «08». Почерк похож на твой.'
      : state.flags.includes('followed-warning')
        ? 'К рассвету телефон умолк. Ты последовал предупреждению и не ответил. На стекле входной двери остался отпечаток ладони снаружи, хотя дверь была заперта изнутри.'
        : 'К рассвету телефон умолк. Ты не ответил. На доске ключей пустой крючок под номером 08 медленно покачивался, хотя окна были закрыты.';
  const chapterOneEntry: Entry | null = chapterOneComplete
    ? { time: '06:00', text: chapterOneText, kind: 'warning' }
    : null;
  return {
    ...settledState,
    rooms,
    roomResidents: {},
    dirtyLaundry: state.dirtyLaundry + occupied,
    day,
    money: state.money - dailyCost,
    maintenance,
    night: false,
    shiftMinute: 18 * 60 + 40,
    nextGuestMinute: motelClosed ? null : noPreparedRoomAtOpening ? 20 * 60 + 15 : null,
    guestIndex: motelClosed ? 6 : 0,
    nightMinute: 22 * 60,
    activeEvent: null,
    resolvedEvents: [],
    guest: motelClosed ? null : firstGuest,
    gameOver: state.gameOver ?? (insolvencyCause ? { day, cause: insolvencyCause } : null),
    inspected: false,
    docs: false,
    eventSeen: false,
    serviceIssues,
    guestMemory,
    flags: [
      ...state.flags.filter(flag => !flag.startsWith('resident-movement-room-') && !flag.startsWith('resident-corridor-room-')),
      ...(chapterOneComplete ? ['chapter-1-complete'] : [])
    ],
    journal: [balanceEntry, ...missedEntries, ...(chapterOneEntry ? [chapterOneEntry] : []), ...(openingRoomWarning ? [openingRoomWarning] : []), ...state.journal].slice(0, 40)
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

function getHostileGuestInMotel(state: GameState): { id: string; name: string; roomId: string; trust: number } | null {
  return Object.entries(state.roomResidents)
    .flatMap(([roomId, guestId]) => {
      const guest = guests.find(item => item.id === guestId);
      const trust = state.guestMemory[guestId]?.trust ?? 0;
      return guest && trust <= -3 ? [{ id: guestId, name: guest.name, roomId, trust }] : [];
    })
    .sort((left, right) => left.trust - right.trust)[0] ?? null;
}

const nightSchedule: Array<{ minute: number; event: NightEvent; requires?: (state: GameState) => boolean }> = [
  { minute: 23 * 60 + 17, event: { id: 'phone-whisper', title: 'Голос на линии', description: 'Телефон начинает звонить. Женский голос шепчет: «Не открывайте дверь, когда увидите меня на парковке».', time: '23:17', kind: 'warning' } },
  { minute: 25 * 60 + 25, event: { id: 'corridor-intruder', title: 'Оно вошло внутрь', description: 'Камера гостевого коридора переключается сама. В дальнем конце стоит высокая фигура. Её голова почти касается потолка, а руки свисают ниже колен. На следующем кадре она уже ближе. Один из номеров занят, но фигура смотрит прямо на дверь.', time: '01:25', kind: 'warning' }, requires: state => state.day >= 2 && !state.flags.includes('corridor-intruder-resolved-' + state.day) },
  { minute: 26 * 60 + 40, event: { id: 'guest-mimic', title: 'Постоялец не в своём номере', description: 'Из номера доносится голос Питера. Он просит не открывать дверь и говорит, что кто-то стоит у стойки. Но ты только что видел Питера в комнате на камере.', time: '02:40', kind: 'warning' }, requires: state => state.day >= 3 && Object.values(state.roomResidents).includes('regular-peter') && !state.flags.includes('guest-mimic-resolved-' + state.day) },
  { minute: 23 * 60 + 50, event: { id: 'confession-echo', title: 'Отголосок признания', description: 'После разговора с постояльцем мотель будто повторяет его слова. Что-то изменилось за стенами.', time: '23:50', kind: 'warning' }, requires: state => pendingConfessionEcho(state) !== null },

  { minute: 28 * 60 + 10, event: { id: 'empty-room-visitor', title: 'Кто-то в пустом номере', description: 'На камере номера 04 видно высокую фигуру. Номер пуст, дверь закрыта, но фигура стоит лицом к стене и медленно поворачивает голову к объективу.', time: '04:10', kind: 'warning' }, requires: state => state.day >= 2 && state.rooms['04'] !== 'occupied' && !state.flags.includes('empty-room-visitor-resolved-' + state.day) },
  { minute: 28 * 60 + 25, event: { id: 'guest-retaliation', title: 'Постоялец у служебной двери', description: 'Из-за служебной двери доносится знакомый голос. Кто-то из постояльцев больше не хочет разговаривать.', time: '04:25', kind: 'warning' }, requires: state => state.day >= 2 && !!getHostileGuestInMotel(state) && !state.flags.includes('guest-retaliation-resolved-' + state.day) },
  { minute: 24 * 60 + 20, event: { id: 'resident-movement', title: 'Движение в номере', description: 'Из занятого номера доносится тихий звук.', time: '00:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => guests.some(guest => guest.id === id)) },
  { minute: 24 * 60 + 35, event: { id: 'bell-reflection', title: 'Отражение мистера Белла', description: 'Латунная табличка за стойкой отражает холл. В отражении мистер Белл стоит за твоим плечом, хотя его номер занят и коридор пуст. Его отражение медленно поднимает руку.', time: '00:35', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('bell') },
  { minute: 24 * 60 + 50, event: { id: 'electrical-failure', title: 'Свет за стойкой', description: 'Лампы дважды гаснут. Из щитка за стеной доносится сухой треск, а мониторы камер покрываются рябью.', time: '00:50', kind: 'warning' }, requires: state => state.maintenance.electrical < 50 },
  { minute: 26 * 60 + 5, event: { id: 'plumbing-leak', title: 'Вода под дверью', description: 'Из прачечной доносится непрерывный шум воды. Тонкая тёмная полоска уже ползёт по полу в коридор.', time: '02:05', kind: 'warning' }, requires: state => state.maintenance.plumbing < 50 },
  { minute: 27 * 60, event: { id: 'heating-failure', title: 'Холодный номер', description: 'Отопление щёлкает и замолкает. Из занятого номера доносится осторожный стук — постоялец просит одеяло.', time: '03:00', kind: 'warning' }, requires: state => state.maintenance.heating < 50 && Object.keys(state.roomResidents).length > 0 },
  { minute: 25 * 60 + 55, event: { id: 'room-08-aftercall', title: 'Последствия звонка', description: 'После вчерашнего звонка в мотеле что-то изменилось.', time: '01:55', kind: 'warning' }, requires: state => state.day > 1 && (state.flags.includes('room-08-call-answered') || state.flags.includes('room-08-call-ignored')) && !state.flags.includes('room-08-aftercall-resolved') },
  { minute: 25 * 60 + 10, event: { id: 'resident-corridor', title: 'Кто-то вышел в коридор', description: 'В коридоре слышны шаги. Кто-то стоит у дальней стены.', time: '01:10', kind: 'warning' }, requires: state => state.resolvedEvents.includes('resident-movement') && Object.values(state.roomResidents).some(id => guests.some(guest => guest.id === id)) },
  { minute: 25 * 60 + 40, event: { id: 'parking-figure', title: 'Фигура на парковке', description: 'На камере стоит человек лицом к объективу. Когда ты смотришь в окно, парковка пуста.', time: '01:40', kind: 'warning' }, requires: state => !state.flags.includes('refused-stranger') || state.day > 1 },
  { minute: 26 * 60 + 20, event: { id: 'june-suitcase', title: 'Шорох в чемодане', description: 'Из номера Джун доносится сухой скребущий звук. Затем кто-то трижды стучит изнутри чемодана.', time: '02:20', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('june') },
  { minute: 26 * 60 + 40, event: { id: 'room-08-camera', title: 'Дверь в закрытом крыле', description: 'На камере коридора дверь номера 08 приоткрыта. В старой книге номер закрыт, а ключа от него нет. Под дверью видна полоска света. На следующем кадре дверь уже закрыта.', time: '02:40', kind: 'warning' }, requires: state => state.flags.includes('owner-letter-sealed') && state.flags.includes('room-08-door-anomaly') && !state.flags.includes('room-08-camera-resolved') },
  { minute: 26 * 60 + 50, event: { id: 'nora-knock', title: 'Просьба из шестого номера', description: 'Из коридора доносится голос Норы. Она просит переселить её немедленно. Но голос звучит не из того номера, где она заселена.', time: '02:50', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('nora') },
  { minute: 27 * 60 + 10, event: { id: 'room-knock', title: 'Стук из номера', description: 'Из занятого номера доносится три коротких удара. В журнале заселения никто не отмечал ночных посетителей.', time: '03:10', kind: 'warning' }, requires: state => Object.values(state.roomResidents).some(id => storyGuests.some(guest => guest.id === id)) },
  { minute: 27 * 60 + 20, event: { id: 'room-08-knock', title: 'Стук из закрытого крыла', description: 'Из закрытого крыла доносятся три удара. Камера показывает запертую дверь номера 08, но звук идёт изнутри.', time: '03:20', kind: 'warning' }, requires: state => (state.flags.includes('room-08-camera-recorded') || state.flags.includes('room-08-camera-ignored')) && !state.flags.includes('room-08-night-chain-complete') },
  { minute: 27 * 60 + 30, event: { id: 'silas-ticket', title: 'Билет на обратный рейс', description: 'На парковочной камере Сайлас стоит у дороги с чемоданом. В книге регистрации его номер всё ещё занят. На билете указана дата завтрашнего дня и пункт отправления «МОТЕЛЬ».', time: '03:30', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('silas') },
  { minute: 27 * 60 + 40, event: { id: 'frank-engine', title: 'Двигатель на парковке', description: 'На парковке сам собой запускается двигатель. Фрэнк просил разбудить его до четырёх, но его номер по-прежнему занят.', time: '03:40', kind: 'warning' }, requires: state => Object.values(state.roomResidents).includes('frank') },
  { minute: 27 * 60 + 50, event: { id: 'room-08-call', title: 'Голос по линии 08', description: 'Телефон на стойке звонит, хотя ты находишься в закрытом крыле. На дисплее высвечивается ROOM 08. Из динамика доносится твоё имя, произнесённое голосом прежнего владельца. В письме было сказано не отвечать.', time: '03:50', kind: 'warning' }, requires: state => state.flags.includes('room-08-all-clues') && state.flags.includes('room-08-unlocked') && !state.flags.includes('room-08-call-resolved') },
];

const residentNightProfiles: Record<string, {
  movementTitle: string; movementDescription: string;
  corridorTitle: string; corridorDescription: string;
}> = {
  'regular-margaret': {
    movementTitle: 'Тихая песня ·',
    movementDescription: 'Из номера доносится тихая мелодия. Маргарет напевает ту же песню, о которой рассказывала у стойки, но слова звучат задом наперёд. Под дверью медленно появляется полоска тёплого света, хотя лампа в номере выключена.',
    corridorTitle: 'Пакет у двери ·',
    corridorDescription: 'В коридоре стоит Маргарет. В руках у неё бумажный пакет с едой, но из него капает вода. Она просит отнести пакет в номер, а её собственная дверь за спиной медленно открывается.'
  },
  'regular-daniel': {
    movementTitle: 'Звук в наушниках ·',
    movementDescription: 'Из номера доносится музыка через наушники — слишком громко для закрытой двери. Между песнями слышен второй голос, повторяющий последние слова самого Дэниела с небольшой задержкой.',
    corridorTitle: 'Чужой плейлист ·',
    corridorDescription: 'Дэниел стоит у автомата с напитками. Наушники надеты, но провод тянется не к телефону, а исчезает под кожей за ухом. Из его кармана продолжает играть музыка, хотя экран телефона погас.'
  },
  'regular-robert': {
    movementTitle: 'Шаги рабочей смены ·',
    movementDescription: 'В номере слышны тяжёлые рабочие ботинки: три шага к окну, три обратно. Роберт должен был снять обувь после смены, но ритм не меняется даже тогда, когда за дверью кто-то тихо зовёт его по имени.',
    corridorTitle: 'Дорожная форма ·',
    corridorDescription: 'В коридоре стоит Роберт в форме дорожной службы. На его груди нашивка пришита зеркально, а ботинки оставляют следы белой краски. Он молча указывает на стену, за которой нет дороги.'
  },
  'regular-susan': {
    movementTitle: 'Зеркальный стук ·',
    movementDescription: 'Из номера доносится негромкий стук, будто кто-то постукивает ногтем по зеркалу. После каждого удара звук повторяется изнутри стены. Затем женский голос спрашивает: «Кто из нас уже лёг спать?»',
    corridorTitle: 'Улыбка Сьюзен ·',
    corridorDescription: 'Сьюзен стоит у зеркала в конце коридора. Она улыбается тебе, но отражение остаётся неподвижным. Когда ты моргаешь, отражение поднимает руку и прижимает палец к губам.'
  },
  'regular-linda': {
    movementTitle: 'Звон посуды ·',
    movementDescription: 'Из номера доносится осторожный звон тарелок. Линда просила не трогать коробки с посудой, но теперь кто-то медленно раскладывает её вещи по полу. Каждый предмет звенит дважды: второй звук приходит из-под кровати.',
    corridorTitle: 'Разбитая коробка ·',
    corridorDescription: 'Линда стоит посреди коридора рядом с раскрытой коробкой. Внутри лежат аккуратно завёрнутые полотенцами осколки, а сама Линда держит целую тарелку с чужим именем на обратной стороне.'
  }
};

function getGuestNightStage(state: GameState, guestId: string): number {
  const prefix = 'guest-night-exposure-' + guestId + '-';
  const previousNights = new Set(state.flags
    .filter(flag => flag.startsWith(prefix))
    .map(flag => Number(flag.slice(prefix.length)))
    .filter(day => Number.isInteger(day) && day < state.day));
  return Math.min(3, previousNights.size);
}

const residentNightEscalations: Record<string, [string, string]> = {
  'regular-margaret': [
    'На этот раз голос из номера заканчивает песню раньше, чем она начинается. Маргарет стоит у двери с закрытым ртом, но мелодия продолжается из её сумки.',
    'Когда она поворачивается, её улыбка остаётся неподвижной, а глаза медленно следуют за тобой. Под кожей шеи проступают тонкие складки, похожие на строчки нот.'
  ],
  'regular-daniel': [
    'Второй голос теперь звучит без наушников. Губы Дэниела шевелятся с задержкой, словно кто-то повторяет его слова изнутри.',
    'Он снимает наушники, но музыка становится громче. На секунду кажется, что под кожей за ушами двигаются крошечные динамики.'
  ],
  'regular-robert': [
    'Шаги продолжаются, даже когда Роберт стоит неподвижно. На записи его тень делает ещё один шаг после того, как сам он уже остановился.',
    'Его ботинки стоят носками в разные стороны, но фигура движется прямо. Суставы ног сгибаются не в ту сторону, когда он исчезает за углом.'
  ],
  'regular-susan': [
    'Отражение больше не ждёт движения Сьюзен. Оно поворачивается к тебе, пока сама женщина продолжает смотреть в пол.',
    'В зеркале Сьюзен стоит ближе к стеклу, чем в коридоре. Её отражение медленно прижимает ладонь к поверхности с другой стороны.'
  ],
  'regular-linda': [
    'Звон посуды повторяется из пустого номера. Линда говорит, что коробки уже в машине, но на записи они всё ещё стоят у её двери.',
    'Полотенца в коробке шевелятся, будто под ними кто-то дышит. Линда смотрит на них и шепчет: «Там осталось ещё одно».'
  ]
};

function buildNightEvent(state: GameState, baseEvent: NightEvent, movementRoom?: string, corridorRoom?: string): NightEvent {
  if (baseEvent.id === 'guest-retaliation') {
    const hostileGuest = getHostileGuestInMotel(state);
    if (!hostileGuest) return baseEvent;
    return {
      ...baseEvent,
      title: hostileGuest.name + ' у служебной двери',
      description: 'На мониторе служебного коридора стоит ' + hostileGuest.name + '. По книге он должен спать в номере ' + hostileGuest.roomId + ', но камера показывает, что дверь его комнаты закрыта. Он не стучит — просто медленно поворачивает лицо к объективу. Из динамика доносится тихий голос: «Ты ведь помнишь, что сделал». Ручка служебной двери начинает опускаться. До рассвета осталось меньше двух часов.'
    };
  }
  if (baseEvent.id === 'guest-mimic') {
    const roomId = Object.entries(state.roomResidents).find(([, guestId]) => guestId === 'regular-peter')?.[0] ?? '07';
    const previousDay = state.day - 1;
    const checkedYesterday = state.flags.includes('guest-mimic-register-checked-' + previousDay);
    const comparedCamerasYesterday = state.flags.includes('guest-mimic-cameras-checked-' + previousDay);
    const peterTrust = state.guestMemory['regular-peter']?.trust ?? 0;
    if (state.day >= 5) {
      return { ...baseEvent, title: 'Два Питера', description: 'На мониторе холла Питер стоит за стойкой и смотрит прямо в объектив. Камера коридора показывает его у двери номера ' + roomId + '. Оба изображения синхронно поднимают голову. Из динамика звучит один и тот же голос: «Ты ведь уже выбрал, кому верить». В книге регистрации обе подписи теперь выглядят одинаково.' };
    }
    const intruderInvestigatedYesterday = state.flags.includes('corridor-intruder-investigated-' + previousDay);
    const intruderLockedYesterday = state.flags.includes('corridor-intruder-locked-' + previousDay);
    if (intruderInvestigatedYesterday || intruderLockedYesterday) {
      const intruderTrace = intruderInvestigatedYesterday
        ? 'За спиной Питера на записи коридора стоит высокая фигура. Она повторяет его движения с задержкой в один кадр. Когда Питер поворачивает голову, фигура остаётся неподвижной.'
        : 'Дверь гостевого крыла на записи открывается внутрь, хотя замок на панели показывает, что она заперта. Питер стоит по другую сторону стекла и смотрит на пустой коридор.';
      return { ...baseEvent, title: 'Оно пришло за ним', description: 'Камера холла показывает Питера у стойки. На соседнем канале происходит нечто, чего вчера там не было. ' + intruderTrace + ' Из динамика доносится шёпот: «Теперь он знает, где ты его видел».' };
    }
    if (comparedCamerasYesterday) {
      return { ...baseEvent, title: 'Он видел сохранённую запись', description: 'Монитор сам переключается на архив вчерашней ночи. На сохранённом кадре Питер у стойки медленно поворачивает голову к объективу. В соседнем окне запись коридора остаётся неподвижной — но теперь на стекле монитора виден отпечаток ладони с той стороны. Из номера ' + roomId + ' доносится шёпот: «Зачем ты оставил нас обоих?»' };
    }
    if (checkedYesterday) {
      return { ...baseEvent, title: 'Он заметил проверку', description: 'Из номера ' + roomId + ' доносится голос Питера: «Ты вчера долго смотрел на мою подпись». На мониторе холла он стоит за стойкой, хотя камера коридора показывает закрытую дверь его номера. Когда изображение обновляется, Питер за стойкой уже повернулся спиной — но его отражение продолжает смотреть прямо на тебя.' };
    }
    if (peterTrust >= 2) {
      return { ...baseEvent, title: 'Настоящий голос', description: 'Из номера ' + roomId + ' тихо произносится твоё имя. Голос Питера звучит испуганно: «Я внутри. Не верь тому, кто сейчас выйдет к стойке». На камере холла человек в зелёной куртке улыбается, не размыкая губ. Он медленно поднимает руку и указывает прямо на комнату наблюдения.' };
    }
    if (peterTrust < 0) {
      return { ...baseEvent, title: 'Он помнит отказ', description: 'Из номера ' + roomId + ' доносится голос: «Ты не пустил меня тогда. Зачем теперь проверяешь, кто из нас настоящий?» На двух камерах Питер стоит в разных местах. Тот, что у стойки, смотрит в объектив; второй — прямо на дверь комнаты наблюдения.' };
    }
    return { ...baseEvent, title: 'Голос из номера ' + roomId, description: 'Из номера ' + roomId + ' доносится голос Питера: «Не открывай. Я всё ещё у стойки». На камере коридора дверь номера закрыта. В отражении стекла на секунду видно человека, стоящего за твоим плечом. В журнале регистрации напротив имени Питера появилась вторая подпись — сегодняшним числом, но почерк не твой.' };
  }
  if (baseEvent.id === 'corridor-intruder') {
    const lockedBefore = state.flags.filter(flag => /^corridor-intruder-locked-\d+$/.test(flag)).length;
    const approachedBefore = state.flags.filter(flag => /^corridor-intruder-investigated-\d+$/.test(flag)).length;
    const lastLocked = state.flags.includes('corridor-intruder-locked-' + (state.day - 1));
    const lastApproached = state.flags.includes('corridor-intruder-investigated-' + (state.day - 1));
    if (state.day >= 5) {
      const learned = lastLocked
        ? 'На дверной ручке видны свежие царапины снаружи. Оно больше не ждёт, пока ты запираешься.'
        : lastApproached
          ? 'На полу лежит новая цепочка следов, ведущая не к двери, а к камере наблюдения.'
          : 'На стекле монитора изнутри медленно проступает отпечаток ладони.';
      return { ...baseEvent, title: 'Оно больше не прячется', description: 'На записи фигура стоит вплотную к объективу, так близко, что камера не может захватить её голову целиком. ' + learned + ' За твоей спиной скрипит дверь гостевого крыла.' };
    }
    if (state.day >= 3) {
      const learned = lastLocked
        ? 'После прошлой ночи замок гостевого крыла самопроизвольно провернули снаружи. Теперь фигура стоит у двери, а не в конце коридора.'
        : lastApproached
          ? 'Ты узнаёшь борозды после прошлой проверки. Сегодня они появились на противоположной стороне двери — будто существо обошло тебя.'
          : 'Фигура стоит у того же номера, что и прошлой ночью.';
      return { ...baseEvent, title: lockedBefore >= 2 ? 'Оно проверяет твои замки' : approachedBefore >= 2 ? 'Оно ждёт твоего выхода' : 'Оно запомнило дорогу', description: 'Камера коридора включается сама. ' + learned + ' На каждом третьем кадре фигура оказывается ближе. В этот раз она не смотрит на дверь — она следит за камерой.' };
    }
    return baseEvent;
  }
  if (baseEvent.id === 'empty-room-visitor') {
    const checkedYesterday = state.flags.includes('empty-room-visitor-checked-' + (state.day - 1));
    const ignoredYesterday = state.flags.includes('empty-room-visitor-ignored-' + (state.day - 1));
    if (checkedYesterday) return { ...baseEvent, title: 'Оно помнит объектив', description: 'На камере номера 04 снова стоит высокая фигура. Вчера ты сохранил запись, но сегодня она уже не смотрит в стену: лицо прижато к объективу с обратной стороны. На двери номера снаружи нет ни одной царапины.' };
    if (ignoredYesterday) return { ...baseEvent, title: 'Свет в пустом номере', description: 'Ты вчера не стал проверять номер 04. Сегодня под дверью видна полоска света, хотя электрическая линия этой комнаты отключена. На камере фигура стоит неподвижно, но её тень движется.' };
    return baseEvent;
  }
  if (baseEvent.id === 'electrical-failure') {
    return { ...baseEvent, description: 'Лампы дважды гаснут. Из щитка за стеной доносится сухой треск, а мониторы камер покрываются рябью. Электрика мотеля изношена до ' + state.maintenance.electrical + '%.' };
  }
  if (baseEvent.id === 'plumbing-leak') {
    return { ...baseEvent, description: 'Из прачечной доносится непрерывный шум воды. Тонкая тёмная полоска уже ползёт по полу в коридор. Состояние водопровода — ' + state.maintenance.plumbing + '%.' };
  }
  if (baseEvent.id === 'heating-failure') {
    const roomId = Object.keys(state.roomResidents)[0];
    const guest = roomId ? getResidentForRoom(state, roomId) : null;
    const memory = guest ? state.guestMemory[guest.id] : undefined;
    const greeting = memory?.lastServiceOutcome === 'missed'
      ? 'Гость, которому ты раньше не помог, стучит особенно настойчиво.'
      : memory?.lastServiceOutcome === 'resolved'
        ? 'Постоялец, которому ты помог в прошлый раз, тихо просит не оставлять его на холоде.'
        : 'Из номера доносится осторожный стук — постоялец просит одеяло.';
    return { ...baseEvent, title: 'Холодный номер · ' + (roomId ?? '—'), description: 'Отопление щёлкает и замолкает. ' + greeting + ' Температура в мотеле падает вместе с состоянием системы: ' + state.maintenance.heating + '%.' };
  }
  if (baseEvent.id === 'resident-corridor' && corridorRoom) {
    const guest = getResidentForRoom(state, corridorRoom);
    const trust = guest ? state.guestMemory[guest.id]?.trust ?? 0 : 0;
    const profile = guest ? residentNightProfiles[guest.id] : undefined;
    if (profile) {
      const stage = getGuestNightStage(state, guest!.id);
      const escalation = residentNightEscalations[guest!.id];
      const altered = stage > 0 && escalation ? ' ' + escalation[Math.min(1, stage - 1)] : '';
      return {
        ...baseEvent,
        title: (stage >= 2 ? 'Он уже не скрывается · ' : '') + profile.corridorTitle + ' номер ' + corridorRoom,
        description: (trust >= 2
          ? profile.corridorDescription + ' Увидев тебя, постоялец шепчет: «Не подходи к тому, кто сейчас выйдет из моего номера».'
          : trust < 0
            ? profile.corridorDescription + ' Фигура замечает тебя и резко отступает за угол. На полу остаются следы, ведущие к запертой двери.'
            : profile.corridorDescription) + altered
      };
    }
    return {
      ...baseEvent,
      title: 'Силуэт в коридоре · номер ' + corridorRoom,
      description: trust >= 2
        ? 'Ты замечаешь постояльца в конце коридора. Он стоит неподвижно, будто ждал, когда ты выйдешь из комнаты наблюдения.'
        : trust < 0
          ? 'В конце коридора кто-то резко отступает за угол. На полу остаются мокрые следы, ведущие к номеру ' + corridorRoom + '.'
          : 'В конце коридора стоит человек в одежде постояльца. Его дверь закрыта, а ключ всё ещё висит на доске за стойкой.'
    };
  }
  if (baseEvent.id === 'resident-movement' && movementRoom) {
    const guest = getResidentForRoom(state, movementRoom);
    const trust = guest ? state.guestMemory[guest.id]?.trust ?? 0 : 0;
    const profile = guest ? residentNightProfiles[guest.id] : undefined;
    if (profile) {
      const stage = getGuestNightStage(state, guest!.id);
      const escalation = residentNightEscalations[guest!.id];
      const altered = stage > 0 && escalation ? ' ' + escalation[Math.min(1, stage - 1)] : '';
      return {
        ...baseEvent,
        title: (stage >= 2 ? 'Что-то изменилось · ' : '') + profile.movementTitle + ' номер ' + movementRoom,
        description: (trust >= 2
          ? profile.movementDescription + ' Затем изнутри тихо произносят твоё имя, хотя ты никому его не называл.'
          : trust < 0
            ? profile.movementDescription + ' Когда ты подходишь к двери, звук обрывается, а замок медленно поворачивается изнутри.'
            : profile.movementDescription) + altered
      };
    }
    return {
      ...baseEvent,
      title: 'Шаги за дверью · номер ' + movementRoom,
      description: trust >= 2
        ? 'Из номера ' + movementRoom + ' доносится тихий стук. Затем голос постояльца произносит твоё имя — хотя ты никому не говорил, как тебя зовут.'
        : trust < 0
          ? 'Из номера ' + movementRoom + ' доносятся три быстрых удара. Когда ты подходишь ближе, за дверью мгновенно становится тихо.'
          : 'Из номера ' + movementRoom + ' доносится медленный скрип пола. Шаги подходят к двери и останавливаются прямо за ней.'
    };
  }
  if (baseEvent.id === 'room-08-camera') {
    const ledgerFound = state.evidence.some(item => item.id === 'owner-ledger-fragment');
    const photoFound = state.evidence.some(item => item.id === 'owner-family-photo');
    if (ledgerFound && photoFound) {
      return {
        ...baseEvent,
        title: 'Запись из закрытого крыла · 08',
        description: 'На камере дверь номера 08 приоткрыта. Ты вспоминаешь запись в журнале: чужую подпись нельзя исправлять. На старой фотографии за стеклом теперь проступает та же полоска света, что видна под дверью. В коридоре никого нет.'
      };
    }
    return {
      ...baseEvent,
      description: 'На камере дверь номера 08 приоткрыта. В старой книге номер отмечен как закрытый, а под дверью видна полоска света. На следующем кадре дверь уже закрыта.'
    };
  }
  if (baseEvent.id === 'room-08-aftercall') {
    const cameraRecorded = state.flags.includes('room-08-camera-recorded');
    const cameraIgnored = state.flags.includes('room-08-camera-ignored');
    if (state.flags.includes('room-08-call-answered')) {
      const cameraDetail = cameraRecorded
        ? ' На сохранённом кадре дверь номера 08 теперь открыта шире, хотя ты не видел, чтобы кто-то подходил к ней.'
        : cameraIgnored
          ? ' На мониторе камера коридора сама включается на секунду: дверь номера 08 закрыта, но тень под ней движется против света.'
          : '';
      return {
        ...baseEvent,
        title: 'Шаги за дверью владельца',
        description: 'Ты просыпаешься от трёх ударов. Они доносятся из комнаты прежнего владельца. На старой фотографии, которую ты оставил на столе, теперь видна фигура у двери — хотя накануне её там не было.' + cameraDetail
      };
    }
    const cameraDetail = cameraRecorded
      ? ' Сохранённый кадр в архиве изменился: на пустом коридоре теперь виден свет из-под двери 08.'
      : cameraIgnored
        ? ' Ты замечаешь, что индикатор камеры 08 горит, хотя ты выключил её накануне.'
        : '';
    return {
      ...baseEvent,
      title: 'Звонок с отключённой линии',
      description: 'Телефон на стойке молчит. Но из отключённого кабеля у стены доносится тихий звонок. На полу рядом с розеткой лежит свежая полоска мокрой бумаги.' + cameraDetail
    };
  }
  if (baseEvent.id === 'parking-figure' && state.flags.includes('followed-warning')) {
    return { ...baseEvent, description: 'На камере человек стоит спиной к мотелю. Он не двигается и не приближается к дверям. Кажется, предупреждение изменило то, что происходит снаружи.' };
  }
  if (baseEvent.id === 'parking-figure' && state.flags.includes('answered-phone')) {
    return { ...baseEvent, title: 'Женщина у въезда', description: 'На парковке стоит женщина в светлом пальто. Она не смотрит на камеры — только на входную дверь. Когда ты подносишь руку к замку, телефон за стойкой коротко звонит один раз.' };
  }
  if (baseEvent.id === 'parking-figure' && state.flags.includes('ignored-phone')) {
    return { ...baseEvent, title: 'Фигура у фонаря', description: 'Человек стоит под дальним фонарём лицом к мотелю. На стекле входной двери появляется запотевший овал, будто кто-то снаружи только что приложил к нему ладонь.' };
  }
  if (baseEvent.id === 'parking-figure' && state.flags.includes('guest-bell-exposed-refused')) {
    return { ...baseEvent, description: 'У въезда стоит человек. Теперь ты знаешь, что бумага Белла была подделкой. Но откуда этот человек знает, что ты его разоблачил?' };
  }
  if (baseEvent.id === 'parking-figure' && state.flags.includes('guest-bell-refused')) {
    return { ...baseEvent, description: 'У въезда стоит человек. Он не смотрит на камеры — только на дверь мотеля. После отказа мистеру Беллу ты не уверен, что это тот же самый посетитель.' };
  }
  if (baseEvent.id === 'room-knock' && state.flags.includes('guest-bell-exposed-admitted')) {
    return { ...baseEvent, title: 'Ответ из номера 07', description: 'Из номера 07 доносится тихий голос: «Вы ведь уже всё поняли». Ты слышишь, как внутри медленно поворачивают ключ, хотя дверь заперта снаружи.' };
  }
  if (baseEvent.id === 'room-knock' && state.flags.includes('guest-bell-admitted') && state.flags.includes('guest-request-bell-no-ledger-fulfilled')) {
    return { ...baseEvent, title: 'Стук без записи', description: 'Три коротких удара доносятся из номера 07. Ты согласился не вносить Белла в обычную запись о посетителях. Теперь в книге нет ни имени, ни объяснения, кому принадлежит этот номер.' };
  }
  if (baseEvent.id === 'room-knock' && state.flags.includes('guest-bell-admitted')) {
    return { ...baseEvent, title: 'Стук из номера 07', description: 'Три коротких удара доносятся из номера 07. Ты точно помнишь, кому выдал этот ключ, но в книге регистрации напротив номера нет ни одной ночной отметки.' };
  }
  if (baseEvent.id === 'room-08-knock') {
    return state.flags.includes('room-08-camera-recorded')
      ? { ...baseEvent, description: 'На записи дверь номера 08 закрыта. Через микрофон слышны три удара изнутри, а затем тихий голос повторяет последние слова письма прежнего владельца.' }
      : { ...baseEvent, description: 'Ты переключил камеру, но теперь на экране коридора виден силуэт за матовым стеклом двери 08. Дверь не открывается, хотя ручка медленно опускается.' };
  }
  if (baseEvent.id === 'june-suitcase' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) {
    return { ...baseEvent, description: 'Из номера Джун доносится скребущий звук. Затем три коротких удара изнутри чемодана. Ты обещал не открывать его. Обещание ещё можно сдержать.' };
  }
  if (baseEvent.id === 'frank-engine') {
    return state.flags.includes('guest-request-frank-wake-early-fulfilled')
      ? { ...baseEvent, description: 'Двигатель на парковке запускается сам. Ты обещал разбудить Фрэнка до четырёх. До рассвета осталось двадцать минут.' }
      : { ...baseEvent, description: 'На парковке сам собой запускается двигатель. Из номера Фрэнка не доносится ни звука.' };
  }
  if (baseEvent.id === 'confession-echo') {
    return getConfessionEchoEvent({ ...state, activeEvent: 'confession-echo' }) ?? baseEvent;
  }
  return baseEvent;
}

export function getActiveNightEvent(state: GameState): NightEvent | null {
  if (!state.activeEvent) return null;
  const scheduled = nightSchedule.find(item => item.event.id === state.activeEvent);
  if (!scheduled) return null;
  const movementRoom = state.activeEvent === 'resident-movement'
    ? state.flags.find(flag => flag.startsWith('resident-movement-room-'))?.slice('resident-movement-room-'.length)
    : undefined;
  const corridorRoom = state.activeEvent === 'resident-corridor'
    ? state.flags.find(flag => flag.startsWith('resident-corridor-room-'))?.slice('resident-corridor-room-'.length)
    : undefined;
  return buildNightEvent(state, scheduled.event, movementRoom, corridorRoom);
}

export function advanceDayTime(state: GameState, minutes = 5, waitingForGuest = false): GameState {
  if (state.night || minutes <= 0) return state;
  const nextMinute = Math.min(21 * 60 + 59, state.shiftMinute + minutes);
  const quietObservationMinute = 20 * 60 + 30;
  const quietObservationFlag = 'parking-quiet-observation-' + state.day;
  if (waitingForGuest && state.day >= 2 && !state.guest && state.nextGuestMinute !== null &&
      state.shiftMinute < quietObservationMinute && nextMinute >= quietObservationMinute &&
      state.nextGuestMinute > quietObservationMinute && !state.flags.includes(quietObservationFlag)) {
    const text = state.day % 2 === 0
      ? 'Пока ты ждёшь следующую машину, на дальнем конце парковки на мгновение загораются фары. Свет медленно проходит по пустым окнам, затем исчезает за поворотом. На дороге не слышно двигателя.'
      : 'Пока ты ждёшь, у въезда на секунду появляется свет фар. Машина будто собирается свернуть к мотелю, но продолжает путь по трассе. Через несколько мгновений дорога снова пуста.';
    return { ...state, shiftMinute: quietObservationMinute, flags: [...state.flags, quietObservationFlag],
      journal: [{ time: formatNightTime(quietObservationMinute), text, kind: 'warning' as const }, ...state.journal].slice(0, 40) };
  }
  if (!state.guest && state.nextGuestMinute !== null && nextMinute >= state.nextGuestMinute) {
    const arrivalTime = formatNightTime(state.nextGuestMinute);
    const guest = guestForShift(state.day, state.guestIndex, state.rooms, state.guestMemory);
    if (guest) {
      return { ...state, shiftMinute: nextMinute, nextGuestMinute: null, guest, inspected: false, docs: false,
        journal: [{ time: arrivalTime, text: 'На парковку медленно въехала машина. Двигатель ещё несколько секунд работал на холостом ходу, прежде чем водитель вышел и направился к стойке.', kind: guest.suspicious ? 'warning' as const : 'normal' as const }, ...state.journal].slice(0, 40) };
    }
    return { ...state, shiftMinute: nextMinute, nextGuestMinute: null, guestIndex: 6,
      journal: [{ time: arrivalTime, text: 'У въезда остановилась машина, но свободных подготовленных номеров не осталось. Посетитель развернулся и уехал.', kind: 'warning' as const }, ...state.journal].slice(0, 40) };
  }
  return { ...state, shiftMinute: nextMinute };
}

export function formatNightTime(minute: number): string {
  const normalized = ((minute % 1440) + 1440) % 1440;
  return String(Math.floor(normalized / 60)).padStart(2, '0') + ':' + String(normalized % 60).padStart(2, '0');
}

export function advanceNightTime(state: GameState, minutes = 20): { state: GameState; event: NightEvent | null } {
  if (!state.night || state.activeEvent || minutes <= 0) return { state, event: null };
  const nextMinute = Math.min(29 * 60 + 59, state.nightMinute + minutes);
  const due = nightSchedule
    .filter(item => item.minute >= state.nightMinute && item.minute <= nextMinute && (['corridor-intruder', 'guest-mimic'].includes(item.event.id) ? !state.flags.includes(item.event.id + '-resolved-' + state.day) : !state.resolvedEvents.includes(item.event.id)) && (!item.requires || item.requires(state)))
    .sort((left, right) => left.minute - right.minute)[0];
  if (!due) return { state: { ...state, nightMinute: nextMinute }, event: null };
  const movementRoom = due.event.id === 'resident-movement' ? Object.entries(state.roomResidents).find(([, guestId]) => guests.some(guest => guest.id === guestId))?.[0] : undefined;
  const corridorRoom = due.event.id === 'resident-corridor' ? Object.entries(state.roomResidents).find(([, guestId]) => guests.some(guest => guest.id === guestId))?.[0] : undefined;
  const event = buildNightEvent(state, due.event, movementRoom, corridorRoom);
  const nextState: GameState = {
    ...state,
    nightMinute: due.minute,
    activeEvent: event.id,
    eventSeen: true,
    flags: event.id === 'parking-figure' && !state.flags.includes('parking-figure')
      ? [...state.flags, 'parking-figure']
      : event.id === 'resident-movement' && movementRoom
        ? [...state.flags, 'resident-movement-room-' + movementRoom, ...(getResidentForRoom(state, movementRoom) ? ['guest-night-exposure-' + getResidentForRoom(state, movementRoom)!.id + '-' + state.day] : [])]
        : event.id === 'resident-corridor' && corridorRoom
          ? [...state.flags, 'resident-corridor-room-' + corridorRoom, ...(getResidentForRoom(state, corridorRoom) ? ['guest-night-exposure-' + getResidentForRoom(state, corridorRoom)!.id + '-' + state.day] : [])]
          : state.flags,
    journal: [{ time: event.time, text: event.description, kind: event.kind }, ...state.journal].slice(0, 40)
  };
  return { state: nextState, event };
}

export function resolveMaintenanceNightEvent(state: GameState, decision: 'inspect' | 'stay' | 'shut' | 'blanket' | 'ignore'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['electrical-failure', 'plumbing-leak', 'heating-failure'].includes(eventId)) return state;
  if (state.resolvedEvents.includes(eventId)) return state;
  if (eventId === 'electrical-failure' && decision !== 'inspect' && decision !== 'stay') return state;
  if (eventId === 'plumbing-leak' && decision !== 'inspect' && decision !== 'shut') return state;
  if (eventId === 'heating-failure' && decision !== 'blanket' && decision !== 'ignore') return state;
  if (eventId === 'heating-failure' && decision === 'blanket' && state.money < 3) return state;

  const time = formatNightTime(state.nightMinute);
  let next: GameState = { ...state };
  let detail = '';
  let kind: Entry['kind'] = 'warning';
  if (eventId === 'electrical-failure') {
    if (decision === 'inspect') {
      detail = 'Ты открыл щиток. Один из старых контактов почернел, а на внутренней стороне дверцы обнаружилась свежая царапина, похожая на цифру 8.';
      const clue: Evidence = { id: 'electrical-relay-' + state.day, title: 'Обгоревший контакт', detail, location: 'Ресепшен · электрический щиток' };
      next = { ...next, evidence: next.evidence.some(item => item.id === clue.id) ? next.evidence : [clue, ...next.evidence] };
      const critical = state.maintenance.electrical < 25;
      next = applyIncidentWear(next, 'electrical', critical ? 8 : 3, critical
        ? 'Критически изношенная проводка рассыпалась при осмотре щитка. Камеры и свет могут отключаться до конца смены.'
        : 'Осмотр щитка выявил оплавленный контакт.');
    } else {
      detail = 'Ты не стал открывать щиток. Свет вернулся сам, но камеры ещё несколько минут показывали пустой коридор.';
      kind = 'normal';
    }
  } else if (eventId === 'plumbing-leak') {
    if (decision === 'inspect') {
      detail = 'Под стиральной машиной лопнул старый шланг. На мокром полу видны следы босых ног, ведущие к стене, а не к выходу.';
      const clue: Evidence = { id: 'plumbing-footprints-' + state.day, title: 'Следы у прачечной', detail, location: 'Прачечная · мокрый пол' };
      const checkedLaundry = state.flags.includes('night-patrol-' + state.day + '-laundry');
      const critical = state.maintenance.plumbing < 25;
      const laundryDamage = checkedLaundry ? 0 : critical ? 2 : 1;
      next = { ...next, dirtyLaundry: next.dirtyLaundry + laundryDamage, evidence: next.evidence.some(item => item.id === clue.id) ? next.evidence : [clue, ...next.evidence] };
      next = applyIncidentWear(next, 'plumbing', checkedLaundry ? 1 : critical ? 8 : 4, checkedLaundry
        ? 'Во время обхода ты заранее убрал чистое бельё от протекающей машины. Осмотр всё равно занял время, но вода не испортила новую загрузку.'
        : critical
          ? 'Изношенный шланг разорвало окончательно. Вода испортила два комплекта белья, а пол под прачечной ушёл под воду.'
          : 'Осмотр протечки занял время, и вода успела испортить ещё один комплект белья.');
    } else {
      detail = 'Ты перекрыл вентиль. Шум воды стих, но из-за стены ещё долго доносились три медленных удара.';
      kind = 'good';
    }
  } else {
    const roomId = Object.keys(state.roomResidents)[0];
    const guestId = roomId ? state.roomResidents[roomId] : undefined;
    const memory = guestId ? state.guestMemory[guestId] : undefined;
    if (decision === 'blanket') {
      detail = 'Ты принёс дополнительное одеяло. Постоялец поблагодарил тебя, но из-под двери всё равно тянуло холодом.';
      next = { ...recordFinance(next, 'service', 'Дополнительное одеяло для гостя', -3), money: next.money - 3 };
      kind = 'good';
      if (guestId && memory) next = { ...next, guestMemory: { ...next.guestMemory, [guestId]: { ...memory, trust: Math.min(3, memory.trust + 1), lastServiceOutcome: 'resolved' } } };
    } else {
      detail = 'Ты остался за стойкой. Стук повторился ещё дважды, после чего из-под двери исчезла полоска света.';
      if (guestId && memory) {
        const critical = state.maintenance.heating < 25;
        next = { ...next, guestMemory: { ...next.guestMemory, [guestId]: { ...memory, trust: Math.max(-3, memory.trust - (critical ? 2 : 1)), lastServiceOutcome: 'missed' } } };
        if (critical) detail += ' К утру постоялец съехал, не оставив ключ на стойке.';
      }
    }
  }
  next = {
    ...next,
    activeEvent: null,
    flags: next.flags.includes(eventId + '-resolved-' + state.day) ? next.flags : [...next.flags, eventId + '-resolved-' + state.day],
    resolvedEvents: next.resolvedEvents.includes(eventId) ? next.resolvedEvents : [...next.resolvedEvents, eventId],
    journal: [{ time, text: detail, kind }, ...next.journal].slice(0, 40)
  };
  return next;
}

export function resolveGuestNightIncident(state: GameState, decision: 'keep' | 'open' | 'wake' | 'ignore' | 'check' | 'leave'): GameState {
  const eventId = state.activeEvent;
  if (!eventId || !['june-suitcase', 'frank-engine', 'nora-knock', 'bell-reflection', 'silas-ticket'].includes(eventId)) return state;
  if (eventId === 'june-suitcase' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'frank-engine' && decision !== 'wake' && decision !== 'ignore') return state;
  if (eventId === 'nora-knock' && decision !== 'check' && decision !== 'leave') return state;
  if (eventId === 'bell-reflection' && decision !== 'keep' && decision !== 'open') return state;
  if (eventId === 'silas-ticket' && decision !== 'check' && decision !== 'leave') return state;
  const guestId = eventId === 'june-suitcase' ? 'june' : eventId === 'frank-engine' ? 'frank' : eventId === 'nora-knock' ? 'nora' : eventId === 'bell-reflection' ? 'bell' : 'silas';
  const memory = state.guestMemory[guestId];
  const trustDelta = eventId === 'june-suitcase'
    ? decision === 'keep' ? 1 : -2
    : eventId === 'frank-engine'
      ? decision === 'wake' ? 1 : -1
      : eventId === 'nora-knock' ? decision === 'leave' ? 1 : -2
      : decision === 'keep' || decision === 'check' ? 1 : -2;
  const title = eventId === 'june-suitcase' ? 'Содержимое чемодана Джун'
    : eventId === 'frank-engine' ? 'Ночная проверка Фрэнка'
    : eventId === 'nora-knock' ? 'Голос у номера ' + (memory?.lastRoom ?? '06')
    : eventId === 'bell-reflection' ? 'Латунная табличка у стойки' : 'Билет Сайласа';
  const detail = eventId === 'june-suitcase'
    ? decision === 'keep'
      ? 'Ты не стал открывать чемодан. Скрежет прекратился, но на ковре остались три маленьких влажных отпечатка, направленные к двери.'
      : 'Ты расстегнул чемодан. Внутри оказалась пустая подкладка, мокрая изнутри. На ткани проступил отпечаток маленькой ладони.'
    : eventId === 'frank-engine'
      ? decision === 'wake'
        ? 'Ты разбудил Фрэнка. Он вышел к машине и вернулся через несколько минут: двигатель был холодным, хотя из-под капота шёл тёплый воздух.'
        : 'Ты не стал будить Фрэнка. Утром его кровать оказалась нетронутой, а ключ от номера лежал на стойке.'
      : eventId === 'nora-knock'
        ? decision === 'leave' ? 'Ты не открыл дверь и не стал менять Нору местами. Голос повторил просьбу ещё раз, уже из-за твоей спины.' : 'Ты открыл дверь. Нора спала внутри. Из пустого коридора за твоей спиной донёсся звук закрывающегося замка.'
      : eventId === 'bell-reflection'
        ? decision === 'keep' ? 'Ты накрыл табличку полотенцем, не глядя в отражение. Под тканью ещё несколько секунд слышался тихий скрежет. Утром металл оказался холоднее окружающего воздуха.' : 'Ты коснулся отражённой руки. Латунь была мягкой, как кожа, и на ней остался отпечаток твоих пальцев.'
      : decision === 'check' ? 'Ты сверил билет с книгой и камерой. Сайлас всё ещё находился в номере, а на записи у дороги стояла фигура без чемодана. Дата на билете изменилась, когда ты отвёл взгляд.' : 'Ты не стал сверять билет. Утром он лежал на стойке, но теперь на нём было твоё имя.';
  const evidence: Evidence = {
    id: eventId + '-' + state.day,
    title,
    detail,
    location: eventId === 'june-suitcase' ? 'Гостевой номер Джун' : eventId === 'frank-engine' ? 'Парковка мотеля' : eventId === 'nora-knock' ? 'Гостевой коридор' : eventId === 'bell-reflection' ? 'Стойка регистрации' : 'Парковка и книга регистрации'
  };
  const flags = [...state.flags, eventId + '-' + decision + '-' + state.day];
  const lastingOutcome = eventId === 'june-suitcase' ? (decision === 'keep' ? 'june-suitcase-kept' : 'june-suitcase-opened')
    : eventId === 'frank-engine' ? (decision === 'wake' ? 'frank-woken' : 'frank-engine-ignored')
    : eventId === 'nora-knock' ? decision === 'leave' ? 'nora-door-left' : 'nora-door-checked'
    : eventId === 'bell-reflection' ? decision === 'keep' ? 'bell-plaque-covered' : 'bell-plaque-touched'
    : decision === 'check' ? 'silas-ticket-checked' : 'silas-ticket-ignored';
  if (!flags.includes(lastingOutcome)) flags.push(lastingOutcome);
  if (eventId === 'june-suitcase' && decision === 'open' && state.flags.includes('guest-request-june-keep-luggage-closed-fulfilled')) flags.push('june-promise-broken');
  if (eventId === 'frank-engine' && decision === 'ignore' && state.flags.includes('guest-request-frank-wake-early-fulfilled')) flags.push('frank-promise-broken');
  if (eventId === 'nora-knock' && decision === 'check' && state.flags.includes('guest-request-nora-room-six-fulfilled')) flags.push('nora-promise-broken');
  const nextMemory = memory ? { ...memory, trust: Math.max(-3, Math.min(3, memory.trust + trustDelta)) } : memory;
  const next: GameState = {
    ...state,
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes(eventId) ? state.resolvedEvents : [...state.resolvedEvents, eventId],
    flags,
    guestMemory: nextMemory ? { ...state.guestMemory, [guestId]: nextMemory } : state.guestMemory,
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'keep' || decision === 'wake' || decision === 'leave' ? 'good' as const : 'warning' as const }, ...state.journal].slice(0, 40)
  };
  if (eventId === 'june-suitcase' && decision === 'open') return applyIncidentWear(next, 'plumbing', 12, 'Вода из чемодана Джун проступила под плинтусом номера.');
  if (eventId === 'frank-engine' && decision === 'ignore') return applyIncidentWear(next, 'electrical', 10, 'После ночного запуска двигателя парковочное освещение начало мигать.');
  if (eventId === 'nora-knock' && decision === 'check') return applyIncidentWear(next, 'heating', 8, 'После проверки двери в коридоре резко похолодало; отопление работает с перебоями.');
  if (eventId === 'bell-reflection' && decision === 'open') return applyIncidentWear(next, 'electrical', 9, 'После прикосновения к отражению латунная табличка нагрела проводку стойки; освещение начало мерцать.');
  if (eventId === 'silas-ticket' && decision === 'leave') return applyIncidentWear(next, 'electrical', 7, 'Непроверенная запись Сайласа совпала с ночным скачком напряжения; парковочная камера вышла из строя.');
  return next;
}

export function resolveGuestRetaliation(state: GameState, decision: 'lock' | 'approach'): GameState {
  if (state.activeEvent !== 'guest-retaliation' || !state.night || state.gameOver) return state;
  const hostileGuest = getHostileGuestInMotel(state);
  const eventFlag = 'guest-retaliation-resolved-' + state.day;
  const flags = state.flags.includes(eventFlag) ? state.flags : [...state.flags, eventFlag];
  const resolvedEvents = state.resolvedEvents.includes('guest-retaliation')
    ? state.resolvedEvents
    : [...state.resolvedEvents, 'guest-retaliation'];

  if (!hostileGuest) {
    return {
      ...state,
      activeEvent: null,
      flags,
      resolvedEvents,
      journal: [{ time: formatNightTime(state.nightMinute), text: 'Камера снова показывает пустой служебный коридор. Возможно, запись была старой.', kind: 'normal' as const }, ...state.journal].slice(0, 40)
    };
  }

  if (decision === 'lock') {
    return {
      ...state,
      activeEvent: null,
      flags: [...flags, 'guest-retaliation-locked-' + state.day],
      resolvedEvents,
      journal: [{ time: formatNightTime(state.nightMinute), text: 'Ты закрыл внутренний засов и не ответил на голос ' + hostileGuest.name + '. За дверью ещё долго кто-то стоял, затем шаги удалились к номеру ' + hostileGuest.roomId + '.', kind: 'good' as const }, ...state.journal].slice(0, 40)
    };
  }

  const cause = 'Ты вышел к ' + hostileGuest.name + ', чьё доверие было окончательно разрушено. В коридоре он не стал задавать вопросов. Утром служебная дверь осталась открытой, а в книге регистрации появилась новая запись — без подписи.';
  return {
    ...state,
    activeEvent: null,
    gameOver: { day: state.day, cause },
    flags: [...flags, 'guest-retaliation-opened-' + state.day],
    resolvedEvents,
    journal: [{ time: formatNightTime(state.nightMinute), text: cause, kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveRoom08NightEvent(state: GameState, decision: 'record' | 'switch' | 'listen' | 'leave' | 'answer' | 'hangup' | 'inspect-owner-room' | 'stay-owner-room' | 'check-line' | 'leave-line'): GameState {
  if (state.activeEvent === 'room-08-camera') {
    if (decision !== 'record' && decision !== 'switch') return state;
    const recorded = decision === 'record';
    const flag = recorded ? 'room-08-camera-recorded' : 'room-08-camera-ignored';
    const activeDescription = getActiveNightEvent(state)?.description;
    const detail = recorded
      ? 'Ты сохранил кадр. ' + (activeDescription ?? 'Дверь номера 08 приоткрыта, хотя в старой книге она отмечена как закрытая. Под порогом виден свет, но на записи коридора нет ни одного человека.')
      : 'Ты переключил камеру. Когда вернулся к коридору, дверь номера 08 была закрыта. Полоска света под ней исчезла.';
    const evidence: Evidence = {
      id: 'room-08-camera-frame',
      title: 'Кадр из закрытого крыла',
      detail,
      location: 'Комната наблюдения · камера коридора'
    };
    const next = {
      ...state,
      flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag, 'room-08-camera-resolved'],
      evidence: recorded && !state.evidence.some(item => item.id === evidence.id) ? [evidence, ...state.evidence] : state.evidence,
      journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: recorded ? 'warning' as const : 'normal' as const }, ...state.journal].slice(0, 40)
    };
    return resolveNightEvent(next);
  }
  if (state.activeEvent === 'room-08-knock') {
    if (decision !== 'listen' && decision !== 'leave') return state;
    const listened = decision === 'listen';
    const flag = listened ? 'room-08-voice-recorded' : 'room-08-voice-ignored';
    const detail = listened
      ? 'Ты усилил звук камеры. За тремя ударами следует шёпот: «Не отвечай, если услышишь своё имя». Голос звучит так, будто говорит прежний владелец.'
      : 'Ты выключил звук и отошёл от монитора. Три удара повторились уже из-за стены комнаты наблюдения.';
    const key: InventoryItem = {
      id: 'room-08-key',
      title: 'Латунный ключ 08',
      detail: 'Старый латунный ключ без бирки. После аудиозаписи он лежал под монитором камеры 04, хотя раньше на стойке его не было.',
      source: 'Комната наблюдения · камера 04',
      usedAt: null
    };
    const evidence: Evidence = {
      id: 'room-08-audio',
      title: 'Голос из номера 08',
      detail,
      location: 'Комната наблюдения · аудиоканал камеры'
    };
    const next = {
      ...state,
      flags: [...state.flags.filter(value => value !== 'room-08-night-chain-complete'), flag, 'room-08-night-chain-complete', ...(!state.flags.includes('room-08-key-found') ? ['room-08-key-found'] : [])],
      evidence: listened && !state.evidence.some(item => item.id === evidence.id) ? [evidence, ...state.evidence] : state.evidence,
      inventory: !state.inventory.some(item => item.id === key.id) ? [key, ...state.inventory] : state.inventory,
      journal: [{ time: formatNightTime(state.nightMinute), text: listened ? detail + ' Под монитором лежит латунный ключ без бирки.' : detail + ' Когда ты вернулся к монитору, под ним лежал латунный ключ без бирки.', kind: listened ? 'warning' as const : 'normal' as const }, ...state.journal].slice(0, 40)
    };
    return resolveNightEvent(next);
  }
  if (state.activeEvent === 'room-08-call') {
    if (decision !== 'answer' && decision !== 'hangup') return state;
    const answered = decision === 'answer';
    const flag = answered ? 'room-08-call-answered' : 'room-08-call-ignored';
    const detail = answered
      ? 'Ты поднял трубку. Голос прежнего владельца произнёс твоё имя ещё раз, а затем спросил: «Ты уже занял своё место?» На линии остался только шум дождя.'
      : 'Ты снял трубку с базы и оборвал соединение, не отвечая. Телефон продолжал звонить ещё несколько секунд, хотя провод был отключён.';
    const clue: Evidence = {
      id: 'room-08-call-answer',
      title: 'Звонок из номера 08',
      detail,
      location: 'Ресепшен · телефонная линия'
    };
    const next = {
      ...state,
      flags: [...state.flags.filter(value => value !== 'room-08-call-resolved'), flag, 'room-08-call-resolved'],
      evidence: answered && !state.evidence.some(item => item.id === clue.id) ? [clue, ...state.evidence] : state.evidence,
      journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: 'warning' as const }, ...state.journal].slice(0, 40)
    };
    return resolveNightEvent(next);
  }
  if (state.activeEvent === 'room-08-aftercall') {
    const answered = state.flags.includes('room-08-call-answered');
    const validDecision = answered
      ? decision === 'inspect-owner-room' || decision === 'stay-owner-room'
      : decision === 'check-line' || decision === 'leave-line';
    if (!validDecision) return state;
    const investigated = decision === 'inspect-owner-room' || decision === 'check-line';
    const flag = answered
      ? investigated ? 'room-08-owner-room-inspected' : 'room-08-owner-room-avoided'
      : investigated ? 'room-08-phone-line-inspected' : 'room-08-phone-line-avoided';
    const ownerRoomChecked = state.flags.includes('night-patrol-' + state.day + '-owner-room');
    const detail = answered
      ? investigated
        ? ownerRoomChecked
          ? 'Ты вошёл в комнату прежнего владельца. Благодаря прошлому обходу ты помнил, что фотография лежала лицом вниз под папкой. Теперь на её обратной стороне свежими чернилами выведено: «Ты ответил вместо меня».'
          : 'Ты вошёл в комнату прежнего владельца. Фотография лежала лицом вниз. На обратной стороне свежими чернилами было выведено: «Ты ответил вместо меня». '
        : 'Ты не стал входить в комнату прежнего владельца. Удары повторились ещё раз, а затем кто-то тихо повернул ручку с другой стороны.'
      : investigated
        ? 'Ты проверил кабель. Он действительно обрезан, но внутри изоляции обнаружилась узкая полоска фотобумаги с частью старого номера 08.'
        : 'Ты оставил отключённый телефон в покое. Звонок постепенно стих, но мокрая полоска бумаги исчезла, когда ты отвернулся.';
    const clue: Evidence = {
      id: flag,
      title: answered ? 'След в комнате владельца' : 'След в телефонной линии',
      detail,
      location: answered ? 'Комната владельца · ночное расследование' : 'Ресепшен · телефонный кабель'
    };
    const next = {
      ...state,
      flags: [...state.flags, flag, 'room-08-aftercall-resolved'],
      evidence: investigated && !state.evidence.some(item => item.id === clue.id) ? [clue, ...state.evidence] : state.evidence,
      journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: investigated ? 'warning' as const : 'normal' as const }, ...state.journal].slice(0, 40)
    };
    const resolved = resolveNightEvent(next);
    if (decision === 'inspect-owner-room') return applyIncidentWear(resolved, 'electrical', ownerRoomChecked ? 3 : 8, ownerRoomChecked
      ? 'Ты заранее проверил старое крыло и знаешь, где не задевать оголённую проводку. Осмотр комнаты всё равно нарушил работу света, но не так сильно.'
      : 'После осмотра комнаты прежнего владельца свет в старом крыле стал нестабильным.');
    if (decision === 'check-line') return applyIncidentWear(resolved, 'plumbing', 6, 'Под телефонным кабелем проступила вода, хотя труба в этой стене давно отключена.');
    return resolved;
  }
  return state;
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

export function resolveCorridorIntruder(state: GameState, decision: 'lock' | 'approach'): GameState {
  if (state.activeEvent !== 'corridor-intruder' || state.gameOver) return state;
  const day = state.day;
  const cameraChecked = state.flags.includes('camera-viewed-' + day + '-hall');
  const corridorChecked = state.flags.includes('night-patrol-' + day + '-corridor');
  const prepared = cameraChecked && corridorChecked;
  if (decision === 'approach' && !prepared) {
    const cause = 'Ты вышел в коридор, не проверив камеры и не убедившись, что путь свободен. Существо оказалось ближе, чем показывала запись.';
    return {
      ...state,
      activeEvent: null,
      gameOver: { day, cause },
      flags: [...state.flags, 'corridor-intruder-death-' + day],
      journal: [{ time: formatNightTime(state.nightMinute), text: cause, kind: 'warning' as const }, ...state.journal].slice(0, 40)
    };
  }
  const previousLocks = state.flags.filter(flag => /^corridor-intruder-locked-\d+$/.test(flag)).length;
  const previousApproaches = state.flags.filter(flag => /^corridor-intruder-investigated-\d+$/.test(flag)).length;
  const detail = decision === 'lock'
    ? previousLocks > 0
      ? 'Ты снова запер внутреннюю дверь. На этот раз фигура не остановилась у порога: ручка медленно опустилась снаружи, затем кто-то трижды проверил замок. Когда свет вернулся, на металле остались влажные отпечатки пальцев.'
      : 'Ты запер внутреннюю дверь и отключил свет в коридоре. На мониторе фигура остановилась у порога, медленно повернула голову к камере и исчезла после помех. На ручке с внутренней стороны остались длинные влажные следы.'
    : previousApproaches > 0
      ? 'Ты сверил запись с обходом. Коридор пуст, но существо оставило борозды уже на противоположной стороне двери. Оно будто заранее знало, с какой стороны ты появишься.'
      : 'Ты сверил запись с обходом. В коридоре никого нет, но у двери номера остались четыре длинные борозды. На кадре фигура стоит лицом к камере — хотя в момент записи её спина была обращена к объективу.';
  const evidence: Evidence = {
    id: 'corridor-intruder-' + day,
    title: decision === 'lock' ? 'Следы на внутренней двери' : 'Несовпадающие кадры',
    detail,
    location: decision === 'lock' ? 'Ресепшен · дверь гостевого крыла' : 'Коридор · камера 02'
  };
  return {
    ...state,
    activeEvent: null,
    flags: [...state.flags, 'corridor-intruder-resolved-' + day, decision === 'lock' ? 'corridor-intruder-locked-' + day : 'corridor-intruder-investigated-' + day],
    evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence],
    maintenance: decision === 'lock' ? { ...state.maintenance, electrical: Math.max(0, state.maintenance.electrical - 4) } : state.maintenance,
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveGuestMimic(state: GameState, decision: 'check-register' | 'check-cameras' | 'open-door'): GameState {
  if (state.activeEvent !== 'guest-mimic' || state.gameOver) return state;
  const day = state.day;
  if (decision === 'open-door') {
    const cause = 'Ты открыл дверь номера, хотя на камере видел Питера у стойки. За дверью стоял тот же человек, но его лицо было неподвижным, как фотография. Он вошёл в тебя прежде, чем ты успел отступить.';
    return { ...state, activeEvent: null, gameOver: { day, cause }, flags: [...state.flags, 'guest-mimic-resolved-' + day, 'guest-mimic-opened-' + day], journal: [{ time: formatNightTime(state.nightMinute), text: cause, kind: 'warning' as const }, ...state.journal].slice(0, 40) };
  }
  if (decision === 'check-cameras') {
    const comparedYesterday = state.flags.includes('guest-mimic-cameras-checked-' + (day - 1));
    const intruderInvestigatedYesterday = state.flags.includes('corridor-intruder-investigated-' + (day - 1));
    const intruderLockedYesterday = state.flags.includes('corridor-intruder-locked-' + (day - 1));
    const corridorContaminated = intruderInvestigatedYesterday || intruderLockedYesterday;
    const evidence: Evidence = {
      id: 'guest-mimic-cctv-' + day,
      title: corridorContaminated ? 'Два силуэта · одна запись' : comparedYesterday ? 'Запись, которая изменилась' : 'Несовпадение на записи',
      detail: corridorContaminated
        ? intruderInvestigatedYesterday
          ? 'На записи за спиной Питера стоит высокая фигура из гостевого коридора. Она повторяет его движения с задержкой в один кадр, но на следующем кадре оба силуэта меняются местами. Камера не переключалась.'
          : 'На записи дверь гостевого крыла открывается внутрь, хотя замок показывает закрытое положение. Питер стоит по другую сторону стекла и смотрит в пустой коридор. На стекле остаётся отпечаток ладони, слишком высокий для него.'
        : comparedYesterday
          ? 'Ты сохранил оба канала повторно. В архиве вчерашняя фигура у стойки теперь стоит иначе, хотя файл не открывали. На новом кадре обе фигуры смотрят в объектив, а в тёмном стекле монитора отражается третья — за твоим креслом.'
          : 'Ты сохранил оба канала наблюдения. На записи холла Питер не двигается, пока его двойник в коридоре поворачивает голову. При покадровом сравнении выясняется: фигуры моргают не одновременно. У одной из них глаза вообще не закрываются.',
      location: 'Комната наблюдения · камеры 01 и 02'
    };
    const detail = corridorContaminated
      ? intruderInvestigatedYesterday
        ? 'Ты сохранил оба канала. Высокая фигура из коридора стоит за Питером и повторяет каждое его движение с задержкой. На следующем кадре они меняются местами, хотя ни один из них не проходил между камерами.'
        : 'Ты сохранил запись двери гостевого крыла. Она открылась изнутри, хотя замок всё ещё заперт. Питер смотрит на пустой коридор, а за стеклом кто-то медленно проводит ладонью сверху вниз.'
      : comparedYesterday
        ? 'Ты снова сравнил камеры. Архив вчерашней ночи изменился сам: фигура у стойки теперь смотрит в ту же сторону, что и фигура у двери. В отражении выключенного монитора за твоим креслом стоит третий Питер.'
        : 'Ты переключил камеры и сохранил обе записи. На одном канале Питер стоит у стойки, на другом — у двери номера. Их движения не совпадают. Когда ты вернулся к первому каналу, фигура у стойки уже смотрела прямо в объектив.';
    return { ...state, activeEvent: null, flags: [...state.flags, 'guest-mimic-resolved-' + day, 'guest-mimic-cameras-checked-' + day, ...(comparedYesterday ? ['guest-mimic-archive-altered-' + day] : [])], evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence], journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: 'warning' as const }, ...state.journal].slice(0, 40) };
  }
  const checkedYesterday = state.flags.includes('guest-mimic-register-checked-' + (day - 1));
  const evidence: Evidence = {
    id: 'guest-mimic-register-' + day,
    title: checkedYesterday ? 'Подпись, которой ещё нет' : 'Вторая подпись Питера',
    detail: checkedYesterday
      ? 'На странице появилась третья подпись Питера. Ниже неё — твоя собственная подпись, написанная тем же почерком, но с завтрашней датой. Чернила ещё влажные.'
      : 'В регистрационной книге появилась вторая подпись Питера. Чернила ещё влажные, но запись сделана поверх страницы, которую ты уже заполнил. Время въезда указано завтрашнее.',
    location: 'Ресепшен · книга регистрации'
  };
  const detail = checkedYesterday
    ? 'Ты снова открыл книгу. Под подписью Питера появилась твоя подпись — завтрашним числом. За дверью номера кто-то произнёс твоё имя голосом, который звучал точь-в-точь как твой собственный.'
    : 'Ты проверил книгу регистрации, не открывая дверь. Вторая подпись медленно проступила поверх первой. За дверью номера кто-то трижды постучал — и голос Питера у стойки повторил те же удары.';
  return { ...state, activeEvent: null, flags: [...state.flags, 'guest-mimic-resolved-' + day, 'guest-mimic-register-checked-' + day, ...(checkedYesterday ? ['guest-mimic-register-copied-' + day] : [])], evidence: state.evidence.some(item => item.id === evidence.id) ? state.evidence : [evidence, ...state.evidence], journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: 'warning' as const }, ...state.journal].slice(0, 40) };
}

export function resolveEmptyRoomVisitor(state: GameState, decision: 'check' | 'ignore'): GameState {
  if (state.activeEvent !== 'empty-room-visitor' || state.gameOver) return state;
  const day = state.day;
  const checked = decision === 'check';
  const flag = 'empty-room-visitor-' + (checked ? 'checked-' : 'ignored-') + day;
  const clue: Evidence = {
    id: 'empty-room-visitor-' + day,
    title: checked ? 'Фигура в пустом номере' : 'Запись без проверки',
    detail: checked
      ? 'Ты увеличил изображение камеры 04. Фигура стоит внутри пустого номера, лицом к стене. На последнем кадре она уже смотрит прямо в объектив, хотя дверь не открывалась. При повторном просмотре комната снова пуста.'
      : 'Ты не стал приближать изображение. Когда камера автоматически обновилась, номер 04 оказался пуст. На стекле монитора на секунду проступил след длинных пальцев.',
    location: 'Комната наблюдения · камера 04'
  };
  const detail = checked
    ? 'Ты сохранил запись камеры 04. Фигура исчезла до следующего кадра, а дверь номера осталась запертой.'
    : 'Ты оставил камеру 04 без проверки. Экран погас сам, хотя остальные камеры продолжали работать.';
  return {
    ...state,
    activeEvent: null,
    flags: [...state.flags, 'empty-room-visitor-resolved-' + day, flag],
    evidence: checked && !state.evidence.some(item => item.id === clue.id) ? [clue, ...state.evidence] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: 'warning' as const }, ...state.journal].slice(0, 40)
  };
}

export function resolveNightEvent(state: GameState): GameState {
  if (!state.activeEvent) return state;
  return { ...state, activeEvent: null, resolvedEvents: state.resolvedEvents.includes(state.activeEvent) ? state.resolvedEvents : [...state.resolvedEvents, state.activeEvent] };
}

export function resolvePhoneWhisper(state: GameState, decision: 'answer' | 'ignore' | 'follow-note'): GameState {
  if (state.activeEvent !== 'phone-whisper') return state;
  const hasCard = state.inventory.some(item => item.id === 'warning-card' && !item.usedAt);
  const foundAtReception = state.flags.includes('night-patrol-' + state.day + '-reception');
  if (decision === 'follow-note' && !hasCard && !foundAtReception) return state;
  const messages = {
    answer: 'Вы подняли трубку. Женский голос предупредил не открывать дверь, если на парковке появится женщина.',
    ignore: 'Телефон продолжал звонить. Вы не ответили. Через несколько секунд звонок прекратился.',
    'follow-note': hasCard
      ? 'Вы вспомнили предупреждение на карточке и не прикоснулись к трубке. Звонок оборвался сам собой.'
      : 'Ты вспомнил короткую записку, которую заметил у телефона во время обхода ресепшена. Не трогая трубку, ты дождался, пока звонок оборвётся сам.'
  };
  const flag = decision === 'answer' ? 'answered-phone' : decision === 'ignore' ? 'ignored-phone' : 'followed-warning';
  const next = { ...state, flags: state.flags.includes(flag) ? state.flags : [...state.flags, flag] };
  return resolveNightEvent(appendJournal(next, messages[decision], 'warning'));
}

export function resolveParkingFigure(state: GameState, decision: 'record' | 'look-away'): GameState {
  if (state.activeEvent !== 'parking-figure') return state;
  const recordedFlag = 'parking-figure-' + state.day + '-record';
  const ignoredFlag = 'parking-figure-' + state.day + '-look-away';
  if (state.flags.includes(recordedFlag) || state.flags.includes(ignoredFlag)) return state;
  const answered = state.flags.includes('answered-phone');
  const ignored = state.flags.includes('ignored-phone');
  const parkingChecked = state.flags.includes('night-patrol-' + state.day + '-parking');
  const detail = decision === 'record'
    ? parkingChecked
      ? 'Ты сохранил запись. Во время обхода парковка была совершенно пуста, но камера показывает фигуру между фонарями. На следующем кадре мокрый асфальт снова пуст — и ни одного следа между фонарями нет.'
      : answered
        ? 'Ты сохранил запись. Женщина у въезда не двинулась, но на последнем кадре её отражение уже стоит по другую сторону стеклянной двери.'
        : ignored
          ? 'Ты сохранил запись. Фигура не шевелилась, пока горел индикатор записи. На последнем кадре ладонь на стекле оказалась внутри мотеля.'
          : 'Ты сохранил запись. Человек под фонарём не попал ни в один кадр целиком: каждый раз камера фиксировала только пустую парковку и мокрый свет.'
    : answered
      ? 'Ты отвёл взгляд от монитора. Через несколько секунд входная дверь тихо щёлкнула, хотя ты не подходил к ней.'
      : ignored
        ? 'Ты выключил монитор. Снаружи раздался один глухой удар по стеклу, а затем кто-то прошёл вдоль стены к закрытому крылу.'
        : 'Ты выключил монитор. Когда снова посмотрел в окно, фонарь освещал пустую парковку.';
  const evidence: Evidence = {
    id: 'parking-figure-record-' + state.day,
    title: answered ? 'Запись женщины у въезда' : ignored ? 'Запись фигуры у фонаря' : 'Неполная запись парковки',
    detail,
    location: 'Комната наблюдения · камера 01'
  };
  return {
    ...state,
    flags: [...state.flags, decision === 'record' ? recordedFlag : ignoredFlag],
    evidence: decision === 'record' && !state.evidence.some(item => item.id === evidence.id) ? [evidence, ...state.evidence] : state.evidence,
    journal: [{ time: formatNightTime(state.nightMinute), text: detail, kind: decision === 'record' ? 'warning' as const : 'normal' as const }, ...state.journal].slice(0, 40),
    activeEvent: null,
    resolvedEvents: state.resolvedEvents.includes('parking-figure') ? state.resolvedEvents : [...state.resolvedEvents, 'parking-figure']
  };
}

export function triggerParkingEvent(state: GameState): GameState {
  if (!state.night || state.eventSeen) return state;
  return advanceNightTime({ ...state, nightMinute: 25 * 60 + 20 }, 20).state;
}
