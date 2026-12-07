import { eventsForDay, type CalendarEvent, type DayNote } from './events.ts';
import { MAX_YEAR, MIN_YEAR, addDays, daysInMonth, julianDay, solarToLunar, type LunarDate, type SolarDate } from './lunar.ts';
import type { Language } from '../ui/language';

export const eventSearchMonths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type EventSearchMonths = (typeof eventSearchMonths)[number];
export const eventSearchYears = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type EventSearchYears = (typeof eventSearchYears)[number];
export type EventDateRange = { from: SolarDate; to: SolarDate };
export type EventSearchRange = 7 | 30 | { months: EventSearchMonths } | { years: EventSearchYears } | EventDateRange;
export type EventSearchDirection = 'upcoming' | 'past';
export type UpcomingSource = 'all' | 'personal' | 'observance';

type UpcomingDay = {
  date: SolarDate;
  lunar: LunarDate;
  events: CalendarEvent[];
};

function shiftMonths(date: SolarDate, delta: number): SolarDate {
  const target = new Date(Date.UTC(date.year, date.month - 1 + delta, 1));
  const year = target.getUTCFullYear();
  const month = target.getUTCMonth() + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

export function eventSearchBounds(today: SolarDate, range: EventSearchRange, direction: EventSearchDirection) {
  const earliest = { year: MIN_YEAR, month: 1, day: 1 };
  const latest = { year: MAX_YEAR, month: 12, day: 31 };
  const past = direction === 'past';
  if (typeof range === 'object' && 'from' in range) {
    const limit = shiftMonths(today, 120);
    const max = julianDay(limit) < julianDay(latest) ? limit : latest;
    const first = julianDay(range.from) < julianDay(today) ? today : range.from;
    const last = julianDay(range.to) > julianDay(max) ? max : range.to;
    return julianDay(first) <= julianDay(last) ? { first, last } : null;
  }
  const months = typeof range === 'number' ? 0 : 'months' in range ? range.months : range.years * 12;
  const start = past ? (typeof range === 'number' ? addDays(today, -range) : shiftMonths(today, -months)) : today;
  const end = past ? addDays(today, -1) : (typeof range === 'number' ? addDays(today, range - 1) : shiftMonths(today, months));
  const first = julianDay(start) < julianDay(earliest) ? earliest : start;
  const last = julianDay(end) > julianDay(latest) ? latest : end;
  return julianDay(first) <= julianDay(last) ? { first, last } : null;
}

function foldName(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

export function eventSearchDays({ today, range, direction, source, query, language, notesFor }: {
  today: SolarDate;
  range: EventSearchRange;
  direction: EventSearchDirection;
  source: UpcomingSource;
  query: string;
  language: Language;
  notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[];
}): UpcomingDay[] {
  const terms = foldName(query).trim().split(/\s+/).filter(Boolean);
  const days: UpcomingDay[] = [];
  const bounds = eventSearchBounds(today, range, direction);
  if (!bounds) return days;

  const reversed = direction === 'past';
  const length = julianDay(bounds.last) - julianDay(bounds.first) + 1;
  for (let offset = 0; offset < length; offset++) {
    const date = reversed ? addDays(bounds.last, -offset) : addDays(bounds.first, offset);
    const lunar = solarToLunar(date);
    if (!lunar) continue;
    const notes = source === 'observance' ? [] : notesFor(date, lunar);
    const events = eventsForDay(date, lunar, notes, language).filter((event) => {
      if (source === 'personal' && !event.personal) return false;
      if (terms.length === 0) return true;
      const name = foldName(`${event.title} ${event.shortTitle ?? ''}`);
      return terms.every((term) => name.includes(term));
    });
    if (events.length > 0) days.push({ date, lunar, events });
  }

  return days;
}
