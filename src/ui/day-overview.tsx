import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import type { CalendarEvent } from '../calendar/events';
import { DayRating } from './almanac';
import { EventChip } from './event-chip';
import { useAppTheme } from './theme';
import { radius } from './shape';

const maxEvents = 3;

export function DayDetailsButton({ onPress, shortLabel = false, clearBackground = false }: { onPress: () => void; shortLabel?: boolean; clearBackground?: boolean }) {
  const { colors, t } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('Chi tiết ngày', 'Day details')} onPress={onPress}
      style={[styles.details, shortLabel && styles.shortDetails, { backgroundColor: clearBackground ? 'transparent' : colors.heroButton }]}>
      {shortLabel && <Ionicons name="chevron-forward" size={16} color={colors.onCalendarHero} />}
      <Text style={[styles.detailsLabel, shortLabel && styles.shortDetailsLabel, { color: colors.onCalendarHero }]}>{shortLabel ? t('Chi tiết', 'Details') : t('Chi tiết ngày', 'Day details')}</Text>
      {!shortLabel && <Ionicons name="chevron-forward" size={15} color={colors.onCalendarHero} />}
    </Pressable>
  );
}

export function DayQuality({ almanac, centered = false }: { almanac: DayAlmanac; centered?: boolean }) {
  const { colors, t } = useAppTheme();
  const { guardian, mansion, rating } = almanac;
  return (
    <View style={styles.ratingContext}>
      <DayRating rating={rating} centered={centered} />
      <Text style={[styles.text, centered && styles.centeredText, { color: colors.onCalendarHero }]}>{guardian.auspicious ? t('Hoàng đạo', 'Auspicious day') : t('Hắc đạo', 'Inauspicious day')} · {t('Sao', 'Mansion')} {mansion.name}</Text>
    </View>
  );
}

export function DayOverviewEvents({ events, onAddEvent, clearBackground = false }: {
  events: readonly CalendarEvent[];
  onAddEvent: () => void;
  clearBackground?: boolean;
}) {
  const { colors, t } = useAppTheme();
  const { width } = useWindowDimensions();
  const limit = width < 490 ? 2 : maxEvents;
  const remaining = events.length - limit;
  const addButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t('Thêm sự kiện', 'Add event')} onPress={onAddEvent}
      hitSlop={{ top: 6, bottom: 6 }} style={[styles.add, { backgroundColor: clearBackground ? 'transparent' : colors.heroButton }]}>
      <Ionicons name="add" size={15} color={colors.onCalendarHero} />
      <Text style={[styles.addLabel, { color: colors.onCalendarHero }]}>{t('Thêm', 'Add')}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.events, { backgroundColor: clearBackground ? 'transparent' : colors.heroPanel, borderColor: colors.heroBorder }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.onCalendarHero }]}>{t('Sự kiện:', 'Events:')}</Text>
      {events.length > 0 ? (
        <View style={styles.chips}>
          {events.slice(0, limit).map((event) => (
            <EventChip key={event.id} title={event.title} calendar={event.calendar} personal={event.personal === true} singleLine />
          ))}
          {remaining > 0 && (
            <Text accessibilityLabel={t(`${remaining} sự kiện nữa`, `${remaining} more events`)} style={[styles.text, { color: colors.onCalendarHero }]}>
              +{remaining}
            </Text>
          )}
        </View>
      ) : <Text numberOfLines={1} style={[styles.text, styles.empty, { color: colors.onCalendarHero }]}>{t('Chưa có sự kiện.', 'No events.')}</Text>}
      {addButton}
    </View>
  );
}

const styles = StyleSheet.create({
  ratingContext: { gap: 4, flexShrink: 1 },
  centeredText: { textAlign: 'center' },
  events: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 6, paddingVertical: 3, gap: 5 },
  heading: { fontSize: 12, fontWeight: '800' },
  empty: { flex: 1, minWidth: 0 },
  text: { fontSize: 12, fontWeight: '600' },
  chips: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 0 },
  details: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 44, minWidth: 36, paddingVertical: 4, paddingHorizontal: 5, borderRadius: radius.control },
  shortDetails: { flexDirection: 'column', gap: 0, minWidth: 43, paddingHorizontal: 3 },
  shortDetailsLabel: { fontSize: 10 },
  detailsLabel: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  add: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingVertical: 2, paddingHorizontal: 6, borderRadius: radius.small },
  addLabel: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
});
