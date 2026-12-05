import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DayNote } from '../calendar/events';
import { formatDate, sameDate, weekday, type LunarDate, type SolarDate } from '../calendar/lunar';
import {
  eventSearchBounds, eventSearchDays, eventSearchMonths,
  type EventSearchDirection, type EventSearchMonths, type UpcomingSource,
} from '../calendar/upcoming-events';
import { CalendarDialog } from './calendar-dialog';
import { EventChip, EventSourceLabel } from './event-chip';
import { calendarLabel, weekdayLabel } from './language';
import { ActionButton } from './primitives';
import { radius } from './shape';
import { useAppTheme } from './theme';

function Filters<T extends string | number>({ label, options, value, select, compact }: {
  label: string;
  options: readonly { key: T; label: string }[];
  value: T;
  select: (key: T) => void;
  compact?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <View role="radiogroup" accessibilityLabel={label} style={styles.filters}>
      {options.map((option) => {
        const active = value === option.key;
        return (
          <Pressable key={option.key} role="radio" aria-checked={active} accessibilityLabel={option.label}
            onPress={() => select(option.key)} style={[styles.filter, compact && styles.monthFilter, {
              backgroundColor: active ? colors.soft : colors.field,
              borderColor: active ? colors.accent : colors.border,
            }]}>
            <Text style={[styles.filterLabel, { color: active ? colors.accent : colors.text }]}>
              {active && !compact && <><Ionicons aria-hidden name="checkmark" size={13} color={colors.accent} />{' '}</>}
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function UpcomingEvents({ visible, today, status, notesFor, onOpenDate, onClose }: {
  visible: boolean;
  today: SolarDate;
  status: 'loading' | 'ready' | 'unavailable';
  notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[];
  onOpenDate: (date: SolarDate) => void;
  onClose: () => void;
}) {
  const { colors, t, language } = useAppTheme();
  const [direction, setDirection] = useState<EventSearchDirection>('upcoming');
  const [range, setRange] = useState<7 | 30 | 'months'>(7);
  const [months, setMonths] = useState<EventSearchMonths>(1);
  const [source, setSource] = useState<UpcomingSource>('all');
  const [query, setQuery] = useState('');
  if (!visible) return null;

  const period = range === 'months' ? { months } : range;
  const bounds = eventSearchBounds(today, period, direction);
  const days = eventSearchDays({ today, range: period, direction, source, query, language, notesFor });
  const count = days.reduce((total, day) => total + day.events.length, 0);
  const past = direction === 'past';
  const title = past ? t('Sự kiện đã qua', 'Past events') : t('Sự kiện sắp tới', 'Upcoming events');
  const search = t('Tìm theo tên sự kiện', 'Search event names');

  function openDate(date: SolarDate) {
    Keyboard.dismiss();
    onOpenDate(date);
  }

  return (
    <CalendarDialog expanded title={title} subtitle={bounds ? `${formatDate(bounds.first)} – ${formatDate(bounds.last)}` : undefined}
      closeLabel={past ? t('Đóng sự kiện đã qua', 'Close past events') : t('Đóng sự kiện sắp tới', 'Close upcoming events')} onClose={onClose}>
      <View style={[styles.searchBox, { backgroundColor: colors.field, borderColor: colors.border }]}>
        <Ionicons aria-hidden name="search-outline" size={18} color={colors.muted} />
        <TextInput inputMode="search" accessibilityLabel={search} placeholder={search}
          placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} returnKeyType="search"
          autoCorrect={false} maxLength={100} style={[styles.searchInput, { color: colors.text }]} />
        {query.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('Xóa từ khóa', 'Clear search')}
            onPress={() => setQuery('')} style={styles.clear}>
            <Ionicons aria-hidden name="close-circle" size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <Filters<EventSearchDirection> label={t('Thời điểm sự kiện', 'Event time')} value={direction} select={setDirection}
        options={[{ key: 'upcoming', label: t('Sắp tới', 'Upcoming') }, { key: 'past', label: t('Đã qua', 'Past') }]} />
      <Filters<7 | 30 | 'months'> label={t('Khoảng thời gian', 'Date range')} value={range} select={setRange}
        options={[
          { key: 7, label: t('7 ngày', '7 days') },
          { key: 30, label: t('30 ngày', '30 days') },
          { key: 'months', label: t('Theo tháng', 'By month') },
        ]} />
      {range === 'months' && (
        <View style={styles.months}>
          <Text style={[styles.caption, { color: colors.muted }]}>{t('Số tháng', 'Number of months')}</Text>
          <Filters<EventSearchMonths> compact label={t('Số tháng', 'Number of months')} value={months} select={setMonths}
            options={eventSearchMonths.map((key) => ({ key, label: String(key) }))} />
        </View>
      )}
      <Filters<UpcomingSource> label={t('Nguồn sự kiện', 'Event source')} value={source} select={setSource} options={[
        { key: 'all', label: t('Tất cả', 'All') },
        { key: 'personal', label: t('Cá nhân', 'Personal') },
        { key: 'observance', label: t('Ngày lễ', 'Holidays') },
      ]} />

      {source !== 'observance' && status !== 'ready' && (
        <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: colors.muted }]}>
          {status === 'loading' ? t('Đang tải sự kiện cá nhân…', 'Loading personal events…')
            : t('Không thể đọc sự kiện cá nhân trên thiết bị này.', 'Could not read personal events on this device.')}
        </Text>
      )}
      {count > 0 && (
        <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: colors.muted }]}>
          {t(`${count} sự kiện`, count === 1 ? '1 event' : `${count} events`)}
        </Text>
      )}
      {count === 0 && (source === 'observance' || status === 'ready') && (
        <View style={[styles.empty, { backgroundColor: colors.field, borderColor: colors.border }]}>
          <Ionicons aria-hidden name={query.trim() ? 'search-outline' : 'calendar-outline'} size={26} color={colors.muted} />
          <Text accessibilityLiveRegion="polite" style={[styles.emptyTitle, { color: colors.text }]}>
            {query.trim() ? t('Không tìm thấy sự kiện phù hợp.', 'No matching events.') :
              t('Chưa có sự kiện trong khoảng này.', 'No events in this range.')}
          </Text>
          {range === 7 && <ActionButton label={t('Xem trong 30 ngày', 'See 30 days')} onPress={() => setRange(30)} />}
        </View>
      )}
      {days.map(({ date, lunar, events }) => {
        const dateText = formatDate(date);
        const weekdayText = sameDate(date, today) ? t('Hôm nay', 'Today') : weekdayLabel(weekday(date), language);
        return (
          <View key={dateText} style={styles.day}>
            <View style={[styles.dayHeading, { borderBottomColor: colors.border }]}>
              <Text accessibilityRole="header" style={[styles.dayTitle, { color: colors.text }]}>{weekdayText} · {dateText}</Text>
              <Text style={[styles.caption, { color: colors.muted }]}>
                {t('Âm', 'Lunar')} {formatDate(lunar)}{lunar.leap ? t(' nhuận', ' leap') : ''}
              </Text>
            </View>
            {events.map((event) => (
              <Pressable key={event.id} accessibilityRole="button"
                accessibilityLabel={t(`Mở ${event.title}, ngày ${dateText}`, `Open ${event.title}, ${dateText}`)}
                onPress={() => openDate(date)} style={({ pressed }) => [styles.event, {
                  borderColor: colors.border, backgroundColor: pressed ? colors.soft : colors.field,
                }]}>
                <View style={styles.eventDetails}>
                  <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}</Text>
                  <View style={styles.eventMeta}>
                    <EventChip title={calendarLabel(event.calendar, t)} calendar={event.calendar} />
                    <EventSourceLabel personal={event.personal === true} />
                  </View>
                </View>
                <Ionicons aria-hidden name="chevron-forward" size={18} color={colors.accent} />
              </Pressable>
            ))}
          </View>
        );
      })}
    </CalendarDialog>
  );
}

const styles = StyleSheet.create({
  searchBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.control, paddingLeft: 10, gap: 8 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 46, paddingRight: 8, fontSize: 16 },
  clear: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { minHeight: 42, flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderWidth: 1, borderRadius: radius.control },
  months: { gap: 6 },
  monthFilter: { flexBasis: '14%', minHeight: 40 },
  filterLabel: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  caption: { fontSize: 12 },
  day: { gap: 6 },
  dayHeading: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4, paddingTop: 4, paddingBottom: 5, borderBottomWidth: 1 },
  dayTitle: { fontSize: 14, fontWeight: '800' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderWidth: 1, borderRadius: radius.control },
  eventDetails: { flex: 1, minWidth: 0, gap: 5 },
  eventTitle: { fontSize: 15, fontWeight: '700' },
  eventMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  empty: { alignItems: 'center', padding: 16, gap: 9, borderWidth: 1, borderRadius: radius.control },
  emptyTitle: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
});
