import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getDayAlmanac, type DayAlmanac } from '../calendar/day-almanac';
import {
  MAX_YEAR, MIN_YEAR, WEEKDAYS, addDays, daysInMonth, formatDate, isSupportedSolar,
  sameDate, solarToLunar, todayInVietnam, weekday, type LunarDate, type SolarDate,
} from '../calendar/lunar';
import { useDayNotes } from '../calendar/day-notes';
import { calendarLabels, EVENT_PREVIEW_LIMIT, eventsForDay, type CalendarEvent, type DayNote } from '../calendar/events';
import { useCalendarSelection } from '../calendar/selection';
import { DatePicker, DatePickerButton } from '../ui/date-picker';
import { DayEvents } from '../ui/day-events';
import { DayOverview } from '../ui/day-overview';
import { DayView } from '../ui/day-view';
import { EventChip } from '../ui/event-chip';
import { ActionButton, BrandHeader, IconButton, Screen, Surface } from '../ui/primitives';
import { useAppTheme } from '../ui/theme';

const viewOptions = [{ mode: 'month', title: 'Theo tháng' }, { mode: 'day', title: 'Theo ngày' }] as const;
type ViewMode = (typeof viewOptions)[number]['mode'];

const weekdayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const pad = (value: number) => String(value).padStart(2, '0');

function DateHero({ date, isToday, lunar, almanac, events, onDetails, onAddEvent }: {
  date: SolarDate;
  isToday: boolean;
  lunar: LunarDate;
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  onDetails: () => void;
  onAddEvent: () => void;
}) {
  const { colors } = useAppTheme();
  const { canChi } = almanac;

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
        <View style={styles.heroLunar}>
          <Ionicons name="moon-outline" size={15} color="#FFFFFF" />
          <Text style={styles.heroLunarText}>Âm lịch {pad(lunar.day)}/{pad(lunar.month)}{lunar.leap ? ' nhuận' : ''}</Text>
        </View>
        <Text style={styles.heroCanChi}>Ngày {canChi.day} · Tháng {canChi.month} · Năm {canChi.year}</Text>
        <DayOverview almanac={almanac} events={events} onDetails={onDetails} onAddEvent={onAddEvent} />
      </View>
    </LinearGradient>
  );
}

