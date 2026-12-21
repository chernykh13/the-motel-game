import { describe, expect, it } from 'vitest';
import { createInitialState, resolveGuestNightIncident } from './engine';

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
});
