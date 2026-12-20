import { describe, expect, it } from 'vitest';
import {
  advanceNightTime, advanceDayTime, advanceShift, appendJournal, cleanRoom, createInitialState, getDailyOperatingCost, getShiftForecast, getLastShiftReport, getActiveNightEvent, resolveRoom08NightEvent, getMaintenanceSurcharge, getMaintenanceWarnings, isCameraSignalLost, repairMaintenance, MAINTENANCE_REPAIR_COST, MAINTENANCE_PATCH_COST, ROOM_CLEANING_COST, ROOM_CLEANING_MINUTES, MAINTENANCE_PATCH_MINUTES, MAINTENANCE_REPAIR_MINUTES, washLaundry, discoverEvidence, inspectCamera, inspectGuest, recordCameraFigure, recordResidentMovement, recordResidentCorridorMovement, getResidentCorridorRoom, resolveResidentCorridorEncounter, isRoomLightOn, toggleRoomLight, checkResidentRoomDoor, guestGreeting, confrontGuestLie, getGuestRequest, resolveGuestRequest, getRoomServiceIssue, resolveRoomServiceIssue, getResidentForRoom, getResidentDialogue, resolveResidentConversation, loadGame, takeInventoryItem, useInventoryItem, canUseInventoryItem,
  inspectRoom08, resolveGuest, guestArrivalMinute, resolveNightEvent, resolveGuestNightIncident, resolveMaintenanceNightEvent, resolvePhoneWhisper, resolveParkingFigure, recordNightPatrol, triggerParkingEvent, verifyGuestDocuments, guestDocumentAssessment, questionGuestAboutObservation, askOpeningQuestion, askRegularGuestQuestion, inspectLaundryShelf, guestForShift, guests, pressGuestContradiction, resolveConfessionEcho, getConfessionEchoEvent, isRegularGuest
} from './engine';

function simulateEconomyPolicy(acceptSuspicious: boolean, shifts = 5) {
  let state = createInitialState();
  let lowestBalance = state.money;
  let accepted = 0;
  let refused = 0;
  let suspiciousAccepted = 0;

  for (let day = 0; day < shifts; day += 1) {
    for (let guestIndex = 0; guestIndex < 6; guestIndex += 1) {
      if (!state.guest) break;
      const guest = state.guest;
      const canAccept = (!guest.suspicious || acceptSuspicious) &&
        Object.values(state.rooms).some(status => status === 'free') &&
        state.rooms[guest.room] === 'free';
      const result = resolveGuest(verifyGuestDocuments(state), canAccept ? 'accept' : 'refuse');
      expect(result.error).toBeUndefined();
      state = result.state;
      if (state.nextGuestMinute !== null) state = advanceDayTime(state, state.nextGuestMinute - state.shiftMinute);
      if (canAccept) {
        accepted += 1;
        if (guest.suspicious) suspiciousAccepted += 1;
      } else {
        refused += 1;
      }
      lowestBalance = Math.min(lowestBalance, state.money);
    }

    state = advanceShift(state);
    state = advanceShift(state);
    lowestBalance = Math.min(lowestBalance, state.money);

    for (const [roomId, status] of Object.entries(state.rooms)) {
      if (status !== 'dirty') continue;
      while (state.cleanLaundry < 1 && state.dirtyLaundry > 0 && state.money >= 3) {
        const washed = washLaundry(state);
        if (washed.error) break;
        state = washed.state;
      }
      if (state.cleanLaundry < 1 || state.money < ROOM_CLEANING_COST) break;
      state = cleanRoom(state, roomId);
      lowestBalance = Math.min(lowestBalance, state.money);
    }
  }

  return { state, lowestBalance, accepted, refused, suspiciousAccepted };
}

