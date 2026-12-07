export const calendarWidgets = {
  calendarWide: { vi: 'Lịch ngày · Ngang 4×2', en: 'Day calendar · Wide 4×2' },
  calendarCompact: { vi: 'Lịch ngày · Vuông 2×2', en: 'Day calendar · Square 2×2' },
  lunarClock: { vi: 'Đồng hồ âm lịch · 4×2', en: 'Lunar clock · 4×2' },
  todayHorizontal: { vi: 'Hôm nay · Ngang 2×1', en: 'Today · Wide 2×1' },
  agenda: { vi: 'Sự kiện sắp tới · 4×2', en: 'Upcoming events · 4×2' },
  todayVertical: { vi: 'Hôm nay · Dọc 1×2', en: 'Today · Tall 1×2' },
} as const;

export type CalendarWidget = keyof typeof calendarWidgets;
export const calendarWidgetIds = Object.keys(calendarWidgets) as CalendarWidget[];
