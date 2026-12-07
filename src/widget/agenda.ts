import type { DayNote } from '../calendar/events';
import { isSupportedSolar, type LunarDate, type SolarDate } from '../calendar/lunar.ts';
import { eventSearchDays } from '../calendar/upcoming-events.ts';
import type { Language } from '../ui/language';

const dayMs = 86_400_000;
const rowLimit = 3;

export type WidgetAgendaEvent = {
  id: string;
  date: string;
  day: number;
  title: string;
};

function dayNumber({ year, month, day }: SolarDate) {
  return Date.UTC(year, month - 1, day) / dayMs;
}

export function parseWidgetEventDay(value: string): SolarDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const result = { year, month, day };
  return isSupportedSolar(result) ? result : null;
}

export function widgetAgenda(today: SolarDate, language: Language, notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[]) {
  return eventSearchDays({
    today, range: { months: 12 }, direction: 'upcoming', source: 'all', query: '', language, notesFor,
  }).flatMap(({ date, events }) =>
    events.slice(0, rowLimit).map(({ id, title }): WidgetAgendaEvent => ({
      id,
      date: new Date(dayNumber(date) * dayMs).toISOString().slice(0, 10),
      day: dayNumber(date),
      title,
    })),
  );
}

export function widgetAgendaRows(agenda: readonly WidgetAgendaEvent[], today: SolarDate, language: Language) {
  const current = dayNumber(today);
  return agenda.filter(({ day }) => day >= current).slice(0, rowLimit).map((event) => {
    const days = event.day - current;
    const label = days === 0 ? (language === 'vi' ? 'Hôm nay' : 'Today')
      : days === 1 ? (language === 'vi' ? 'Ngày mai' : 'Tomorrow')
        : language === 'vi' ? `Còn ${days} ngày` : `In ${days} days`;
    return { ...event, label };
  });
}
