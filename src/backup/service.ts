import AsyncStorage from '@react-native-async-storage/async-storage';
import { discardPhoto, resolvePhoto } from '../backdrop/files';
import { backdropScopes, backdropStorageKey, isWidgetBackdrop, restoreBackdrop, type BackdropScope } from '../backdrop/scopes';
import { readBackdropRecord } from '../backdrop/storage';
import { todayInVietnam } from '../calendar/lunar';
import { readStoredEvents } from '../calendar/stored-events';
import { restorePreferences } from '../ui/theme-preferences';
import { readBackupPhoto, saveBackupFile, stageBackupPhoto } from './files';
import { BackupError, makeBackup, mergeBackupNotes, parseBackup, type CalendarBackup, type EventConflictPolicy } from './format';
import { APP_PREFERENCES_KEY, DAY_NOTES_KEY, notifyDataRestored, restoreKeys, withDataStorage } from './storage';
import { commitRestore } from './transaction';

export async function exportCalendarBackup() {
  const { name, raw } = await withDataStorage(async () => {
    const settings = await AsyncStorage.getItem(APP_PREFERENCES_KEY);
    const notes = readStoredEvents(await AsyncStorage.getItem(DAY_NOTES_KEY));
    const preferences = settings ? JSON.parse(settings) : null;
    const legacyPhoto = preferences?.widget?.background === 'photo';
    const backdrops = {} as CalendarBackup['backdrops'];
    for (const scope of backdropScopes) {
      const { photo, enabled, primary } = await readBackdropRecord(scope, !isWidgetBackdrop(scope) || legacyPhoto);
      const uri = resolvePhoto(scope, photo);
      if (photo && !uri) throw new BackupError('image');
      backdrops[scope] = { enabled, primary, jpeg: uri ? await readBackupPhoto(uri) : null };
    }

    const now = new Date();
    const today = todayInVietnam(now);
    const date = [today.year, today.month, today.day].map((part) => String(part).padStart(2, '0')).join('-');
    const raw = JSON.stringify(makeBackup(notes, restorePreferences(preferences), backdrops, now));
    parseBackup(raw);
    return { name: `lich-am-sao-luu-${date}.json`, raw };
  });
  await saveBackupFile(name, raw);
}

export function previewCalendarRestore(backup: CalendarBackup) {
  return withDataStorage(async () => {
    const current = readStoredEvents(await AsyncStorage.getItem(DAY_NOTES_KEY));
    const { added, updated, duplicates } = mergeBackupNotes(current, backup.notes, 'prefer-recent');
    return { added, newer: updated, duplicates: duplicates + updated };
  });
}

export function restoreCalendarBackup(backup: CalendarBackup, conflictPolicy: EventConflictPolicy) {
  return withDataStorage(async () => {
    const previous = new Map(await AsyncStorage.multiGet(restoreKeys));
    const { notes, added, updated, duplicates } = mergeBackupNotes(
      readStoredEvents(previous.get(DAY_NOTES_KEY) ?? null), backup.notes, conflictPolicy,
    );
    let preferences = backup.preferences;
    if (backup.legacyWithoutAgenda || backup.legacyWithoutAgendaSelection) {
      let current: unknown = null;
      const stored = previous.get(APP_PREFERENCES_KEY);
      if (stored) {
        try {
          current = JSON.parse(stored);
        } catch {
          // A valid backup can still recover settings from damaged local storage.
        }
      }
      const local = restorePreferences(current);
      preferences = {
        ...preferences,
        ...(backup.legacyWithoutAgenda ? { widget: { ...preferences.widget, agenda: local.widget.agenda } } : {}),
        ...(backup.legacyWithoutAgendaSelection ? { agendaSelection: local.agendaSelection } : {}),
      };
    }
    const values = new Map<string, string>([
      [APP_PREFERENCES_KEY, JSON.stringify(preferences)],
      [DAY_NOTES_KEY, JSON.stringify(notes)],
    ]);
    const staged: [BackdropScope, string][] = [];
    try {
      for (const scope of backdropScopes) {
        if (scope === 'agenda' && backup.legacyWithoutAgenda) {
          const existing = previous.get(backdropStorageKey(scope));
          if (existing !== null && existing !== undefined) values.set(backdropStorageKey(scope), existing);
          continue;
        }
        const { jpeg, enabled, primary } = backup.backdrops[scope];
        const photo = jpeg === null ? null : await stageBackupPhoto(scope, jpeg);
        if (photo) staged.push([scope, photo]);
        values.set(backdropStorageKey(scope), JSON.stringify({ photo, enabled, primary }));
      }

      const changes = Array.from(values).filter(([key, value]) => previous.get(key) !== value);
      await commitRestore(AsyncStorage, changes.map(([key]) => [key, previous.get(key) ?? null]), changes);
    } catch (error) {
      for (const [scope, photo] of staged) discardPhoto(scope, photo);
      throw error;
    }

    notifyDataRestored(values);
    for (const scope of backdropScopes) {
      const key = backdropStorageKey(scope);
      const old = previous.get(key) ?? null;
      if (old !== values.get(key)) discardPhoto(scope, restoreBackdrop(old, false).photo);
    }
    return { added, updated, duplicates };
  });
}
