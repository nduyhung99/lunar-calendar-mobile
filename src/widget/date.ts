import { getDayAlmanac } from '../calendar/day-almanac.ts';
import { addDays, solarToLunar, todayInVietnam, weekday, type SolarDate } from '../calendar/lunar.ts';
import { ratingEnglish } from '../ui/almanac-english.ts';
import { weekdayLabel, type Language } from '../ui/language.ts';
import type { WidgetAppearance } from './appearance';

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
  rating: string;
  ratingScore: string;
};

export function widgetDate(date: SolarDate, language: Language): WidgetDate {
  const lunar = solarToLunar(date);
  const almanac = lunar && getDayAlmanac(date, lunar);
  const vi = language === 'vi';
  return {
    solarMonth: vi ? `Tháng ${date.month}` : `Month ${date.month}`,
    solarDay: String(date.day),
    weekday: weekdayLabel(weekday(date), language),
    solarYear: String(date.year),
    lunarMonth: lunar ? vi ? `Âm lịch · Tháng ${lunar.month}${lunar.leap ? ' nhuận' : ''}`
      : `Lunar · Month ${lunar.month}${lunar.leap ? ' leap' : ''}` : '—',
    lunarDay: lunar ? String(lunar.day) : '—',
    lunarYear: almanac && lunar ? `${vi ? 'Năm' : 'Year'} ${almanac.canChi.year} · ${lunar.year}` : '—',
    compactLunarMonth: lunar ? `${vi ? 'Âm' : 'Lunar'} · ${lunar.month}${lunar.leap ? vi ? ' nhuận' : ' leap' : ''}` : '—',
    compactLunarYear: almanac && lunar ? `${almanac.canChi.year} · ${lunar.year}` : '—',
    rating: almanac ? vi ? almanac.rating.label : ratingEnglish[almanac.rating.label] : '—',
    ratingScore: almanac ? `★ ${vi ? String(almanac.rating.stars).replace('.', ',') : almanac.rating.stars}/5` : '—',
  };
}

export type WidgetProps = WidgetDate & WidgetAppearance;

export function widgetTimeline(appearance: WidgetAppearance, now = new Date()) {
  const today = todayInVietnam(now);
  // The first entry appears immediately. Later entries use midnight at UTC+7.
  return Array.from({ length: 366 }, (_, offset) => {
    const date = addDays(today, offset);
    return {
      date: offset === 0 ? now : new Date(Date.UTC(date.year, date.month - 1, date.day, -7)),
      props: { ...widgetDate(date, appearance.language), ...appearance },
    };
  });
}
