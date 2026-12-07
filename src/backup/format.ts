import { backdropScopes, type BackdropOptions, type BackdropScope } from '../backdrop/scopes.ts';
import { parseEventDate, restoreEventSchedule } from '../calendar/event-schedule.ts';
import { EVENT_TITLE_LIMIT, isEventTimestamp, type DayNote } from '../calendar/events.ts';
import { restorePreferences, type Preferences } from '../ui/theme-preferences.ts';

export const maxBackupBytes = 24 * 1024 * 1024;
const maxPhotoBytes = 2 * 1024 * 1024;
const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export const jpegDataPrefix = 'data:image/jpeg;base64,';
const format = 'lunar-calendar-backup';

export type BackupErrorCode = 'invalid' | 'version' | 'size' | 'image';

export class BackupError extends Error {
  readonly code: BackupErrorCode;

  constructor(code: BackupErrorCode) {
    super(code);
    this.code = code;
  }
}

export type BackupBackdrop = BackdropOptions & { jpeg: string | null };
export type CalendarBackup = {
  format: typeof format;
  version: 1;
  createdAt: string;
  notes: DayNote[];
  preferences: Preferences;
  backdrops: Record<BackdropScope, BackupBackdrop>;
  legacyWithoutAgenda?: true;
  legacyWithoutAgendaSelection?: true;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => sameJson(item, b[index]));
  }
  return isRecord(a) && isRecord(b) && Object.keys(a).length === Object.keys(b).length
    && Object.keys(a).every((key) => Object.hasOwn(b, key) && sameJson(a[key], b[key]));
}

export function validateJpeg(jpeg: string) {
  if (jpeg.length % 4 !== 0 || jpeg.length > 4 * Math.ceil(maxPhotoBytes / 3)
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(jpeg)) throw new BackupError('image');
  const length = jpeg.length / 4 * 3 - (jpeg.endsWith('==') ? 2 : jpeg.endsWith('=') ? 1 : 0);
  if (length < 12 || length > maxPhotoBytes) throw new BackupError('image');

  function byte(index: number) {
    const i = Math.floor(index / 3) * 4 + index % 3;
    const bits = (base64Alphabet.indexOf(jpeg[i]) << 6) | base64Alphabet.indexOf(jpeg[i + 1]);
    return (bits >> (4 - 2 * (index % 3))) & 255;
  }

  const word = (index: number) => byte(index) * 256 + byte(index + 1);
  if (word(0) !== 0xffd8 || word(length - 2) !== 0xffd9) throw new BackupError('image');
  for (let offset = 2; offset + 8 < length;) {
    const marker = word(offset);
    const segment = word(offset + 2);
    if ((marker & 0xff00) !== 0xff00 || marker === 0xffda || segment < 2 || offset + 2 + segment > length) break;
    if (marker === 0xffc0 || marker === 0xffc1 || marker === 0xffc2) {
      const height = word(offset + 5);
      const width = word(offset + 7);
      if (segment < 8 || width < 1 || height < 1 || Math.max(width, height) > 1152) break;
      return;
    }
    offset += 2 + segment;
  }
  throw new BackupError('image');
}

function readNote(value: unknown): DayNote {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id.trim()
    || typeof value.dateKey !== 'string' || !parseEventDate(value.dateKey)
    || typeof value.title !== 'string' || !value.title.trim() || value.title.length > EVENT_TITLE_LIMIT
    || value.personal !== true || (value.calendar !== 'solar' && value.calendar !== 'lunar')
    || (value.shortTitle !== undefined && typeof value.shortTitle !== 'string')
    || (value.createdAt !== undefined && !isEventTimestamp(value.createdAt))
    || (value.updatedAt !== undefined && !isEventTimestamp(value.updatedAt))) throw new BackupError('invalid');

  const schedule = restoreEventSchedule(value.schedule);
  if (!sameJson(schedule, value.schedule)) throw new BackupError('invalid');
  return {
    id: value.id, dateKey: value.dateKey, title: value.title, calendar: value.calendar, personal: true,
    ...(value.shortTitle === undefined ? {} : { shortTitle: value.shortTitle }),
    ...(value.createdAt === undefined ? {} : { createdAt: value.createdAt }),
    ...(value.updatedAt === undefined ? {} : { updatedAt: value.updatedAt }),
    ...(schedule ? { schedule } : {}),
  };
}

