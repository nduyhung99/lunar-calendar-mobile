import { deepStrictEqual, equal, rejects, throws } from 'node:assert/strict';
import { test } from 'node:test';
import { backdropScopes } from '../src/backdrop/scopes.ts';
import { BackupError, makeBackup, mergeBackupNotes, parseBackup, validateJpeg, type CalendarBackup } from '../src/backup/format.ts';
import { commitRestore, recoverRestore, type BackupStorage } from '../src/backup/transaction.ts';
import type { DayNote } from '../src/calendar/events.ts';
import { restorePreferences } from '../src/ui/theme-preferences.ts';

const note: DayNote = {
  id: 'anniversary', dateKey: '07/01/2027', title: 'Ngày giỗ', calendar: 'lunar', personal: true,
  schedule: { frequency: 'monthly', leapPolicy: 'both', shortMonth: 'last-day', reminder: { daysBefore: 3, time: '06:30' } },
};
// Small JPEG frame representing the shape emitted by the image picker.
const jpeg = Buffer.from([255, 216, 255, 192, 0, 11, 8, 0, 1, 0, 1, 1, 1, 17, 0, 255, 217]).toString('base64');

function fixture() {
  const backdrops = Object.fromEntries(backdropScopes.map((scope) => [scope, {
    enabled: false, primary: scope !== 'calendarCompact', jpeg: scope === 'calendarCompact' ? jpeg : null,
  }])) as CalendarBackup['backdrops'];
  return makeBackup([note], restorePreferences({
    appearance: 'dark', language: 'en', widget: { calendarWide: { frameWidth: 75 } },
  }), backdrops, new Date('2026-12-07T03:00:00Z'));
}

test('a backup round-trips lunar schedules, preferences and a disabled widget image', () => {
  const original = fixture();
  deepStrictEqual(parseBackup(JSON.stringify(original)), original);
  equal(original.preferences.widget.calendarWide.frameWidth, 75);
  equal(original.backdrops.calendarCompact.jpeg, jpeg);
});

test('a backup can carry a pinned countdown alongside the calendar preferences', () => {
  const original = fixture();
  const countdownPin = { kind: 'date' as const, title: 'Kỷ niệm', calendar: 'lunar' as const, date: '06/02/2027' };
  const preferences = { ...original.preferences, countdownPin };
  deepStrictEqual(parseBackup(JSON.stringify({ ...original, preferences })).preferences.countdownPin, countdownPin);
});

test('a backup restores individual holiday reminders with their lead time', () => {
  const original = fixture();
  const holidayReminders = { 'lunar-15/8': { daysBefore: 7 as const, time: '08:00' } };
  const preferences = { ...original.preferences, holidayReminders };
  deepStrictEqual(parseBackup(JSON.stringify({ ...original, preferences })).preferences.holidayReminders, holidayReminders);
});

test('invalid or incompatible backup files are rejected before applying changes', () => {
  const original = fixture();
  const failure = (obj: unknown, code: BackupError['code']) => throws(() => parseBackup(JSON.stringify(obj)), (error) =>
    error instanceof BackupError && error.code === code);
  failure({ ...original, version: 2 }, 'version');
  failure({ ...original, preferences: { ...original.preferences, language: 'other' } }, 'invalid');
  failure({ ...original, notes: [note, note] }, 'invalid');
  failure({ ...original, notes: [{ ...note, dateKey: '31/02/2027' }] }, 'invalid');
  failure({ ...original, notes: [{ ...note, schedule: { ...note.schedule, reminder: { daysBefore: 3, time: '28:00' } } }] }, 'invalid');
  failure({ ...original, backdrops: { ...original.backdrops, month: { jpeg: 'Zm9v', enabled: true, primary: true } } }, 'image');
  throws(() => validateJpeg(Buffer.from([255, 216, 255, 192, 0, 11, 8, 16, 0, 0, 1, 1, 1, 17, 0, 255, 217]).toString('base64')));
});

test('merge preserves a conflicting local event and is idempotent', () => {
  const local = { ...note, title: 'Bản trên máy đích' };
  const additional = { ...note, id: 'additional' };
  const first = mergeBackupNotes([local], [note, additional]);
  deepStrictEqual(first, { notes: [local, additional], added: 1, updated: 0, duplicates: 1 });
  deepStrictEqual(mergeBackupNotes(first.notes, [note, additional]), { notes: [local, additional], added: 0, updated: 0, duplicates: 2 });
});

