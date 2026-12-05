import { eventsForDay, type CalendarEvent, type DayNote } from './events.ts';
import { addDays, solarToLunar, type LunarDate, type SolarDate } from './lunar.ts';
import type { Language } from '../ui/language';

export type UpcomingRange = 7 | 30;
export type UpcomingSource = 'all' | 'personal' | 'observance';

type UpcomingDay = {
  date: SolarDate;
  lunar: LunarDate;
  events: CalendarEvent[];
};

function foldName(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

export function upcomingEventDays({ today, range, source, query, language, notesFor }: {
  today: SolarDate;
  range: UpcomingRange;
  source: UpcomingSource;
  query: string;
  language: Language;
  notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[];
}): UpcomingDay[] {
  const terms = foldName(query).trim().split(/\s+/).filter(Boolean);
  const days: UpcomingDay[] = [];

  for (let offset = 0; offset < range; offset++) {
    const date = addDays(today, offset);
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
