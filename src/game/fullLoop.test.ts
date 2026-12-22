import { describe, expect, it } from 'vitest';
import {
  advanceDayTime,
  advanceNightTime,
  advanceShift,
  cleanRoom,
  createInitialState,
  getLastShiftReport,
  guestForShift,
  loadGame,
  resolveGuest,
  resolveNightEvent,
  verifyGuestDocuments,
  washLaundry,
  type GameState
} from './engine';

const END_OF_NIGHT = 29 * 60 + 59;

function arriveAtNextGuest(state: GameState): GameState {
  let next = state;
  let attempts = 0;
  while (!next.guest && next.nextGuestMinute !== null && attempts < 4) {
    const previousMinute = next.shiftMinute;
    next = advanceDayTime(next, Math.max(1, next.nextGuestMinute - next.shiftMinute), true);
    if (!next.guest && next.shiftMinute === previousMinute) break;
    attempts += 1;
  }
  return next;
}

function finishNight(state: GameState): GameState {
  let next = advanceShift(state);
  let attempts = 0;
  while (next.nightMinute < END_OF_NIGHT && attempts < 80) {
    const previousMinute = next.nightMinute;
    const result = advanceNightTime(next, 20);
    next = result.state;
    if (result.event) {
      next = resolveNightEvent(next);
    } else if (next.nightMinute === previousMinute) {
      throw new Error('Night simulation stopped before dawn.');
    }
    attempts += 1;
  }
  if (next.nightMinute < END_OF_NIGHT || next.activeEvent) {
    throw new Error('Night simulation did not reach dawn.');
  }
  return next;
}

