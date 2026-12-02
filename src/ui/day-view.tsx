import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { vietnamClock, type DayAlmanac } from '../calendar/day-almanac';
import { EVENT_PREVIEW_LIMIT, type CalendarEvent } from '../calendar/events';
import { WEEKDAYS, julianDay, weekday, type LunarDate, type SolarDate } from '../calendar/lunar';
import { DayRating } from './almanac';
import { EventChip } from './event-chip';
import { IconButton, Surface } from './primitives';
import { useAppTheme } from './theme';

const sayings = [
  'Có công mài sắt, có ngày nên kim.',
  'Đi một ngày đàng, học một sàng khôn.',
  'Chớ thấy sóng cả mà ngã tay chèo.',
  'Học ăn, học nói, học gói, học mở.',
  'Lá lành đùm lá rách.',
  'Uống nước nhớ nguồn.',
  'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.',
];

function VietnamClock({ hours }: { hours: DayAlmanac['auspiciousHours'] }) {
  const { colors } = useAppTheme();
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
      <Text style={[styles.cardLabel, { color: colors.muted }]}>Giờ Việt Nam · UTC+7</Text>
      <Text style={[styles.cardValue, { color: colors.accent }]}>{clock.time}</Text>
      <Text style={[styles.cardBody, { color: colors.text }]}>Giờ {clock.branch}</Text>
      <View style={[styles.goodHours, { borderTopColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.muted }]}>Giờ hoàng đạo</Text>
        <Text style={[styles.cardBody, { color: colors.text }]}>{hours.map(({ name }) => name).join(', ')}</Text>
      </View>
    </Surface>
  );
}

export function DayView({ date, lunar, almanac, events, previous, next, onPickDate, onDetails }: {
  date: SolarDate;
  lunar: LunarDate;
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  previous?: () => void;
  next?: () => void;
  onPickDate: () => void;
  onDetails: () => void;
}) {
  const { colors } = useAppTheme();
  const { canChi, solarTerm, guardian, mansion, rating } = almanac;
  const saying = sayings[julianDay(date) % sayings.length];

  return (
    <>
      <View style={styles.navigation}>
        <IconButton icon="chevron-back" label="Ngày trước" disabled={!previous} onPress={() => previous?.()} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Chọn ngày, tháng ${date.month} năm ${date.year}`}
          onPress={onPickDate}
          style={[styles.datePicker, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="calendar-outline" size={17} color={colors.accent} />
          <Text style={[styles.pickerText, { color: colors.text }]}>Tháng {date.month} · {date.year}</Text>
          <Ionicons name="chevron-down" size={15} color={colors.accent} />
        </Pressable>
        <IconButton icon="chevron-forward" label="Ngày sau" disabled={!next} onPress={() => next?.()} />
      </View>

      <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View pointerEvents="none" aria-hidden style={styles.orbits}>
          <View style={[styles.orbit, styles.outerOrbit]} />
          <View style={[styles.orbit, styles.innerOrbit]} />
          <Ionicons name="moon-outline" size={40} color="#FFFFFF70" style={styles.moon} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${WEEKDAYS[weekday(date)]}, ngày ${date.day}, ${rating.label}, ${rating.stars} trên 3 sao. Mở chi tiết ngày`} onPress={onDetails} style={styles.heroContent}>
          <Text maxFontSizeMultiplier={1.5} style={styles.dayNumber}>{date.day}</Text>
          <Text style={styles.weekday}>{WEEKDAYS[weekday(date)]}</Text>
          {events.length > 0 && <View style={styles.eventPreviews}>
            {events.slice(0, EVENT_PREVIEW_LIMIT).map((event) =>
              <EventChip key={event.id} title={event.title} calendar={event.calendar} />)}
            {events.length > EVENT_PREVIEW_LIMIT && <Text style={styles.heroText}>+{events.length - EVENT_PREVIEW_LIMIT}</Text>}
          </View>}
          <DayRating rating={rating} />
          <View style={styles.heroFooter}>
            <Text style={styles.heroText}>{guardian.auspicious ? 'Hoàng đạo' : 'Hắc đạo'} · Sao {mansion.name}</Text>
            <View style={styles.detailsLink}>
              <Text style={styles.heroText}>Chi tiết ngày</Text>
              <Ionicons name="chevron-forward" size={15} color="#FFFFFF" />
            </View>
          </View>
        </Pressable>
      </LinearGradient>

      <Surface style={styles.sayingCard}>
        <Ionicons name="book-outline" size={20} color={colors.accent} />
        <View style={styles.sayingText}>
          <Text style={[styles.proverb, { color: colors.text }]}>{saying}</Text>
          <Text style={[styles.cardLabel, { color: colors.muted }]}>Tục ngữ Việt Nam</Text>
        </View>
      </Surface>

      <View style={styles.cards}>
        <VietnamClock hours={almanac.auspiciousHours} />
        <Surface style={styles.lunarCard}>
          <Text style={[styles.cardLabel, { color: colors.muted }]}>Âm lịch</Text>
          <Text style={[styles.cardValue, { color: colors.accent }]}>{lunar.day}/{lunar.month}{lunar.leap ? ' nhuận' : ''}</Text>
          <Text style={[styles.cardBody, { color: colors.text }]}>Ngày {canChi.day}</Text>
          <Text style={[styles.cardBody, { color: colors.text }]}>Tháng {canChi.month}</Text>
          <Text style={[styles.cardBody, { color: colors.text }]}>Năm {canChi.year}</Text>
        </Surface>
      </View>

      <Surface style={styles.termCard}>
        <Text style={[styles.cardLabel, { color: colors.muted }]}>Tiết khí</Text>
        <Text style={[styles.cardBody, { color: colors.text }]}>{solarTerm.begins ? 'Bắt đầu ' : ''}{solarTerm.name}</Text>
      </Surface>
    </>
  );
}

const styles = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  datePicker: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, padding: 6 },
  pickerText: { fontSize: 15, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  hero: { borderRadius: 22, overflow: 'hidden' },
  heroContent: { gap: 6, alignItems: 'flex-start', paddingHorizontal: 22, paddingTop: 10, paddingBottom: 17 },
  dayNumber: { color: '#FFFFFF', fontSize: 96, fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: -6, lineHeight: 106 },
  weekday: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  heroText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  heroFooter: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  detailsLink: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  eventPreviews: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  orbits: { position: 'absolute', width: 235, height: 235, top: -44, right: -60 },
  orbit: { position: 'absolute', borderColor: '#FFFFFF4D', borderWidth: 1, borderRadius: 999 },
  outerOrbit: { width: 235, height: 235 },
  innerOrbit: { width: 159, height: 159, top: 38, left: 38, backgroundColor: '#FFFFFF12' },
  moon: { position: 'absolute', top: 89, left: 94, transform: [{ rotate: '-17deg' }] },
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
