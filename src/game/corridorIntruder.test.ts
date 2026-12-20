import { describe, expect, it } from 'vitest';
import { advanceNightTime, createInitialState, loadGame, recordNightPatrol, inspectCamera, resolveCorridorIntruder, type GameState } from './engine';

describe('corridor intruder', () => {
  const intruderState = (): GameState => ({
    ...createInitialState(),
    day: 2,
    night: true,
    nightMinute: 25 * 60 + 10,
    resolvedEvents: ['phone-whisper', 'confession-echo', 'resident-movement', 'electrical-failure', 'plumbing-leak', 'heating-failure', 'room-08-aftercall', 'resident-corridor', 'parking-figure', 'june-suitcase', 'room-08-camera', 'nora-knock', 'room-knock', 'room-08-knock', 'frank-engine', 'room-08-call']
  });

  it('reveals the creature on the hallway camera from the second night', () => {
    const result = advanceNightTime(intruderState(), 20);
    expect(result.event?.id).toBe('corridor-intruder');
    expect(result.state.activeEvent).toBe('corridor-intruder');
    expect(result.state.nightMinute).toBe(25 * 60 + 25);
  });

  it('kills the player who enters without checking the camera and patrolling the corridor', () => {
    const state = { ...intruderState(), activeEvent: 'corridor-intruder' };
    const result = resolveCorridorIntruder(state, 'approach');
    expect(result.gameOver?.day).toBe(2);
    expect(result.gameOver?.cause).toContain('не проверив камеры');
    expect(result.activeEvent).toBeNull();
  });

  it('allows a prepared player to investigate and collect evidence', () => {
    let state: GameState = { ...intruderState(), activeEvent: 'corridor-intruder' };
    state = inspectCamera(state, 'hall');
    state = recordNightPatrol(state, 'corridor');
    const result = resolveCorridorIntruder(state, 'approach');
    expect(result.gameOver).toBeNull();
    expect(result.flags).toContain('corridor-intruder-investigated-2');
    expect(result.evidence.some(item => item.id === 'corridor-intruder-2')).toBe(true);
  });

  it('lets the player lock the wing without entering the corridor', () => {
    const state = { ...intruderState(), activeEvent: 'corridor-intruder' };
    const result = resolveCorridorIntruder(state, 'lock');
    expect(result.gameOver).toBeNull();
    expect(result.flags).toContain('corridor-intruder-locked-2');
    expect(result.maintenance.electrical).toBe(96);
  });

  it('returns on later nights and escalates its behaviour instead of being globally marked resolved', () => {
    let state: GameState = { ...intruderState(), activeEvent: 'corridor-intruder' };
    state = resolveCorridorIntruder(state, 'lock');
    expect(state.resolvedEvents).not.toContain('corridor-intruder');

    const nextNight: GameState = {
      ...state,
      day: 3,
      nightMinute: 25 * 60 + 10,
      activeEvent: null,
      flags: state.flags.filter(flag => !flag.endsWith('-2'))
    };
    const result = advanceNightTime(nextNight, 20);
    expect(result.event?.id).toBe('corridor-intruder');
    expect(result.event?.title).toBe('Оно запомнило дорогу');
    expect(result.event?.description).toContain('следит за камерой');
  });

  it('changes its next-night position after the player repeatedly locks the wing', () => {
    const state = {
      ...intruderState(),
      day: 4,
      activeEvent: 'corridor-intruder',
      flags: ['corridor-intruder-locked-2', 'corridor-intruder-locked-3']
    };
    const event = (awaitable => awaitable)(state);
    const result = advanceNightTime({ ...event, activeEvent: null, nightMinute: 25 * 60 + 10 }, 20);
    expect(result.event?.title).toBe('Оно проверяет твои замки');
    expect(result.event?.description).toContain('замок гостевого крыла');
  });

  it('makes a repeated lock response visibly less reliable without forcing instant death', () => {
    const state = {
      ...intruderState(),
      activeEvent: 'corridor-intruder',
      flags: ['corridor-intruder-locked-1']
    };
    const result = resolveCorridorIntruder(state, 'lock');
    expect(result.gameOver).toBeNull();
    expect(result.journal[0].text).toContain('трижды проверил замок');
    expect(result.flags).toContain('corridor-intruder-locked-2');
  });

  it('remembers a previous prepared approach and changes the evidence', () => {
    const state = {
      ...intruderState(),
      activeEvent: 'corridor-intruder',
      flags: ['camera-viewed-2-hall', 'night-patrol-2-corridor', 'corridor-intruder-investigated-1']
    };
    const result = resolveCorridorIntruder(state, 'approach');
    expect(result.gameOver).toBeNull();
    expect(result.evidence[0].detail).toContain('противоположной стороне двери');
  });

  it('loads older saves without a game-over field', () => {
    const old = { ...createInitialState() } as Record<string, unknown>;
    delete old.gameOver;
    expect(loadGame(JSON.stringify(old)).gameOver).toBeNull();
  });
});