describe('THE MOTEL game loop', () => {
  it('starts with the first guest and a clean initial state', () => {
    const state = createInitialState();
    expect(state.day).toBe(1);
    expect(state.guest?.id).toBe('evelyn');
    expect(state.rooms['04']).toBe('free');
  });

  it('mixes three story visitors with three ordinary paying guests every shift', () => {
    const firstDay = Array.from({ length: 6 }, (_, index) => guestForShift(1, index));
    const secondDay = Array.from({ length: 6 }, (_, index) => guestForShift(2, index));
    expect(firstDay).toHaveLength(6);
    expect(new Set(firstDay.map(guest => guest?.id)).size).toBe(6);
    expect(firstDay.filter(guest => guest && isRegularGuest(guest))).toHaveLength(3);
    expect(firstDay.filter(guest => guest && !isRegularGuest(guest))).toHaveLength(3);
    expect(secondDay[0]?.id).toBe('bell');
    expect(guestForShift(1, 6)).toBeNull();
  });

  it('treats June and Nora as high-paying suspicious guests even though their IDs are valid', () => {
    const initial = createInitialState();
    const june = guests.find(guest => guest.id === 'june')!;
    const nora = guests.find(guest => guest.id === 'nora')!;
    expect(june.suspicious).toBe(true);
    expect(nora.suspicious).toBe(true);
    expect(june.price).toBe(58);
    expect(nora.price).toBe(52);
    expect(guestDocumentAssessment(june)).toContain('подлинным');
    expect(guestDocumentAssessment(nora)).toContain('подлинным');

    const juneRefused = resolveGuest(verifyGuestDocuments({ ...initial, guest: june }), 'refuse');
    expect(juneRefused.state.money).toBe(initial.money);
    expect(juneRefused.state.flags).toContain('guest-june-refused');

    const noraAccepted = resolveGuest(verifyGuestDocuments({ ...initial, guest: nora }), 'accept');
    expect(noraAccepted.state.money).toBe(initial.money + 52);
    expect(noraAccepted.state.roomResidents['06']).toBe('nora');
    expect(noraAccepted.state.flags).toContain('guest-nora-admitted');
  });

  it('makes a suspicious check-in a real financial trade-off with a recorded overnight risk', () => {
    const initial = createInitialState();
    const bell = guests.find(guest => guest.id === 'bell')!;
    expect(bell.suspicious).toBe(true);
    expect(bell.price).toBeGreaterThan(guests.find(guest => guest.id === 'regular-daniel')!.price);
    const checked = verifyGuestDocuments({ ...initial, guest: bell });
    const admitted = resolveGuest(checked, 'accept');
    expect(admitted.error).toBeUndefined();
    expect(admitted.state.money).toBe(initial.money + 65);
    expect(admitted.state.roomResidents['07']).toBe('bell');
    expect(admitted.state.flags).toContain('guest-bell-admitted');
    const night = { ...admitted.state, night: true, nightMinute: 27 * 60, resolvedEvents: ['phone-whisper', 'confession-echo', 'resident-movement', 'resident-corridor', 'parking-figure', 'june-suitcase', 'nora-knock'] };
    const incident = advanceNightTime(night, 15);
    expect(incident.event?.id).toBe('room-knock');
    expect(incident.event?.title).toContain('номера 07');
  });

  it('makes refusing a suspicious high-paying guest forfeit the offered money', () => {
    const initial = createInitialState();
    const bell = guests.find(guest => guest.id === 'bell')!;
    const checked = verifyGuestDocuments({ ...initial, guest: bell });
    const refused = resolveGuest(checked, 'refuse');
    expect(refused.error).toBeUndefined();
    expect(refused.state.money).toBe(initial.money);
    expect(refused.state.flags).toContain('refused-stranger');
    expect(refused.state.roomResidents['07']).toBeUndefined();
  });

  it('keeps ordinary guests uneventful: payment only, no requests, service chores or investigation clues', () => {
    const initial = createInitialState();
    const guest = guestForShift(1, 3)!;
    expect(isRegularGuest(guest)).toBe(true);
    const state = { ...initial, guest };
    expect(inspectGuest(state).evidence).toHaveLength(0);
    expect(getGuestRequest(guest)).toBeNull();
    const checked = verifyGuestDocuments(state);
    const result = resolveGuest(checked, 'accept');
    expect(result.error).toBeUndefined();
    expect(result.state.money).toBe(initial.money + guest.price);
    expect(result.state.roomResidents[guest.room]).toBe(guest.id);
    expect(result.state.serviceIssues).toHaveLength(0);
  });

  it('lets ordinary returning guests remember previous stays without gaining story incidents', () => {
    const regular = guests.find(isRegularGuest)!;
    const initial = createInitialState();
    const trustedReturn = {
      ...initial,
      day: 2,
      guestMemory: {
        [regular.id]: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 2, wasInspected: false, documentsChecked: false }
      }
    };
    expect(guestGreeting(trustedReturn, regular)).toContain('Снова у вас');
    const refusedReturn = {
      ...initial,
      day: 3,
      guestMemory: {
        [regular.id]: { visits: 1, lastOutcome: 'refused' as const, lastDay: 1, trust: -2, wasInspected: false, documentsChecked: true }
      }
    };
    expect(guestGreeting(refusedReturn, regular)).toContain('не пустили меня');
    expect(isRegularGuest(regular)).toBe(true);
  });

  it('gives Robert a small ordinary request and records the response without changing suspicion or money', () => {
    const base = createInitialState();
    const robert = { ...base, guest: guests.find(guest => guest.id === 'regular-robert')! };
    const request = getGuestRequest(robert.guest!);
    expect(request?.id).toBe('borrow-a-pen');
    expect(request?.cost).toBe(0);
    const fulfilled = resolveGuestRequest(robert, 'fulfill');
    expect(fulfilled.error).toBeUndefined();
    expect(fulfilled.state.flags).toContain('guest-request-regular-robert-borrow-a-pen-fulfilled');
    expect(fulfilled.state.journal[0].text).toContain('одолжил Роберту ручку');
    expect(fulfilled.state.money).toBe(base.money);
    expect(fulfilled.state.guest?.suspicious).toBe(false);
    expect(fulfilled.state.evidence).toEqual([]);
    expect(resolveGuestRequest(fulfilled.state, 'decline').error).toMatch(/уже ответил/i);
    expect(loadGame(JSON.stringify(fulfilled.state)).flags).toContain('guest-request-regular-robert-borrow-a-pen-fulfilled');
  });

  it('allows an ordinary returning guest to trigger the shared resident movement incident', () => {
    const guest = guestForShift(1, 3)!;
    const state = {
      ...createInitialState(),
      night: true,
      nightMinute: 24 * 60 + 10,
      rooms: { ...createInitialState().rooms, [guest.room]: 'occupied' as const },
      roomResidents: { [guest.room]: guest.id }
    };
    const result = advanceNightTime(state, 20);
    expect(result.event?.id).toBe('resident-movement');
    expect(result.event?.title).toContain(guest.room);
  });

  it('gives the new visitors individual clues, testimony and requests', () => {
    const base = createInitialState();
    const june = { ...base, guest: guests.find(guest => guest.id === 'june')! };
    const frank = { ...base, guest: guests.find(guest => guest.id === 'frank')! };
    const nora = { ...base, guest: guests.find(guest => guest.id === 'nora')! };
    expect(inspectGuest(june).evidence[0].detail).toContain('чемодан');
    expect(questionGuestAboutObservation(inspectGuest(june)).response).toContain('багаж');
    expect(getGuestRequest(june.guest!)?.id).toBe('keep-luggage-closed');
    expect(inspectGuest(frank).evidence[0].detail).toContain('краски');
    const frankInspected = inspectGuest(frank);
    const frankTrusted = { ...frankInspected, guestMemory: { frank: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 0, trust: 2, wasInspected: false, documentsChecked: false } } };
    expect(questionGuestAboutObservation(frankTrusted).response).toContain('дверь');
    expect(getGuestRequest(frank.guest!)?.id).toBe('wake-early');
    expect(inspectGuest(nora).evidence[0].detail).toContain('ключ');
    const noraInspected = inspectGuest(nora);
    const noraTrusted = { ...noraInspected, guestMemory: { nora: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 0, trust: 2, wasInspected: false, documentsChecked: false } } };
    expect(questionGuestAboutObservation(noraTrusted).response).toContain('шестой номер');
    expect(getGuestRequest(nora.guest!)?.id).toBe('room-six');
  });

  it("triggers guest-specific night incidents and stores the player's consequences", () => {
    const makeResident = (id: 'june' | 'frank' | 'nora', room: string, minute: number, promiseFlag: string) => ({
      ...createInitialState(),
      night: true,
      nightMinute: minute,
      rooms: { ...createInitialState().rooms, [room]: 'occupied' as const },
      roomResidents: { [room]: id },
      guestMemory: { [id]: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 0, wasInspected: false, documentsChecked: true, lastRoom: room } },
      flags: [promiseFlag]
    });

    const juneStart = makeResident('june', '05', 26 * 60 + 15, 'guest-request-june-keep-luggage-closed-fulfilled');
    const juneEvent = advanceNightTime(juneStart, 10);
    expect(juneEvent.event?.id).toBe('june-suitcase');
    const juneResult = resolveGuestNightIncident(juneEvent.state, 'open');
    expect(juneResult.flags).toContain('june-promise-broken');
    expect(juneResult.evidence[0].id).toBe('june-suitcase-1');
    expect(juneResult.guestMemory.june.trust).toBe(-2);

    const frankStart = makeResident('frank', '03', 27 * 60 + 35, 'guest-request-frank-wake-early-fulfilled');
    const frankEvent = advanceNightTime(frankStart, 10);
    expect(frankEvent.event?.id).toBe('frank-engine');
    const frankResult = resolveGuestNightIncident(frankEvent.state, 'ignore');
    expect(frankResult.flags).toContain('frank-promise-broken');
    expect(frankResult.guestMemory.frank.trust).toBe(-1);

    const noraStart = makeResident('nora', '06', 26 * 60 + 45, 'guest-request-nora-room-six-fulfilled');
    const noraEvent = advanceNightTime(noraStart, 10);
    expect(noraEvent.event?.id).toBe('nora-knock');
    const noraResult = resolveGuestNightIncident(noraEvent.state, 'leave');
    expect(noraResult.flags).not.toContain('nora-promise-broken');
    expect(noraResult.guestMemory.nora.trust).toBe(1);
    expect(noraResult.evidence[0].id).toBe('nora-knock-1');
  });

  it('makes returning guests remember the outcome of their previous night', () => {
    const base = createInitialState();
    const june = { ...base, day: 4, guestMemory: { june: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 1, wasInspected: false, documentsChecked: true } }, flags: ['june-promise-broken'] };
    const frank = { ...base, day: 4, guestMemory: { frank: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 0, wasInspected: false, documentsChecked: true } }, flags: ['frank-woken'] };
    const nora = { ...base, day: 4, guestMemory: { nora: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 1, wasInspected: false, documentsChecked: true } }, flags: ['nora-door-left'] };
    expect(guestGreeting(june, guests.find(item => item.id === 'june')!)).toContain('чемодан');
    expect(guestGreeting(frank, guests.find(item => item.id === 'frank')!)).toContain('разбудили');
    expect(guestGreeting(nora, guests.find(item => item.id === 'nora')!)).toContain('не открыли');
  });

  it('reveals a guest confession only when the player has earned enough trust', () => {
    const base = createInitialState();
    const trusted = {
      ...base,
      inspected: true,
      flags: ['guest-observed-evelyn-1', 'guest-questioned-evelyn-1'],
      guestMemory: { evelyn: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 1, wasInspected: true, documentsChecked: true } }
    };
    const result = pressGuestContradiction(trusted);
    expect(result.error).toBeUndefined();
    expect(result.state.flags).toContain('guest-confronted-evelyn-1');
    expect(result.state.evidence[0].id).toBe('guest-confession-evelyn-1');
    expect(result.response).toContain('оказалась внутри');
  });

  it('makes premature accusations backfire and prevents repeating the confrontation', () => {
    const base = createInitialState();
    const wary = {
      ...base,
      inspected: true,
      flags: ['guest-observed-evelyn-1', 'guest-questioned-evelyn-1'],
      guestMemory: { evelyn: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 0, wasInspected: true, documentsChecked: true } }
    };
    const result = pressGuestContradiction(wary);
    expect(result.state.flags).toContain('guest-confronted-evelyn-1');
    expect(result.state.evidence.some(item => item.id === 'guest-confession-evelyn-1')).toBe(false);
    expect(result.state.guestMemory.evelyn.trust).toBe(-1);
    expect(pressGuestContradiction(result.state).error).toContain('уже потребовал');
  });

  it('distinguishes a long absence from a next-day return in guest greetings', () => {
    const base = createInitialState();
    const memory = { visits: 2, lastOutcome: 'refused' as const, lastDay: 1, trust: -2, wasInspected: false, documentsChecked: false };
    const returnedAfterDays = { ...base, day: 4, guestMemory: { evelyn: memory } };
    const nextDay = { ...base, day: 2, guestMemory: { evelyn: memory } };
    expect(guestGreeting(returnedAfterDays, guests.find(item => item.id === 'evelyn')!)).toContain('Прошло 3 дня');
    expect(guestGreeting(nextDay, guests.find(item => item.id === 'evelyn')!)).toContain('не рады');
  });

  it('does not resolve a guest night incident through the ordinary event dismissal', () => {
    const state = {
      ...createInitialState(),
      night: true,
      nightMinute: 26 * 60 + 20,
      activeEvent: 'june-suitcase',
      guestMemory: { june: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 0, wasInspected: false, documentsChecked: true } }
    };
    const unchanged = resolveGuestNightIncident(state, 'wake');
    expect(unchanged.activeEvent).toBe('june-suitcase');
    expect(unchanged.evidence).toHaveLength(0);
  });

  it('turns a guest inspection into a one-time persistent clue', () => {
    const initial = createInitialState();
    const inspected = inspectGuest(initial);
    expect(inspected.inspected).toBe(true);
    expect(inspected.evidence[0].id).toBe('guest-observed-evelyn-1');
    expect(inspected.evidence[0].detail).toContain('влажного следа');
    expect(inspected.journal[0].text).toContain('Эвелин');
    const repeated = inspectGuest(inspected);
    expect(repeated.evidence.filter(item => item.id === 'guest-observed-evelyn-1')).toHaveLength(1);
    expect(loadGame(JSON.stringify(inspected)).evidence[0].id).toBe('guest-observed-evelyn-1');
  });

  it('records different physical observations for Bell and Miller', () => {
    const initial = createInitialState();
    const bell = inspectGuest({ ...initial, guest: { ...initial.guest!, id: 'bell', name: 'Мистер Белл' } });
    const miller = inspectGuest({ ...initial, guest: { ...initial.guest!, id: 'miller', name: 'Томас Миллер' } });
    expect(bell.evidence[0].detail).toContain('отражение его пальцев');
    expect(miller.evidence[0].detail).toContain('02:17');
  });

  it('lets the player question a guest about an observed anomaly once per day', () => {
    const inspected = inspectGuest(createInitialState());
    const questioned = questionGuestAboutObservation(inspected);
    expect(questioned.error).toBeUndefined();
    expect(questioned.response).toContain('не обязана объяснять');
    expect(questioned.state.evidence[0].id).toBe('guest-response-evelyn-1');
    expect(questionGuestAboutObservation(questioned.state).error).toMatch(/уже спрашивал/i);
    expect(loadGame(JSON.stringify(questioned.state)).evidence[0].id).toBe('guest-response-evelyn-1');
  });

  it('changes a guest answer when remembered trust is high or negative', () => {
    const inspected = inspectGuest(createInitialState());
    const trusted = questionGuestAboutObservation({ ...inspected, guestMemory: { evelyn: { visits: 1, lastOutcome: 'accepted', lastDay: 0, trust: 2, wasInspected: false, documentsChecked: false } } });
    const wary = questionGuestAboutObservation({ ...inspected, guestMemory: { evelyn: { visits: 1, lastOutcome: 'refused', lastDay: 0, trust: -1, wasInspected: false, documentsChecked: false } } });
    expect(trusted.response).toContain('уже была внутри');
    expect(wary.response).toContain('Не смотрите на пол');
  });

  it('requires document verification before check-in and then advances to the next guest', () => {
    const initial = createInitialState();
    expect(resolveGuest(initial, 'accept').error).toMatch(/документы/i);
    const verified = verifyGuestDocuments(initial);
    const result = resolveGuest(verified, 'accept');
    expect(result.error).toBeUndefined();
    expect(result.state.rooms['04']).toBe('occupied');
    expect(result.state.money).toBe(154);
    expect(result.state.guest).toBeNull();
    expect(result.state.nextGuestMinute).toBe(19 * 60 + 25);
    expect(advanceDayTime(result.state, result.state.nextGuestMinute! - result.state.shiftMinute).guest?.id).toBe('bell');
  });

  it('assigns a returning guest to another prepared room when their preferred room is dirty', () => {
    const first = createInitialState();
    const admitted = resolveGuest(verifyGuestDocuments(first), 'accept').state;
    const morning = advanceShift(advanceShift(admitted));
    expect(morning.rooms['04']).toBe('dirty');
    expect(morning.guest?.id).toBe('bell');
    expect(morning.guest?.room).toBe('07');
    const bellAdmitted = resolveGuest(verifyGuestDocuments(morning), 'accept');
    expect(bellAdmitted.error).toBeUndefined();
    const waitingWithDirtyPreferredRoom = advanceDayTime(loadGame(JSON.stringify({
      ...bellAdmitted.state,
      rooms: { ...bellAdmitted.state.rooms, '02': 'dirty' as const }
    })), bellAdmitted.state.nextGuestMinute! - bellAdmitted.state.shiftMinute);
    expect(waitingWithDirtyPreferredRoom.guest?.id).toBe('miller');
    expect(waitingWithDirtyPreferredRoom.guest?.room).toBe('01');
    const nextGuestAdmitted = resolveGuest(verifyGuestDocuments(waitingWithDirtyPreferredRoom), 'accept');
    expect(nextGuestAdmitted.error).toBeUndefined();
    expect(nextGuestAdmitted.state.rooms['01']).toBe('occupied');
  });

  it('returns an accepted repeat guest to their previous room when it is free', () => {
    const initial = createInitialState();
    const memory = {
      miller: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 2, wasInspected: false, documentsChecked: true, lastRoom: '01' }
    };
    const returned = guestForShift(1, 2, initial.rooms, memory);
    expect(returned?.id).toBe('miller');
    expect(returned?.room).toBe('01');
    const occupiedLastRoom = { ...initial.rooms, '01': 'occupied' as const };
    const fallback = guestForShift(1, 2, occupiedLastRoom, memory);
    expect(fallback?.room).toBe('02');
    const refusedMemory = {
      miller: { ...memory.miller, lastOutcome: 'refused' as const }
    };
    const afterRefusal = guestForShift(1, 2, initial.rooms, refusedMemory);
    expect(afterRefusal?.room).toBe('02');
  });

  it('repairs a saved waiting guest assignment when their old room is no longer available', () => {
    const initial = createInitialState();
    const stale = { ...initial, guest: { ...initial.guest!, room: '04' }, rooms: { ...initial.rooms, '04': 'dirty' as const } };
    const restored = loadGame(JSON.stringify(stale));
    expect(restored.guest?.room).toBe('01');
  });

  it('reassigns the waiting guest after a room is cleaned', () => {
    const initial = createInitialState();
    const waiting = { ...initial, rooms: { ...initial.rooms, '04': 'dirty' as const }, guest: { ...initial.guest!, room: '04' } };
    const cleaned = cleanRoom(waiting, '04');
    expect(cleaned.rooms['04']).toBe('free');
    expect(cleaned.guest?.room).toBe('04');
  });

  it('blocks check-in when every room is occupied or dirty', () => {
    const initial = createInitialState();
    const full = { ...initial, rooms: Object.fromEntries(Object.keys(initial.rooms).map(id => [id, id === '04' ? 'occupied' : 'dirty'])) as typeof initial.rooms };
    const verifiedFull = verifyGuestDocuments(full);
    const result = resolveGuest(verifiedFull, 'accept');
    expect(result.error).toMatch(/свободных подготовленных номеров нет/i);
    expect(result.state).toBe(verifiedFull);
  });

  it('keeps suspicious guest decisions consequential', () => {
    const initial = createInitialState();
    const suspiciousGuest = { ...initial, guest: { ...initial.guest!, id: 'bell', name: 'Мистер Белл', suspicious: true } };
    const state = resolveGuest(suspiciousGuest, 'refuse').state;
    expect(state.flags).toContain('refused-stranger');
    expect(state.flags).toContain('guest-bell-refused');
    expect(state.money).toBe(126);
  });

  it('lets guests make one-time service requests with cash and trust consequences', () => {
    const initial = createInitialState();
    const evelyn = getGuestRequest(initial.guest!);
    expect(evelyn?.id).toBe('discretion');
    const promised = resolveGuestRequest(initial, 'fulfill');
    expect(promised.state.flags).toContain('guest-request-evelyn-discretion-fulfilled');
    const admitted = resolveGuest(verifyGuestDocuments(promised.state), 'accept').state;
    expect(admitted.guestMemory.evelyn.trust).toBe(1);
    expect(resolveGuestRequest(promised.state, 'decline').error).toMatch(/уже ответил/i);

    const miller = { ...initial, guest: { ...initial.guest!, id:'miller', name:'Thomas Miller', room:'02', price:24 } };
    const served = resolveGuestRequest(miller, 'fulfill');
    expect(served.state.money).toBe(initial.money - 3);
    expect(served.state.flags).toContain('guest-request-miller-coffee-fulfilled');
    expect(resolveGuest(verifyGuestDocuments(served.state), 'accept').state.guestMemory.miller.trust).toBe(1);
    const broke = { ...miller, money:2 };
    expect(resolveGuestRequest(broke, 'fulfill').error).toMatch(/не хватает денег/i);
    expect(broke.money).toBe(2);

    const refused = resolveGuestRequest(initial, 'decline');
    expect(resolveGuest(verifyGuestDocuments(refused.state), 'accept').state.guestMemory.evelyn.trust).toBe(-1);
  });

  it('remembers when a guest service issue was resolved and reflects it on their return', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const resolved = resolveRoomServiceIssue(admitted, '04').state;
    expect(resolved.guestMemory.evelyn.lastServiceOutcome).toBe('resolved');
    const returning = { ...resolved, day: 7, guest: guests.find(guest => guest.id === 'evelyn')! };
    expect(guestGreeting(returning, returning.guest!)).toMatch(/не оставили меня с этой проблемой/i);
    expect(loadGame(JSON.stringify(resolved)).guestMemory.evelyn.lastServiceOutcome).toBe('resolved');
  });

  it('remembers an ignored complaint across checkout and changes the returning guest greeting', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const morning = advanceShift(advanceShift(admitted));
    expect(morning.guestMemory.evelyn.lastServiceOutcome).toBe('missed');
    const returningGuest = guests.find(guest => guest.id === 'evelyn')!;
    const returning = { ...morning, guest: returningGuest };
    expect(guestGreeting(returning, returningGuest)).toMatch(/так и не пришли/i);
    expect(loadGame(JSON.stringify(morning)).guestMemory.evelyn.lastServiceOutcome).toBe('missed');
  });

  it('safely migrates old guest memories without a service outcome', () => {
    const legacy = { ...createInitialState(), guestMemory: { evelyn: {
      visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 1, wasInspected: false, documentsChecked: true
    } } };
    expect(loadGame(JSON.stringify(legacy)).guestMemory.evelyn.lastServiceOutcome).toBeUndefined();
    const invalid = { ...legacy, guestMemory: { evelyn: { ...legacy.guestMemory.evelyn, lastServiceOutcome: 'unknown' } } };
    expect(loadGame(JSON.stringify(invalid)).guestMemory.evelyn.lastServiceOutcome).toBeUndefined();
  });

  it('creates a room service issue after check-in and resolves it through the room object', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const issue = getRoomServiceIssue(admitted, '04');
    expect(issue?.title).toBe('В номере холодно');
    expect(issue?.targetObject).toBe('bed');
    const resolved = resolveRoomServiceIssue(admitted, '04');
    expect(resolved.error).toBeUndefined();
    expect(resolved.state.money).toBe(admitted.money - 2);
    expect(getRoomServiceIssue(resolved.state, '04')).toBeNull();
    expect(resolved.state.serviceIssues[0].status).toBe('resolved');
    expect(resolved.state.guestMemory.evelyn.trust).toBe(1);
    expect(loadGame(JSON.stringify(resolved.state)).serviceIssues[0].status).toBe('resolved');
  });

  it('tracks the exact guest assigned to each occupied room', () => {
    const initial = createInitialState();
    const admitted = resolveGuest({ ...initial, docs: true }, 'accept').state;
    expect(admitted.roomResidents['04']).toBe('evelyn');
    expect(getResidentForRoom(admitted, '04')?.id).toBe('evelyn');
  });

  it('clears room-to-guest assignments when residents check out at dawn', () => {
    const initial = createInitialState();
    const admitted = resolveGuest({ ...initial, docs: true }, 'accept').state;
    const morning = advanceShift(advanceShift(admitted));
    expect(morning.rooms['04']).toBe('dirty');
    expect(morning.roomResidents).toEqual({});
    expect(getResidentForRoom(morning, '04')).toBeNull();
  });

  it('migrates room resident assignments from service history in older saves', () => {
    const initial = createInitialState();
    const admitted = resolveGuest({ ...initial, docs: true }, 'accept').state;
    const legacy = { ...admitted } as Partial<typeof admitted>;
    delete legacy.roomResidents;
    const restored = loadGame(JSON.stringify(legacy));
    expect(restored.roomResidents['04']).toBe('evelyn');
    expect(getResidentForRoom(restored, '04')?.id).toBe('evelyn');
  });

  it('restores resident identity in older saves that already have occupied rooms', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const old = { ...admitted } as Record<string, unknown>;
    delete old.serviceIssues;
    const restored = loadGame(JSON.stringify(old));
    expect(getResidentForRoom(restored, '04')?.id).toBe('evelyn');
    expect(getRoomServiceIssue(restored, '04')).toBeNull();
  });

  it('schedules a resident-specific movement incident at 00:20 only when a room is occupied', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const night = { ...admitted, night: true, nightMinute: 24 * 60 };
    const result = advanceNightTime(night, 20);
    expect(result.event?.id).toBe('resident-movement');
    expect(result.event?.title).toContain('04');
    expect(result.state.flags).toContain('resident-movement-room-04');
    expect(result.state.nightMinute).toBe(24 * 60 + 20);

    const empty = { ...createInitialState(), night: true, nightMinute: 24 * 60 };
    expect(advanceNightTime(empty, 20).event).toBeNull();
  });

  it('toggles a room light at night and persists the state in game flags', () => {
    const initial = { ...createInitialState(), night: true, nightMinute: 24 * 60 + 10 };
    expect(isRoomLightOn(initial, '04')).toBe(true);
    const dark = toggleRoomLight(initial, '04');
    expect(isRoomLightOn(dark, '04')).toBe(false);
    expect(dark.flags).toContain('room-light-off-04');
    expect(dark.journal[0].text).toMatch(/выключил свет/i);
    const lit = toggleRoomLight(dark, '04');
    expect(isRoomLightOn(lit, '04')).toBe(true);
    expect(lit.flags).not.toContain('room-light-off-04');
  });

  it('makes a resident react differently to light depending on trust', () => {
    const trusted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const trustedNight = { ...trusted, night: true, nightMinute: 24 * 60 + 10, guestMemory: { ...trusted.guestMemory, evelyn: { ...trusted.guestMemory.evelyn, trust: 2 } } };
    expect(toggleRoomLight(trustedNight, '04').journal[0].text).toMatch(/не увидит нас/i);
    const waryNight = { ...trustedNight, guestMemory: { ...trustedNight.guestMemory, evelyn: { ...trustedNight.guestMemory.evelyn, trust: -2 } } };
    expect(toggleRoomLight(waryNight, '04').journal[0].text).toMatch(/удар/i);
  });

  it('does not let evening light switches alter the night-light state', () => {
    const evening = createInitialState();
    expect(toggleRoomLight(evening, '04')).toEqual(evening);
    expect(isRoomLightOn(evening, '04')).toBe(true);
  });

  it('reacts to checking the room door according to trust and lighting', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const night = { ...admitted, night: true, nightMinute: 24 * 60 + 10 };
    const dark = toggleRoomLight(night, '04');
    const trusted = { ...dark, guestMemory: { ...dark.guestMemory, evelyn: { ...dark.guestMemory.evelyn, trust: 2 } } };
    const result = checkResidentRoomDoor(trusted, '04');
    expect(result.error).toBeUndefined();
    expect(result.state.journal[0].text).toMatch(/не открывай/i);
    expect(result.state.flags).toContain('room-door-checked-1-04');
    expect(checkResidentRoomDoor(result.state, '04').error).toMatch(/уже проверял/i);
  });

  it('changes the door response for a hostile resident when the room light is on', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const hostile = { ...admitted, night: true, nightMinute: 24 * 60 + 10, guestMemory: { ...admitted.guestMemory, evelyn: { ...admitted.guestMemory.evelyn, trust: -2 } } };
    const result = checkResidentRoomDoor(hostile, '04');
    expect(result.state.journal[0].text).toMatch(/ключом по скважине/i);
  });

  it('brings an occupied resident into the corridor at 01:10 after the room movement incident', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const first = advanceNightTime({ ...admitted, night: true, nightMinute: 24 * 60 }, 20);
    const afterFirst = resolveNightEvent(first.state);
    const corridor = advanceNightTime(afterFirst, 50);
    expect(corridor.event?.id).toBe('resident-corridor');
    expect(corridor.state.flags).toContain('resident-corridor-room-04');
    expect(getResidentCorridorRoom(corridor.state)).toBe('04');
    expect(corridor.state.nightMinute).toBe(25 * 60 + 10);
  });

  it('lets an ordinary returning guest trigger the linked room-movement and corridor incidents', () => {
    const regular = guests.find(guest => guest.id === 'regular-margaret')!;
    const admitted = resolveGuest(verifyGuestDocuments({ ...createInitialState(), guest: regular }), 'accept').state;
    const wary = {
      ...admitted,
      guestMemory: { ...admitted.guestMemory, [regular.id]: { ...admitted.guestMemory[regular.id], trust: -2 } }
    };
    const movement = advanceNightTime({ ...wary, night: true, nightMinute: 24 * 60 }, 20);
    expect(movement.event?.id).toBe('resident-movement');
    expect(movement.event?.title).toContain(regular.room);
    expect(movement.event?.description).toContain('задом наперёд');

    const afterMovement = resolveNightEvent(movement.state);
    const corridor = advanceNightTime(afterMovement, 50);
    expect(corridor.event?.id).toBe('resident-corridor');
    expect(corridor.event?.title).toContain(regular.room);
    expect(corridor.event?.description).toContain('следы, ведущие к запертой двери');
    expect(getResidentCorridorRoom(corridor.state)).toBe(regular.room);
  });

  it('does not create a corridor presence without an occupied resident and the earlier incident', () => {
    const empty = { ...createInitialState(), night: true, nightMinute: 25 * 60 };
    expect(advanceNightTime(empty, 20).event).toBeNull();
    const noIncident = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const atOne = { ...noIncident, night: true, nightMinute: 25 * 60 };
    expect(advanceNightTime(atOne, 20).event).toBeNull();
  });

  it('resolves a corridor encounter once and reacts to resident trust', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const present = { ...admitted, night: true, nightMinute: 25 * 60 + 10, flags: [...admitted.flags, 'resident-movement-room-04', 'resident-corridor-room-04'], guestMemory: { ...admitted.guestMemory, evelyn: { ...admitted.guestMemory.evelyn, trust: 2 } } };
    const result = resolveResidentCorridorEncounter(present, '04', 'approach');
    expect(result.error).toBeUndefined();
    expect(result.state.flags).toContain('resident-corridor-handled-1-04');
    expect(result.state.guestMemory.evelyn.trust).toBe(3);
    expect(result.state.journal[0].text).toMatch(/Хорошо, что это ты/i);
    expect(resolveResidentCorridorEncounter(result.state, '04', 'wait').error).toMatch(/уже пережил/i);
  });

  it('records the corridor silhouette from the inspected hallway camera only once', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const present = { ...admitted, night: true, nightMinute: 25 * 60 + 10, flags: [...admitted.flags, 'resident-movement-room-04', 'resident-corridor-room-04'] };
    expect(recordResidentCorridorMovement(present, '04')).toEqual(present);
    const viewed = inspectCamera(present, 'hall');
    const recorded = recordResidentCorridorMovement(viewed, '04');
    expect(recorded.flags).toContain('camera-recorded-resident-corridor');
    expect(recorded.evidence[0].id).toBe('camera-resident-corridor-04');
    expect(recordResidentCorridorMovement(recorded, '04')).toEqual(recorded);
  });

  it('records resident movement from the hallway camera once, after the feed is inspected', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const incident = advanceNightTime({ ...admitted, night: true, nightMinute: 24 * 60 }, 20).state;
    expect(recordResidentMovement(incident, '04')).toEqual(incident);
    const viewed = inspectCamera(incident, 'hall');
    const recorded = recordResidentMovement(viewed, '04');
    expect(recorded.flags).toContain('camera-recorded-resident-movement');
    expect(recorded.evidence[0].id).toBe('camera-resident-movement-04');
    expect(recordResidentMovement(recorded, '04')).toEqual(recorded);
  });

  it('saves guest-specific details when the hallway camera records a returning resident', () => {
    const cases = [
      { id: 'regular-margaret', room: '01', clue: 'бумажный пакет' },
      { id: 'regular-daniel', room: '02', clue: 'провод наушников' },
      { id: 'regular-robert', room: '03', clue: 'три тяжёлых шага' },
      { id: 'regular-susan', room: '08', clue: 'отражение в стекле' },
      { id: 'regular-linda', room: '05', clue: 'коробка с посудой' }
    ];
    for (const guest of cases) {
      const initial = createInitialState();
      const state = {
        ...initial,
        night: true,
        rooms: { ...initial.rooms, [guest.room]: 'occupied' as const },
        roomResidents: { [guest.room]: guest.id },
        flags: ['resident-movement-room-' + guest.room, 'camera-viewed-hall', 'camera-viewed-1-hall']
      };
      const recorded = recordResidentMovement(state, guest.room);
      expect(recorded.evidence[0].detail).toContain(guest.clue);
      expect(recorded.flags).toContain('camera-recorded-resident-movement');
    }
  });

  it('lets a returning guest react to their own CCTV anomaly', () => {
    const initial = createInitialState();
    const state = {
      ...initial,
      night: true,
      rooms: { ...initial.rooms, '01': 'occupied' as const },
      roomResidents: { '01': 'regular-margaret' },
      flags: ['resident-movement-room-01', 'camera-viewed-hall', 'camera-viewed-1-hall'],
      guestMemory: {
        'regular-margaret': { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 2, wasInspected: true, documentsChecked: true }
      }
    };
    const recorded = recordResidentMovement(state, '01');
    expect(getResidentDialogue(recorded, '01')).toContain('песню я не пела');
    const questioned = resolveResidentConversation(recorded, '01', 'ask');
    expect(questioned.state.journal[0].text).toContain('Маргарет призналась');
    expect(questioned.state.flags).toContain('resident-movement-admitted-guest-regular-margaret');
  });

  it('changes the resident conversation after the player finds the night movement trace', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const incident = advanceNightTime({ ...admitted, night: true, nightMinute: 24 * 60 }, 20).state;
    const trace = discoverEvidence(incident, {
      id: 'resident-movement-room-04',
      title: 'Следы внутри номера 04',
      detail: 'Влажные следы у кровати.',
      location: 'Номер 04 · кровать'
    });
    expect(getResidentDialogue(trace, '04')).toMatch(/Это не мои следы/i);
    const questioned = resolveResidentConversation(trace, '04', 'ask');
    expect(questioned.state.flags).toContain('resident-movement-discussed-1-04');
    expect(questioned.state.flags).toContain('resident-movement-denied-04');
    expect(questioned.state.journal[0].text).toMatch(/отверг объяснение/i);
  });

  it('remembers the resident confrontation when the same guest returns', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const trusted = { ...admitted, guestMemory: { ...admitted.guestMemory, evelyn: { ...admitted.guestMemory.evelyn, trust: 2 } } };
    const incident = advanceNightTime({ ...trusted, night: true, nightMinute: 24 * 60 }, 20).state;
    const trace = discoverEvidence(incident, {
      id: 'resident-movement-room-04',
      title: 'Следы внутри номера 04',
      detail: 'Влажные следы у кровати.',
      location: 'Номер 04 · кровать'
    });
    const questioned = resolveResidentConversation(trace, '04', 'ask').state;
    const resident = getResidentForRoom(questioned, '04');
    expect(resident).not.toBeNull();
    expect(guestGreeting(questioned, resident!)).toMatch(/вы поверили мне в прошлый раз/i);
  });

  it('lets a trusted resident admit what happened after the evidence is found', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const trusted = { ...admitted, guestMemory: { ...admitted.guestMemory, evelyn: { ...admitted.guestMemory.evelyn, trust: 2 } } };
    const incident = advanceNightTime({ ...trusted, night: true, nightMinute: 24 * 60 }, 20).state;
    const trace = discoverEvidence(incident, {
      id: 'resident-movement-room-04',
      title: 'Следы внутри номера 04',
      detail: 'Влажные следы у кровати.',
      location: 'Номер 04 · кровать'
    });
    expect(getResidentDialogue(trace, '04')).toMatch(/под ней/i);
    const questioned = resolveResidentConversation(trace, '04', 'ask');
    expect(questioned.state.flags).toContain('resident-movement-admitted-04');
    expect(questioned.state.journal[0].text).toMatch(/признался/i);
    expect(questioned.state.guestMemory.evelyn.trust).toBe(3);
  });

  it('lets the player visit an occupied room and build trust through conversation', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    expect(getResidentForRoom(admitted, '04')?.id).toBe('evelyn');
    expect(getResidentDialogue(admitted, '04')).toMatch(/почти не спала/i);
    const visited = resolveResidentConversation(admitted, '04', 'ask');
    expect(visited.error).toBeUndefined();
    expect(visited.state.guestMemory.evelyn.trust).toBe(1);
    expect(visited.state.flags).toContain('resident-talked-1-04');
    expect(visited.state.journal[0].text).toMatch(/навестил Evelyn Harper/i);
    expect(getResidentDialogue(visited.state, '04')).toMatch(/уже говорили сегодня/i);
  });

  it('changes a resident response when trust is low or high', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const wary = { ...admitted, guestMemory: { ...admitted.guestMemory, evelyn: { ...admitted.guestMemory.evelyn, trust: -2 } } };
    expect(getResidentDialogue(wary, '04')).toMatch(/не уверен, что могу вам доверять/i);
    const trusted = { ...admitted, guestMemory: { ...admitted.guestMemory, evelyn: { ...admitted.guestMemory.evelyn, trust: 2 } } };
    expect(getResidentDialogue(trusted, '04')).toMatch(/не просто номер в книге/i);
  });

  it('prevents repeated resident visits on the same day and does not change trust when leaving', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const left = resolveResidentConversation(admitted, '04', 'leave');
    expect(left.state.guestMemory.evelyn.trust).toBe(0);
    expect(resolveResidentConversation(left.state, '04', 'ask').error).toMatch(/уже навещали/i);
  });

  it('removes resident presence after checkout at dawn', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const morning = advanceShift(advanceShift(admitted));
    expect(morning.rooms['04']).toBe('dirty');
    expect(getResidentForRoom(morning, '04')).toBeNull();
    expect(getResidentDialogue(morning, '04')).toBe('');
  });

  it('migrates older saves without resident service records', () => {
    const old = { ...createInitialState() } as Record<string, unknown>;
    delete old.serviceIssues;
    expect(loadGame(JSON.stringify(old)).serviceIssues).toEqual([]);
  });

  it('blocks room service when the motel cannot afford the repair', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const broke = { ...admitted, money: 1 };
    const result = resolveRoomServiceIssue(broke, '04');
    expect(result.error).toMatch(/не хватает денег/i);
    expect(result.state).toEqual(broke);
  });

  it('marks unattended resident requests as missed at dawn and lowers trust', () => {
    const admitted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const night = advanceShift(admitted);
    const morning = advanceShift(night);
    expect(morning.serviceIssues[0].status).toBe('missed');
    expect(morning.guestMemory.evelyn.trust).toBe(-1);
    expect(morning.journal.some(entry => entry.text.includes('осталась без ответа'))).toBe(true);
  });

  it('remembers guest visits and changes their greeting after a previous refusal', () => {
    const first = createInitialState().guest!;
    let state = resolveGuest(createInitialState(), 'refuse').state;
    expect(state.guestMemory[first.id].visits).toBe(1);
    expect(state.guestMemory[first.id].lastOutcome).toBe('refused');
    const returning = { ...state, day: 2, guest: first };
    expect(guestGreeting(returning, first)).toMatch(/прошлый раз вы отказали/i);
    expect(loadGame(JSON.stringify(returning)).guestMemory[first.id].visits).toBe(1);
  });

  it('makes returning guests react to trust and document checks', () => {
    const guest = createInitialState().guest!;
    let state = verifyGuestDocuments(inspectGuest(createInitialState()));
    state = resolveGuest(state, 'accept').state;
    const returning = { ...state, day: 2, guest: guest };
    expect(guestGreeting(returning, guest)).toMatch(/сверять мои документы/i);

    let refused = resolveGuest(createInitialState(), 'refuse').state;
    refused = resolveGuest({ ...refused, guest, guestIndex: 0 }, 'refuse').state;
    const repeatRefusal = { ...refused, day: 2, guest };
    expect(guestGreeting(repeatRefusal, guest)).toMatch(/не рады/i);
  });

  it('records guest-specific outcomes and keeps legacy guest memories safe', () => {
    let state = resolveGuest(createInitialState(), 'refuse').state;
    expect(state.flags).toContain('guest-evelyn-refused');
    const legacy = { ...createInitialState(), guestMemory: { evelyn: { visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 99 } } };
    const restored = loadGame(JSON.stringify(legacy));
    expect(restored.guestMemory.evelyn.trust).toBe(3);
    expect(restored.guestMemory.evelyn.wasInspected).toBe(false);
    expect(restored.guestMemory.evelyn.documentsChecked).toBe(false);
  });

  it('adds one dirty laundry load for each occupied room at dawn', () => {
    const initial = createInitialState();
    const one = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    const secondArrival = advanceDayTime(one, one.nextGuestMinute! - one.shiftMinute);
    const two = resolveGuest(verifyGuestDocuments(secondArrival), 'accept').state;
    const morning = advanceShift(advanceShift(two));
    expect(morning.dirtyLaundry).toBe(2);
    expect(morning.cleanLaundry).toBe(2);
  });

  it('washes one dirty load into clean linen for $3', () => {
    const initial = { ...createInitialState(), dirtyLaundry: 2 };
    const result = washLaundry(initial);
    expect(result.error).toBeUndefined();
    expect(result.state.dirtyLaundry).toBe(1);
    expect(result.state.cleanLaundry).toBe(3);
    expect(result.state.money).toBe(initial.money - 3);
  });

  it('requires clean linen and housekeeping funds before cleaning a room', () => {
    const dirty = { ...createInitialState(), rooms: { ...createInitialState().rooms, '04': 'dirty' as const }, cleanLaundry: 0 };
    expect(cleanRoom(dirty, '04')).toEqual(dirty);
  });

  it('checks out occupied rooms at dawn and allows cleaning them', () => {
    let state = createInitialState();
    state = resolveGuest(verifyGuestDocuments(state), 'accept').state;
    state = advanceShift(state);
    state = advanceShift(state);
    expect(state.rooms['04']).toBe('dirty');
    expect(cleanRoom(state, '04').rooms['04']).toBe('free');
    expect(state.day).toBe(2);
  });


  it('forecasts the morning balance and separates a waiting guest offer from confirmed income', () => {
    const initial = createInitialState();
    const forecast = getShiftForecast(initial);
    expect(forecast.incomeToday).toBe(0);
    expect(forecast.expensesToday).toBe(0);
    expect(forecast.projectedNightCost).toBe(18);
    expect(forecast.projectedBalance).toBe(108);
    expect(forecast.potentialGuestPrice).toBe(28);
    expect(forecast.projectedBalanceIfAccepted).toBe(132);
  });

  it('summarises the completed shift income, expenses and morning room state', () => {
    const initial = createInitialState();
    const admitted = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    const night = advanceShift(admitted);
    const morning = advanceShift(night);
    const report = getLastShiftReport(morning);
    expect(report?.day).toBe(1);
    expect(report?.income).toBe(28);
    expect(report?.expenses).toBe(22);
    expect(report?.net).toBe(6);
    expect(report?.operatingCost).toBe(22);
    expect(report?.openingBalance).toBe(126);
    expect(report?.closingBalance).toBe(132);
    expect(report?.roomsToClean).toBe(2);
    expect(report?.dirtyLaundry).toBe(1);
  });

  it('plays the two-stage room 08 camera and audio incident after the owner clues are found', () => {
    const initial = createInitialState();
    const prepared = {
      ...initial,
      night: true,
      nightMinute: 26 * 60 + 20,
      flags: ['owner-letter-sealed', 'room-08-door-anomaly'],
      evidence: [
        { id: 'owner-ledger-fragment', title: 'Журнал', detail: 'Не исправлять чужую подпись.', location: 'Комната владельца' },
        { id: 'owner-family-photo', title: 'Фотография', detail: 'Снимок семьи у мотеля.', location: 'Комната владельца' }
      ]
    };
    const cameraEvent = advanceNightTime(prepared, 20);
    expect(cameraEvent.event?.id).toBe('room-08-camera');
    expect(cameraEvent.event?.title).toContain('Запись из закрытого крыла');
    expect(cameraEvent.event?.description).toContain('чужую подпись нельзя исправлять');
    const recorded = resolveRoom08NightEvent(cameraEvent.state, 'record');
    expect(recorded.flags).toContain('room-08-camera-recorded');
    const cameraFrame = recorded.evidence.find(item => item.id === 'room-08-camera-frame');
    expect(cameraFrame).toBeDefined();
    expect(cameraFrame?.detail).toContain('чужую подпись нельзя исправлять');
    expect(cameraFrame?.detail).toContain('старой фотографии');
    const audioEvent = advanceNightTime(recorded, 40);
    expect(audioEvent.event?.id).toBe('room-08-knock');
    expect(getActiveNightEvent(audioEvent.state)?.description).toContain('прежнего владельца');
    const listened = resolveRoom08NightEvent(audioEvent.state, 'listen');
    expect(listened.flags).toContain('room-08-night-chain-complete');
    expect(listened.evidence.some(item => item.id === 'room-08-audio')).toBe(true);
    expect(listened.inventory.some(item => item.id === 'room-08-key' && !item.usedAt)).toBe(true);
    expect(advanceNightTime(listened, 20).event).toBeNull();
  });

  it('uses the room 08 brass key to unlock the sealed door and records the result', () => {
    const initial = createInitialState();
    const withKey = takeInventoryItem(initial, {
      id: 'room-08-key',
      title: 'Латунный ключ 08',
      detail: 'Старый латунный ключ без бирки.',
      source: 'Комната наблюдения'
    });
    expect(canUseInventoryItem(withKey, 'room-08-key', 'room-08-door')).toBe(true);
    const unlocked = useInventoryItem(withKey, 'room-08-key', 'room-08-door', 'Дверь 08');
    expect(unlocked.flags).toContain('room-08-unlocked');
    expect(unlocked.inventory.find(item => item.id === 'room-08-key')?.usedAt).toContain('Дверь 08');
    expect(unlocked.evidence.some(item => item.id === 'room-08-key-fit')).toBe(true);
  });

  it('keeps a different room 08 follow-up when the player ignores the camera anomaly', () => {
    const initial = createInitialState();
    const prepared = {
      ...initial,
      night: true,
      nightMinute: 26 * 60 + 20,
      flags: ['owner-letter-sealed', 'room-08-door-anomaly']
    };
    const cameraEvent = advanceNightTime(prepared, 20);
    const ignored = resolveRoom08NightEvent(cameraEvent.state, 'switch');
    expect(ignored.flags).toContain('room-08-camera-ignored');
    const followUp = advanceNightTime(ignored, 40);
    expect(followUp.event?.id).toBe('room-08-knock');
    expect(followUp.event?.description).toContain('силуэт за матовым стеклом');
    const left = resolveRoom08NightEvent(followUp.state, 'leave');
    expect(left.flags).toContain('room-08-night-chain-complete');
    expect(left.evidence.some(item => item.id === 'room-08-audio')).toBe(false);
  });

  it('unlocks the room 08 name-call branch after all five interior clues are collected', () => {
    const initial = createInitialState();
    const clues = [
      { id: 'room-08-window', title: 'Окно', detail: 'Window clue', location: 'Room 08' },
      { id: 'room-08-mirror', title: 'Зеркало', detail: 'Mirror clue', location: 'Room 08' },
      { id: 'room-08-lamp', title: 'Лампа', detail: 'Lamp clue', location: 'Room 08' },
      { id: 'room-08-bed', title: 'Кровать', detail: 'Bed clue', location: 'Room 08' },
      { id: 'room-08-door-writing', title: 'Дверь', detail: 'Door clue', location: 'Room 08' }
    ];
    const explored = clues.reduce((state, clue) => discoverEvidence(state, clue), initial);
    expect(explored.flags).toContain('room-08-all-clues');
    expect(explored.evidence.some(item => item.id === 'room-08-layout-match')).toBe(true);
    const ready = {
      ...explored,
      night: true,
      nightMinute: 27 * 60 + 40,
      flags: [...explored.flags, 'room-08-unlocked']
    };
    const call = advanceNightTime(ready, 10);
    expect(call.event?.id).toBe('room-08-call');
    const answered = resolveRoom08NightEvent(call.state, 'answer');
    expect(answered.flags).toContain('room-08-call-answered');
    expect(answered.evidence.some(item => item.id === 'room-08-call-answer')).toBe(true);
    const ignored = resolveRoom08NightEvent(call.state, 'hangup');
    expect(ignored.flags).toContain('room-08-call-ignored');
    expect(ignored.evidence.some(item => item.id === 'room-08-call-answer')).toBe(false);
  });

  it('uses the same dynamic night-event description in the event modal and journal state', () => {
    const initial = createInitialState();
    const state = {
      ...initial,
      night: true,
      nightMinute: 27 * 60,
      rooms: { ...initial.rooms, '07': 'occupied' as const },
      roomResidents: { '07': 'bell' },
      flags: ['guest-bell-exposed', 'guest-bell-admitted', 'guest-bell-exposed-admitted']
    };
    const advanced = advanceNightTime(state, 20);
    expect(advanced.event?.title).toBe('Ответ из номера 07');
    expect(advanced.event?.description).toContain('Вы ведь уже всё поняли');
    const active = getActiveNightEvent(advanced.state);
    expect(active?.title).toBe(advanced.event?.title);
    expect(active?.description).toBe(advanced.event?.description);
  });

  it('does not advertise guest income when no prepared room is available', () => {
    const initial = createInitialState();
    const full = {
      ...initial,
      rooms: Object.fromEntries(Object.keys(initial.rooms).map(id => [id, 'occupied'])) as typeof initial.rooms
    };
    const forecast = getShiftForecast(full);
    expect(forecast.potentialGuestPrice).toBeNull();
    expect(forecast.projectedBalanceIfAccepted).toBeNull();
  });

  it('includes occupied-room costs and maintenance wear in the night forecast', () => {
    const initial = createInitialState();
    const accepted = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    const forecast = getShiftForecast(accepted);
    expect(forecast.incomeToday).toBe(28);
    expect(forecast.occupiedRooms).toBe(1);
    expect(forecast.projectedNightCost).toBe(22);
    expect(forecast.projectedBalance).toBe(132);
    expect(forecast.potentialGuestPrice).toBeNull();
    expect(forecast.projectedBalanceIfAccepted).toBeNull();
  });

  it('warns about the next-night surcharge when a system will cross the critical threshold', () => {
    const state = { ...createInitialState(), maintenance: { heating: 50, plumbing: 100, electrical: 100 } };
    const forecast = getShiftForecast(state);
    expect(forecast.projectedMaintenance.heating).toBe(42);
    expect(forecast.projectedSurcharge).toBe(8);
    expect(forecast.projectedNightCost).toBe(26);
    expect(forecast.projectedBalance).toBe(100);
  });

  it('assigns meaningful shift time to housekeeping and maintenance work', () => {
    const initial = createInitialState();
    expect(ROOM_CLEANING_MINUTES).toBe(20);
    expect(MAINTENANCE_PATCH_MINUTES).toBe(15);
    expect(MAINTENANCE_REPAIR_MINUTES).toBe(45);
    expect(advanceDayTime(initial, ROOM_CLEANING_MINUTES).shiftMinute).toBe(19 * 60);
    expect(advanceDayTime(initial, MAINTENANCE_PATCH_MINUTES).shiftMinute).toBe(18 * 60 + 55);
    expect(advanceDayTime(initial, MAINTENANCE_REPAIR_MINUTES).shiftMinute).toBe(19 * 60 + 25);
  });

  it('spaces guest arrivals across the evening and preserves the waiting state in saves', () => {
    const initial = createInitialState();
    const firstResolved = resolveGuest({ ...initial, docs: true }, 'refuse').state;
    expect(firstResolved.guest).toBeNull();
    expect(firstResolved.guestIndex).toBe(1);
    expect(firstResolved.nextGuestMinute).toBe(19 * 60 + 25);
    expect(advanceDayTime(firstResolved, 44).guest).toBeNull();
    const arrived = advanceDayTime(firstResolved, 45);
    expect(arrived.guest?.id).toBe('bell');
    expect(arrived.nextGuestMinute).toBeNull();
    expect(arrived.journal[0].time).toBe('19:25');
    const restored = loadGame(JSON.stringify(firstResolved));
    expect(restored.guest).toBeNull();
    expect(restored.nextGuestMinute).toBe(firstResolved.nextGuestMinute);
  });

  it('uses a loose arrival timetable with quiet gaps and small day-to-day variation', () => {
    expect(guestArrivalMinute(1, 1)).toBe(19 * 60 + 25);
    expect(guestArrivalMinute(1, 2)).toBe(20 * 60 + 15);
    expect(guestArrivalMinute(1, 5)).toBe(21 * 60 + 55);
    expect(guestArrivalMinute(2, 1)).toBe(19 * 60 + 30);
    expect(guestArrivalMinute(3, 1)).toBe(19 * 60 + 20);
    expect(guestArrivalMinute(1, 2, 20 * 60 + 30)).toBe(20 * 60 + 35);
    expect(guestArrivalMinute(1, 6)).toBeNull();
  });

  it('rotates two additional ordinary guests into later shifts without increasing the six-guest timetable', () => {
    const linda = guestForShift(3, 5);
    const peter = guestForShift(4, 5);
    expect(linda?.id).toBe('regular-linda');
    expect(peter?.id).toBe('regular-peter');
    expect(linda?.suspicious).toBe(false);
    expect(peter?.suspicious).toBe(false);
    expect(guestForShift(1, 6)).toBeNull();
    expect(guestArrivalMinute(1, 6)).toBeNull();
  });

  it('introduces Silas only through the later story rotation and remembers his return', () => {
    const silas = guestForShift(5, 2)!;
    expect(silas.id).toBe('silas');
    expect(silas.suspicious).toBe(true);
    expect(guestGreeting(createInitialState(), silas)).toContain('Не помню, кто именно сказал');
    const returning = {
      ...createInitialState(), day: 6,
      guestMemory: { silas: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 5, trust: 1, wasInspected: false, documentsChecked: true } }
    };
    expect(guestGreeting(returning, silas)).toContain('На этот раз я точно помнил');
  });

  it('interrupts only an explicit wait for a quiet parking observation, then still delivers the guest', () => {
    const waiting = {
      ...createInitialState(), day: 2, guest: null, guestIndex: 3,
      shiftMinute: 20 * 60 + 15, nextGuestMinute: 20 * 60 + 55
    };
    const observed = advanceDayTime(waiting, 40, true);
    expect(observed.shiftMinute).toBe(20 * 60 + 30);
    expect(observed.flags).toContain('parking-quiet-observation-2');
    expect(observed.journal[0].text).toContain('дальнем конце парковки');
    const arrived = advanceDayTime(observed, 25, true);
    expect(arrived.guest).not.toBeNull();
    expect(arrived.nextGuestMinute).toBeNull();
    expect(arrived.journal[0].time).toBe('20:55');
    const ordinaryWork = advanceDayTime({ ...waiting, flags: [] }, 40);
    expect(ordinaryWork.shiftMinute).toBe(20 * 60 + 55);
    expect(ordinaryWork.flags).not.toContain('parking-quiet-observation-2');
  });

  it('lets a returning guest remember the first night without revealing the mystery', () => {
    const miller = guests.find(guest => guest.id === 'miller')!;
    const remembered = { ...createInitialState(), day: 2, flags: ['parking-figure-1-record'],
      guestMemory: { miller: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 0, wasInspected: false, documentsChecked: true } } };
    expect(guestGreeting(remembered, miller)).toContain('под фонарём');
    expect(guestGreeting({ ...remembered, flags: [] }, miller)).not.toContain('под фонарём');
  });

  it('charges daily operating costs and increases them for occupied rooms', () => {
    const empty = createInitialState();
    expect(getDailyOperatingCost(empty)).toBe(18);
    const occupied = { ...empty, rooms: { ...empty.rooms, '04':'occupied' as const, '07':'occupied' as const } };
    expect(getDailyOperatingCost(occupied)).toBe(26);
    const night = { ...advanceShift(occupied), nightMinute: 29 * 60 + 59 };
    const morning = advanceShift(night);
    expect(morning.money).toBe(occupied.money - 26);
    expect(morning.rooms['04']).toBe('dirty');
    expect(morning.journal[0].time).toBe('06:00');
    expect(morning.journal[0].text).toContain('содержание мотеля');
  });

  it('charges for housekeeping and refuses cleaning when the motel cannot afford it', () => {
    const dirty = { ...createInitialState(), money: 20, rooms: { ...createInitialState().rooms, '04':'dirty' as const } };
    const cleaned = cleanRoom(dirty, '04');
    expect(cleaned.rooms['04']).toBe('free');
    expect(cleaned.money).toBe(20 - ROOM_CLEANING_COST);
    const broke = { ...dirty, money: ROOM_CLEANING_COST - 1 };
    expect(cleanRoom(broke, '04')).toEqual(broke);
  });

  it('advances the evening clock for daytime actions and stops before night', () => {
    const initial = createInitialState();
    expect(initial.shiftMinute).toBe(18 * 60 + 40);
    const afterAction = advanceDayTime(initial, 5);
    expect(afterAction.shiftMinute).toBe(18 * 60 + 45);
    expect(advanceDayTime({ ...initial, shiftMinute: 21 * 60 + 58 }, 10).shiftMinute).toBe(21 * 60 + 59);
    const night = advanceShift(initial);
    expect(advanceDayTime(night, 20)).toEqual(night);
  });

  it('migrates older saves without an evening clock to the opening time', () => {
    const old = { ...createInitialState() } as Record<string, unknown>;
    delete old.shiftMinute;
    expect(loadGame(JSON.stringify(old)).shiftMinute).toBe(18 * 60 + 40);
  });

  it('advances the night clock while routine actions are performed', () => {
    const night = advanceShift(createInitialState());
    const result = advanceNightTime(night, 5);
    expect(result.state.nightMinute).toBe(22 * 60 + 5);
    expect(result.event).toBeNull();
  });

  it('interrupts routine actions when they cross a scheduled incident', () => {
    const night = { ...advanceShift(createInitialState()), nightMinute: 23 * 60 + 15 };
    const result = advanceNightTime(night, 5);
    expect(result.state.nightMinute).toBe(23 * 60 + 17);
    expect(result.state.activeEvent).toBe('phone-whisper');
    expect(result.event?.id).toBe('phone-whisper');
  });

  it('keeps room 08 untouched until the former owner\'s letter is found', () => {
    const blocked = inspectRoom08(createInitialState());
    expect(blocked.error).toMatch(/предупреждение/i);
    expect(blocked.state.evidence).toHaveLength(0);
  });

  it('records the subtle response from room 08 once and persists it', () => {
    const letter = { id:'owner-letter-sealed', title:'Запечатанное письмо', detail:'Не проверяй номер 08 в одиночку.', location:'Комната владельца' };
    const prepared = discoverEvidence(createInitialState(), letter);
    const first = inspectRoom08(prepared);
    expect(first.error).toBeUndefined();
    expect(first.discovered).toBe(true);
    expect(first.state.evidence.some(item => item.id === 'room-08-door-anomaly')).toBe(true);
    expect(first.state.journal[0].text).toMatch(/двери номера 08/i);
    const repeated = inspectRoom08(first.state);
    expect(repeated.discovered).toBe(false);
    expect(repeated.state.evidence.filter(item => item.id === 'room-08-door-anomaly')).toHaveLength(1);
    expect(loadGame(JSON.stringify(first.state)).evidence.some(item => item.id === 'room-08-door-anomaly')).toBe(true);
  });

  it('stores discovered clues once and keeps them in saved games', () => {
    const clue = { id:'room-card-warning', title:'Записка', detail:'Не отвечай, если позвонят изнутри.', location:'Номер 04 · тумбочка' };
    let state = discoverEvidence(createInitialState(), clue);
    state = discoverEvidence(state, clue);
    expect(state.evidence).toHaveLength(1);
    const restored = loadGame(JSON.stringify(state));
    expect(restored.evidence[0].id).toBe('room-card-warning');
  });

  it('lets the warning card change the phone choice and alters the later parking event', () => {
    let state = advanceShift(createInitialState());
    state = takeInventoryItem(state, { id:'warning-card', title:'Карточка с предупреждением', detail:'Не отвечай, если позвонят изнутри.', source:'Номер 04 · тумбочка' });
    state = { ...state, nightMinute: 23 * 60 + 15 };
    state = advanceNightTime(state, 5).state;
    expect(state.activeEvent).toBe('phone-whisper');
    state = resolvePhoneWhisper(state, 'follow-note');
    expect(state.flags).toContain('followed-warning');
    expect(state.activeEvent).toBeNull();
    state = { ...state, nightMinute: 25 * 60 + 35 };
    const later = advanceNightTime(state, 10);
    expect(later.event?.id).toBe('parking-figure');
    expect(later.event?.description).toMatch(/спиной к мотелю/i);
  });

  it('branches the first parking encounter from the phone decision and records only deliberate evidence', () => {
    const base = { ...advanceShift(createInitialState()), nightMinute: 25 * 60 + 35 };
    const answered = resolvePhoneWhisper({ ...base, activeEvent: 'phone-whisper' }, 'answer');
    const answeredParking = advanceNightTime({ ...answered, nightMinute: 25 * 60 + 35 }, 10);
    expect(answeredParking.event?.title).toBe('Женщина у въезда');
    const recorded = resolveParkingFigure(answeredParking.state, 'record');
    expect(recorded.flags).toContain('parking-figure-1-record');
    expect(recorded.evidence[0].id).toBe('parking-figure-record-1');
    expect(resolveParkingFigure(recorded, 'look-away')).toBe(recorded);

    const ignored = resolvePhoneWhisper({ ...base, activeEvent: 'phone-whisper' }, 'ignore');
    const ignoredParking = advanceNightTime({ ...ignored, nightMinute: 25 * 60 + 35 }, 10);
    expect(ignoredParking.event?.title).toBe('Фигура у фонаря');
    const lookedAway = resolveParkingFigure(ignoredParking.state, 'look-away');
    expect(lookedAway.flags).toContain('parking-figure-1-look-away');
    expect(lookedAway.evidence).toHaveLength(0);

    const prepared = takeInventoryItem(base, { id:'warning-card', title:'Карточка с предупреждением', detail:'Не отвечай, если позвонят изнутри.', source:'Номер 04 · тумбочка' });
    const warned = resolvePhoneWhisper({ ...prepared, activeEvent: 'phone-whisper' }, 'follow-note');
    const warnedParking = advanceNightTime({ ...warned, nightMinute: 25 * 60 + 35 }, 10);
    expect(warnedParking.event?.description).toMatch(/спиной к мотелю/i);
  });

  it('carries the parking decision into a distinct first-dawn consequence', () => {
    const makeDawn = (phone: 'answer' | 'ignore' | 'follow', parking: 'record' | 'look-away') => {
      let night = { ...advanceShift(createInitialState()), nightMinute: 25 * 60 + 35, activeEvent: 'parking-figure' };
      const phoneFlag = phone === 'answer' ? 'answered-phone' : phone === 'ignore' ? 'ignored-phone' : 'followed-warning';
      night = { ...night, flags: [...night.flags, phoneFlag] };
      return advanceShift(resolveParkingFigure(night, parking));
    };
    const reflectedWoman = makeDawn('answer', 'record');
    expect(reflectedWoman.journal[1].text).toContain('отражение женщины стоит по эту сторону');
    const insideHand = makeDawn('ignore', 'record');
    expect(insideHand.journal[1].text).toContain('ладонь, оставившая след на стекле, видна изнутри');
    const wetCard = makeDawn('ignore', 'look-away');
    expect(wetCard.journal[1].text).toContain('мокрая карточка с цифрами «08»');
    const emptyParking = makeDawn('follow', 'look-away');
    expect(emptyParking.journal[1].text).toContain('мокрый след, ведущий к двери');
  });

  it('keeps the original dawn ending when an older save has no parking decision', () => {
    const night = { ...advanceShift(createInitialState()), flags: ['answered-phone'] };
    const dawn = advanceShift(night);
    expect(dawn.journal[1].text).toContain('запись: «08»');
  });

  it('restores the parking decision and its evidence without duplicating it', () => {
    const night = { ...advanceShift(createInitialState()), nightMinute: 25 * 60 + 35, activeEvent: 'parking-figure' };
    const recorded = resolveParkingFigure(night, 'record');
    const restored = loadGame(JSON.stringify(recorded));
    expect(restored.flags).toContain('parking-figure-1-record');
    expect(resolveParkingFigure(restored, 'record')).toBe(restored);
    expect(restored.evidence.filter(item => item.id === 'parking-figure-record-1')).toHaveLength(1);
  });

  it('makes Bell deny the lie after the player exposes his document', () => {
    const initial = createInitialState();
    const bell = { ...initial, guestIndex: 1, guest: { ...initial.guest!, id: 'bell', name: 'Мистер Белл', room: '07', suspicious: true, price: 0 } };
    const exposed = confrontGuestLie(verifyGuestDocuments(bell));
    expect(guestGreeting(exposed, bell.guest!)).toMatch(/не говорил, что это удостоверение/i);
    const admitted = resolveGuest(exposed, 'accept').state;
    expect(admitted.flags).toContain('guest-bell-exposed-admitted');
    const knock = advanceNightTime({ ...advanceShift(admitted), nightMinute: 27 * 60 }, 15);
    expect(knock.event?.title).toBe('Ответ из номера 07');
  });

  it('lets the Bell check-in decision alter the later night incident', () => {
    const initial = createInitialState();
    const bell = { ...initial, guestIndex: 1, guest: { ...initial.guest!, id: 'bell', name: 'Мистер Белл', room: '07', suspicious: true, price: 0 } };
    const admitted = resolveGuest(verifyGuestDocuments(bell), 'accept').state;
    expect(admitted.flags).toContain('guest-bell-admitted');
    const night = { ...advanceShift(admitted), nightMinute: 27 * 60 };
    const knock = advanceNightTime(night, 15);
    expect(knock.event?.title).toBe('Стук из номера 07');
    expect(knock.event?.description).toMatch(/номера 07/i);

    const refused = resolveGuest({ ...bell, docs: false }, 'refuse').state;
    expect(refused.flags).toContain('guest-bell-refused');
    const outside = advanceNightTime({ ...advanceShift(refused), day: 2, nightMinute: 25 * 60 + 35 }, 10);
    expect(outside.event?.description).toMatch(/После отказа мистеру Беллу/i);
  });

  it('changes the night knock when Mr Bell was allowed to avoid the guest ledger', () => {
    const initial = createInitialState();
    const bell = {
      ...initial,
      guestIndex: 1,
      docs: true,
      guest: { ...initial.guest!, id:'bell', name:'Мистер Белл', room:'07', suspicious:true, price:0 }
    };
    const request = resolveGuestRequest(bell, 'fulfill');
    const admitted = resolveGuest(request.state, 'accept').state;
    const night = { ...advanceShift(admitted), nightMinute: 27 * 60 };
    const event = advanceNightTime(night, 15).event;
    expect(event?.title).toBe('Стук без записи');
    expect(event?.description).toMatch(/в книге нет ни имени/i);
  });

  it('repeats resident night incidents on a later day after the daily event state resets', () => {
    const firstNight = { ...advanceShift(createInitialState()), rooms: { ...createInitialState().rooms, '04':'occupied' as const }, roomResidents: { '04': 'evelyn' }, nightMinute: 24 * 60 + 15 };
    const movement = advanceNightTime(firstNight, 10);
    expect(movement.event?.id).toBe('resident-movement');
    const afterMovement = resolveNightEvent(movement.state);
    const corridor = advanceNightTime({ ...afterMovement, nightMinute: 25 * 60 + 5 }, 10);
    expect(corridor.event?.id).toBe('resident-corridor');

    const nextMorning = advanceShift({ ...resolveNightEvent(corridor.state), nightMinute: 29 * 60 + 59 });
    const nextNight = { ...advanceShift(nextMorning), rooms: { ...nextMorning.rooms, '05':'occupied' as const }, roomResidents: { '05': 'evelyn' }, nightMinute: 24 * 60 + 15 };
    const nextMovement = advanceNightTime(nextNight, 10);
    expect(nextMovement.event?.id).toBe('resident-movement');
  });

  it('turns a trusted confession into a delayed, guest-specific night echo', () => {
    const base = {
      ...advanceShift(createInitialState()),
      night: true,
      nightMinute: 23 * 60 + 45,
      resolvedEvents: ['phone-whisper'],
      flags: ['guest-confession-june-1']
    };
    const triggered = advanceNightTime(base, 10);
    expect(triggered.event?.id).toBe('confession-echo');
    expect(triggered.event?.title).toBe('Голос из пустого номера');
    expect(getConfessionEchoEvent(triggered.state)?.description).toContain('колыбельная');

    const investigated = resolveConfessionEcho(triggered.state, 'investigate');
    expect(investigated.activeEvent).toBeNull();
    expect(investigated.flags).toContain('confession-echo-june');
    expect(investigated.flags).toContain('confession-echo-investigated-june');
    expect(investigated.evidence[0].id).toBe('confession-echo-june');
    expect(loadGame(JSON.stringify(investigated)).evidence[0].id).toBe('confession-echo-june');
  });

  it('allows the player to avoid a confession echo without creating false evidence', () => {
    const state = {
      ...advanceShift(createInitialState()),
      night: true,
      nightMinute: 23 * 60 + 45,
      resolvedEvents: ['phone-whisper'],
      flags: ['guest-confession-frank-2']
    };
    const event = advanceNightTime(state, 10);
    const avoided = resolveConfessionEcho(event.state, 'stay');
    expect(avoided.flags).toContain('confession-echo-frank');
    expect(avoided.flags).toContain('confession-echo-avoided-frank');
    expect(avoided.evidence).toHaveLength(0);
    expect(avoided.journal[0].text).toContain('Frank Dwyer');
    expect(resolveConfessionEcho(avoided, 'investigate')).toEqual(avoided);
  });

  it('does not trigger a confession echo without a recorded confession', () => {
    const state = {
      ...advanceShift(createInitialState()),
      night: true,
      nightMinute: 23 * 60 + 45,
      resolvedEvents: ['phone-whisper']
    };
    expect(advanceNightTime(state, 10).event).toBeNull();
  });

  it('does not repeat the same night incident', () => {
    const night = advanceShift(createInitialState());
    const first = triggerParkingEvent(night);
    expect(first.eventSeen).toBe(true);
    expect(triggerParkingEvent(first)).toEqual(first);
  });

  it('recovers gracefully from malformed saves and migrates an unfinished old shift', () => {
    expect(loadGame('{broken').day).toBe(1);
    const old = { ...createInitialState(), guest: null, guestIndex: 1 };
    const migrated = loadGame(null, JSON.stringify(old));
    expect(migrated.guest?.id).toBe('bell');
  });

  it('caps the journal at forty entries', () => {
    let state = createInitialState();
    for (let i = 0; i < 50; i += 1) state = appendJournal(state, 'entry ' + i);
    expect(state.journal).toHaveLength(40);
  });

  it('keeps picked-up items unique and persistent across saves', () => {
    const item = { id:'warning-card', title:'Карточка с предупреждением', detail:'Не отвечай на звонок изнутри.', source:'Номер 04 · тумбочка' };
    let state = takeInventoryItem(createInitialState(), item);
    state = takeInventoryItem(state, item);
    expect(state.inventory).toHaveLength(1);
    const restored = loadGame(JSON.stringify(state));
    expect(restored.inventory[0].id).toBe('warning-card');
    expect(restored.inventory[0].usedAt).toBeNull();
  });

  it('does not consume an item when it is applied to an unrelated world object', () => {
    const item = { id:'dry-cigarette', title:'Сухая сигарета', detail:'Бумага не намокла.', source:'Парковка · водосток' };
    const state = takeInventoryItem(createInitialState(), item);
    const invalid = useInventoryItem(state, 'dry-cigarette', 'window', 'Окно номера 04');
    expect(invalid).toEqual(state);
    expect(invalid.inventory[0].usedAt).toBeNull();
  });

  it('only allows meaningful inventory combinations and preserves an item after an invalid target', () => {
    const card = takeInventoryItem(createInitialState(), { id:'warning-card', title:'Карточка с предупреждением', detail:'Не отвечай, если позвонят изнутри.', source:'Номер 04 · тумбочка' });
    expect(canUseInventoryItem(card, 'warning-card', 'window')).toBe(false);
    expect(useInventoryItem(card, 'warning-card', 'window', 'Окно')).toEqual(card);
    expect(card.inventory[0].usedAt).toBeNull();
    expect(canUseInventoryItem(card, 'warning-card', 'phone')).toBe(true);
    const prepared = useInventoryItem(card, 'warning-card', 'phone', 'Телефон');
    expect(prepared.inventory[0].usedAt).toContain('Телефон');
    expect(prepared.flags).toContain('warning-card-prepared');
  });

  it('matches the dry cigarette with the car ashtray and records a new clue', () => {
    const cigarette = takeInventoryItem(createInitialState(), { id:'dry-cigarette', title:'Сухая сигарета', detail:'Бумага совершенно сухая.', source:'Парковка · водосток' });
    expect(canUseInventoryItem(cigarette, 'dry-cigarette', 'car')).toBe(true);
    const matched = useInventoryItem(cigarette, 'dry-cigarette', 'car', 'Машина у въезда');
    expect(matched.inventory[0].usedAt).toContain('Машина');
    expect(matched.flags).toContain('cigarette-car-match');
    expect(matched.evidence[0].id).toBe('car-ashtray-cigarette');
    expect(useInventoryItem(matched, 'dry-cigarette', 'car', 'Машина')).toEqual(matched);
  });

  it('persists camera inspections and only records the parking figure after it has been observed', () => {
    let state = advanceShift(createInitialState());
    state = { ...state, flags: [...state.flags, 'parking-figure'] };
    expect(recordCameraFigure(state)).toEqual(state);
    state = inspectCamera(state, 'parking');
    expect(loadGame(JSON.stringify(state)).flags).toContain('camera-viewed-parking');
    state = recordCameraFigure(state);
    expect(state.flags).toContain('camera-recorded-figure');
    expect(state.evidence[0].id).toBe('camera-parking-figure');
    expect(recordCameraFigure(state)).toEqual(state);
  });

  it('does not create camera clues during daytime or from unrelated cameras', () => {
    let state = inspectCamera(createInitialState(), 'hall');
    state = { ...state, flags: [...state.flags, 'parking-figure'] };
    expect(recordCameraFigure(state).evidence).toHaveLength(0);
    const night = { ...advanceShift(createInitialState()), flags: ['parking-figure', 'camera-viewed-hall', 'camera-viewed-1-hall'] };
    expect(recordCameraFigure(night).evidence).toHaveLength(0);
  });

  it('migrates old saves with fully maintained motel systems', () => {
    const old = { ...createInitialState() } as Record<string, unknown>;
    delete old.maintenance;
    expect(loadGame(JSON.stringify(old)).maintenance).toEqual({ heating: 100, plumbing: 100, electrical: 100 });
  });

  it('repairs a motel system for money and restores up to 45 condition points', () => {
    const initial = { ...createInitialState(), money: 100, maintenance: { heating: 40, plumbing: 72, electrical: 100 } };
    const result = repairMaintenance(initial, 'heating');
    expect(result.error).toBeUndefined();
    expect(result.state.money).toBe(100 - MAINTENANCE_REPAIR_COST.heating);
    expect(result.state.maintenance.heating).toBe(85);
    expect(result.state.journal[0].text).toContain('отопление');
  });

  it('offers a low-cost temporary patch that restores 15 condition points', () => {
    const initial = { ...createInitialState(), money: 30, maintenance: { heating: 40, plumbing: 72, electrical: 100 } };
    const result = repairMaintenance(initial, 'heating', 'temporary');
    expect(result.error).toBeUndefined();
    expect(result.state.money).toBe(30 - MAINTENANCE_PATCH_COST.heating);
    expect(result.state.maintenance.heating).toBe(55);
    expect(result.state.finance[0]).toMatchObject({ category: 'maintenance', amount: -8, description: 'Временная починка системы: heating' });
    expect(result.state.journal[0].text).toContain('Временная починка');
  });

  it('keeps temporary repairs from clearing a critical failure when the system is too worn', () => {
    const initial = { ...createInitialState(), money: 30, maintenance: { heating: 30, plumbing: 100, electrical: 100 } };
    const result = repairMaintenance(initial, 'heating', 'temporary');
    expect(result.state.maintenance.heating).toBe(45);
    expect(getMaintenanceWarnings(result.state.maintenance)).toContain('heating');
    expect(getMaintenanceSurcharge(result.state.maintenance)).toBe(8);
  });

  it('blocks a temporary patch when cash is insufficient without changing the state', () => {
    const initial = { ...createInitialState(), money: 7, maintenance: { heating: 40, plumbing: 100, electrical: 100 } };
    const result = repairMaintenance(initial, 'heating', 'temporary');
    expect(result.state).toEqual(initial);
    expect(result.error).toContain('Временная починка');
  });

  it('blocks repairs when funds are insufficient and does not charge for a healthy system', () => {
    const lowFunds = { ...createInitialState(), money: 10, maintenance: { heating: 30, plumbing: 100, electrical: 100 } };
    expect(repairMaintenance(lowFunds, 'heating').state).toEqual(lowFunds);
    expect(repairMaintenance(lowFunds, 'heating').error).toContain('Не хватает денег');
    expect(repairMaintenance(createInitialState(), 'plumbing').error).toContain('хорошем состоянии');
  });

  it('adds daily surcharges for neglected systems and wears them down after each night', () => {
    const initial = { ...createInitialState(), maintenance: { heating: 49, plumbing: 49, electrical: 49 } };
    expect(getMaintenanceSurcharge(initial.maintenance)).toBe(21);
    expect(getDailyOperatingCost(initial)).toBe(39);
    const night = { ...advanceShift(initial), nightMinute: 29 * 60 + 59 };
    const morning = advanceShift(night);
    expect(morning.maintenance).toEqual({ heating: 41, plumbing: 43, electrical: 44 });
    expect(morning.money).toBe(initial.money - 39);
    expect(morning.journal[0].text).toContain('износ систем $21');
  });

  it('only raises maintenance warnings below the critical 50% threshold', () => {
    expect(getMaintenanceWarnings({ heating: 50, plumbing: 49, electrical: 100 })).toEqual(['plumbing']);
    expect(getMaintenanceWarnings({ heating: 0, plumbing: 0, electrical: 0 })).toEqual(['heating', 'plumbing', 'electrical']);
    expect(getMaintenanceWarnings({ heating: 100, plumbing: 100, electrical: 100 })).toEqual([]);
  });

  it('causes a temporary CCTV blackout when electrical condition is critical', () => {
    const night = { ...advanceShift(createInitialState()), nightMinute: 25 * 60 + 35, maintenance: { heating: 100, plumbing: 100, electrical: 49 } };
    expect(isCameraSignalLost(night, 'parking')).toBe(true);
    expect(isCameraSignalLost(night, 'hall')).toBe(true);
    expect(isCameraSignalLost(night, 'stairs')).toBe(true);
    expect(isCameraSignalLost({ ...night, maintenance: { ...night.maintenance, electrical: 50 } }, 'parking')).toBe(false);
    expect(isCameraSignalLost({ ...night, night: false }, 'parking')).toBe(false);
  });

  it('keeps the scheduled back-door camera outage independent of electrical condition', () => {
    const night = { ...advanceShift(createInitialState()), nightMinute: 24 * 60 + 45 };
    expect(isCameraSignalLost(night, 'stairs')).toBe(true);
    expect(isCameraSignalLost(night, 'parking')).toBe(false);
  });

  it('records guest payments as income without double-counting them at dawn', () => {
    const initial = createInitialState();
    const accepted = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    expect(accepted.money).toBe(initial.money + 28);
    expect(accepted.finance[0]).toMatchObject({ day: 1, category: 'income', description: 'Оплата номера 04 · Evelyn Harper', amount: 28 });
    const afterNight = advanceShift(advanceShift(accepted));
    expect(afterNight.finance.filter(entry => entry.category === 'income')).toHaveLength(1);
    expect(afterNight.finance[0]).toMatchObject({ day: 1, category: 'operations', amount: -22 });
  });

  it('records cleaning, laundry and service expenses in the financial ledger', () => {
    const accepted = resolveGuest(verifyGuestDocuments(createInitialState()), 'accept').state;
    const serviceReady = { ...accepted, serviceIssues: accepted.serviceIssues.map(issue => ({ ...issue, cost: 4 })) };
    const service = resolveRoomServiceIssue(serviceReady, '04').state;
    expect(service.finance[0]).toMatchObject({ category: 'service', amount: -4 });
    const dirty = { ...service, rooms: { ...service.rooms, '03': 'dirty' as const }, cleanLaundry: 1, money: 100 };
    const cleaned = cleanRoom(dirty, '03');
    expect(cleaned.finance[0]).toMatchObject({ category: 'housekeeping', amount: -6 });
    const laundry = washLaundry({ ...cleaned, dirtyLaundry: 1 });
    expect(laundry.state.finance[0]).toMatchObject({ category: 'laundry', amount: -3 });
  });

  it('migrates older saves without a finance ledger and preserves valid ledger entries', () => {
    const old = JSON.parse(JSON.stringify(createInitialState())) as Record<string, unknown>;
    delete old.finance;
    expect(loadGame(JSON.stringify(old)).finance).toEqual([]);
    const saved = createInitialState();
    const migrated = loadGame(JSON.stringify({ ...saved, finance: [{ id: 'x', day: 1, time: '18:40', category: 'income', description: 'Room payment', amount: 20 }] }));
    expect(migrated.finance).toHaveLength(1);
    expect(migrated.finance[0].amount).toBe(20);
  });

  it('creates in-room heating and plumbing tasks when a guest checks in during system failures', () => {
    const initial = {
      ...createInitialState(),
      maintenance: { heating: 49, plumbing: 49, electrical: 100 }
    };
    const accepted = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    const issues = accepted.serviceIssues.filter(issue => issue.guestId === 'evelyn');
    expect(issues.map(issue => issue.id)).toEqual([
      'resident-evelyn-1',
      'maintenance-heating-evelyn-1',
      'maintenance-plumbing-evelyn-1'
    ]);
    expect(issues[1]).toMatchObject({ title: 'В номере слишком холодно', targetObject: 'bed', cost: 4 });
    expect(issues[2]).toMatchObject({ title: 'Протечка под раковиной', targetObject: 'bath', cost: 5 });
    expect(getRoomServiceIssue(accepted, '04')?.id).toBe('resident-evelyn-1');
  });

  it('lets the player resolve maintenance-related room problems one at a time', () => {
    const initial = {
      ...createInitialState(),
      maintenance: { heating: 49, plumbing: 49, electrical: 100 }
    };
    let state = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    state = resolveRoomServiceIssue(state, '04').state;
    expect(getRoomServiceIssue(state, '04')?.id).toBe('maintenance-heating-evelyn-1');
    const heat = resolveRoomServiceIssue(state, '04');
    expect(heat.error).toBeUndefined();
    expect(heat.state.money).toBe(state.money - 4);
    expect(getRoomServiceIssue(heat.state, '04')?.id).toBe('maintenance-plumbing-evelyn-1');
    const plumbing = resolveRoomServiceIssue(heat.state, '04');
    expect(plumbing.error).toBeUndefined();
    expect(plumbing.state.money).toBe(heat.state.money - 5);
    expect(getRoomServiceIssue(plumbing.state, '04')).toBeNull();
    expect(plumbing.state.maintenance).toEqual({ heating: 49, plumbing: 49, electrical: 100 });
  });

  it('applies maintenance room problems to ordinary paying guests too', () => {
    const initial = createInitialState();
    const ordinary = {
      ...initial,
      guestIndex: 3,
      guest: guestForShift(1, 3, initial.rooms),
      maintenance: { heating: 49, plumbing: 100, electrical: 100 }
    };
    const accepted = resolveGuest(verifyGuestDocuments(ordinary), 'accept').state;
    expect(isRegularGuest(ordinary.guest!)).toBe(true);
    expect(accepted.serviceIssues.filter(issue => issue.guestId === ordinary.guest!.id)).toHaveLength(1);
    expect(accepted.serviceIssues[0].id).toBe('maintenance-heating-' + ordinary.guest!.id + '-1');
  });

  it('carries the answered Room 08 call into the following night and records the owner-room branch', () => {
    const answered = resolveRoom08NightEvent({
      ...createInitialState(),
      night: true,
      activeEvent: 'room-08-call',
      nightMinute: 27 * 60 + 50,
      flags: ['room-08-all-clues', 'room-08-unlocked']
    }, 'answer');
    expect(answered.flags).toContain('room-08-call-answered');

    const nextNight = {
      ...answered,
      day: 2,
      night: true,
      nightMinute: 25 * 60 + 45,
      activeEvent: null,
      resolvedEvents: []
    };
    const event = advanceNightTime(nextNight, 10);
    expect(event.event?.id).toBe('room-08-aftercall');
    expect(event.event?.title).toBe('Шаги за дверью владельца');

    const inspected = resolveRoom08NightEvent(event.state, 'inspect-owner-room');
    expect(inspected.flags).toContain('room-08-owner-room-inspected');
    expect(inspected.flags).toContain('room-08-aftercall-resolved');
    expect(inspected.evidence[0].id).toBe('room-08-owner-room-inspected');
    expect(inspected.activeEvent).toBeNull();
  });

  it('gives the ignored Room 08 call a different follow-up and allows the player to leave the line alone', () => {
    const ignored = resolveRoom08NightEvent({
      ...createInitialState(),
      night: true,
      activeEvent: 'room-08-call',
      nightMinute: 27 * 60 + 50,
      flags: ['room-08-all-clues', 'room-08-unlocked']
    }, 'hangup');
    expect(ignored.flags).toContain('room-08-call-ignored');

    const nextNight = {
      ...ignored,
      day: 2,
      night: true,
      nightMinute: 25 * 60 + 45,
      activeEvent: null,
      resolvedEvents: []
    };
    const event = advanceNightTime(nextNight, 10);
    expect(event.event?.id).toBe('room-08-aftercall');
    expect(event.event?.title).toBe('Звонок с отключённой линии');

    const leftAlone = resolveRoom08NightEvent(event.state, 'leave-line');
    expect(leftAlone.flags).toContain('room-08-phone-line-avoided');
    expect(leftAlone.flags).toContain('room-08-aftercall-resolved');
    expect(leftAlone.evidence).toHaveLength(0);
    expect(leftAlone.activeEvent).toBeNull();
  });

  it('lets the previous night camera decision alter the following Room 08 incident', () => {
    const base = {
      ...createInitialState(),
      day: 2,
      night: true,
      nightMinute: 25 * 60 + 45,
      flags: ['room-08-call-answered', 'room-08-camera-recorded']
    };
    const recorded = advanceNightTime(base, 10);
    expect(recorded.event?.id).toBe('room-08-aftercall');
    expect(recorded.event?.description).toContain('сохранённом кадре дверь номера 08 теперь открыта шире');

    const ignored = advanceNightTime({
      ...base,
      flags: ['room-08-call-answered', 'room-08-camera-ignored']
    }, 10);
    expect(ignored.event?.description).toContain('тень под ней движется против света');

    const unanswered = advanceNightTime({
      ...base,
      flags: ['room-08-call-ignored', 'room-08-camera-recorded']
    }, 10);
    expect(unanswered.event?.description).toContain('Сохранённый кадр в архиве изменился');
  });

  it('orders overlapping night incidents by their actual in-game time', () => {
    const state = {
      ...createInitialState(),
      day: 2,
      night: true,
      nightMinute: 25 * 60,
      roomResidents: { '04': 'evelyn' },
      flags: ['room-08-call-answered'],
      resolvedEvents: ['resident-movement']
    };
    const first = advanceNightTime(state, 60);
    expect(first.event?.id).toBe('resident-corridor');
    expect(first.event?.time).toBe('01:10');

    const second = advanceNightTime({
      ...first.state,
      activeEvent: null,
      nightMinute: 25 * 60 + 50,
      resolvedEvents: [...first.state.resolvedEvents, 'resident-corridor']
    }, 10);
    expect(second.event?.id).toBe('room-08-aftercall');
    expect(second.event?.time).toBe('01:55');
  });

  it('turns guest night decisions into lasting maintenance damage', () => {
    const base = createInitialState();
    const june = resolveGuestNightIncident({
      ...base,
      activeEvent: 'june-suitcase',
      guestMemory: { june: { visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 0, wasInspected: false, documentsChecked: true } }
    }, 'open');
    expect(june.maintenance.plumbing).toBe(88);

    const frank = resolveGuestNightIncident({ ...base, activeEvent: 'frank-engine' }, 'ignore');
    expect(frank.maintenance.electrical).toBe(90);

    const nora = resolveGuestNightIncident({ ...base, activeEvent: 'nora-knock' }, 'check');
    expect(nora.maintenance.heating).toBe(92);
    expect(nora.journal[0].text).toContain('состояние снизилось');
  });

  it('charges the next morning for maintenance damage caused by a night incident', () => {
    const damaged = resolveGuestNightIncident({
      ...createInitialState(),
      night: true,
      activeEvent: 'june-suitcase',
      maintenance: { heating: 100, plumbing: 55, electrical: 100 }
    }, 'open');
    expect(damaged.maintenance.plumbing).toBe(43);

    const morning = advanceShift(damaged);
    const operatingEntry = morning.finance.find(entry => entry.category === 'operations' && entry.day === 1);
    expect(operatingEntry?.amount).toBe(-25);
    expect(morning.money).toBe(101);
    expect(morning.maintenance.plumbing).toBe(37);
  });

  it('makes Room 08 investigations physically affect the motel while avoiding them does not', () => {
    const answered = resolveRoom08NightEvent({
      ...createInitialState(),
      night: true,
      activeEvent: 'room-08-aftercall',
      flags: ['room-08-call-answered']
    }, 'inspect-owner-room');
    expect(answered.maintenance.electrical).toBe(92);
    expect(answered.flags).toContain('room-08-owner-room-inspected');

    const ignored = resolveRoom08NightEvent({
      ...createInitialState(),
      night: true,
      activeEvent: 'room-08-aftercall',
      flags: ['room-08-call-answered']
    }, 'stay-owner-room');
    expect(ignored.maintenance.electrical).toBe(100);
    expect(ignored.flags).toContain('room-08-owner-room-avoided');

    const line = resolveRoom08NightEvent({
      ...createInitialState(),
      night: true,
      activeEvent: 'room-08-aftercall',
      flags: ['room-08-call-ignored']
    }, 'check-line');
    expect(line.maintenance.plumbing).toBe(94);
  });


  it('schedules maintenance-specific night incidents only when the matching system is below 50%', () => {
    const electrical = { ...createInitialState(), night: true, nightMinute: 24 * 60 + 45, maintenance: { heating: 100, plumbing: 100, electrical: 49 } };
    expect(advanceNightTime(electrical, 10).event?.id).toBe('electrical-failure');

    const plumbing = { ...createInitialState(), night: true, nightMinute: 26 * 60, maintenance: { heating: 100, plumbing: 49, electrical: 100 } };
    expect(advanceNightTime(plumbing, 10).event?.id).toBe('plumbing-leak');

    const heating = { ...createInitialState(), night: true, nightMinute: 26 * 60 + 55, roomResidents: { '04': 'evelyn' }, maintenance: { heating: 49, plumbing: 100, electrical: 100 } };
    expect(advanceNightTime(heating, 10).event?.id).toBe('heating-failure');
  });

  it('does not schedule maintenance incidents while the corresponding system is healthy', () => {
    const healthy = { ...createInitialState(), night: true, nightMinute: 24 * 60 + 45 };
    expect(advanceNightTime(healthy, 10).event).toBeNull();
    expect(advanceNightTime({ ...healthy, nightMinute: 26 * 60 }, 10).event).toBeNull();
    expect(advanceNightTime({ ...healthy, nightMinute: 26 * 60 + 55, roomResidents: { '04': 'evelyn' } }, 10).event).toBeNull();
  });

  it('makes electrical and plumbing responses persistent, distinct and non-repeatable', () => {
    const electricalEvent = { ...createInitialState(), night: true, activeEvent: 'electrical-failure', nightMinute: 24 * 60 + 50, maintenance: { heating: 100, plumbing: 100, electrical: 45 } };
    const inspected = resolveMaintenanceNightEvent(electricalEvent, 'inspect');
    expect(inspected.maintenance.electrical).toBe(42);
    expect(inspected.evidence[0].id).toBe('electrical-relay-1');
    expect(inspected.resolvedEvents).toContain('electrical-failure');
    expect(resolveMaintenanceNightEvent(inspected, 'inspect')).toBe(inspected);

    const leakEvent = { ...createInitialState(), night: true, activeEvent: 'plumbing-leak', nightMinute: 26 * 60 + 5, maintenance: { heating: 100, plumbing: 45, electrical: 100 } };
    const shut = resolveMaintenanceNightEvent(leakEvent, 'shut');
    expect(shut.maintenance.plumbing).toBe(45);
    expect(shut.dirtyLaundry).toBe(0);
    expect(shut.resolvedEvents).toContain('plumbing-leak');
    const inspectedLeak = resolveMaintenanceNightEvent(leakEvent, 'inspect');
    expect(inspectedLeak.maintenance.plumbing).toBe(41);
    expect(inspectedLeak.dirtyLaundry).toBe(1);
    expect(inspectedLeak.evidence[0].id).toBe('plumbing-footprints-1');
  });

  it('connects a heating failure response to guest trust and the finance ledger', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'heating-failure',
      nightMinute: 27 * 60,
      money: 20,
      roomResidents: { '04': 'evelyn' },
      guestMemory: { evelyn: { visits: 1, lastOutcome: 'accepted' as const, lastDay: 1, trust: 0, wasInspected: false, documentsChecked: true } }
    };
    const helped = resolveMaintenanceNightEvent(state, 'blanket');
    expect(helped.money).toBe(17);
    expect(helped.finance[0]).toMatchObject({ category: 'service', amount: -3 });
    expect(helped.guestMemory.evelyn).toMatchObject({ trust: 1, lastServiceOutcome: 'resolved' });
    const ignored = resolveMaintenanceNightEvent(state, 'ignore');
    expect(ignored.guestMemory.evelyn).toMatchObject({ trust: -1, lastServiceOutcome: 'missed' });
  });

  it('keeps the conservative five-shift operating loop solvent while servicing rooms and laundry', () => {
    const result = simulateEconomyPolicy(false, 5);
    expect(result.accepted).toBeGreaterThan(0);
    expect(result.suspiciousAccepted).toBe(0);
    expect(result.lowestBalance).toBeGreaterThan(0);
    expect(Object.values(result.state.rooms).filter(status => status === 'dirty')).toHaveLength(0);
    expect(result.state.day).toBe(6);
  });

  it('shows the measurable income premium of accepting suspicious guests across five shifts', () => {
    const cautious = simulateEconomyPolicy(false, 5);
    const riskTaking = simulateEconomyPolicy(true, 5);
    expect(riskTaking.suspiciousAccepted).toBeGreaterThan(0);
    expect(riskTaking.state.money).toBeGreaterThan(cautious.state.money);
    expect(riskTaking.lowestBalance).toBeGreaterThan(0);
    expect(cautious.lowestBalance).toBeGreaterThan(0);
  });

  it('projects the same morning balance before and after accepting the current guest', () => {
    const initial = createInitialState();
    const before = getShiftForecast(initial);
    const accepted = resolveGuest(verifyGuestDocuments(initial), 'accept').state;
    const after = getShiftForecast(accepted);
    expect(before.projectedBalanceIfAccepted).toBe(after.projectedBalance);
  });
});


