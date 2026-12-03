import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { vietnamClock, type DayAlmanac } from '../calendar/day-almanac';
import type { CalendarEvent } from '../calendar/events';
import { julianDay, weekday, type LunarDate, type SolarDate } from '../calendar/lunar';
import { solarTermEnglish } from './almanac-english';
import { DatePickerButton } from './date-picker';
import { DayOverview } from './day-overview';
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

function VietnamClock({ hours }: { hours: DayAlmanac['auspiciousHours'] }) {
  const { colors, t } = useAppTheme();
  const [clock, setClock] = useState(vietnamClock);
  useEffect(() => {
    function refresh() {
      const current = vietnamClock();
      setClock((previous) => previous.time === current.time ? previous : current);
    }
    const timer = setInterval(refresh, 1000);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, []);

  return (
    <Surface style={styles.clockCard}>
      <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Giờ Việt Nam · UTC+7', 'Vietnam time · UTC+7')}</Text>
      <Text style={[styles.cardValue, { color: colors.accent }]}>{clock.time}</Text>
      <Text style={[styles.cardBody, { color: colors.text }]}>{t('Giờ', 'Hour of')} {clock.branch}</Text>
      <View style={[styles.goodHours, { borderTopColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Giờ hoàng đạo', 'Auspicious hours')}</Text>
        <Text style={[styles.cardBody, { color: colors.text }]}>{hours.map(({ name }) => name).join(', ')}</Text>
      </View>
    </Surface>
  );
}

export function DayView({ date, lunar, almanac, events, previous, next, onPickDate, onDetails, onAddEvent }: {
  date: SolarDate;
  lunar: LunarDate;
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  previous?: () => void;
  next?: () => void;
  onPickDate: () => void;
  onDetails: () => void;
  onAddEvent: () => void;
}) {
  const { colors, t, language } = useAppTheme();
  const { canChi, solarTerm } = almanac;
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
        <View style={styles.heroContent}>
          <Pressable accessibilityRole="button" accessibilityLabel={t(`Mở chi tiết ngày ${date.day}`, `Open details for day ${date.day}`)} onPress={onDetails}>
            <Text maxFontSizeMultiplier={1.5} style={[styles.dayNumber, { color: colors.onCalendarHero }]}>{date.day}</Text>
            <Text style={[styles.weekday, { color: colors.onCalendarHero }]}>{weekdayLabel(weekday(date), language)}</Text>
          </Pressable>
          <DayOverview almanac={almanac} events={events} onDetails={onDetails} onAddEvent={onAddEvent} />
        </View>
      </LinearGradient>

      <Surface style={styles.sayingCard}>
        <Ionicons name="book-outline" size={20} color={colors.accent} />
        <View style={styles.sayingText}>
          <Text style={[styles.proverb, { color: colors.text }]}>{t(sayings[sayingIndex], englishSayings[sayingIndex])}</Text>
          <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Tục ngữ Việt Nam', 'Vietnamese proverb')}</Text>
        </View>
      </Surface>

      <View style={styles.cards}>
        <VietnamClock hours={almanac.auspiciousHours} />
        <Surface style={styles.lunarCard}>
          <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Âm lịch', 'Lunar calendar')}</Text>
          <Text style={[styles.cardValue, { color: colors.accent }]}>{lunar.day}/{lunar.month}{lunar.leap ? t(' nhuận', ' leap') : ''}</Text>
          <Text style={[styles.cardBody, { color: colors.text }]}>{t('Ngày', 'Day')} {canChi.day}</Text>
          <Text style={[styles.cardBody, { color: colors.text }]}>{t('Tháng', 'Month')} {canChi.month}</Text>
          <Text style={[styles.cardBody, { color: colors.text }]}>{t('Năm', 'Year')} {canChi.year}</Text>
        </Surface>
      </View>

      <Surface style={styles.termCard}>
        <Text style={[styles.cardLabel, { color: colors.muted }]}>{t('Tiết khí', 'Solar term')}</Text>
        <Text style={[styles.cardBody, { color: colors.text }]}>{solarTerm.begins ? t('Bắt đầu ', 'Start of ') : ''}{t(solarTerm.name, solarTermEnglish[solarTerm.name].name)}</Text>
      </Surface>
    </>
  );
}

const styles = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hero: { borderRadius: radius.panel, overflow: 'hidden' },
  heroContent: { gap: 6, alignItems: 'flex-start', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 17 },
  dayNumber: { fontSize: 96, fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: -6, lineHeight: 106 },
  weekday: { fontSize: 22, fontWeight: '800' },
  orbits: { position: 'absolute', width: 235, height: 235, top: -44, right: -60 },
  orbit: { position: 'absolute', borderWidth: 1, borderRadius: 999 },
  outerOrbit: { width: 235, height: 235 },
  innerOrbit: { width: 159, height: 159, top: 38, left: 38 },
  moon: { position: 'absolute', top: 89, left: 94, opacity: 0.55, transform: [{ rotate: '-17deg' }] },
  sayingCard: { padding: 12, flexDirection: 'row', alignItems: 'center', gap: 9 },
  sayingText: { flex: 1, gap: 3 },
  proverb: { fontSize: 14, fontWeight: '700' },
  cards: { flexDirection: 'row', gap: 8 },
  clockCard: { flex: 1, padding: 10, gap: 3 },
  goodHours: { borderTopWidth: 1, paddingTop: 6, marginTop: 3, gap: 3 },
  lunarCard: { flex: 1.65, padding: 10, gap: 3 },
  cardLabel: { fontSize: 12, fontWeight: '600' },
  cardValue: { fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  cardBody: { fontSize: 13, fontWeight: '600' },
  termCard: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: 12 },
});
