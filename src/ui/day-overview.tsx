import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import type { CalendarEvent } from '../calendar/events';
import { DayRating } from './almanac';
import { EventChip } from './event-chip';
import { useAppTheme } from './theme';
import { radius } from './shape';

const maxEvents = 3;

export function DayDetailsButton({ onPress, compact = false, shortLabel = false }: { onPress: () => void; compact?: boolean; shortLabel?: boolean }) {
  const { colors, t } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('Chi tiết ngày', 'Day details')} onPress={onPress}
      style={[styles.details, compact && [styles.compactDetails, { backgroundColor: colors.heroButton }], shortLabel && styles.shortDetails]}>
      {shortLabel && <Ionicons name="chevron-forward" size={16} color={colors.onCalendarHero} />}
      <Text style={[styles.detailsLabel, shortLabel && styles.shortDetailsLabel, { color: colors.onCalendarHero }]}>{shortLabel ? t('Chi tiết', 'Details') : t('Chi tiết ngày', 'Day details')}</Text>
      {!shortLabel && <Ionicons name="chevron-forward" size={15} color={colors.onCalendarHero} />}
    </Pressable>
  );
}

export function DayQuality({ almanac }: { almanac: DayAlmanac }) {
  const { colors, t } = useAppTheme();
  const { guardian, mansion, rating } = almanac;
  return (
    <View style={styles.ratingContext}>
      <DayRating rating={rating} />
      <Text style={[styles.text, { color: colors.onCalendarHero }]}>{guardian.auspicious ? t('Hoàng đạo', 'Auspicious day') : t('Hắc đạo', 'Inauspicious day')} · {t('Sao', 'Mansion')} {mansion.name}</Text>
    </View>
  );
}

export function DayOverviewEvents({ events, onAddEvent, compact = false }: {
  events: readonly CalendarEvent[];
  onAddEvent: () => void;
  compact?: boolean;
}) {
  const { colors, t } = useAppTheme();
  const { width } = useWindowDimensions();
  const limit = compact && width < 490 ? 2 : maxEvents;
  const remaining = events.length - limit;
  const addButton = (
    <Pressable accessibilityRole="button" accessibilityLabel={t('Thêm sự kiện', 'Add event')} onPress={onAddEvent}
      hitSlop={compact ? { top: 6, bottom: 6 } : undefined} style={[styles.add, compact && styles.compactAdd, { backgroundColor: colors.heroButton }]}>
      <Ionicons name="add" size={compact ? 15 : 17} color={colors.onCalendarHero} />
      <Text style={[styles.addLabel, { color: colors.onCalendarHero }]}>{compact ? t('Thêm', 'Add') : t('Thêm sự kiện', 'Add event')}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.events, compact && styles.compactEvents, { backgroundColor: colors.heroPanel, borderColor: colors.heroBorder }]}>
      <Text accessibilityRole="header" style={[styles.heading, compact && styles.compactHeading, { color: colors.onCalendarHero }]}>{compact ? t('Sự kiện:', 'Events:') : t('Sự kiện', 'Events')}</Text>
      {events.length > 0 ? (
        <View style={[styles.chips, compact && styles.compactChips]}>
          {events.slice(0, limit).map((event) => (
            <EventChip key={event.id} title={event.title} calendar={event.calendar} singleLine={compact} />
          ))}
          {remaining > 0 && (
            <Text accessibilityLabel={t(`${remaining} sự kiện nữa`, `${remaining} more events`)} style={[styles.text, { color: colors.onCalendarHero }]}>
              +{remaining}{compact ? '' : t(' sự kiện', ' events')}
            </Text>
          )}
        </View>
      ) : <Text numberOfLines={compact ? 1 : undefined} style={[styles.text, compact && styles.emptyCompact, { color: colors.onCalendarHero }]}>{t('Chưa có sự kiện.', 'No events.')}</Text>}
      {addButton}
    </View>
  );
}

export function DayOverview({ almanac, events, onDetails, onAddEvent }: {
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  onDetails: () => void;
  onAddEvent: () => void;
}) {
  return (
    <View style={styles.overview}>
      <View style={styles.metadata}>
        <DayQuality almanac={almanac} />
        <DayDetailsButton onPress={onDetails} />
      </View>
      <DayOverviewEvents events={events} onAddEvent={onAddEvent} />
    </View>
  );
}

const styles = StyleSheet.create({
  overview: { alignSelf: 'stretch', gap: 9 },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  ratingContext: { gap: 4, flexShrink: 1 },
  events: { borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 10, paddingVertical: 8, gap: 5 },
  compactEvents: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 3, gap: 5 },
  heading: { fontSize: 13, fontWeight: '800' },
  compactHeading: { fontSize: 12 },
  emptyCompact: { flex: 1, minWidth: 0 },
  text: { fontSize: 12, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  compactChips: { flex: 1, flexWrap: 'nowrap', gap: 4, minWidth: 0 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, paddingVertical: 4 },
  compactDetails: { minHeight: 44, minWidth: 36, justifyContent: 'center', paddingHorizontal: 5, borderRadius: radius.control },
  shortDetails: { flexDirection: 'column', gap: 0, minWidth: 43, paddingHorizontal: 3 },
  shortDetailsLabel: { fontSize: 10 },
  detailsLabel: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  add: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 3, paddingVertical: 4, paddingHorizontal: 8, borderRadius: radius.small },
  compactAdd: { minHeight: 32, marginTop: 0, paddingVertical: 2, paddingHorizontal: 6 },
  addLabel: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
});
