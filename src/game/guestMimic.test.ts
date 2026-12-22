import { describe, expect, it } from 'vitest';
import { advanceNightTime, createInitialState, getActiveNightEvent, resolveGuestMimic, type GameState } from './engine';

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

  it('allows the player to compare both camera feeds and save evidence without approaching the room', () => {
    const state = { ...mimicState(), activeEvent: 'guest-mimic' };
    const result = resolveGuestMimic(state, 'check-cameras');
    expect(result.gameOver).toBeNull();
    expect(result.flags).toContain('guest-mimic-cameras-checked-3');
    expect(result.evidence.some(item => item.id === 'guest-mimic-cctv-3')).toBe(true);
    expect(result.journal[0].text).toContain('движения не совпадают');
  });

  it('kills the player who opens the door despite seeing Peter at reception', () => {
    const state = { ...mimicState(), activeEvent: 'guest-mimic' };
    const result = resolveGuestMimic(state, 'open-door');
    expect(result.gameOver?.day).toBe(3);
    expect(result.gameOver?.cause).toContain('открыл дверь');
  });

  it('remembers that the player checked the register and makes the mimic react the following night', () => {
    const state = { ...mimicState(), day: 4, activeEvent: 'guest-mimic', flags: ['guest-mimic-register-checked-3'] };
    const result = getActiveNightEvent(state);
    expect(result?.title).toBe('Он заметил проверку');
    expect(result?.description).toContain('продолжает смотреть прямо на тебя');
  });

  it('remembers a camera comparison and changes the next night scene', () => {
    const state = { ...mimicState(), day: 4, activeEvent: 'guest-mimic', flags: ['guest-mimic-cameras-checked-3'] };
    const result = getActiveNightEvent(state);
    expect(result?.title).toBe('Он видел сохранённую запись');
    expect(result?.description).toContain('архив вчерашней ночи');
    expect(result?.description).toContain('отпечаток ладони');
  });

  it('turns the corridor intruder into physical CCTV evidence during the mimic encounter', () => {
    const state = {
      ...mimicState(),
      activeEvent: 'guest-mimic',
      flags: ['corridor-intruder-investigated-2']
    };
    const result = resolveGuestMimic(state, 'check-cameras');
    expect(result.evidence[0].title).toBe('Два силуэта · одна запись');
    expect(result.evidence[0].detail).toContain('высокая фигура из гостевого коридора');
    expect(result.journal[0].text).toContain('меняются местами');
  });

  it('lets Peter trust change the mimic encounter the following night', () => {
    const trusted = {
      ...mimicState(),
      day: 4,
      activeEvent: 'guest-mimic',
      guestMemory: { 'regular-peter': { visits: 1, lastOutcome: 'accepted' as const, lastDay: 3, trust: 2, wasInspected: true, documentsChecked: true } }
    };
    expect(getActiveNightEvent(trusted)?.title).toBe('Настоящий голос');
    expect(getActiveNightEvent(trusted)?.description).toContain('Не верь тому, кто сейчас выйдет к стойке');

    const wary = {
      ...trusted,
      guestMemory: { 'regular-peter': { ...trusted.guestMemory['regular-peter'], trust: -1 } }
    };
    expect(getActiveNightEvent(wary)?.title).toBe('Он помнит отказ');
    expect(getActiveNightEvent(wary)?.description).toContain('Ты не пустил меня тогда');
  });

  it('lets the corridor intruder leave a trace in the following mimic encounter', () => {
    const investigated = {
      ...mimicState(),
      day: 4,
      activeEvent: 'guest-mimic',
      flags: ['corridor-intruder-investigated-3']
    };
    const event = getActiveNightEvent(investigated);
    expect(event?.title).toBe('Оно пришло за ним');
    expect(event?.description).toContain('повторяет его движения с задержкой в один кадр');

    const locked = {
      ...investigated,
      flags: ['corridor-intruder-locked-3']
    };
    expect(getActiveNightEvent(locked)?.description).toContain('Дверь гостевого крыла');
  });

  it('escalates to a double-presence sighting on the fifth night', () => {
    const state = { ...mimicState(), day: 5, activeEvent: 'guest-mimic' };
    const result = getActiveNightEvent(state);
    expect(result?.title).toBe('Два Питера');
    expect(result?.description).toContain('Оба изображения синхронно');
  });

  it("alters the camera archive when the player compares the same feeds on consecutive nights", () => {
    const state = {
      ...mimicState(),
      activeEvent: 'guest-mimic',
      flags: ['guest-mimic-cameras-checked-2']
    };
    const result = resolveGuestMimic(state, 'check-cameras');
    expect(result.flags).toContain('guest-mimic-archive-altered-3');
    expect(result.evidence[0].title).toBe('Запись, которая изменилась');
    expect(result.journal[0].text).toContain('третий Питер');
  });

  it("copies the player's signature after repeated register inspections", () => {
    const state = {
      ...mimicState(),
      activeEvent: 'guest-mimic',
      flags: ['guest-mimic-register-checked-2']
    };
    const result = resolveGuestMimic(state, 'check-register');
    expect(result.flags).toContain('guest-mimic-register-copied-3');
    expect(result.evidence[0].title).toBe('Подпись, которой ещё нет');
    expect(result.evidence[0].detail).toContain('твоя собственная подпись');
  });

  it('does not trigger when Peter is not staying at the motel', () => {
    const state = { ...mimicState(), roomResidents: {} };
    const result = advanceNightTime(state, 30);
    expect(result.event).toBeNull();
  });
});
