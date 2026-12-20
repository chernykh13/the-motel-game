import { loadGame, serializeGame, type GameState } from './engine';

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SAVE_BACKUP_SUFFIX = '-backup';

export function isUsableSave(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const value = JSON.parse(raw) as Partial<GameState> | null;
    return !!value && typeof value === 'object' &&
      Number.isFinite(value.day) && Number(value.day) >= 1 &&
      Number.isFinite(value.money) &&
      !!value.rooms && typeof value.rooms === 'object' && !Array.isArray(value.rooms) &&
      Array.isArray(value.journal) &&
      Array.isArray(value.flags) &&
      Array.isArray(value.evidence) &&
      Array.isArray(value.inventory);
  } catch {
    return false;
  }
}

export interface StoredGameResult {
  state: GameState;
  recovered: boolean;
  source: 'primary' | 'backup' | 'legacy' | 'new';
}

export function readStoredGame(
  storage: SaveStorage,
  primaryKey: string,
  legacyKey: string
): StoredGameResult {
  const primary = storage.getItem(primaryKey);
  if (isUsableSave(primary)) {
    return { state: loadGame(primary), recovered: false, source: 'primary' };
  }

  const backup = storage.getItem(primaryKey + SAVE_BACKUP_SUFFIX);
  if (isUsableSave(backup)) {
    return { state: loadGame(backup), recovered: true, source: 'backup' };
  }

  const legacy = storage.getItem(legacyKey);
  if (isUsableSave(legacy)) {
    return { state: loadGame(legacy), recovered: primary !== null, source: 'legacy' };
  }

  return { state: loadGame(null), recovered: false, source: 'new' };
}

export function persistGameSafely(
  storage: SaveStorage,
  primaryKey: string,
  state: GameState
): { saved: boolean; backupCreated: boolean } {
  const current = storage.getItem(primaryKey);
  let backupCreated = false;

  if (isUsableSave(current)) {
    try {
      storage.setItem(primaryKey + SAVE_BACKUP_SUFFIX, current!);
      backupCreated = true;
    } catch {
      // A full storage quota must not prevent the main save from being attempted.
    }
  }

  try {
    storage.setItem(primaryKey, serializeGame(state));
    return { saved: true, backupCreated };
  } catch {
    return { saved: false, backupCreated };
  }
}
