export const calendarWidgets = {
  calendarWide: { vi: 'Lịch ngày · Ngang 4×2', en: 'Day calendar · Wide 4×2' },
  calendarCompact: { vi: 'Lịch ngày · Vuông 2×2', en: 'Day calendar · Square 2×2' },
} as const;

export type CalendarWidget = keyof typeof calendarWidgets;
export const calendarWidgetIds: CalendarWidget[] = ['calendarWide', 'calendarCompact'];