test('a restore can replace older matching content and resubmitting retains the newer edit', () => {
  const createdAt = '2026-12-05T01:00:00.000Z';
  const older = { ...note, createdAt, updatedAt: createdAt };
  const newer = {
    ...note, title: 'Bản đã sửa', calendar: 'solar' as const, schedule: undefined,
    updatedAt: '2026-12-07T01:00:00.000Z',
  };
  const imported = parseBackup(JSON.stringify({ ...fixture(), notes: [newer] })).notes;
  const expected = { ...imported[0], createdAt };
  deepStrictEqual(mergeBackupNotes([older], imported).notes, [older]);
  deepStrictEqual(mergeBackupNotes([older], imported, 'prefer-recent'), {
    notes: [expected], added: 0, updated: 1, duplicates: 0,
  });
  for (const candidate of [imported[0], older, note]) {
    deepStrictEqual(mergeBackupNotes([expected], [candidate], 'prefer-recent'), {
      notes: [expected], added: 0, updated: 0, duplicates: 1,
    });
  }
  deepStrictEqual(mergeBackupNotes([note], imported, 'prefer-recent').notes, imported);
  throws(() => parseBackup(JSON.stringify({ ...fixture(), notes: [{ ...newer, updatedAt: '2026-02-30T01:00:00.000Z' }] })),
    (error) => error instanceof BackupError && error.code === 'invalid');
});

function memoryStorage() {
  const values = new Map<string, string>([['settings', 'old settings'], ['notes', 'old notes']]);
  let failures = 0;
  const storage: BackupStorage = {
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
    async removeItem(key) { values.delete(key); },
    async multiRemove(keys) { for (const key of keys) values.delete(key); },
    async multiSet(entries) {
      for (const [key, value] of entries) {
        values.set(key, value);
        if (failures > 0) {
          failures--;
          throw new Error('Partial write');
        }
      }
    },
  };
  return { storage, values, fail(count: number) { failures = count; } };
}

const previous: [string, string | null][] = [['settings', 'old settings'], ['notes', 'old notes'], ['photo', null]];
const replacement: [string, string][] = [['photo', 'staged photo'], ['notes', 'merged notes'], ['settings', 'new settings']];

test('a failed commit rolls back partial writes and removes any newly introduced key', async () => {
  const { storage, values, fail } = memoryStorage();
  fail(1);
  await rejects(commitRestore(storage, previous, replacement), /Partial write/);
  deepStrictEqual(Object.fromEntries(values), { settings: 'old settings', notes: 'old notes' });
});

test('a persistent journal allows recovery after a second interruption', async () => {
  const { storage, values, fail } = memoryStorage();
  fail(2);
  await rejects(commitRestore(storage, previous, replacement), /Partial write/);
  await recoverRestore(storage, ['settings', 'notes', 'photo']);
  deepStrictEqual(Object.fromEntries(values), { settings: 'old settings', notes: 'old notes' });
  await commitRestore(storage, previous, replacement);
  await recoverRestore(storage, ['settings', 'notes', 'photo']);
  deepStrictEqual(Object.fromEntries(values), { settings: 'new settings', notes: 'merged notes', photo: 'staged photo' });
});


test('backups created before the agenda widget can still be restored', () => {
  const original = fixture();
  const { agenda, ...oldWidget } = original.preferences.widget;
  const { agenda: previousAgenda, ...oldBackdrops } = original.backdrops;
  const restored = parseBackup(JSON.stringify({
    ...original, preferences: { ...original.preferences, widget: oldWidget }, backdrops: oldBackdrops,
  }));
  equal(restored.legacyWithoutAgenda, true);
  deepStrictEqual(restored.backdrops.agenda, previousAgenda);
  deepStrictEqual(restored.preferences.widget.agenda, agenda);
  deepStrictEqual(restored.notes, original.notes);
});

test('the widget event selection round-trips and old backups can omit it', () => {
  const original = fixture();
  const agendaSelection = { mode: 'manual' as const, events: [{ id: note.id, date: '2027-01-07', personal: true }] };
  const preferences = { ...original.preferences, agendaSelection, agendaCalendarStyle: 'color' as const };
  const restored = parseBackup(JSON.stringify({ ...original, preferences }));
  deepStrictEqual(restored.preferences.agendaSelection, agendaSelection);
  equal(restored.preferences.agendaCalendarStyle, 'color');
  const { agendaSelection: removed, ...legacy } = preferences;
  const migrated = parseBackup(JSON.stringify({ ...original, preferences: legacy }));
  equal(migrated.legacyWithoutAgendaSelection, true);
  deepStrictEqual(migrated.preferences.agendaSelection, { mode: 'auto', events: [] });
  throws(() => parseBackup(JSON.stringify({
    ...original, preferences: { ...preferences, agendaSelection: { ...removed, events: Array(4).fill(removed.events[0]) } },
  })), BackupError);
});
