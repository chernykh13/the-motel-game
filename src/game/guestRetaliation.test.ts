import { describe, expect, it } from 'vitest';
import {
  advanceNightTime,
  createInitialState,
  resolveGuestRetaliation,
  resolveGuestNightIncident,
  loadGame,
  type GameState
} from './engine';

function makeHostileNight(trust = -3): GameState {
  const initial = createInitialState();
  return {
    ...initial,
    day: 3,
    night: true,
    nightMinute: 28 * 60 + 15,
    guest: null,
    activeEvent: null,
    rooms: { ...initial.rooms, '05': 'occupied' },
    roomResidents: { '05': 'june' },
    guestMemory: {
      june: {
        visits: 2,
        lastOutcome: 'accepted',
        lastDay: 2,
        trust,
        wasInspected: true,
        documentsChecked: true,
        lastRoom: '05'
      }
    }
  };
}

describe('guest retaliation', () => {
  it('only schedules a threat after a resident guest trust reaches its lowest level', () => {
    const hostile = advanceNightTime(makeHostileNight(), 20);
    expect(hostile.event?.id).toBe('guest-retaliation');
    expect(hostile.event?.time).toBe('04:25');
    expect(hostile.event?.title).toContain('June Holloway');
    expect(hostile.event?.description).toContain('номере 05');

    const wary = advanceNightTime(makeHostileNight(-2), 20);
    expect(wary.event?.id).not.toBe('guest-retaliation');

    const noResident = makeHostileNight();
    const empty = advanceNightTime({ ...noResident, roomResidents: {} }, 20);
    expect(empty.event?.id).not.toBe('guest-retaliation');
  });

  it('turns a broken guest promise into the night retaliation threshold', () => {
    const initial = createInitialState();
    const guestMemory: GameState['guestMemory'] = {
      june: {
        visits: 2,
        lastOutcome: 'accepted',
        lastDay: 2,
        trust: -1,
        wasInspected: true,
        documentsChecked: true,
        lastRoom: '05'
      }
    };
    const afterBrokenPromise = resolveGuestNightIncident({
      ...initial,
      day: 3,
      night: true,
      activeEvent: 'june-suitcase',
      nightMinute: 26 * 60 + 20,
      roomResidents: { '05': 'june' },
      guestMemory,
      flags: [...initial.flags, 'guest-request-june-keep-luggage-closed-fulfilled']
    }, 'open');

    expect(afterBrokenPromise.guestMemory.june.trust).toBe(-3);
    expect(afterBrokenPromise.flags).toContain('june-promise-broken');

    const retaliation = advanceNightTime({ ...afterBrokenPromise, nightMinute: 28 * 60 + 15 }, 20);
    expect(retaliation.event?.id).toBe('guest-retaliation');
  });

  it('lets the player survive by locking the staff door and waiting', () => {
    const pending = advanceNightTime(makeHostileNight(), 20).state;
    const survived = resolveGuestRetaliation(pending, 'lock');

    expect(survived.activeEvent).toBeNull();
    expect(survived.gameOver).toBeNull();
    expect(survived.flags).toContain('guest-retaliation-locked-3');
    expect(survived.resolvedEvents).toContain('guest-retaliation');
    expect(survived.journal[0].text).toContain('June Holloway');

    const later = advanceNightTime(survived, 20);
    expect(later.event?.id).not.toBe('guest-retaliation');
    expect(later.state.nightMinute).toBe(28 * 60 + 45);
  });

  it('kills the player for opening the door to a repeatedly mistreated guest', () => {
    const pending = advanceNightTime(makeHostileNight(), 20).state;
    const fatal = resolveGuestRetaliation(pending, 'approach');

    expect(fatal.activeEvent).toBeNull();
    expect(fatal.gameOver?.day).toBe(3);
    expect(fatal.gameOver?.cause).toContain('June Holloway');
    expect(fatal.flags).toContain('guest-retaliation-opened-3');
    expect(loadGame(JSON.stringify(fatal)).gameOver).toEqual(fatal.gameOver);
  });

  it('does not resolve an unrelated event or a decision outside the night phase', () => {
    const pending = advanceNightTime(makeHostileNight(), 20).state;
    expect(resolveGuestRetaliation({ ...pending, activeEvent: 'phone-whisper' }, 'lock').activeEvent).toBe('phone-whisper');
    expect(resolveGuestRetaliation({ ...pending, night: false }, 'lock').activeEvent).toBe('guest-retaliation');
  });
});
