import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DayNote } from '../calendar/events';
import { formatDate, isSupportedSolar, julianDay, sameDate, weekday, type LunarDate, type SolarDate } from '../calendar/lunar';
import {
  eventSearchBounds, eventSearchDays, eventSearchMonths, eventSearchYears, maxEventSearchYears,
  type EventDateRange, type EventSearchDirection, type EventSearchMonths, type EventSearchYears, type UpcomingSource,
} from '../calendar/upcoming-events';
import { agendaLimit, agendaOccurrence, parseWidgetEventDay, resolveAgendaOccurrence, sameAgendaOccurrence, type AgendaOccurrence } from '../widget/agenda';
import { CalendarDialog } from './calendar-dialog';
import { DateFields, dateValues, type DateValues } from './date-picker';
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

const resultPageSize = 24;
type RangeOption = 7 | 30 | 'months' | 'years' | 'dates';

export function UpcomingEvents({ visible, today, status, notesFor, onOpenDate, onClose, picker }: {
  visible: boolean;
  today: SolarDate;
  status: 'loading' | 'ready' | 'unavailable';
  notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[];
  onOpenDate?: (date: SolarDate) => void;
  onClose: () => void;
  picker?: {
    title?: string;
    single?: boolean;
    selected: AgendaOccurrence[];
    onChange: (events: AgendaOccurrence[]) => void;
    onSave: () => void;
  };
}) {
  const { colors, t, language } = useAppTheme();
  const selectionLimit = picker?.single ? 1 : agendaLimit;
  const [direction, setDirection] = useState<EventSearchDirection>('upcoming');
  const [range, setRange] = useState<RangeOption>(picker ? 30 : 7);
  const [months, setMonths] = useState<EventSearchMonths>(1);
  const [years, setYears] = useState<EventSearchYears>(maxEventSearchYears);
  const [source, setSource] = useState<UpcomingSource>('all');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(resultPageSize);
  const [dateRanges, setDateRanges] = useState<Partial<Record<EventSearchDirection, EventDateRange>>>({});
  const dates = useMemo(() => {
    const defaults = eventSearchBounds(today, 30, direction);
    return dateRanges[direction] ?? { from: defaults?.first ?? today, to: defaults?.last ?? today };
  }, [today, direction, dateRanges]);
  const period = useMemo(() => range === 'months' ? { months } : range === 'years' ? { years } : range === 'dates' ? dates : range,
    [range, months, years, dates]);
  const days = useMemo(() => visible
    ? eventSearchDays({ today, range: period, direction, source, query, language, notesFor })
    : [], [visible, today, period, direction, source, query, language, notesFor]);
  if (!visible) return null;

  const bounds = eventSearchBounds(today, period, direction);
  const count = days.reduce((total, day) => total + day.events.length, 0);
  const shownDays = days.slice(0, shown);
  const past = direction === 'past';
  const title = picker ? picker.title ?? t('Chọn sự kiện cho widget', 'Choose widget events')
    : past ? t('Sự kiện đã qua', 'Past events') : t('Sự kiện sắp tới', 'Upcoming events');
  const search = t('Tìm theo tên sự kiện', 'Search event names');

  function changeFilter<T>(set: (value: T) => void) {
    return (value: T) => {
      setShown(resultPageSize);
      set(value);
    };
  }

  function toggleOccurrence(occurrence: AgendaOccurrence) {
    if (!picker) return;
    const remaining = picker.selected.filter((entry) => !sameAgendaOccurrence(entry, occurrence));
    if (remaining.length < picker.selected.length) picker.onChange(remaining);
    else if (picker.single) picker.onChange([occurrence]);
    else if (remaining.length < selectionLimit) picker.onChange([...remaining, occurrence]);
  }

  return (
    <CalendarDialog expanded title={title} subtitle={bounds ? `${formatDate(bounds.first)} – ${formatDate(bounds.last)}` : undefined}
      closeLabel={picker ? t('Hủy chọn sự kiện', 'Cancel event selection')
        : past ? t('Đóng sự kiện đã qua', 'Close past events') : t('Đóng sự kiện sắp tới', 'Close upcoming events')} onClose={onClose}
      footer={picker && <View style={styles.pickerFooter}>
        <Text accessibilityLiveRegion="polite" style={[styles.caption, { color: colors.text }]}>
          {t(`Đã chọn ${picker.selected.length}/${selectionLimit}`, `${picker.selected.length}/${selectionLimit} selected`)}
        </Text>
        <ActionButton primary label={t('Lưu lựa chọn', 'Save selection')} disabled={picker.single && picker.selected.length === 0}
          onPress={() => { Keyboard.dismiss(); picker.onSave(); }} />
      </View>}>
      <View style={[styles.searchBox, { backgroundColor: colors.field, borderColor: colors.border }]}>
        <Ionicons aria-hidden name="search-outline" size={18} color={colors.muted} />
        <TextInput inputMode="search" accessibilityLabel={search} placeholder={search}
          placeholderTextColor={colors.muted} value={query} onChangeText={changeFilter(setQuery)} returnKeyType="search"
          autoCorrect={false} maxLength={100} style={[styles.searchInput, { color: colors.text }]} />
        {query.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('Xóa từ khóa', 'Clear search')}
            onPress={() => changeFilter(setQuery)('')} style={styles.clear}>
            <Ionicons aria-hidden name="close-circle" size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {!picker && <Filters<EventSearchDirection> label={t('Thời điểm sự kiện', 'Event time')} value={direction} select={changeFilter(setDirection)}
        options={[{ key: 'upcoming', label: t('Sắp tới', 'Upcoming') }, { key: 'past', label: t('Đã qua', 'Past') }]} />}
      <Filters<RangeOption> label={t('Khoảng thời gian', 'Date range')} value={range} select={changeFilter(setRange)}
        options={[
          { key: 7, label: t('7 ngày', '7 days') },
          { key: 30, label: t('30 ngày', '30 days') },
          { key: 'months', label: t('Theo tháng', 'By month') },
          { key: 'years', label: t('Theo năm', 'By year') },
          { key: 'dates', label: t('Từ ngày – Đến ngày', 'Custom dates') },
        ]} />
      {range === 'months' && (
        <View style={styles.months}>
          <Text style={[styles.caption, { color: colors.muted }]}>{t('Số tháng', 'Number of months')}</Text>
          <Filters<EventSearchMonths> compact label={t('Số tháng', 'Number of months')} value={months} select={changeFilter(setMonths)}
            options={eventSearchMonths.map((key) => ({ key, label: String(key) }))} />
        </View>
      )}
      {range === 'years' && (
        <View style={styles.months}>
          <Text style={[styles.caption, { color: colors.muted }]}>{t('Số năm', 'Number of years')}</Text>
          <Filters<EventSearchYears> compact label={t('Số năm', 'Number of years')} value={years} select={changeFilter(setYears)}
            options={eventSearchYears.map((key) => ({ key, label: String(key) }))} />
        </View>
      )}
      {range === 'dates' && <SearchDateRange key={direction} today={today} direction={direction} dates={dates}
        onChange={(next) => {
          setShown(resultPageSize);
          setDateRanges((previous) => ({ ...previous, [direction]: next }));
        }} />}
      <Filters<UpcomingSource> label={t('Nguồn sự kiện', 'Event source')} value={source} select={changeFilter(setSource)} options={[
        { key: 'all', label: t('Tất cả', 'All') },
        { key: 'personal', label: t('Cá nhân', 'Personal') },
        { key: 'observance', label: t('Ngày lễ', 'Holidays') },
      ]} />
      {picker && picker.selected.length > 0 && (
        <View style={styles.filters}>
          {picker.selected.map((entry) => {
            const date = parseWidgetEventDay(entry.date);
            const name = resolveAgendaOccurrence(entry, language, notesFor)?.title ?? t('Sự kiện không còn', 'Unavailable event');
            const label = date ? `${name} · ${formatDate(date)}` : name;
            return (
              <Pressable key={JSON.stringify(entry)} accessibilityRole="button" accessibilityLabel={t(`Bỏ chọn ${label}`, `Remove ${label}`)}
                onPress={() => toggleOccurrence(entry)} style={[styles.picked, { backgroundColor: colors.soft }]}>
                <Text numberOfLines={2} style={[styles.filterLabel, styles.pickedLabel, { color: colors.text }]}>{label}</Text>
                <Ionicons aria-hidden name="close" size={16} color={colors.accent} />
              </Pressable>
            );
          })}
        </View>
      )}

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
      {shownDays.map(({ date, lunar, events }) => {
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
            {events.map((event) => {
              const occurrence = picker ? agendaOccurrence(event, date) : null;
              const checked = !!occurrence && !!picker?.selected.some((entry) => sameAgendaOccurrence(entry, occurrence));
              const disabled = !!picker && !picker.single && picker.selected.length >= selectionLimit && !checked;
              return (
                <Pressable key={`${event.personal === true}:${event.id}`} accessibilityRole={picker ? 'checkbox' : 'button'}
                  accessibilityState={picker ? { checked, disabled } : undefined} disabled={disabled}
                  accessibilityLabel={picker ? `${event.title} · ${dateText}`
                    : t(`Mở ${event.title}, ngày ${dateText}`, `Open ${event.title}, ${dateText}`)}
                  onPress={() => {
                    if (occurrence) toggleOccurrence(occurrence);
                    else { Keyboard.dismiss(); onOpenDate?.(date); }
                  }} style={({ pressed }) => [styles.event, {
                    borderColor: checked ? colors.accent : colors.border,
                    backgroundColor: checked || pressed ? colors.soft : colors.field,
                  }]}>
                  <View style={styles.eventDetails}>
                    <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}{picker && (
                      <Text style={[styles.eventDate, { color: colors.muted }]}> · {dateText}</Text>
                    )}</Text>
                    <View style={styles.eventMeta}>
                      <EventChip title={calendarLabel(event.calendar, t)} calendar={event.calendar} />
                      <EventSourceLabel personal={event.personal === true} />
                    </View>
                  </View>
                  <Ionicons aria-hidden name={picker ? checked ? 'checkbox-outline' : 'square-outline' : 'chevron-forward'}
                    size={18} color={disabled ? colors.muted : colors.accent} />
                </Pressable>
              );
            })}
          </View>
        );
      })}
      {shown < days.length && (
        <ActionButton label={t('Xem thêm sự kiện', 'Show more events')} onPress={() => setShown(shown + resultPageSize)} />
      )}
    </CalendarDialog>
  );
}

