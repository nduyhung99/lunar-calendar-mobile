import { getDayAlmanac } from '../calendar/day-almanac.ts';
import { addDays, solarToLunar, todayInVietnam, weekday, type SolarDate } from '../calendar/lunar.ts';
import { ratingEnglish } from '../ui/almanac-english.ts';
import { weekdayLabel, type Language } from '../ui/language.ts';
import { widgetContentLayout, type WidgetAppearance } from './appearance.ts';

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
};

export function widgetDate(date: SolarDate, language: Language): WidgetDate {
  const lunar = solarToLunar(date);
  const almanac = lunar && getDayAlmanac(date, lunar);
  const vi = language === 'vi';
  const lunarLabel = vi ? 'Âm lịch' : 'Lunar';
  const month = lunar ? `${vi ? 'Tháng' : 'Month'} ${lunar.month}${lunar.leap ? vi ? ' nhuận' : ' leap' : ''}` : '';
  const year = almanac ? `${vi ? 'Năm' : 'Year'} ${almanac.canChi.year}` : '';
  return {
    solarMonth: vi ? `Tháng ${date.month}` : `Month ${date.month}`,
    solarDay: String(date.day),
    weekday: weekdayLabel(weekday(date), language),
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

export type WidgetProps = WidgetDate & WidgetAppearance & ReturnType<typeof widgetContentLayout>;

export function widgetTimeline(appearance: WidgetAppearance, now = new Date()) {
  const today = todayInVietnam(now);
  const layout = widgetContentLayout(appearance);
  // The first entry appears immediately. Later entries use midnight at UTC+7.
  return Array.from({ length: 366 }, (_, offset) => {
    const date = addDays(today, offset);
    return {
      date: offset === 0 ? now : new Date(Date.UTC(date.year, date.month - 1, date.day, -7)),
      props: { ...widgetDate(date, appearance.language), ...appearance, ...layout },
    };
  });
}
