import type { LunarDate, SolarDate } from './lunar';

export const EVENT_PREVIEW_LIMIT = 2;
export const EVENT_TITLE_LIMIT = 80;
export const calendarLabels = { solar: 'Dương lịch', lunar: 'Âm lịch' } as const;
export type CalendarType = keyof typeof calendarLabels;

export type CalendarEvent = {
  id: string;
  title: string;
  shortTitle?: string;
  calendar: CalendarType;
  personal?: true;
};

export type DayNote = CalendarEvent & { dateKey: string; personal: true };

const solarObservances: Record<string, [title: string, shortTitle: string]> = {
  '1/1': ['Tết Dương lịch', 'Tết Tây'],
  '30/4': ['Ngày Giải phóng miền Nam', '30/4'],
  '1/5': ['Ngày Quốc tế Lao động', '1/5'],
  '2/9': ['Quốc khánh', 'Q. khánh'],
  '25/12': ['Giáng sinh', 'Noel'],
};

const lunarObservances: typeof solarObservances = {
  '1/1': ['Tết Nguyên đán · Mùng 1', 'Mùng 1'],
  '2/1': ['Tết Nguyên đán · Mùng 2', 'Mùng 2'],
  '3/1': ['Tết Nguyên đán · Mùng 3', 'Mùng 3'],
  '15/1': ['Tết Nguyên tiêu', 'N. tiêu'],
  '10/3': ['Giỗ Tổ Hùng Vương', 'Giỗ Tổ'],
  '5/5': ['Tết Đoan Ngọ', 'Đoan Ngọ'],
  '15/7': ['Lễ Vu Lan', 'Vu Lan'],
  '15/8': ['Tết Trung thu', 'Trung thu'],
  '23/12': ['Ông Công, ông Táo', 'Ông Táo'],
};

export function eventsForDay(solar: SolarDate, lunar: LunarDate, notes: readonly DayNote[]): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const solarKey = `${solar.day}/${solar.month}`;
  const lunarKey = `${lunar.day}/${lunar.month}`;
  const solarEvent = solarObservances[solarKey];
  const lunarEvent = lunar.leap ? undefined : lunarObservances[lunarKey];
  if (solarEvent) events.push({ id: `solar-${solarKey}`, title: solarEvent[0], shortTitle: solarEvent[1], calendar: 'solar' });
  if (lunarEvent) events.push({ id: `lunar-${lunarKey}`, title: lunarEvent[0], shortTitle: lunarEvent[1], calendar: 'lunar' });
  return [...events, ...notes];
}
