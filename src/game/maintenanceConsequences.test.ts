import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  isCameraSignalLost,
  resolveMaintenanceNightEvent,
  advanceShift,
  type GameState
} from './engine';

describe('critical maintenance consequences', () => {
  it('warns about failing systems when the night shift begins', () => {
    const state: GameState = {
      ...createInitialState(),
      maintenance: { heating: 42, plumbing: 100, electrical: 18 }
    };
    const next = advanceShift(state);
    expect(next.night).toBe(true);
    expect(next.journal[0].time).toBe('22:00');
    expect(next.journal[0].text).toContain('отопление (42%)');
    expect(next.journal[0].text).toContain('электрика (18%)');
  });

  it('keeps critical electrical camera failures active across a wider part of the night', () => {
    const state: GameState = {
      ...createInitialState(),
      night: true,
      nightMinute: 25 * 60 + 15,
      maintenance: { heating: 100, plumbing: 100, electrical: 20 }
    };
    expect(isCameraSignalLost(state, 'hall')).toBe(true);
    expect(isCameraSignalLost({ ...state, nightMinute: 26 * 60 + 10 }, 'hall')).toBe(true);
    expect(isCameraSignalLost({ ...state, nightMinute: 26 * 60 + 30 }, 'hall')).toBe(false);
  });

  it('makes inspecting a critically damaged electrical panel worsen the outage', () => {
    const state: GameState = {
      ...createInitialState(),
      night: true,
      activeEvent: 'electrical-failure',
      nightMinute: 25 * 60 + 40,
      maintenance: { heating: 100, plumbing: 100, electrical: 20 }
    };
    const next = resolveMaintenanceNightEvent(state, 'inspect');
    expect(next.maintenance.electrical).toBe(12);
    expect(next.evidence.some(item => item.id === 'electrical-relay-1')).toBe(true);
  });

  it('makes a critical plumbing rupture damage two laundry loads when the player skipped patrol', () => {
    const state: GameState = {
      ...createInitialState(),
      night: true,
      activeEvent: 'plumbing-leak',
      nightMinute: 26 * 60 + 5,
      dirtyLaundry: 1,
      maintenance: { heating: 100, plumbing: 20, electrical: 100 }
    };
    const next = resolveMaintenanceNightEvent(state, 'inspect');
    expect(next.dirtyLaundry).toBe(3);
    expect(next.maintenance.plumbing).toBe(12);
    expect(next.evidence.some(item => item.id === 'plumbing-footprints-1')).toBe(true);
  });

  it('makes ignoring a critical heating failure cost a guest more trust', () => {
    const initial = createInitialState();
    const state: GameState = {
      ...initial,
      night: true,
      activeEvent: 'heating-failure',
      nightMinute: 27 * 60,
      roomResidents: { '07': 'regular-peter' },
      guestMemory: {
        'regular-peter': {
          visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 0,
          wasInspected: true, documentsChecked: true
        }
      },
      maintenance: { heating: 20, plumbing: 100, electrical: 100 }
    };
    const next = resolveMaintenanceNightEvent(state, 'ignore');
    expect(next.guestMemory['regular-peter'].trust).toBe(-2);
    expect(next.journal[0].text).toContain('съехал');
  });
});
