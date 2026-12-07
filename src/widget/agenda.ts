import { eventsForDay, type CalendarEvent, type CalendarType, type DayNote } from '../calendar/events.ts';
import { isSupportedSolar, solarToLunar, type LunarDate, type SolarDate } from '../calendar/lunar.ts';
import { eventSearchDays } from '../calendar/upcoming-events.ts';
import { calendarLabel, type Language } from '../ui/language.ts';
import { eventPalettes } from '../ui/theme-colors.ts';

const dayMs = 86_400_000;
export const agendaLimit = 3;

export type AgendaOccurrence = { id: string; date: string; personal: boolean };
export type AgendaSelection = { mode: 'auto' | 'manual'; events: AgendaOccurrence[] };
type NotesFor = (date: SolarDate, lunar: LunarDate) => readonly DayNote[];

export type WidgetAgendaEvent = {
  id: string;
  date: string;
  day: number;
  title: string;
  calendar: CalendarType;
};

export const agendaCalendarMarks = { lunar: '☾', solar: '☀︎' } as const;

function dayNumber({ year, month, day }: SolarDate) {
  return Date.UTC(year, month - 1, day) / dayMs;
}

function isoDate(date: SolarDate) {
  return new Date(dayNumber(date) * dayMs).toISOString().slice(0, 10);
}

export function agendaOccurrence(event: CalendarEvent, date: SolarDate): AgendaOccurrence {
  return { id: event.id, date: isoDate(date), personal: event.personal === true };
}

export function sameAgendaOccurrence(a: AgendaOccurrence, b: AgendaOccurrence) {
  return a.id === b.id && a.date === b.date && a.personal === b.personal;
}

export function parseWidgetEventDay(value: string): SolarDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const result = { year, month, day };
  return isSupportedSolar(result) ? result : null;
}

export function restoreAgendaOccurrence(value: unknown): AgendaOccurrence | null {
  const event = value as Partial<AgendaOccurrence> | null;
  if (typeof event?.id !== 'string' || !event.id.trim() || typeof event.date !== 'string'
    || !parseWidgetEventDay(event.date) || typeof event.personal !== 'boolean') return null;
  return { id: event.id, date: event.date, personal: event.personal };
}

export function restoreAgendaSelection(saved: unknown): AgendaSelection {
  const value = saved as Partial<AgendaSelection> | null;
  const events: AgendaOccurrence[] = [];
  if (Array.isArray(value?.events)) {
    for (const event of value.events) {
      const entry = restoreAgendaOccurrence(event);
      if (!entry) continue;
      if (!events.some((other) => sameAgendaOccurrence(entry, other))) events.push(entry);
      if (events.length === agendaLimit) break;
    }
  }
  return { mode: value?.mode === 'manual' ? 'manual' : 'auto', events };
}

export function resolveAgendaOccurrence(occurrence: AgendaOccurrence, language: Language, notesFor: NotesFor): WidgetAgendaEvent | null {
  const date = parseWidgetEventDay(occurrence.date);
  const lunar = date && solarToLunar(date);
  if (!date || !lunar) return null;
  const event = eventsForDay(date, lunar, occurrence.personal ? notesFor(date, lunar) : [], language)
    .find(({ id, personal }) => id === occurrence.id && (personal === true) === occurrence.personal);
  return event ? { id: event.id, date: occurrence.date, day: dayNumber(date), title: event.title, calendar: event.calendar } : null;
}

export function widgetAgenda(today: SolarDate, language: Language, notesFor: NotesFor, selection?: AgendaSelection): WidgetAgendaEvent[] {
  if (selection?.mode === 'manual') {
    const current = dayNumber(today);
    return selection.events.flatMap((occurrence) => {
      const event = resolveAgendaOccurrence(occurrence, language, notesFor);
      return event && event.day >= current ? [event] : [];
    }).sort((a, b) => a.day - b.day);
  }
  return eventSearchDays({
    today, range: { months: 12 }, direction: 'upcoming', source: 'all', query: '', language, notesFor,
  }).flatMap(({ date, events }) =>
    events.slice(0, agendaLimit).map(({ id, title, calendar }): WidgetAgendaEvent => ({
      id,
      date: isoDate(date),
      day: dayNumber(date),
      title,
      calendar,
    })),
  );
}

export function widgetAgendaRows(agenda: readonly WidgetAgendaEvent[], today: SolarDate, language: Language) {
  const current = dayNumber(today);
  return agenda.filter(({ day }) => day >= current).slice(0, agendaLimit).map((event) => {
    const days = event.day - current;
    const label = days === 0 ? (language === 'vi' ? 'Hôm nay' : 'Today')
      : days === 1 ? (language === 'vi' ? 'Ngày mai' : 'Tomorrow')
        : language === 'vi' ? `Còn ${days} ngày` : `In ${days} days`;
    return {
      ...event, label, dateLabel: event.date.split('-').reverse().join('/'),
      calendarMark: agendaCalendarMarks[event.calendar],
      calendarLabel: calendarLabel(event.calendar, (vi, en) => language === 'vi' ? vi : en),
      calendarPalette: eventPalettes.dark[event.calendar],
    };
  });
}