describe('opening shift conversation', () => {
  it('lets the player ask Evelyn about the staircase and records her answer', () => {
    const result = askOpeningQuestion(createInitialState(), 'stairs');
    expect(result.error).toBeUndefined();
    expect(result.response).toContain('не дошёл до стойки');
    expect(result.state.flags).toContain('opening-question-evelyn-stairs');
    expect(result.state.evidence[0].id).toBe('opening-evelyn-stairs');
  });

  it('records the journey answer as a separate clue', () => {
    const result = askOpeningQuestion(createInitialState(), 'journey');
    expect(result.error).toBeUndefined();
    expect(result.response).toContain('дорога сама выбирает');
    expect(result.state.evidence[0].id).toBe('opening-evelyn-journey');
  });

  it('adds a quiet clue about the former owner without explaining the mystery', () => {
    const result = askOpeningQuestion(createInitialState(), 'owner');
    expect(result.error).toBeUndefined();
    expect(result.response).toContain('две чашки');
    expect(result.response).toContain('человек или его дорога');
    expect(result.state.flags).toContain('opening-question-evelyn-owner');
    expect(result.state.evidence[0]).toMatchObject({
      id: 'opening-evelyn-owner',
      title: 'Две чашки прежнего владельца'
    });
    expect(result.state.journal[0].text).toContain('Вы знали прежнего владельца?');
  });

  it('prevents asking the same opening question twice', () => {
    const first = askOpeningQuestion(createInitialState(), 'stairs');
    const second = askOpeningQuestion(first.state, 'stairs');
    expect(second.error).toBe('Ты уже задавал этот вопрос.');
    expect(second.state.journal).toHaveLength(first.state.journal.length);
  });

  it('does not expose the opening conversation for other guests or later shifts', () => {
    const later = { ...createInitialState(), day: 2 };
    expect(askOpeningQuestion(later, 'stairs').error).toBe('Эвелин уже ушла. Сейчас этот разговор невозможен.');
  });
  it('lets Thomas have optional ordinary small talk during the first shift without making him suspicious', () => {
    const initial = { ...createInitialState(), guest: guests.find(guest => guest.id === 'miller')!, guestIndex: 2 };
    const asked = askRegularGuestQuestion(initial, 'route');
    expect(asked.error).toBeUndefined();
    expect(asked.response).toContain('заправка');
    expect(asked.state.flags).toContain('first-shift-miller-route');
    expect(asked.state.journal[0].kind).toBe('normal');
    expect(asked.state.evidence).toEqual([]);
    expect(asked.state.guest?.suspicious).toBe(false);
    expect(askRegularGuestQuestion(asked.state, 'route').error).toMatch(/уже спрашивал/i);
    expect(askRegularGuestQuestion(initial, 'coffee').state.flags).toContain('first-shift-miller-coffee');
  });

  it('lets Margaret share an ordinary detail about her move without creating a clue', () => {
    const initial = { ...createInitialState(), guest: guests.find(guest => guest.id === 'regular-margaret')!, guestIndex: 3 };
    const asked = askRegularGuestQuestion(initial, 'sister');
    expect(asked.error).toBeUndefined();
    expect(asked.response).toContain('оставила свет на кухне');
    expect(asked.state.flags).toContain('first-shift-margaret-sister');
    expect(asked.state.journal[0].kind).toBe('normal');
    expect(asked.state.evidence).toEqual([]);
    expect(asked.state.guest?.suspicious).toBe(false);
    expect(askRegularGuestQuestion(asked.state, 'sister').error).toMatch(/уже спрашивал/i);
    expect(askRegularGuestQuestion({ ...initial, day: 2 }, 'sister').error).toBeTruthy();
  });

  it('lets Daniel share a quiet detail about the drive without making him suspicious', () => {
    const initial = { ...createInitialState(), guest: guests.find(guest => guest.id === 'regular-daniel')!, guestIndex: 4 };
    const asked = askRegularGuestQuestion(initial, 'headphones');
    expect(asked.error).toBeUndefined();
    expect(asked.response).toContain('Плейлист закончился');
    expect(asked.state.flags).toContain('first-shift-daniel-headphones');
    expect(asked.state.journal[0].kind).toBe('normal');
    expect(asked.state.evidence).toEqual([]);
    expect(asked.state.guest?.suspicious).toBe(false);
    expect(askRegularGuestQuestion(asked.state, 'headphones').error).toMatch(/уже спрашивал/i);
    expect(askRegularGuestQuestion({ ...initial, day: 2 }, 'headphones').error).toBeTruthy();
  });

  it('records the laundry shelf note once as ordinary motel housekeeping', () => {
    const initial = createInitialState();
    const inspected = inspectLaundryShelf(initial);
    expect(inspected.error).toBeUndefined();
    expect(inspected.state.flags).toContain('first-shift-laundry-note');
    expect(inspected.state.journal[0].kind).toBe('normal');
    expect(inspected.state.journal[0].text).toContain('Одна мерная ложка');
    expect(inspectLaundryShelf(inspected.state).error).toMatch(/уже осмотрел/i);
    expect(loadGame(JSON.stringify(inspected.state)).flags).toContain('first-shift-laundry-note');
    expect(inspectLaundryShelf({ ...initial, day: 2 }).error).toBeTruthy();
    expect(inspectLaundryShelf({ ...initial, night: true }).error).toBeTruthy();
  });

  it('keeps Thomas small talk unavailable outside the first shift or after he leaves', () => {
    const initial = createInitialState();
    const later = { ...initial, day: 2, guest: guests.find(guest => guest.id === 'miller')! };
    expect(askRegularGuestQuestion(later, 'route').error).toMatch(/уже ушёл/i);
    expect(askRegularGuestQuestion({ ...initial, guest: null }, 'route').error).toBeTruthy();
    expect(askRegularGuestQuestion({ ...later, night: true }, 'route').error).toBeTruthy();
  });

  it('adds the quiet two-cups detail only when first-shift coffee is prepared for Thomas', () => {
    const initial = { ...createInitialState(), guest: guests.find(guest => guest.id === 'miller')!, guestIndex: 2 };
    const served = resolveGuestRequest(initial, 'fulfill');
    expect(served.error).toBeUndefined();
    expect(served.state.flags).toContain('first-shift-two-cups');
    expect(served.state.journal[0].text).toContain('две чашки');
    expect(served.state.journal[0].kind).toBe('warning');
    expect(loadGame(JSON.stringify(served.state)).flags).toContain('first-shift-two-cups');
    expect(resolveGuestRequest(initial, 'decline').state.flags).not.toContain('first-shift-two-cups');
  });

  it('does not replay the two-cups detail on later days or duplicate the first-shift entry', () => {
    const initial = { ...createInitialState(), guest: guests.find(guest => guest.id === 'miller')!, day: 2, guestIndex: 2 };
    const later = resolveGuestRequest(initial, 'fulfill');
    expect(later.state.flags).not.toContain('first-shift-two-cups');
    expect(later.state.journal[0].text).not.toContain('две чашки');
    const alreadySeen = { ...initial, day: 1, flags: ['first-shift-two-cups'] };
    expect(resolveGuestRequest(alreadySeen, 'fulfill').state.journal[0].text).not.toContain('две чашки');
  });

});


