import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { vietnamClock } from '../calendar/day-almanac';
import type { WidgetDate } from './date';

type PreviewContent = { date: WidgetDate; ink: string; scale: number };

export function WidgetClock({ date, ink, scale }: PreviewContent) {
  const [time, setTime] = useState(() => vietnamClock(new Date()).time);
  useEffect(() => {
    const id = setInterval(() => setTime(vietnamClock(new Date()).time), 1000);
    return () => clearInterval(id);
  }, []);
  const text = { color: ink, fontSize: 12 * scale };
  return (
    <View style={styles.clock}>
      <Text numberOfLines={1} style={[styles.clockDigits, { color: ink, fontSize: 48 * scale }]}>{time}</Text>
      <Text numberOfLines={1} style={[styles.center, styles.semi, text]}>{date.solarDateLine}</Text>
      <Text numberOfLines={1} style={[styles.center, text]}>{date.lunarDateLine}</Text>
      <Text numberOfLines={1} style={[styles.center, styles.bold, text]}>{date.rating}</Text>
    </View>
  );
}

export function SmallWidgetContent({ date, ink, scale, vertical, lunarLabel }: PreviewContent & { vertical: boolean; lunarLabel: string }) {
  const text = { color: ink, fontSize: 11 * scale };
  const day = <Text numberOfLines={1} style={[styles.digits, { color: ink, fontSize: 34 * scale }]}>{date.solarDay}</Text>;
  return vertical ? (
    <View style={styles.vertical}>
      <Text numberOfLines={1} style={[styles.bold, text]}>{date.shortWeekday}</Text>
      {day}
      <Text numberOfLines={1} style={[text, styles.dim]}>{date.shortSolarMonth}</Text>
      <Text numberOfLines={1} style={[styles.bold, { color: ink, fontSize: 15 * scale }]}>{date.shortLunarDate}</Text>
      <Text numberOfLines={1} style={[text, styles.dim]}>{lunarLabel}</Text>
    </View>
  ) : (
    <View style={styles.horizontal}>
      {day}
      <View style={styles.right}>
        <Text numberOfLines={1} style={[styles.bold, text]}>{date.weekday}</Text>
        <Text numberOfLines={1} style={[text, styles.dim]}>{date.shortLunarDate} {lunarLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { alignItems: 'stretch', gap: 2 },
  vertical: { alignItems: 'center', gap: 1 },
  horizontal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  right: { flexShrink: 1, gap: 1 },
  center: { textAlign: 'center' },
  clockDigits: { textAlign: 'center', fontWeight: '500', fontVariant: ['tabular-nums'] },
  digits: { fontWeight: '900', fontVariant: ['tabular-nums'] },
  semi: { fontWeight: '600' },
  bold: { fontWeight: '800' },
  dim: { opacity: 0.82 },
});
