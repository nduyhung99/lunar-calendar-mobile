import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  MAX_YEAR, MIN_YEAR, WEEKDAYS, addDays, daysInMonth, formatDate, isSupportedSolar,
  lunarYearName, sameDate, solarToLunar, todayInVietnam, weekday, type SolarDate,
} from '../calendar/lunar';
import { useCalendarSelection } from '../calendar/selection';
import { ActionButton, BrandHeader, IconButton, Screen, Surface } from '../ui/primitives';
import { useAppTheme } from '../ui/theme';

const weekdayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const pad = (value: number) => String(value).padStart(2, '0');

function DateHero({ date, isToday }: { date: SolarDate; isToday: boolean }) {
  const { colors } = useAppTheme();
  const lunar = solarToLunar(date);

  return (
    <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.heroArt}>
        <View style={[styles.orbit, styles.orbitOuter]} />
        <View style={[styles.orbit, styles.orbitInner]} />
        <Ionicons name="moon" size={54} color="#D5E3FF" style={styles.heroMoon} />
        <Ionicons name="sparkles" size={21} color="#FFFFFF" style={styles.heroStars} />
      </View>
      <View style={styles.heroContent}>
        <View style={styles.heroLabel}>
          <View style={styles.heroDot} />
          <Text style={styles.heroLabelText}>{isToday ? 'HÔM NAY' : 'NGÀY ĐÃ CHỌN'}</Text>
        </View>
        <Text accessibilityRole="header" style={styles.heroDate}>{pad(date.day)} thg {pad(date.month)}</Text>
        <Text style={styles.heroSubtitle}>{WEEKDAYS[weekday(date)]} · {date.year}</Text>
        {lunar && (
          <View style={styles.heroLunar}>
            <Ionicons name="moon-outline" size={15} color="#FFFFFF" />
            <Text style={styles.heroLunarText}>
              Âm lịch {pad(lunar.day)}/{pad(lunar.month)}{lunar.leap ? ' nhuận' : ''} · {lunarYearName(lunar.year)}
            </Text>
          </View>
        )}
      </View>
    </LinearGradient>
  );
}

