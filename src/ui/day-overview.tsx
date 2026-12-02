import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import type { CalendarEvent } from '../calendar/events';
import { DayRating } from './almanac';
import { EventChip } from './event-chip';

const maxEvents = 3;

export function DayDetailsButton({ onPress, compact = false }: { onPress: () => void; compact?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Chi tiết ngày" onPress={onPress}
      hitSlop={compact ? { top: 4, bottom: 4 } : undefined} style={[styles.details, compact && styles.compactDetails]}>
      <Text style={styles.detailsLabel}>Chi tiết ngày</Text>
      <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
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
  const remaining = events.length - maxEvents;
  const addButton = (
    <Pressable accessibilityRole="button" accessibilityLabel="Thêm sự kiện" onPress={onAddEvent}
      hitSlop={compact ? { top: 6, bottom: 6 } : undefined} style={[styles.add, compact && styles.compactAdd]}>
      <Ionicons name="add" size={compact ? 15 : 17} color="#FFFFFF" />
      <Text style={styles.addLabel}>{compact ? 'Thêm' : 'Thêm sự kiện'}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.events, compact && styles.compactEvents]}>
      <View style={styles.eventsHeader}>
        <Text accessibilityRole="header" style={styles.heading}>Sự kiện</Text>
        {compact && addButton}
      </View>
      {events.length > 0 ? (
        <View style={[styles.chips, compact && styles.compactChips]}>
          {events.slice(0, maxEvents).map((event) => (
            <EventChip key={event.id} title={event.title} calendar={event.calendar} singleLine={compact} />
          ))}
          {remaining > 0 && (
            <Text accessibilityLabel={`${remaining} sự kiện nữa`} style={styles.text}>
              +{remaining}{compact ? '' : ' sự kiện'}
            </Text>
          )}
        </View>
      ) : <Text style={styles.text}>Chưa có sự kiện.</Text>}
      {!compact && addButton}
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
  compactEvents: { paddingHorizontal: 8, paddingVertical: 4, gap: 3 },
  eventsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  heading: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  text: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  compactChips: { flexWrap: 'nowrap', gap: 4, minWidth: 0 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, paddingVertical: 4 },
  compactDetails: { minHeight: 30, paddingVertical: 2 },
  detailsLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  add: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 3, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#FFFFFF26' },
  compactAdd: { minHeight: 32, marginTop: 0, paddingVertical: 2, paddingHorizontal: 6 },
  addLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
});
