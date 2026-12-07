import { getDayAlmanac } from '../calendar/day-almanac.ts';
import { addDays, solarToLunar, todayInVietnam, weekday, type SolarDate } from '../calendar/lunar.ts';
import { ratingEnglish } from '../ui/almanac-english.ts';
import { weekdayLabel, type Language } from '../ui/language.ts';
import type { WidgetAppearance } from './appearance.ts';
import { widgetAgendaRows, type WidgetAgendaEvent } from './agenda.ts';
import type { CalendarWidget } from './variants';

export type WidgetDate = {
  solarMonth: string;
  solarDay: string;
  weekday: string;
  solarYear: string;
  lunarMonth: string;
  lunarDay: string;
  lunarYear: string;
  compactLunarMonth: string;
  compactLunarYear: string;
  stackedLunarMonth: string;
  stackedLunarYear: string;
  rating: string;
  shortWeekday: string;
  shortSolarMonth: string;
  shortLunarDate: string;
  solarDateLine: string;
  lunarDateLine: string;
};

export function widgetDate(date: SolarDate, language: Language): WidgetDate {
  const lunar = solarToLunar(date);
  const almanac = lunar && getDayAlmanac(date, lunar);
  const vi = language === 'vi';
  const lunarLabel = vi ? 'Âm lịch' : 'Lunar';
  const month = lunar ? `${vi ? 'Tháng' : 'Month'} ${lunar.month}${lunar.leap ? vi ? ' nhuận' : ' leap' : ''}` : '';
  const dow = weekday(date);
  const dayName = weekdayLabel(dow, language);
  const lunarShort = lunar ? `${lunar.day}/${lunar.month}${lunar.leap ? '*' : ''}` : '—';
  const year = almanac ? `${vi ? 'Năm' : 'Year'} ${almanac.canChi.year}` : '';
  return {
    solarMonth: vi ? `Tháng ${date.month}` : `Month ${date.month}`,
    solarDay: String(date.day),
    weekday: dayName,
    shortWeekday: vi ? (dow === 0 ? 'CN' : `T${dow + 1}`) : dayName.slice(0, 3),
    shortSolarMonth: vi ? `thg ${date.month}` : `Month ${date.month}`,
    shortLunarDate: lunarShort,
    solarDateLine: `${dayName} · ${date.day}/${date.month}/${date.year}`,
    lunarDateLine: lunar && almanac
      ? `${lunarLabel} · ${lunarShort}/${lunar.year} · ${almanac.canChi.year}`
      : `${lunarLabel} · —`,
    solarYear: String(date.year),
    lunarMonth: lunar ? `${lunarLabel} · ${month}` : '—',
    lunarDay: lunar ? String(lunar.day) : '—',
    lunarYear: lunar ? `${year} · ${lunar.year}` : '—',
    compactLunarMonth: lunar ? `${vi ? 'Âm' : 'Lunar'} · ${lunar.month}${lunar.leap ? vi ? ' nhuận' : ' leap' : ''}` : '—',
    compactLunarYear: almanac && lunar ? `${almanac.canChi.year} · ${lunar.year}` : '—',
    stackedLunarMonth: lunar ? `${lunarLabel}\n${month}` : '—',
    stackedLunarYear: lunar ? `${year}\n${lunar.year}` : '—',
    rating: almanac
      ? `${vi ? almanac.rating.label : ratingEnglish[almanac.rating.label]} · ★ ${vi ? String(almanac.rating.stars).replace('.', ',') : almanac.rating.stars}/5`
      : '—',
  };
}

export type WidgetProps = WidgetDate & WidgetAppearance & {
  frameSize?: number;
  variant?: CalendarWidget;
  clockStart?: number;
  clockPrefix?: string;
  agenda?: ReturnType<typeof widgetAgendaRows>;
};

const minute = 60_000;

export function widgetTimeline(appearance: WidgetAppearance, now = new Date(), variant?: CalendarWidget, agenda: readonly WidgetAgendaEvent[] = []): { date: Date; props: WidgetProps }[] {
  const today = todayInVietnam(now);
  return Array.from({ length: 366 }, (_, offset) => {
    const date = addDays(today, offset);
    const midnight = Date.UTC(date.year, date.month - 1, date.day, -7);
    const props = { ...widgetDate(date, appearance.language), ...appearance, variant };
    const start = offset === 0 ? now : new Date(midnight);
    if (variant === 'agenda') return [{ date: start, props: { ...props, agenda: widgetAgendaRows(agenda, date, appearance.language) } }];
    if (variant !== 'lunarClock') return [{ date: start, props }];

    // The native timer omits hours before 01:00 and single-digit minutes before 00:10.
    return [start, new Date(midnight + 10 * minute), new Date(midnight + 60 * minute)]
      .filter((time, index) => index === 0 || time > start)
      .map((time) => {
        const elapsed = time.getTime() - midnight;
        return {
          date: time,
          props: {
            ...props, clockStart: midnight,
            clockPrefix: elapsed < 10 * minute ? '00:0' : elapsed < 60 * minute ? '00:' : '',
          } satisfies WidgetProps,
        };
      });
  }).flat();
}
