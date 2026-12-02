import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import type { CalendarEvent } from '../calendar/events';
import { DayRating } from './almanac';
import { EventChip } from './event-chip';

const maxEvents = 3;

export function DayOverview({ almanac, events, onDetails, onAddEvent }: {
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  onDetails: () => void;
  onAddEvent: () => void;
}) {
  const { guardian, mansion, rating } = almanac;
  const remaining = events.length - maxEvents;
  return (
    <View style={styles.overview}>
      <View style={styles.metadata}>
        <View style={styles.ratingContext}>
          <DayRating rating={rating} />
          <Text style={styles.text}>{guardian.auspicious ? 'Hoàng đạo' : 'Hắc đạo'} · Sao {mansion.name}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Chi tiết ngày" onPress={onDetails} style={styles.details}>
          <Text style={styles.detailsLabel}>Chi tiết ngày</Text>
          <Ionicons name="chevron-forward" size={15} color="#FFFFFF" />
        </Pressable>
      </View>
      <View style={styles.events}>
        <Text accessibilityRole="header" style={styles.heading}>Sự kiện</Text>
        {events.length > 0 ? (
          <View style={styles.chips}>
            {events.slice(0, maxEvents).map((event) => (
              <EventChip key={event.id} title={event.title} calendar={event.calendar} />
            ))}
            {remaining > 0 && <Text style={styles.text}>+{remaining} sự kiện</Text>}
          </View>
        ) : <Text style={styles.text}>Chưa có sự kiện.</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Thêm sự kiện" onPress={onAddEvent} style={styles.add}>
          <Ionicons name="add" size={17} color="#FFFFFF" />
          <Text style={styles.addLabel}>Thêm sự kiện</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overview: { alignSelf: 'stretch', gap: 9 },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  ratingContext: { gap: 4, flexShrink: 1 },
  events: { backgroundColor: '#14234F47', borderWidth: 1, borderColor: '#FFFFFF35', borderRadius: 13, paddingHorizontal: 10, paddingVertical: 8, gap: 5 },
  heading: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  text: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, paddingVertical: 4 },
  detailsLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  add: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginTop: 3, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#FFFFFF26' },
  addLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
});