function CalendarDay({ date, outside, selected, today, onSelect }: {
  date: SolarDate; outside: boolean; selected: boolean; today: boolean; onSelect: () => void;
}) {
  const { colors } = useAppTheme();
  const lunar = solarToLunar(date);
  if (!lunar) return <View style={styles.daySlot} />;

  const solarColor = selected ? '#FFFFFF' : today ? colors.accent : outside ? colors.faint : colors.text;
  const lunarColor = selected ? '#FFFFFF' : outside ? colors.faint : lunar.day === 1 ? colors.accent : colors.muted;
  return (
    <View style={styles.daySlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatDate(date)} dương lịch, ${formatDate(lunar)}${lunar.leap ? ' nhuận' : ''} âm lịch${today ? ', hôm nay' : ''}`}
        accessibilityState={{ selected }}
        onPress={onSelect}
        style={({ pressed }) => [
          styles.day,
          selected && { backgroundColor: colors.solid },
          today && !selected && { backgroundColor: colors.soft },
          pressed && styles.pressed,
        ]}
      >
        <Text maxFontSizeMultiplier={1.4} style={[styles.daySolar, { color: solarColor }]}>{date.day}</Text>
        <Text maxFontSizeMultiplier={1.4} style={[styles.dayLunar, { color: lunarColor }]}>
          {lunar.day === 1 ? `1/${lunar.month}${lunar.leap ? '*' : ''}` : lunar.day}
        </Text>
      </Pressable>
    </View>
  );
}

export default function CalendarScreen() {
  const { colors } = useAppTheme();
  const { selected, today, select } = useCalendarSelection();
  const { year, month } = selected;
  const first = { day: 1, month, year };
  const leading = (weekday(first) + 6) % 7;
  const hasPrevious = year !== MIN_YEAR || month !== 1;
  const hasNext = year !== MAX_YEAR || month !== 12;

  function moveMonth(delta: number) {
    const target = new Date(Date.UTC(year, month - 1 + delta, 1));
    const nextYear = target.getUTCFullYear();
    const nextMonth = target.getUTCMonth() + 1;
    select({ year: nextYear, month: nextMonth, day: Math.min(selected.day, daysInMonth(nextYear, nextMonth)) });
  }

  function goToToday() {
    const current = todayInVietnam();
    if (isSupportedSolar(current)) select(current);
  }

  const calendarDays = Array.from({ length: Math.ceil((leading + daysInMonth(year, month)) / 7) * 7 },
    (_, index) => addDays(first, index - leading));

  return (
    <Screen>
      <BrandHeader title="Lịch Âm" subtitle="Lịch Việt Nam" action={
        <ActionButton icon="locate-outline" label="Hôm nay" onPress={goToToday} disabled={!isSupportedSolar(today)} />
      } />
      <DateHero date={selected} isToday={sameDate(selected, today)} />
      <Surface style={styles.calendar}>
        <View style={styles.monthHeader}>
          <IconButton icon="chevron-back" label="Tháng trước" onPress={() => moveMonth(-1)} disabled={!hasPrevious} />
          <View style={styles.monthHeading}>
            <Text accessibilityRole="header" style={[styles.monthTitle, { color: colors.text }]}>Tháng {month}</Text>
            <Text style={[styles.monthYear, { color: colors.muted }]}>{year}</Text>
          </View>
          <IconButton icon="chevron-forward" label="Tháng sau" onPress={() => moveMonth(1)} disabled={!hasNext} />
        </View>
        <View style={[styles.weekdays, { borderBottomColor: colors.border }]}>
          {weekdayLabels.map((label, index) => (
            <Text key={label} style={[styles.weekday, { color: index === 6 ? colors.weekend : colors.muted }]}>{label}</Text>
          ))}
        </View>
        <View style={styles.grid}>
          {calendarDays.map((date) => (
            <CalendarDay
              key={formatDate(date)}
              date={date}
              outside={date.month !== month}
              selected={sameDate(date, selected)}
              today={sameDate(date, today)}
              onSelect={() => select(date)}
            />
          ))}
        </View>
        <View style={[styles.legend, { borderTopColor: colors.border }]}>
          <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.legendText, { color: colors.muted }]}>Số nhỏ là ngày âm · * Tháng nhuận</Text>
        </View>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 22, minHeight: 190, paddingVertical: 19, paddingHorizontal: 20, overflow: 'hidden', justifyContent: 'center' },
  heroContent: { alignItems: 'flex-start' },
  heroLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF24', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  heroLabelText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  heroDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#CFE4FF' },
  heroDate: { color: '#FFFFFF', fontSize: 42, fontWeight: '800', letterSpacing: -1.8, lineHeight: 51, marginTop: 4 },
  heroSubtitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '500' },
  heroLunar: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12, backgroundColor: '#14234F47', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  heroLunarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  heroArt: { position: 'absolute', right: -42, top: -28, width: 208, height: 208 },
  orbit: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: '#FFFFFF38' },
  orbitOuter: { width: 208, height: 208 },
  orbitInner: { top: 28, left: 28, width: 152, height: 152, backgroundColor: '#FFFFFF0D' },
  heroMoon: { position: 'absolute', top: 74, left: 62, transform: [{ rotate: '-16deg' }] },
  heroStars: { position: 'absolute', top: 68, left: 109 },
  calendar: { paddingTop: 13, paddingHorizontal: 9, paddingBottom: 10 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 5, paddingBottom: 12, gap: 4 },
  monthHeading: { alignItems: 'center', flex: 1 },
  monthTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5, textAlign: 'center' },
  monthYear: { fontSize: 13, fontWeight: '600' },
  weekdays: { flexDirection: 'row', paddingVertical: 7, borderBottomWidth: 1 },
  weekday: { width: '14.2857%', textAlign: 'center', fontSize: 11, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 5 },
  daySlot: { width: '14.2857%', minHeight: 46, padding: 1 },
  day: { flex: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingVertical: 2, minHeight: 44 },
  daySolar: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dayLunar: { fontSize: 10, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.65 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 7, borderTopWidth: 1, paddingTop: 9, paddingHorizontal: 5 },
  legendDot: { width: 6, height: 6, borderRadius: 3 },
  legendText: { fontSize: 11, fontWeight: '500', flexShrink: 1 },
});
