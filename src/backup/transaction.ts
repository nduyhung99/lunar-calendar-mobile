export type StorageEntries = [key: string, value: string | null][];
export type BackupStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  multiRemove(keys: string[]): Promise<void>;
  multiSet(entries: [string, string][]): Promise<void>;
};

const journalKey = 'lunar-calendar.restore-journal.v1';

export async function recoverRestore(storage: BackupStorage, allowedKeys: readonly string[]) {
  const raw = await storage.getItem(journalKey);
  if (raw === null) return;
  const previous: StorageEntries = JSON.parse(raw);
  if (!Array.isArray(previous) || !previous.every((entry) => Array.isArray(entry) && entry.length === 2
    && allowedKeys.includes(entry[0]) && (entry[1] === null || typeof entry[1] === 'string'))) {
    throw new Error('Invalid restore journal');
  }

  // Removing the interrupted values first allows recovery even after a storage quota error.
  await storage.multiRemove(previous.map(([key]) => key));
  const stored = previous.filter((entry): entry is [string, string] => entry[1] !== null);
  if (stored.length) await storage.multiSet(stored);
  await storage.removeItem(journalKey);
}

export async function commitRestore(storage: BackupStorage, previous: StorageEntries, next: [string, string][]) {
  if (next.length === 0) return;
  await storage.setItem(journalKey, JSON.stringify(previous));
  try {
    await storage.multiSet(next);
    await storage.removeItem(journalKey);
  } catch (error) {
    await recoverRestore(storage, previous.map(([key]) => key));
    throw error;
  }
}
