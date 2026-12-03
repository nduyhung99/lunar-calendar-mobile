import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { traditionalHours, vietnamClock, type DayAlmanac } from '../calendar/day-almanac';
import { julianDay, sameDate, todayInVietnam, weekday, type LunarDate, type SolarDate } from '../calendar/lunar';
import { AlmanacGuidance, AlmanacRatingDetails } from './almanac';
import { DatePickerButton } from './date-picker';
import { DayQuality } from './day-overview';
import { weekdayLabel } from './language';
import { IconButton, Surface } from './primitives';
import { useAppTheme } from './theme';
import { radius } from './shape';

const sayings = [
  'Có công mài sắt, có ngày nên kim.',
  'Đi một ngày đàng, học một sàng khôn.',
  'Chớ thấy sóng cả mà ngã tay chèo.',
  'Học ăn, học nói, học gói, học mở.',
  'Lá lành đùm lá rách.',
  'Uống nước nhớ nguồn.',
  'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.',
];

const englishSayings = [
  'Grind an iron bar long enough and it becomes a needle.',
  'A day on the road brings a basket of wisdom.',
  'Do not let big waves make you drop your oar.',
  'Learn how to eat, speak, wrap and unwrap.',
  'Whole leaves shelter torn leaves.',
  'When drinking water, remember its source.',
  'One tree cannot make a hill, but three trees together can make a mountain.',
];

function currentVietnamTime() {
  const now = new Date();
  return { ...vietnamClock(now), date: todayInVietnam(now) };
}

