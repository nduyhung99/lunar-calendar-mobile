import { parseEventDate } from './event-schedule.ts';
import { EVENT_TITLE_LIMIT, type CalendarType, type DayNote } from './events.ts';
import { formatDate, julianDay, solarToLunar, type LunarDate, type SolarDate } from './lunar.ts';
import { parseWidgetEventDay, resolveAgendaOccurrence, restoreAgendaOccurrence, type AgendaOccurrence } from '../widget/agenda.ts';
import type { Language } from '../ui/language';

type PinnedDate = { kind: 'date'; date: string; title: string; calendar: CalendarType };
export type CountdownPin = PinnedDate | { kind: 'event'; occurrence: AgendaOccurrence };

export function restoreCountdownPin(value: unknown): CountdownPin | undefined {
  const pin = value as CountdownPin | null;
  if (pin?.kind === 'event') {
    const occurrence = restoreAgendaOccurrence(pin.occurrence);
    return occurrence ? { kind: 'event', occurrence } : undefined;
  }
  if (pin?.kind !== 'date' || typeof pin.date !== 'string' || !parseEventDate(pin.date)
    || typeof pin.title !== 'string' || !pin.title.trim() || pin.title.length > EVENT_TITLE_LIMIT
    || (pin.calendar !== 'solar' && pin.calendar !== 'lunar')) return undefined;
  return { kind: 'date', date: pin.date, title: pin.title.trim(), calendar: pin.calendar };
}

export function countdownDetails(pin: CountdownPin, today: SolarDate, language: Language,
  notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[]) {
  const event = pin.kind === 'event' ? resolveAgendaOccurrence(pin.occurrence, language, notesFor) : null;
  const date = pin.kind === 'event' ? parseWidgetEventDay(pin.occurrence.date) : parseEventDate(pin.date);
  if (!date || (pin.kind === 'event' && !event)) return null;
  const calendar = pin.kind === 'date' ? pin.calendar : event?.calendar;
  const lunar = calendar === 'lunar' ? solarToLunar(date) : null;
  return {
    date, calendar, lunar, days: julianDay(date) - julianDay(today),
    title: pin.kind === 'date' ? pin.title : event?.title ?? '',
    dateText: formatDate(date),
  };
}