export function parseBackup(raw: string): CalendarBackup {
  if (raw.length > maxBackupBytes) throw new BackupError('size');
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new BackupError('invalid');
  }
  if (!isRecord(value) || value.format !== format) throw new BackupError('invalid');
  if (value.version !== 1) throw new BackupError('version');
  if (typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))
    || !Array.isArray(value.notes) || !isRecord(value.backdrops)) throw new BackupError('invalid');

  const storedPreferences = value.preferences;
  const storedPhotos = value.backdrops;
  const preferences = restorePreferences(storedPreferences);
  const storedWidget = isRecord(storedPreferences) ? storedPreferences.widget : null;
  const legacyWithoutAgenda = !Object.hasOwn(storedPhotos, 'agenda') && isRecord(storedPreferences)
    && isRecord(storedWidget) && !Object.hasOwn(storedWidget, 'agenda');
  const legacyWithoutAgendaSelection = isRecord(storedPreferences) && !Object.hasOwn(storedPreferences, 'agendaSelection');
  const comparablePreferences = isRecord(storedPreferences)
    ? {
      ...storedPreferences,
      ...(legacyWithoutAgenda ? { widget: { ...storedWidget, agenda: preferences.widget.agenda } } : {}),
      ...(legacyWithoutAgendaSelection ? { agendaSelection: preferences.agendaSelection } : {}),
    }
    : storedPreferences;
  if (!sameJson(preferences, comparablePreferences)) throw new BackupError('invalid');

  const notes = value.notes.map(readNote);
  if (new Set(notes.map(({ id }) => id)).size !== notes.length) throw new BackupError('invalid');

  const backdrops = Object.fromEntries(backdropScopes.map((scope) => {
    if (scope === 'agenda' && legacyWithoutAgenda) return [scope, { enabled: false, primary: true, jpeg: null }];
    const item = storedPhotos[scope];
    if (!isRecord(item) || typeof item.enabled !== 'boolean' || typeof item.primary !== 'boolean'
      || !(item.jpeg === null || typeof item.jpeg === 'string') || (item.enabled && item.jpeg === null)) {
      throw new BackupError('invalid');
    }
    if (item.jpeg !== null) validateJpeg(item.jpeg);
    return [scope, { enabled: item.enabled, primary: item.primary, jpeg: item.jpeg }];
  })) as CalendarBackup['backdrops'];

  return { format, version: 1, createdAt: value.createdAt, notes, preferences, backdrops,
    ...(legacyWithoutAgenda ? { legacyWithoutAgenda: true } : {}),
    ...(legacyWithoutAgendaSelection ? { legacyWithoutAgendaSelection: true } : {}) };
}

export function makeBackup(notes: DayNote[], preferences: Preferences, backdrops: CalendarBackup['backdrops'], now = new Date()): CalendarBackup {
  return { format, version: 1, createdAt: now.toISOString(), notes, preferences, backdrops };
}

export type EventConflictPolicy = 'keep-local' | 'prefer-recent';

export function mergeBackupNotes(current: DayNote[], imported: DayNote[], policy: EventConflictPolicy = 'keep-local') {
  const notes = current.slice();
  const indexById = new Map(notes.map(({ id }, index) => [id, index]));
  let added = 0;
  let updated = 0;
  let duplicates = 0;
  for (const incoming of imported) {
    const index = indexById.get(incoming.id);
    if (index === undefined) {
      indexById.set(incoming.id, notes.length);
      notes.push(incoming);
      added++;
      continue;
    }

    const local = notes[index];
    if (policy === 'prefer-recent' && incoming.updatedAt && (!local.updatedAt || incoming.updatedAt > local.updatedAt)) {
      notes[index] = { ...incoming, ...(local.createdAt ? { createdAt: local.createdAt } : {}) };
      updated++;
    } else {
      duplicates++;
    }
  }
  return { notes, added, updated, duplicates };
}
