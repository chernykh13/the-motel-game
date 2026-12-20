import { describe, expect, it } from 'vitest';
import {
  advanceNightTime,
  advanceShift,
  createInitialState,
  getActiveNightEvent,
  getResidentCorridorRoom,
  resolveNightEvent
} from './engine';

describe('resident night location tracking', () => {
  it('clears yesterday room markers so tonight events target the current resident', () => {
    const initial = createInitialState();
    const previousNight = {
      ...initial,
      night: true,
      rooms: { ...initial.rooms, '04': 'occupied' as const },
      roomResidents: { '04': 'evelyn' },
      flags: ['resident-movement-room-04', 'resident-corridor-room-04'],
      resolvedEvents: ['resident-movement', 'resident-corridor']
    };

    const morning = advanceShift(previousNight);
    expect(morning.flags.some(flag => flag.startsWith('resident-movement-room-'))).toBe(false);
    expect(morning.flags.some(flag => flag.startsWith('resident-corridor-room-'))).toBe(false);

    const tonight = {
      ...morning,
      night: true,
      nightMinute: 24 * 60,
      rooms: { ...morning.rooms, '01': 'occupied' as const },
      roomResidents: { '01': 'regular-margaret' },
      resolvedEvents: []
    };
    const movement = advanceNightTime(tonight, 20);
    expect(movement.event?.id).toBe('resident-movement');
    expect(getActiveNightEvent(movement.state)?.title).toContain('номер 01');

    const movementClosed = resolveNightEvent(movement.state);
    const corridor = advanceNightTime(movementClosed, 50);
    expect(corridor.event?.id).toBe('resident-corridor');
    expect(getActiveNightEvent(corridor.state)?.title).toContain('номер 01');
    expect(getResidentCorridorRoom(corridor.state)).toBe('01');
  });
});