function DayHours({ date, hours }: { date: SolarDate; hours: DayAlmanac['auspiciousHours'] }) {
  const { colors, t } = useAppTheme();
  const [clock, setClock] = useState(currentVietnamTime);
  useEffect(() => {
    function refresh() {
      const current = currentVietnamTime();
      setClock((previous) => previous.time === current.time && sameDate(previous.date, current.date) ? previous : current);
    }
    const timer = setInterval(refresh, 1000);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);

  const currentBranch = sameDate(date, clock.date) ? clock.branch : null;
  const auspicious = new Set(hours.map(({ name }) => name));

  return (
    <Surface style={styles.panel}>
      <View style={styles.clockHeader}>
        <View style={styles.clockLabel}>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>{t('12 khung giờ', '12 traditional hours')}</Text>
          <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Giờ Việt Nam · UTC+7', 'Vietnam time · UTC+7')}</Text>
        </View>
        <View style={styles.liveClock}>
          <Text style={[styles.clockValue, { color: colors.accent }]}>{clock.time}</Text>
          <Text style={[styles.cardLabel, { color: colors.text }]}>{t('Giờ', 'Hour of')} {clock.branch}</Text>
        </View>
      </View>
      <View style={[styles.goodHours, { borderTopColor: colors.border }]}>
        <Text style={[styles.cardBody, { color: colors.text }]}>{t('Giờ hoàng đạo', 'Auspicious hours')}</Text>
        <Text style={[styles.cardLabel, { color: colors.muted }]}>{hours.map(({ name }) => name).join(', ')}</Text>
      </View>
      <View style={styles.hourGrid}>
        {traditionalHours.map(({ name, range }) => {
          const current = name === currentBranch;
          const lucky = auspicious.has(name);
          const tint = colors.events.solar;
          const kind = lucky ? t('Hoàng đạo', 'Auspicious') : t('Hắc đạo', 'Inauspicious');
          const currentLabel = t('Hiện tại', 'Current');
          return (
            <View key={name} accessible accessibilityLabel={[name, range, kind, current && currentLabel].filter(Boolean).join(', ')}
              style={[styles.hour, {
                backgroundColor: lucky ? tint.background : colors.field,
                borderColor: current ? colors.accent : lucky ? tint.border : colors.border,
              }]}>
              <Text style={[styles.hourName, { color: colors.text }]}>{name}</Text>
              <Text style={[styles.hourRange, { color: colors.text }]}>{range}</Text>
              <Text style={[styles.hourKind, { color: lucky ? tint.text : colors.muted }]}>{kind}</Text>
              {current && (
                <View style={styles.currentLabel}>
                  <Ionicons name="time-outline" size={12} color={colors.accent} />
                  <Text style={[styles.hourKind, { color: colors.accent }]}>{currentLabel}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </Surface>
  );
}

export function DayView({ date, lunar, almanac, eventList, previous, next, onPickDate }: {
  date: SolarDate;
  lunar: LunarDate;
  almanac: DayAlmanac;
  eventList: ReactNode;
  previous?: () => void;
  next?: () => void;
  onPickDate: () => void;
}) {
  const { colors, t, language } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 400;
  const stackDates = width < 480 && fontScale >= 1.4;
  const { canChi } = almanac;
  const heroInk = { color: colors.onCalendarHero };
  const sayingIndex = julianDay(date) % sayings.length;

  return (
    <>
      <View style={styles.navigation}>
        <IconButton icon="chevron-back" label={t('Ngày trước', 'Previous day')} disabled={!previous} onPress={() => previous?.()} />
        <DatePickerButton date={date} onPress={onPickDate} />
        <IconButton icon="chevron-forward" label={t('Ngày sau', 'Next day')} disabled={!next} onPress={() => next?.()} />
      </View>

      <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" aria-hidden style={styles.orbits}>
          <View style={[styles.orbit, styles.outerOrbit, { borderColor: colors.heroBorder }]} />
          <View style={[styles.orbit, styles.innerOrbit, { borderColor: colors.heroBorder, backgroundColor: colors.heroButton }]} />
          <Ionicons name="moon-outline" size={40} color={colors.onCalendarHero} style={styles.moon} />
        </View>
        <View style={styles.heroSummary}>
          <View style={[styles.heroDates, stackDates && styles.stackedDates]}>
            <View style={[styles.solarColumn, stackDates && styles.fullWidth, styles.solarDate]}>
              <Text style={[styles.dateLabel, styles.solarLabel, heroInk]}>{t('Dương lịch', 'Gregorian')}</Text>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={[styles.dayNumber, compact && styles.compactDayNumber, heroInk]}>{date.day}</Text>
              <Text style={[styles.weekday, compact && styles.compactWeekday, heroInk]}>{weekdayLabel(weekday(date), language)}</Text>
              <Text style={[styles.solarMonthYear, heroInk]}>{t(`Tháng ${date.month}`, `Month ${date.month}`)} · {date.year}</Text>
            </View>
            <View style={[styles.lunarColumn, stackDates && styles.stackedLunarColumn]}>
              <View style={[styles.lunarDate, { backgroundColor: colors.heroPanel, borderColor: colors.heroBorder }]}>
                <Text style={[styles.dateLabel, heroInk]}>{t('Âm lịch', 'Lunar date')}</Text>
                <Text style={[styles.lunarNumber, heroInk]}>{lunar.day}/{lunar.month}{lunar.leap ? t(' nhuận', ' leap') : ''}</Text>
                <Text style={[styles.cardBody, heroInk]}>{t('Ngày', 'Day')} {canChi.day}</Text>
                <Text style={[styles.cardBody, heroInk]}>{t('Tháng', 'Month')} {canChi.month}</Text>
                <Text style={[styles.cardBody, heroInk]}>{t('Năm', 'Year')} {canChi.year} · {lunar.year}</Text>
              </View>
            </View>
          </View>
          <View style={[styles.solarColumn, stackDates && styles.fullWidth]}>
            <DayQuality almanac={almanac} centered />
          </View>
        </View>
      </LinearGradient>

      <Surface style={styles.panel}>{eventList}</Surface>

      <Surface style={styles.sayingCard}>
        <Ionicons name="book-outline" size={20} color={colors.accent} />
        <View style={styles.sayingText}>
          <Text style={[styles.proverb, { color: colors.text }]}>{t(sayings[sayingIndex], englishSayings[sayingIndex])}</Text>
          <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Tục ngữ Việt Nam', 'Vietnamese proverb')}</Text>
        </View>
      </Surface>

      <DayHours date={date} hours={almanac.auspiciousHours} />
      <AlmanacRatingDetails almanac={almanac} showRating={false} />
      <AlmanacGuidance date={date} almanac={almanac} />
    </>
  );
}

const styles = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hero: { borderRadius: radius.panel, overflow: 'hidden', padding: 14 },
  heroSummary: { width: '100%', maxWidth: 510, alignSelf: 'flex-start', gap: 8 },
  heroDates: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  stackedDates: { flexDirection: 'column', alignItems: 'stretch' },
  solarColumn: { width: '46%', minWidth: 0 },
  fullWidth: { width: '100%' },
  solarDate: { alignItems: 'center' },
  lunarColumn: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  stackedLunarColumn: { alignItems: 'center' },
  lunarDate: { width: '100%', maxWidth: 192, paddingVertical: 9, paddingHorizontal: 11, gap: 3, borderRadius: radius.control, borderWidth: 1 },
  dateLabel: { fontSize: 12, fontWeight: '700' },
  solarLabel: { textAlign: 'center' },
  dayNumber: { fontSize: 104, fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: -4, lineHeight: 112, textAlign: 'center' },
  compactDayNumber: { fontSize: 88, lineHeight: 94 },
  weekday: { fontSize: 25, fontWeight: '800', textAlign: 'center' },
  compactWeekday: { fontSize: 21 },
  solarMonthYear: { marginTop: 3, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  lunarNumber: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  orbits: { position: 'absolute', width: 235, height: 235, top: -72, right: -76 },
  orbit: { position: 'absolute', borderWidth: 1, borderRadius: 999 },
  outerOrbit: { width: 235, height: 235 },
  innerOrbit: { width: 159, height: 159, top: 38, left: 38 },
  moon: { position: 'absolute', top: 83, left: 77, opacity: 0.26, transform: [{ rotate: '-17deg' }] },
  sayingCard: { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 9 },
  sayingText: { flex: 1, gap: 3 },
  proverb: { fontSize: 14, fontWeight: '700' },
  panel: { padding: 12, gap: 8 },
  clockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  clockLabel: { flex: 1, gap: 3 },
  liveClock: { alignItems: 'flex-end' },
  clockValue: { fontSize: 23, fontWeight: '800', fontVariant: ['tabular-nums'] },
  heading: { fontSize: 15, fontWeight: '800' },
  goodHours: { borderTopWidth: 1, paddingTop: 6, gap: 3 },
  cardLabel: { fontSize: 12, fontWeight: '600' },
  cardBody: { fontSize: 13, fontWeight: '600' },
  hourGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hour: { flexBasis: '30%', flexGrow: 1, padding: 5, gap: 2, alignItems: 'center', borderWidth: 2, borderRadius: radius.control },
  hourName: { fontSize: 14, fontWeight: '800' },
  hourRange: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'], textAlign: 'center' },
  hourKind: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  currentLabel: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 3 },
});
