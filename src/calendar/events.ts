import type { LunarDate, SolarDate } from './lunar';
import type { EventSchedule } from './event-schedule';

export const EVENT_TITLE_LIMIT = 80;
export type CalendarType = 'solar' | 'lunar';

export type CalendarEvent = {
  id: string;
  title: string;
  shortTitle?: string;
  calendar: CalendarType;
  personal?: true;
  schedule?: EventSchedule;
  createdAt?: string;
  updatedAt?: string;
};

export type DayNote = CalendarEvent & { dateKey: string; personal: true };
export type EventInput = Pick<DayNote, 'title' | 'calendar' | 'schedule'>;

export function isEventTimestamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}

const solarObservances: Record<string, [title: string, shortTitle: string, english: string, shortEnglish: string]> = {
  '1/1': ['Tết Dương lịch', 'Tết Tây', "New Year's Day", 'New Year'],
  '30/4': ['Ngày Giải phóng miền Nam', '30/4', 'Reunification Day', '30 Apr'],
  '1/5': ['Ngày Quốc tế Lao động', '1/5', 'International Workers’ Day', '1 May'],
  '2/9': ['Quốc khánh', 'Q. khánh', 'National Day', 'National'],
  '25/12': ['Giáng sinh', 'Noel', 'Christmas', 'Christmas'],
};

const lunarObservances: typeof solarObservances = {
  '1/1': ['Tết Nguyên đán · Mùng 1', 'Mùng 1', 'Tết · Day 1', 'Tết 1'],
  '2/1': ['Tết Nguyên đán · Mùng 2', 'Mùng 2', 'Tết · Day 2', 'Tết 2'],
  '3/1': ['Tết Nguyên đán · Mùng 3', 'Mùng 3', 'Tết · Day 3', 'Tết 3'],
  '15/1': ['Tết Nguyên tiêu', 'N. tiêu', 'Lantern Festival', 'Lantern'],
  '10/3': ['Giỗ Tổ Hùng Vương', 'Giỗ Tổ', 'Hùng Kings’ Commemoration', 'Hùng Kings'],
  '5/5': ['Tết Đoan Ngọ', 'Đoan Ngọ', 'Đoan Ngọ Festival', 'Đoan Ngọ'],
  '15/7': ['Lễ Vu Lan', 'Vu Lan', 'Vu Lan Festival', 'Vu Lan'],
  '15/8': ['Tết Trung thu', 'Trung thu', 'Mid-Autumn Festival', 'Mid-Autumn'],
  '23/12': ['Ông Công, ông Táo', 'Ông Táo', 'Kitchen Gods’ Day', 'Kitchen Gods'],
};

function observanceEvent(calendar: CalendarType, key: string, labels: (typeof solarObservances)[string], language: 'vi' | 'en') {
  const offset = language === 'en' ? 2 : 0;
  return { id: `${calendar}-${key}`, title: labels[offset], shortTitle: labels[offset + 1], calendar };
}

export function builtInObservances(language: 'vi' | 'en') {
  return (['solar', 'lunar'] as const).flatMap((calendar) => Object.entries(
    calendar === 'solar' ? solarObservances : lunarObservances,
  ).map(([key, labels]) => {
    const [day, month] = key.split('/').map(Number);
    return { ...observanceEvent(calendar, key, labels, language), day, month };
  }));
}

export function eventsForDay(solar: SolarDate, lunar: LunarDate, notes: readonly DayNote[], language: 'vi' | 'en' = 'vi'): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const solarKey = `${solar.day}/${solar.month}`;
  const lunarKey = `${lunar.day}/${lunar.month}`;
  const solarEvent = solarObservances[solarKey];
  const lunarEvent = lunar.leap ? undefined : lunarObservances[lunarKey];
  if (solarEvent) events.push(observanceEvent('solar', solarKey, solarEvent, language));
  if (lunarEvent) events.push(observanceEvent('lunar', lunarKey, lunarEvent, language));
  return [...events, ...notes];
}
