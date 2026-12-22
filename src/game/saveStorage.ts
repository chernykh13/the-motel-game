import { loadGame, serializeGame, type GameState } from './engine';

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SAVE_BACKUP_SUFFIX = '-backup';

const roomIds = new Set(['01', '02', '03', '04', '05', '06', '07', '08']);
const roomStates = new Set(['free', 'occupied', 'dirty']);
const entryKinds = new Set(['normal', 'warning', 'good']);
const serviceTargets = new Set(['bed', 'phone', 'table', 'bath']);
const serviceStatuses = new Set(['pending', 'resolved', 'missed']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isGuest(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.room === 'string' &&
    roomIds.has(value.room) &&
    typeof value.detail === 'string' &&
    typeof value.document === 'string' &&
    typeof value.suspicious === 'boolean' &&
    typeof value.price === 'number' && Number.isFinite(value.price) &&
    typeof value.line === 'string';
}

function isJournalEntry(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.time === 'string' &&
    typeof value.text === 'string' &&
    typeof value.kind === 'string' && entryKinds.has(value.kind);
}

function isEvidence(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.detail === 'string' &&
    typeof value.location === 'string';
}

function isInventoryItem(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.detail === 'string' &&
    typeof value.source === 'string' &&
    (value.usedAt === null || typeof value.usedAt === 'string' || value.usedAt === undefined);
}

function isRoomServiceIssue(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.roomId === 'string' && roomIds.has(value.roomId) &&
    typeof value.guestId === 'string' &&
    typeof value.title === 'string' &&
    typeof value.detail === 'string' &&
    typeof value.targetObject === 'string' && serviceTargets.has(value.targetObject) &&
    typeof value.cost === 'number' && Number.isFinite(value.cost) && value.cost >= 0 &&
    typeof value.status === 'string' && serviceStatuses.has(value.status);
}

/**
 * Accessing window.localStorage can itself throw in private browsing,
 * embedded webviews, or restricted storage contexts. Keep that failure
 * outside the React render path.
 */
export function getBrowserStorageSafely(): SaveStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function isUsableSave(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) ||
        typeof value.day !== 'number' || !Number.isSafeInteger(value.day) || value.day < 1 ||
        typeof value.money !== 'number' || !Number.isFinite(value.money) ||
        !isRecord(value.rooms) ||
        Object.entries(value.rooms).length === 0 ||
        !Object.entries(value.rooms).every(([roomId, status]) => roomIds.has(roomId) && typeof status === 'string' && roomStates.has(status)) ||
        !Array.isArray(value.journal) || !value.journal.every(isJournalEntry) ||
        !Array.isArray(value.flags) || !value.flags.every(flag => typeof flag === 'string') ||
        !Array.isArray(value.evidence) || !value.evidence.every(isEvidence)) {
      return false;
    }

    // Some early save versions did not contain every optional collection.
    if (value.inventory !== undefined && (!Array.isArray(value.inventory) || !value.inventory.every(isInventoryItem))) return false;
    if (value.finance !== undefined && !Array.isArray(value.finance)) return false;
    if (value.serviceIssues !== undefined && (!Array.isArray(value.serviceIssues) || !value.serviceIssues.every(isRoomServiceIssue))) return false;
    if (value.guest !== undefined && value.guest !== null && !isGuest(value.guest)) return false;
    if (value.night !== undefined && typeof value.night !== 'boolean') return false;
    if (value.shiftMinute !== undefined && (typeof value.shiftMinute !== 'number' || !Number.isFinite(value.shiftMinute))) return false;
    if (value.nightMinute !== undefined && (typeof value.nightMinute !== 'number' || !Number.isFinite(value.nightMinute))) return false;
    if (value.maintenance !== undefined) {
      const maintenance = value.maintenance;
      if (!isRecord(maintenance)) return false;
      for (const key of ['heating', 'plumbing', 'electrical']) {
        const condition = maintenance[key];
        if (typeof condition !== 'number' || !Number.isFinite(condition)) return false;
      }
    }
    return true;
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
  storage: SaveStorage | null,
  primaryKey: string,
  legacyKey: string
): StoredGameResult {
  if (!storage) return { state: loadGame(null), recovered: false, source: 'new' };

  const safeRead = (key: string): string | null => {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  };

  const primary = safeRead(primaryKey);
  if (isUsableSave(primary)) {
    return { state: loadGame(primary), recovered: false, source: 'primary' };
  }

  const backup = safeRead(primaryKey + SAVE_BACKUP_SUFFIX);
  if (isUsableSave(backup)) {
    return { state: loadGame(backup), recovered: true, source: 'backup' };
  }

  const legacy = safeRead(legacyKey);
  if (isUsableSave(legacy)) {
    return { state: loadGame(legacy), recovered: primary !== null, source: 'legacy' };
  }

  return { state: loadGame(null), recovered: false, source: 'new' };
}

export function persistGameSafely(
  storage: SaveStorage | null,
  primaryKey: string,
  state: GameState
): { saved: boolean; backupCreated: boolean } {
  if (!storage) return { saved: false, backupCreated: false };

  let current: string | null = null;
  try {
    current = storage.getItem(primaryKey);
  } catch {
    // Still attempt the primary write; some storage wrappers allow writes even if reads fail.
  }

  let backupCreated = false;
  if (current !== null && isUsableSave(current)) {
    try {
      storage.setItem(primaryKey + SAVE_BACKUP_SUFFIX, current);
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
