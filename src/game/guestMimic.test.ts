import { describe, expect, it } from 'vitest';
import { advanceNightTime, createInitialState, resolveGuestMimic, type GameState } from './engine';

describe('guest mimic', () => {
  const mimicState = (): GameState => ({
    ...createInitialState(),
    day: 3,
    night: true,
    nightMinute: 26 * 60 + 20,
    roomResidents: { '07': 'regular-peter' },
    rooms: { ...createInitialState().rooms, '07': 'occupied' }
  });

  it('appears only after Peter has been checked in and escalates into a double-presence event', () => {
    const result = advanceNightTime(mimicState(), 30);
    expect(result.event?.id).toBe('guest-mimic');
    expect(result.event?.title).toBe('Голос из номера 07');
    expect(result.event?.description).toContain('вторая подпись');
  });

  it('lets the player investigate the register without opening the room', () => {
    const state = { ...mimicState(), activeEvent: 'guest-mimic' };
    const result = resolveGuestMimic(state, 'check-register');
    expect(result.gameOver).toBeNull();
    expect(result.flags).toContain('guest-mimic-register-checked-3');
    expect(result.evidence.some(item => item.id === 'guest-mimic-register-3')).toBe(true);
  });

  it('kills the player who opens the door despite seeing Peter at reception', () => {
    const state = { ...mimicState(), activeEvent: 'guest-mimic' };
    const result = resolveGuestMimic(state, 'open-door');
    expect(result.gameOver?.day).toBe(3);
    expect(result.gameOver?.cause).toContain('открыл дверь');
  });

  it('remembers that the player checked the register and makes the mimic react the following night', () => {
    const state = { ...mimicState(), day: 4, activeEvent: 'guest-mimic', flags: ['guest-mimic-register-checked-3'] };
    const result = advanceNightTime({ ...state, nightMinute: 26 * 60 + 20 }, 30);
    expect(result.event?.title).toBe('Он заметил проверку');
    expect(result.event?.description).toContain('продолжает смотреть прямо на тебя');
  });

  it('escalates to a double-presence sighting on the fifth night', () => {
    const state = { ...mimicState(), day: 5, nightMinute: 26 * 60 + 20 };
    const result = advanceNightTime(state, 30);
    expect(result.event?.title).toBe('Два Питера');
    expect(result.event?.description).toContain('Оба изображения синхронно');
  });

  it('does not trigger when Peter is not staying at the motel', () => {
    const state = { ...mimicState(), roomResidents: {} };
    const result = advanceNightTime(state, 30);
    expect(result.event).toBeNull();
  });
});