describe('nightly camera verification', () => {
  it('does not let a previous night camera inspection authorize a parking recording', () => {
    const stale = {
      ...createInitialState(),
      day: 2,
      night: true,
      flags: ['parking-figure', 'camera-viewed-parking', 'camera-viewed-1-parking']
    };
    expect(recordCameraFigure(stale)).toBe(stale);

    const viewedTonight = inspectCamera(stale, 'parking');
    const recorded = recordCameraFigure(viewedTonight);
    expect(recorded.flags).toContain('camera-recorded-figure');
  });

  it('requires a current-night hallway check for resident movement recordings', () => {
    const initial = createInitialState();
    const stale = {
      ...initial,
      day: 2,
      night: true,
      rooms: { ...initial.rooms, '01': 'occupied' as const },
      roomResidents: { '01': 'regular-margaret' },
      flags: ['resident-movement-room-01', 'camera-viewed-hall', 'camera-viewed-1-hall']
    };
    expect(recordResidentMovement(stale, '01')).toBe(stale);

    const recorded = recordResidentMovement(inspectCamera(stale, 'hall'), '01');
    expect(recorded.flags).toContain('camera-recorded-resident-movement');
  });

  it('requires a current-night hallway check for corridor encounter recordings', () => {
    const initial = createInitialState();
    const stale = {
      ...initial,
      day: 2,
      night: true,
      rooms: { ...initial.rooms, '01': 'occupied' as const },
      roomResidents: { '01': 'regular-margaret' },
      flags: ['resident-corridor-room-01', 'camera-viewed-hall', 'camera-viewed-1-hall']
    };
    expect(recordResidentCorridorMovement(stale, '01')).toBe(stale);

    const recorded = recordResidentCorridorMovement(inspectCamera(stale, 'hall'), '01');
    expect(recorded.flags).toContain('camera-recorded-resident-corridor');
  });
});


