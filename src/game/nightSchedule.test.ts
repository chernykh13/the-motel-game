import { describe, expect, it } from 'vitest';
import {
  advanceNightTime,
  createInitialState,
  resolveGuestMimic,
  resolveRoom08NightEvent,
  type GameState
} from './engine';

describe('night event scheduling', () => {
  const overlappingEventsState = (): GameState => ({
    ...createInitialState(),
    day: 3,
    night: true,
    nightMinute: 26 * 60 + 35,
    roomResidents: { '07': 'regular-peter' },
    flags: ['owner-letter-sealed', 'room-08-door-anomaly']
  });

  it('does not drop the second event when two incidents share the same minute', () => {
    const first = advanceNightTime(overlappingEventsState(), 5);
    expect(first.event?.id).toBe('guest-mimic');
    expect(first.state.nightMinute).toBe(26 * 60 + 40);

    const afterMimic = resolveGuestMimic(first.state, 'check-register');
    const second = advanceNightTime(afterMimic, 1);
    expect(second.event?.id).toBe('room-08-camera');
    expect(second.state.nightMinute).toBe(26 * 60 + 40);

    const afterCamera = resolveRoom08NightEvent(second.state, 'record');
    expect(afterCamera.activeEvent).toBeNull();
    expect(afterCamera.resolvedEvents).toContain('room-08-camera');

    const noDuplicate = advanceNightTime(afterCamera, 5);
    expect(noDuplicate.event).toBeNull();
    expect(noDuplicate.state.nightMinute).toBe(26 * 60 + 45);
  });

  it('keeps the first same-minute incident pending when only the other incident is eligible', () => {
    const state = {
      ...overlappingEventsState(),
      day: 2,
      roomResidents: {},
      flags: ['owner-letter-sealed', 'room-08-door-anomaly']
    };
    const result = advanceNightTime(state, 5);
    expect(result.event?.id).toBe('room-08-camera');
    expect(result.state.nightMinute).toBe(26 * 60 + 40);
  });
  it('only schedules a suspicious visitor incident when that visitor was actually checked in', () => {
    const visitorEvents = [
      { id: 'bell-reflection', minute: 24 * 60 + 35, guestId: 'bell', roomId: '07' },
      { id: 'june-suitcase', minute: 26 * 60 + 20, guestId: 'june', roomId: '05' },
      { id: 'nora-knock', minute: 26 * 60 + 50, guestId: 'nora', roomId: '06' },
      { id: 'silas-ticket', minute: 27 * 60 + 30, guestId: 'silas', roomId: '06' },
      { id: 'frank-engine', minute: 27 * 60 + 40, guestId: 'frank', roomId: '03' }
    ] as const;

    for (const visitor of visitorEvents) {
      const base = {
        ...createInitialState(),
        night: true,
        nightMinute: visitor.minute - 1,
        roomResidents: {}
      };

      expect(advanceNightTime(base, 1).event, visitor.id + ' should stay quiet after refusal').toBeNull();

      const admitted = {
        ...base,
        roomResidents: { [visitor.roomId]: visitor.guestId }
      };
      expect(advanceNightTime(admitted, 1).event?.id).toBe(visitor.id);
    }
  });

});
