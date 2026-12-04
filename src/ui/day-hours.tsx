import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { traditionalHours, vietnamClock, type DayAlmanac } from '../calendar/day-almanac';
import { sameDate, todayInVietnam, type SolarDate } from '../calendar/lunar';
import { Surface } from './primitives';
import { radius } from './shape';
import { useAppTheme } from './theme';

function currentVietnamTime() {
  const now = new Date();
  return { ...vietnamClock(now), date: todayInVietnam(now) };
}

export function DayHours({ date, hours }: { date: SolarDate; hours: DayAlmanac['auspiciousHours'] }) {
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

const styles = StyleSheet.create({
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
