import { restoreEventSchedule } from './event-schedule.ts';
import { isEventTimestamp, type DayNote } from './events.ts';

function isDayNote(value: unknown): value is DayNote {
  if (!value || typeof value !== 'object') return false;
  const note = value as Partial<DayNote>;
  return typeof note.id === 'string' && typeof note.dateKey === 'string' && typeof note.title === 'string'
    && note.personal === true && (note.calendar === 'solar' || note.calendar === 'lunar');
}

export function readStoredEvents(raw: string | null): DayNote[] {
  const value: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(value) || !value.every(isDayNote)) throw new Error('Invalid day notes');
  return value.map((note) => ({
    ...note,
    schedule: restoreEventSchedule(note.schedule),
    createdAt: isEventTimestamp(note.createdAt) ? note.createdAt : undefined,
    updatedAt: isEventTimestamp(note.updatedAt) ? note.updatedAt : undefined,
  }));
}