describe('complete motel shift', () => {
  it('closes an insolvent motel at dawn and preserves that result after loading', () => {
    const initial = createInitialState();
    const nightState: GameState = {
      ...initial,
      night: true,
      nightMinute: END_OF_NIGHT,
      guest: null,
      guestIndex: 6,
      money: 0
    };

    const closed = advanceShift(nightState);
    expect(closed.money).toBeLessThan(0);
    expect(closed.gameOver?.cause).toContain('касса ушла в минус');
    expect(closed.guest).toBeNull();
    expect(closed.guestIndex).toBe(6);
    expect(closed.nextGuestMinute).toBeNull();

    const restored = loadGame(JSON.stringify(closed));
    expect(restored.gameOver).toEqual(closed.gameOver);

    const zeroBalance = advanceShift({ ...nightState, money: 18 });
    expect(zeroBalance.money).toBe(0);
    expect(zeroBalance.gameOver).toBeNull();
    expect(zeroBalance.guest).not.toBeNull();
  });

  it('runs all six arrivals through night duty, dawn settlement and room recovery', () => {
    let state = createInitialState();
    const arrivals: string[] = [];

    for (let index = 0; index < 6; index += 1) {
      state = arriveAtNextGuest(state);
      expect(state.guest, 'the next scheduled visitor should arrive').not.toBeNull();
      const guest = state.guest!;
      arrivals.push(guest.id);

      const checked = verifyGuestDocuments(state);
      const decision = guest.suspicious ? 'refuse' : 'accept';
      const result = resolveGuest(checked, decision);
      expect(result.error).toBeUndefined();
      state = result.state;
    }

    expect(new Set(arrivals).size).toBe(6);
    expect(state.guest).toBeNull();
    expect(state.guestIndex).toBe(6);
    expect(state.nextGuestMinute).toBeNull();

    const nightEnd = finishNight(state);
    const nextDay = advanceShift(nightEnd);
    const report = getLastShiftReport(nextDay);

    expect(nextDay.day).toBe(2);
    expect(nextDay.night).toBe(false);
    expect(nextDay.guest).not.toBeNull();
    expect(nextDay.gameOver).toBeNull();
    expect(report).not.toBeNull();
    expect(report!.income).toBe(118);
    expect(report!.closingBalance).toBeGreaterThan(0);
    expect(report!.openingBalance + report!.net).toBe(report!.closingBalance);
    expect(report!.roomsToClean).toBe(6);
    expect(report!.dirtyLaundry).toBe(5);

    const dirtyRooms = Object.entries(nextDay.rooms).filter(([, status]) => status === 'dirty').map(([roomId]) => roomId);
    let recovered = nextDay;
    while (recovered.cleanLaundry < dirtyRooms.length) {
      const laundry = washLaundry(recovered);
      expect(laundry.error).toBeUndefined();
      recovered = laundry.state;
    }
    for (const roomId of dirtyRooms) recovered = cleanRoom(recovered, roomId);

    expect(Object.values(recovered.rooms).filter(status => status === 'dirty')).toHaveLength(0);
    expect(Object.values(recovered.rooms).filter(status => status === 'free')).toHaveLength(8);
    expect(recovered.guest?.id).toBe('bell');
    expect(recovered.gameOver).toBeNull();
  });

  it('ends the arrival phase cleanly when no prepared room remains', () => {
    const initial = createInitialState();
    const blocked: GameState = {
      ...initial,
      guest: null,
      guestIndex: 1,
      shiftMinute: 19 * 60 + 20,
      nextGuestMinute: 19 * 60 + 25,
      rooms: {
        '01': 'dirty', '02': 'dirty', '03': 'dirty', '04': 'dirty',
        '05': 'dirty', '06': 'dirty', '07': 'dirty', '08': 'dirty'
      }
    };

    expect(Object.values(blocked.rooms)).toEqual(Array(8).fill('dirty'));
    expect(guestForShift(blocked.day, blocked.guestIndex, blocked.rooms, blocked.guestMemory)).toBeNull();

    const afterArrival = advanceDayTime(blocked, 5);
    expect(afterArrival.guest).toBeNull();
    expect(afterArrival.guestIndex).toBe(6);
    expect(afterArrival.nextGuestMinute).toBeNull();
    expect(afterArrival.journal[0].text).toContain('свободных подготовленных номеров');
    expect(advanceShift(afterArrival).night).toBe(true);
  });

  it('recovers older saves with an invalid or unavailable guest without blocking the shift', () => {
    const initial = createInitialState();
    const noRooms = {
      '01': 'dirty' as const, '02': 'dirty' as const, '03': 'dirty' as const, '04': 'dirty' as const,
      '05': 'dirty' as const, '06': 'dirty' as const, '07': 'dirty' as const, '08': 'dirty' as const
    };

    const idleSave = loadGame(JSON.stringify({
      ...initial,
      guest: null,
      guestIndex: 2,
      nextGuestMinute: null,
      rooms: noRooms
    }));
    expect(idleSave.guest).toBeNull();
    expect(idleSave.guestIndex).toBe(2);
    expect(idleSave.nextGuestMinute).toBe(20 * 60 + 15);

    const lateSave = loadGame(JSON.stringify({
      ...initial,
      shiftMinute: 21 * 60,
      guest: null,
      guestIndex: 2,
      nextGuestMinute: null,
      rooms: noRooms
    }));
    expect(lateSave.nextGuestMinute).toBe(21 * 60 + 5);

    const staleGuestSave = loadGame(JSON.stringify({
      ...initial,
      guestIndex: 1,
      guest: initial.guest,
      rooms: noRooms
    }));
    expect(staleGuestSave.guest).toBeNull();
    expect(staleGuestSave.guestIndex).toBe(1);
    expect(staleGuestSave.nextGuestMinute).toBe(20 * 60 + 15);
    expect(staleGuestSave.journal.some(entry => entry.text.includes('Первую машину задержали до 20:15'))).toBe(true);
  });

  it('opens the next shift without a softlock when every room is still dirty', () => {
    const initial = createInitialState();
    const nightState: GameState = {
      ...initial,
      night: true,
      nightMinute: END_OF_NIGHT,
      guest: null,
      guestIndex: 6,
      cleanLaundry: 0,
      dirtyLaundry: 0,
      rooms: {
        '01': 'occupied', '02': 'occupied', '03': 'occupied', '04': 'occupied',
        '05': 'occupied', '06': 'occupied', '07': 'occupied', '08': 'occupied'
      }
    };

    const nextShift = advanceShift(nightState);
    expect(nextShift.day).toBe(initial.day + 1);
    expect(nextShift.guest).toBeNull();
    expect(nextShift.guestIndex).toBe(0);
    expect(nextShift.nextGuestMinute).toBe(20 * 60 + 15);
    expect(nextShift.journal.some(entry => entry.text.includes('Первую машину задержали до 20:15'))).toBe(true);

    expect(nextShift.dirtyLaundry).toBe(8);
    expect(nextShift.cleanLaundry).toBe(0);
    const washed = washLaundry(nextShift);
    expect(washed.error).toBeUndefined();
    expect(washed.state.cleanLaundry).toBe(1);
    const cleaned = cleanRoom(washed.state, '01');
    expect(cleaned.rooms['01']).toBe('free');
    const arrival = advanceDayTime(cleaned, 100, true);
    expect(arrival.guest).not.toBeNull();
    expect(arrival.guest?.room).toBe('01');
  });

});