describe('night patrol tactical benefits', () => {
  it('lets a reception patrol uncover a warning beside the phone', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'phone-whisper',
      flags: ['night-patrol-1-reception']
    };
    const followed = resolvePhoneWhisper(state, 'follow-note');
    expect(followed.flags).toContain('followed-warning');
    expect(followed.journal[0].text).toContain('записку');
  });

  it('makes a parking recording more conclusive after a physical patrol', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'parking-figure',
      flags: ['night-patrol-1-parking']
    };
    const recorded = resolveParkingFigure(state, 'record');
    expect(recorded.evidence[0].detail).toContain('парковка была совершенно пуста');
    expect(recorded.evidence[0].detail).toContain('ни одного следа');
  });

  it('protects clean laundry when the laundry room was checked before a leak', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'plumbing-leak',
      maintenance: { heating: 100, plumbing: 45, electrical: 100 },
      flags: ['night-patrol-1-laundry']
    };
    const inspected = resolveMaintenanceNightEvent(state, 'inspect');
    expect(inspected.dirtyLaundry).toBe(0);
    expect(inspected.maintenance.plumbing).toBe(44);
  });

  it('reduces electrical damage when the owner room was checked before investigating it', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'room-08-aftercall',
      flags: ['room-08-call-answered', 'night-patrol-1-owner-room'],
      maintenance: { heating: 100, plumbing: 100, electrical: 100 }
    };
    const inspected = resolveRoom08NightEvent(state, 'inspect-owner-room');
    expect(inspected.maintenance.electrical).toBe(97);
    expect(inspected.evidence[0].detail).toContain('прошлого обхода');
  });

  it('keeps the existing corridor safety gate tied to both camera and physical patrol', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'corridor-intruder',
      flags: ['camera-viewed-1-hall', 'night-patrol-1-corridor']
    };
    const approached = resolveCorridorIntruder(state, 'approach');
    expect(approached.gameOver).toBeNull();
    expect(approached.flags).toContain('corridor-intruder-investigated-1');
  });
});
