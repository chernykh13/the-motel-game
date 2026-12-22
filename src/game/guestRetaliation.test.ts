import { describe, expect, it } from 'vitest';
import {
  advanceNightTime,
  createInitialState,
  resolveGuestRetaliation,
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

  it('lets the player survive by locking the staff door and waiting', () => {
    const pending = advanceNightTime(makeHostileNight(), 20).state;
    const survived = resolveGuestRetaliation(pending, 'lock');

    expect(survived.activeEvent).toBeNull();
    expect(survived.gameOver).toBeNull();
    expect(survived.flags).toContain('guest-retaliation-locked-3');
    expect(survived.resolvedEvents).toContain('guest-retaliation');
    expect(survived.journal[0].text).toContain('June Holloway');
  });

  it('kills the player for opening the door to a repeatedly mistreated guest', () => {
    const pending = advanceNightTime(makeHostileNight(), 20).state;
    const fatal = resolveGuestRetaliation(pending, 'approach');

    expect(fatal.activeEvent).toBeNull();
    expect(fatal.gameOver?.day).toBe(3);
    expect(fatal.gameOver?.cause).toContain('June Holloway');
    expect(fatal.flags).toContain('guest-retaliation-opened-3');
  });

  it('does not resolve an unrelated event or a decision outside the night phase', () => {
    const pending = advanceNightTime(makeHostileNight(), 20).state;
    expect(resolveGuestRetaliation({ ...pending, activeEvent: 'phone-whisper' }, 'lock').activeEvent).toBe('phone-whisper');
    expect(resolveGuestRetaliation({ ...pending, night: false }, 'lock').activeEvent).toBe('guest-retaliation');
  });
});
