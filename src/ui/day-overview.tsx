import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import type { CalendarEvent } from '../calendar/events';
import { DayRating } from './almanac';
import { EventChip } from './event-chip';

const maxEvents = 3;

export function DayDetailsButton({ onPress, compact = false, shortLabel = false }: { onPress: () => void; compact?: boolean; shortLabel?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Chi tiết ngày" onPress={onPress}
      style={[styles.details, compact && styles.compactDetails, shortLabel && styles.shortDetails]}>
      {shortLabel && <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />}
      <Text style={[styles.detailsLabel, shortLabel && styles.shortDetailsLabel]}>{shortLabel ? 'Chi tiết' : 'Chi tiết ngày'}</Text>
      {!shortLabel && <Ionicons name="chevron-forward" size={15} color="#FFFFFF" />}
    </Pressable>
  );
}

export function DayQuality({ almanac }: { almanac: DayAlmanac }) {
  const { guardian, mansion, rating } = almanac;
  return (
    <View style={styles.ratingContext}>
      <DayRating rating={rating} />
      <Text style={styles.text}>{guardian.auspicious ? 'Hoàng đạo' : 'Hắc đạo'} · Sao {mansion.name}</Text>
    </View>
  );
}

export function DayOverviewEvents({ events, onAddEvent, compact = false }: {
  events: readonly CalendarEvent[];
  onAddEvent: () => void;
  compact?: boolean;
}) {
  const { width } = useWindowDimensions();
  const limit = compact && width < 490 ? 2 : maxEvents;
  const remaining = events.length - limit;
  const addButton = (
    <Pressable accessibilityRole="button" accessibilityLabel="Thêm sự kiện" onPress={onAddEvent}
      hitSlop={compact ? { top: 6, bottom: 6 } : undefined} style={[styles.add, compact && styles.compactAdd]}>
      <Ionicons name="add" size={compact ? 15 : 17} color="#FFFFFF" />
      <Text style={styles.addLabel}>{compact ? 'Thêm' : 'Thêm sự kiện'}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.events, compact && styles.compactEvents]}>
      <Text accessibilityRole="header" style={[styles.heading, compact && styles.compactHeading]}>{compact ? 'Sự kiện:' : 'Sự kiện'}</Text>
      {events.length > 0 ? (
        <View style={[styles.chips, compact && styles.compactChips]}>
          {events.slice(0, limit).map((event) => (
            <EventChip key={event.id} title={event.title} calendar={event.calendar} singleLine={compact} />
          ))}
          {remaining > 0 && (
            <Text accessibilityLabel={`${remaining} sự kiện nữa`} style={styles.text}>
              +{remaining}{compact ? '' : ' sự kiện'}
            </Text>
          )}
        </View>
      ) : <Text numberOfLines={compact ? 1 : undefined} style={[styles.text, compact && styles.emptyCompact]}>Chưa có sự kiện.</Text>}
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
  events: { backgroundColor: '#14234F47', borderWidth: 1, borderColor: '#FFFFFF35', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 8, gap: 5 },
  compactEvents: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 3, gap: 5 },
  heading: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  compactHeading: { fontSize: 12 },
  emptyCompact: { flex: 1, minWidth: 0 },
  text: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  compactChips: { flex: 1, flexWrap: 'nowrap', gap: 4, minWidth: 0 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, paddingVertical: 4 },
  compactDetails: { minHeight: 44, minWidth: 36, justifyContent: 'center', paddingHorizontal: 5, borderRadius: 9, backgroundColor: '#FFFFFF26' },
  shortDetails: { flexDirection: 'column', gap: 0, minWidth: 43, paddingHorizontal: 3 },
  shortDetailsLabel: { fontSize: 10 },
  detailsLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  add: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 3, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#FFFFFF26' },
  compactAdd: { minHeight: 32, marginTop: 0, paddingVertical: 2, paddingHorizontal: 6 },
  addLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
});
