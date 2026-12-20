import { describe, expect, it } from 'vitest';
import { advanceNightTime, createInitialState, resolveEmptyRoomVisitor, type GameState } from './engine';

describe('empty room visitor', () => {
  const emptyRoomState = (): GameState => ({
    ...createInitialState(),
    day: 2,
    night: true,
    nightMinute: 28 * 60,
    rooms: { ...createInitialState().rooms, '04': 'free' as const }
  });

  it('appears in a vacant room without requiring a resident', () => {
    const result = advanceNightTime(emptyRoomState(), 10);
    expect(result.event?.id).toBe('empty-room-visitor');
    expect(result.event?.time).toBe('04:10');
    expect(result.event?.description).toContain('высокую фигуру');
  });

  it('does not appear while room 04 is occupied', () => {
    const state = { ...emptyRoomState(), rooms: { ...emptyRoomState().rooms, '04': 'occupied' as const } };
    expect(advanceNightTime(state, 20).event?.id).not.toBe('empty-room-visitor');
  });

  it('records evidence when the player enlarges the camera image', () => {
    const state = { ...emptyRoomState(), activeEvent: 'empty-room-visitor' };
    const result = resolveEmptyRoomVisitor(state, 'check');
    expect(result.activeEvent).toBeNull();
    expect(result.flags).toContain('empty-room-visitor-checked-2');
    expect(result.evidence[0].title).toBe('Фигура в пустом номере');
    expect(result.journal[0].text).toContain('сохранил запись камеры 04');
  });

  it('remembers being ignored and changes the next night description', () => {
    const state = { ...emptyRoomState(), activeEvent: 'empty-room-visitor' };
    const ignored = resolveEmptyRoomVisitor(state, 'ignore');
    expect(ignored.flags).toContain('empty-room-visitor-ignored-2');
    const nextNight = {
      ...ignored,
      day: 3,
      nightMinute: 28 * 60,
      activeEvent: null,
      resolvedEvents: []
    };
    const event = advanceNightTime(nextNight, 20).event;
    expect(event?.title).toBe('Свет в пустом номере');
    expect(event?.description).toContain('электрическая линия этой комнаты отключена');
  });

  it('changes the next encounter after the player checked the footage', () => {
    const state = { ...emptyRoomState(), activeEvent: 'empty-room-visitor' };
    const checked = resolveEmptyRoomVisitor(state, 'check');
    const nextNight = { ...checked, day: 3, nightMinute: 28 * 60, activeEvent: null, resolvedEvents: [] };
    const event = advanceNightTime(nextNight, 20).event;
    expect(event?.title).toBe('Оно помнит объектив');
    expect(event?.description).toContain('лицо прижато к объективу');
  });

  it('does not resolve a different active event', () => {
    const state = { ...emptyRoomState(), activeEvent: 'phone-whisper' };
    expect(resolveEmptyRoomVisitor(state, 'check')).toBe(state);
  });
});
