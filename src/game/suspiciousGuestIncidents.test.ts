import { describe, expect, it } from 'vitest';
import { createInitialState, resolveGuestNightIncident, type GameState } from './engine';

describe('suspicious guest night incidents', () => {
  it('lets the player contain Bell reflection without damaging motel systems', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'bell-reflection',
      roomResidents: { '07': 'bell' },
      maintenance: { heating: 100, plumbing: 100, electrical: 100 }
    };
    const next = resolveGuestNightIncident(state, 'keep');
    expect(next.activeEvent).toBeNull();
    expect(next.flags).toContain('bell-plaque-covered');
    expect(next.evidence.some(item => item.id === 'bell-reflection-1')).toBe(true);
    expect(next.maintenance.electrical).toBe(100);
  });

  it('makes touching Bell reflection damage electrical maintenance', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'bell-reflection',
      roomResidents: { '07': 'bell' }
    };
    const next = resolveGuestNightIncident(state, 'open');
    expect(next.flags).toContain('bell-plaque-touched');
    expect(next.maintenance.electrical).toBeLessThan(state.maintenance.electrical);
  });

  it('lets the player verify Silas ticket without causing damage', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'silas-ticket',
      roomResidents: { '06': 'silas' }
    };
    const next = resolveGuestNightIncident(state, 'check');
    expect(next.activeEvent).toBeNull();
    expect(next.flags).toContain('silas-ticket-checked');
    expect(next.maintenance.electrical).toBe(100);
  });

  it('makes ignoring Silas ticket damage electrical maintenance', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'silas-ticket',
      roomResidents: { '06': 'silas' }
    };
    const next = resolveGuestNightIncident(state, 'leave');
    expect(next.flags).toContain('silas-ticket-ignored');
    expect(next.maintenance.electrical).toBeLessThan(state.maintenance.electrical);
  });

  it('does not resolve an incident with a decision from another incident', () => {
    const state = {
      ...createInitialState(),
      night: true,
      activeEvent: 'bell-reflection'
    };
    expect(resolveGuestNightIncident(state, 'check')).toBe(state);
  });
  it('preserves June’s request when the suitcase stays closed and records the cost of opening it', () => {
    const initial = createInitialState();
    const guestMemory: GameState['guestMemory'] = {
      june: { visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 0, wasInspected: true, documentsChecked: true }
    };
    const state = {
      ...initial,
      night: true,
      activeEvent: 'june-suitcase',
      roomResidents: { '05': 'june' },
      guestMemory,
      flags: [...initial.flags, 'guest-request-june-keep-luggage-closed-fulfilled']
    };

    const kept = resolveGuestNightIncident(state, 'keep');
    expect(kept.guestMemory.june.trust).toBe(1);
    expect(kept.maintenance.plumbing).toBe(100);
    expect(kept.resolvedEvents).toContain('june-suitcase');

    const opened = resolveGuestNightIncident(state, 'open');
    expect(opened.flags).toContain('june-promise-broken');
    expect(opened.guestMemory.june.trust).toBe(-2);
    expect(opened.maintenance.plumbing).toBe(88);
    expect(opened.evidence.some(item => item.id === 'june-suitcase-1')).toBe(true);
  });

  it('makes ignoring Frank’s agreed wake-up damage both trust and electrical maintenance', () => {
    const initial = createInitialState();
    const guestMemory: GameState['guestMemory'] = {
      frank: { visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 0, wasInspected: true, documentsChecked: true }
    };
    const state = {
      ...initial,
      night: true,
      activeEvent: 'frank-engine',
      roomResidents: { '03': 'frank' },
      guestMemory,
      flags: [...initial.flags, 'guest-request-frank-wake-early-fulfilled']
    };

    const woken = resolveGuestNightIncident(state, 'wake');
    expect(woken.guestMemory.frank.trust).toBe(1);
    expect(woken.maintenance.electrical).toBe(100);

    const ignored = resolveGuestNightIncident(state, 'ignore');
    expect(ignored.flags).toContain('frank-promise-broken');
    expect(ignored.guestMemory.frank.trust).toBe(-1);
    expect(ignored.maintenance.electrical).toBe(90);
  });

  it('makes checking Nora’s door break the room promise and weaken heating', () => {
    const initial = createInitialState();
    const guestMemory: GameState['guestMemory'] = {
      nora: { visits: 1, lastOutcome: 'accepted', lastDay: 1, trust: 0, wasInspected: true, documentsChecked: true }
    };
    const state = {
      ...initial,
      night: true,
      activeEvent: 'nora-knock',
      roomResidents: { '06': 'nora' },
      guestMemory,
      flags: [...initial.flags, 'guest-request-nora-room-six-fulfilled']
    };

    const leftAlone = resolveGuestNightIncident(state, 'leave');
    expect(leftAlone.guestMemory.nora.trust).toBe(1);
    expect(leftAlone.maintenance.heating).toBe(100);

    const checked = resolveGuestNightIncident(state, 'check');
    expect(checked.flags).toContain('nora-promise-broken');
    expect(checked.guestMemory.nora.trust).toBe(-2);
    expect(checked.maintenance.heating).toBe(92);
    expect(checked.evidence.some(item => item.id === 'nora-knock-1')).toBe(true);
  });

});