function SearchDateRange({ today, direction, dates, onChange }: {
  today: SolarDate;
  direction: EventSearchDirection;
  dates: EventDateRange;
  onChange: (dates: EventDateRange) => void;
}) {
  const { colors, t } = useAppTheme();
  const [editing, setEditing] = useState<keyof EventDateRange | null>(null);
  const [values, setValues] = useState<DateValues>(() => dateValues(dates.from));
  const [invalid, setInvalid] = useState(false);
  const limits = eventSearchBounds(today, { years: maxEventSearchYears }, direction);
  const label = (edge: keyof EventDateRange) => edge === 'from' ? t('Từ ngày', 'From date') : t('Đến ngày', 'To date');

  function submit() {
    if (!editing) return;
    const date = { day: Number(values.day), month: Number(values.month), year: Number(values.year) };
    if (!limits || !isSupportedSolar(date) || julianDay(date) < julianDay(limits.first) || julianDay(date) > julianDay(limits.last)) {
      setInvalid(true);
      return;
    }
    const next = { ...dates, [editing]: date };
    if (julianDay(next.from) > julianDay(next.to)) next[editing === 'from' ? 'to' : 'from'] = date;
    Keyboard.dismiss();
    onChange(next);
    setEditing(null);
  }

  return (
    <View style={styles.months}>
      <View style={styles.filters}>
        {(['from', 'to'] as const).map((edge) => (
          <Pressable key={edge} accessibilityRole="button" aria-expanded={editing === edge}
            accessibilityLabel={`${label(edge)} ${formatDate(dates[edge])}`}
            onPress={() => {
              Keyboard.dismiss();
              setValues(dateValues(dates[edge]));
              setInvalid(false);
              setEditing(editing === edge ? null : edge);
            }}
            style={[styles.filter, { backgroundColor: colors.field, borderColor: editing === edge ? colors.accent : colors.border }]}>
            <Text style={[styles.caption, { color: colors.muted }]}>{label(edge)}</Text>
            <Text style={[styles.filterLabel, { color: colors.text }]}>{formatDate(dates[edge])}</Text>
          </Pressable>
        ))}
      </View>
      {editing && (
        <View style={styles.months}>
          <DateFields key={editing} values={values} fallback={dates[editing]}
            onChange={(next) => { setValues(next); setInvalid(false); }} onSubmit={submit} />
          {invalid && <Text accessibilityRole="alert" style={{ color: colors.error }}>
            {limits ? t(`Chọn ngày hợp lệ từ ${formatDate(limits.first)} đến ${formatDate(limits.last)}.`,
              `Choose a valid date from ${formatDate(limits.first)} to ${formatDate(limits.last)}.`)
              : t('Không có ngày hợp lệ trong khoảng này.', 'There are no valid dates in this range.')}
          </Text>}
          <ActionButton label={t('Áp dụng ngày', 'Apply date')} onPress={submit} />
        </View>
      )}
    </View>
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
  pickerFooter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pickedLabel: { flexShrink: 1 },
  picked: { minHeight: 40, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, borderRadius: radius.control },
  day: { gap: 6 },
  dayHeading: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4, paddingTop: 4, paddingBottom: 5, borderBottomWidth: 1 },
  dayTitle: { fontSize: 14, fontWeight: '800' },
  event: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderWidth: 1, borderRadius: radius.control },
  eventDetails: { flex: 1, minWidth: 0, gap: 5 },
  eventTitle: { fontSize: 15, fontWeight: '700' },
  eventDate: { fontSize: 12, fontWeight: '400' },
  eventMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  empty: { alignItems: 'center', padding: 16, gap: 9, borderWidth: 1, borderRadius: radius.control },
  emptyTitle: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
});
