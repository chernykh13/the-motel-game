import { describe, expect, it } from 'vitest';
import { createInitialState, serializeGame, STORAGE_KEY } from './engine';
import { isUsableSave, persistGameSafely, readStoredGame, SAVE_BACKUP_SUFFIX, type SaveStorage } from './saveStorage';

function memoryStorage(initial: Record<string, string> = {}): SaveStorage & { values: Record<string, string> } {
  const values = { ...initial };
  return {
    values,
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; }
  };
}

describe('save storage protection', () => {
  it('recognizes complete saves and rejects malformed or incomplete data', () => {
    const valid = serializeGame(createInitialState());
    expect(isUsableSave(valid)).toBe(true);
    expect(isUsableSave('{broken')).toBe(false);
    expect(isUsableSave(JSON.stringify({ day: 4, money: 20 }))).toBe(false);
  });

  it('rejects structurally corrupt saves instead of passing them into the game UI', () => {
    const state = createInitialState();
    const badJournal = { ...state, journal: [{ time: 12, text: null, kind: 'unexpected' }] };
    const badRoom = { ...state, rooms: { ...state.rooms, '04': 'broken' } };
    const badGuest = { ...state, guest: { id: 'guest-without-required-fields' } };

    expect(isUsableSave(JSON.stringify(badJournal))).toBe(false);
    expect(isUsableSave(JSON.stringify(badRoom))).toBe(false);
    expect(isUsableSave(JSON.stringify(badGuest))).toBe(false);
  });

  it('creates a backup of the last valid autosave before replacing it', () => {
    const previous = createInitialState();
    const next = { ...previous, day: 2, money: 150 };
    const storage = memoryStorage({ [STORAGE_KEY]: serializeGame(previous) });

    const result = persistGameSafely(storage, STORAGE_KEY, next);

    expect(result).toEqual({ saved: true, backupCreated: true });
    expect(storage.values[STORAGE_KEY + SAVE_BACKUP_SUFFIX]).toBe(serializeGame(previous));
    expect(JSON.parse(storage.values[STORAGE_KEY]).day).toBe(2);
  });

  it('never copies a corrupt autosave over a valid backup', () => {
    const backup = serializeGame({ ...createInitialState(), day: 3 });
    const storage = memoryStorage({
      [STORAGE_KEY]: '{corrupt',
      [STORAGE_KEY + SAVE_BACKUP_SUFFIX]: backup
    });

    persistGameSafely(storage, STORAGE_KEY, { ...createInitialState(), day: 4 });

    expect(storage.values[STORAGE_KEY + SAVE_BACKUP_SUFFIX]).toBe(backup);
  });

  it('recovers the backup when the primary autosave is damaged', () => {
    const backupState = { ...createInitialState(), day: 6, money: 88 };
    const storage = memoryStorage({
      [STORAGE_KEY]: '{broken',
      [STORAGE_KEY + SAVE_BACKUP_SUFFIX]: serializeGame(backupState)
    });

    const result = readStoredGame(storage, STORAGE_KEY, 'the-motel-save-v03');

    expect(result.recovered).toBe(true);
    expect(result.source).toBe('backup');
    expect(result.state.day).toBe(6);
    expect(result.state.money).toBe(88);
  });

  it('uses the legacy save when no valid primary or backup exists', () => {
    const legacy = { ...createInitialState(), day: 5 };
    const storage = memoryStorage({
      [STORAGE_KEY]: '{broken',
      'the-motel-save-v03': serializeGame(legacy)
    });

    const result = readStoredGame(storage, STORAGE_KEY, 'the-motel-save-v03');

    expect(result.source).toBe('legacy');
    expect(result.recovered).toBe(true);
    expect(result.state.day).toBe(5);
  });

  it('keeps the previous backup when storage refuses the backup write', () => {
    const previous = serializeGame(createInitialState());
    const storage: SaveStorage = {
      getItem: key => key === STORAGE_KEY ? previous : null,
      setItem: (key, value) => {
        if (key === STORAGE_KEY + SAVE_BACKUP_SUFFIX) throw new Error('quota');
        void value;
      }
    };

    const result = persistGameSafely(storage, STORAGE_KEY, { ...createInitialState(), day: 2 });

    expect(result.saved).toBe(true);
    expect(result.backupCreated).toBe(false);
  });

  it('opens a new game instead of crashing when browser storage is blocked', () => {
    const blocked: SaveStorage = {
      getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('SecurityError'); }
    };

    const result = readStoredGame(blocked, STORAGE_KEY, 'the-motel-save-v03');
    expect(result.source).toBe('new');
    expect(result.state.day).toBe(1);
    expect(persistGameSafely(blocked, STORAGE_KEY, result.state)).toEqual({ saved: false, backupCreated: false });
    expect(readStoredGame(null, STORAGE_KEY, 'the-motel-save-v03').source).toBe('new');
  });
});