function CalendarDay({ date, notes, outside, selected, today, onSelect }: {
  date: SolarDate; notes: readonly DayNote[]; outside: boolean; selected: boolean; today: boolean; onSelect: () => void;
}) {
  const { colors } = useAppTheme();
  const lunar = solarToLunar(date);
  if (!lunar) return <View style={styles.daySlot} />;

  const events = eventsForDay(date, lunar, notes);
  const remaining = events.length - EVENT_PREVIEW_LIMIT;
  const solarColor = selected ? '#FFFFFF' : today ? colors.accent : outside ? colors.faint : colors.text;
  const lunarColor = selected ? '#FFFFFF' : outside ? colors.faint : lunar.day === 1 ? colors.accent : colors.muted;
  return (
    <View style={styles.daySlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatDate(date)} dương lịch, ${formatDate(lunar)}${lunar.leap ? ' nhuận' : ''} âm lịch${today ? ', hôm nay' : ''}${events.length > 0 ? `, ${events.length} sự kiện` : ''}`}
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
        {events.length > 0 && (
          <View style={styles.dayEvents}>
            {events.slice(0, EVENT_PREVIEW_LIMIT).map((event) => (
              <EventChip key={event.id} title={event.shortTitle ?? event.title} calendar={event.calendar} compact />
            ))}
            {remaining > 0 && <Text style={[styles.moreEvents, { color: selected ? '#FFFFFF' : colors.muted }]}>+{remaining}</Text>}
          </View>
        )}
      </Pressable>
    </View>
  );
}

export default function CalendarScreen() {
  const { colors } = useAppTheme();
  const { selected, today, select } = useCalendarSelection();
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [eventDialog, setEventDialog] = useState<'details' | 'add' | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const dayNotes = useDayNotes();
  const selectedLunar = solarToLunar(selected);
  const selectedKey = formatDate(selected);
  const almanac = selectedLunar ? getDayAlmanac(selected, selectedLunar) : null;
  const selectedEvents = selectedLunar ? eventsForDay(selected, selectedLunar, dayNotes.notesFor(selectedKey)) : [];
  const openDetails = () => setEventDialog('details');
  const openAddEvent = () => setEventDialog('add');
  const previousDay = addDays(selected, -1);
  const nextDay = addDays(selected, 1);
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
      <View role="radiogroup" accessibilityLabel="Kiểu xem lịch" style={[styles.modeBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {viewOptions.map(({ mode, title }) => (
          <Pressable
            key={mode}
            role="radio"
            accessibilityLabel={title}
            aria-checked={mode === viewMode}
            onPress={() => setViewMode(mode)}
            style={[styles.modeButton, mode === viewMode && { backgroundColor: colors.soft }]}
          >
            <Ionicons name={mode === 'month' ? 'grid-outline' : 'today-outline'} size={17}
              color={mode === viewMode ? colors.accent : colors.muted} />
            <Text style={[styles.modeText, { color: mode === viewMode ? colors.accent : colors.muted }]}>{title}</Text>
          </Pressable>
        ))}
      </View>
      {viewMode === 'day' && selectedLunar && almanac ? (
        <DayView
          date={selected}
          lunar={selectedLunar}
          almanac={almanac}
          events={selectedEvents}
          previous={isSupportedSolar(previousDay) ? () => select(previousDay) : undefined}
          next={isSupportedSolar(nextDay) ? () => select(nextDay) : undefined}
          onPickDate={() => setShowDatePicker(true)}
          onDetails={openDetails}
          onAddEvent={openAddEvent}
        />
      ) : (
        <>
          {selectedLunar && almanac && (
            <DateHero date={selected} isToday={sameDate(selected, today)} lunar={selectedLunar} almanac={almanac}
              events={selectedEvents} onDetails={openDetails} onAddEvent={openAddEvent} />
          )}
          <Surface style={styles.calendar}>
            <View style={styles.monthHeader}>
              <IconButton icon="chevron-back" label="Tháng trước" onPress={() => moveMonth(-1)} disabled={!hasPrevious} />
              <DatePickerButton date={selected} onPress={() => setShowDatePicker(true)} />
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
                  notes={dayNotes.notesFor(formatDate(date))}
                  outside={date.month !== month}
                  selected={sameDate(date, selected)}
                  today={sameDate(date, today)}
                  onSelect={() => select(date)}
                />
              ))}
            </View>
            <View style={[styles.legend, { borderTopColor: colors.border }]}>
              <Text style={[styles.legendText, { color: colors.muted }]}>Số nhỏ là ngày âm · * Tháng nhuận</Text>
              <View style={styles.legendEvents}>
                <EventChip title={calendarLabels.solar} calendar="solar" />
                <EventChip title={calendarLabels.lunar} calendar="lunar" />
              </View>
            </View>
          </Surface>
        </>
      )}
      {showDatePicker && (
        <DatePicker
          date={selected}
          onSelect={(date) => { select(date); setShowDatePicker(false); }}
          onClose={() => setShowDatePicker(false)}
        />
      )}
      {eventDialog && selectedLunar && almanac && (
        <DayEvents
          key={`${selectedKey}-${eventDialog}`}
          mode={eventDialog}
          date={selected}
          lunar={selectedLunar}
          almanac={almanac}
          events={selectedEvents}
          status={dayNotes.status}
          saving={dayNotes.saving}
          onAdd={(title, calendar) => dayNotes.add(selectedKey, title, calendar)}
          onRemove={dayNotes.remove}
          onClose={() => setEventDialog(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  modeBar: { flexDirection: 'row', borderWidth: 1, borderRadius: 14, padding: 4, gap: 4 },
  modeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 6, minHeight: 44, borderRadius: 10, gap: 6 },
  modeText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  hero: { borderRadius: 22, minHeight: 190, paddingVertical: 19, paddingHorizontal: 20, overflow: 'hidden', justifyContent: 'center' },
  heroContent: { alignItems: 'flex-start', gap: 5 },
  heroLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF24', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  heroLabelText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  heroDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#CFE4FF' },
  heroDate: { color: '#FFFFFF', fontSize: 42, fontWeight: '800', letterSpacing: -1.8, lineHeight: 51, marginTop: 4 },
  heroSubtitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '500' },
  heroLunar: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 2, backgroundColor: '#14234F47', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  heroLunarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', flexShrink: 1 },
  heroCanChi: { color: '#FFFFFF', fontSize: 12, fontWeight: '600', marginBottom: 3 },
  heroArt: { position: 'absolute', right: -42, top: -28, width: 208, height: 208 },
  orbit: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: '#FFFFFF38' },
  orbitOuter: { width: 208, height: 208 },
  orbitInner: { top: 28, left: 28, width: 152, height: 152, backgroundColor: '#FFFFFF0D' },
  heroMoon: { position: 'absolute', top: 74, left: 62, transform: [{ rotate: '-16deg' }] },
  heroStars: { position: 'absolute', top: 68, left: 109 },
  calendar: { paddingTop: 13, paddingHorizontal: 9, paddingBottom: 10 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 5, paddingBottom: 12, gap: 8 },
  weekdays: { flexDirection: 'row', paddingVertical: 7, borderBottomWidth: 1 },
  weekday: { width: '14.2857%', textAlign: 'center', fontSize: 11, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 5 },
  daySlot: { width: '14.2857%', minHeight: 46, padding: 1 },
  day: { flex: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 5, paddingBottom: 3, minHeight: 44 },
  daySolar: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dayLunar: { fontSize: 10, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dayEvents: { marginTop: 2, alignSelf: 'stretch', paddingHorizontal: 1, gap: 2 },
  moreEvents: { fontSize: 9, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.65 },
  legend: { gap: 7, borderTopWidth: 1, paddingTop: 9, paddingHorizontal: 5 },
  legendEvents: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendText: { fontSize: 11, fontWeight: '500', flexShrink: 1 },
});
