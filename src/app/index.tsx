import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BackdropPhoto } from '../backdrop/photo-layer';
import { useBackdrops } from '../backdrop/provider';
import { activeBackdrop } from '../backdrop/scopes';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { getDayAlmanac, type DayAlmanac } from '../calendar/day-almanac';
import {
  MAX_YEAR, MIN_YEAR, addDays, daysInMonth, formatDate, isSupportedSolar,
  sameDate, solarToLunar, todayInVietnam, weekday, type LunarDate, type SolarDate,
} from '../calendar/lunar';
import { useDayNotes } from '../calendar/day-notes';
import { eventsForDay, type CalendarEvent, type DayNote } from '../calendar/events';
import { useCalendarSelection } from '../calendar/selection';
import { DatePicker, DatePickerButton } from '../ui/date-picker';
import { CountdownCard, CountdownEditor } from '../ui/countdown';
import { DayEventList, DayEvents } from '../ui/day-events';
import { DayDetailsButton, DayOverviewEvents, DayQuality } from '../ui/day-overview';
import { DayView } from '../ui/day-view';
import { EventChip } from '../ui/event-chip';
import { calendarLabel, weekdayLabel } from '../ui/language';
import { ActionButton, BrandHeader, IconButton, Screen, Surface } from '../ui/primitives';
import { useAppTheme } from '../ui/theme';
import { UpcomingEvents } from '../ui/upcoming-events';
import { parseWidgetEventDay } from '../widget/agenda';
import { radius } from '../ui/shape';

const viewOptions = [{ mode: 'month', vi: 'Theo tháng', en: 'Month' }, { mode: 'day', vi: 'Theo ngày', en: 'Day' }] as const;
type ViewMode = (typeof viewOptions)[number]['mode'];

const weekdayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const englishWeekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
  const { colors, t, language } = useAppTheme();
  const { backdrops } = useBackdrops();
  const photo = activeBackdrop(backdrops.month);
  const { canChi } = almanac;
  const { width } = useWindowDimensions();
  const narrow = width < 375;

  return (
    <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      {photo ? <BackdropPhoto uri={photo.uri} overlay={photo.primary ? undefined : colors.gradient} /> :
        <View pointerEvents="none" aria-hidden style={[styles.heroOrbit, { borderColor: colors.heroBorder, backgroundColor: colors.heroButton }]} />}
      <View style={styles.heroSummary}>
        <View style={styles.heroDateColumn}>
          <Text style={[styles.heroLabelText, { color: colors.onCalendarHero }]}>{isToday ? t('HÔM NAY', 'TODAY') : t('NGÀY ĐÃ CHỌN', 'SELECTED DATE')}</Text>
          <Text accessibilityRole="header" style={[styles.heroDate, narrow && styles.narrowDate, { color: colors.onCalendarHero }]}>
            {pad(date.day)} <Text style={[styles.heroMonth, narrow && styles.narrowMonth]}>{t(`thg ${pad(date.month)}`, `/ ${pad(date.month)}`)}</Text>
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.onCalendarHero }]}>{weekdayLabel(weekday(date), language)} · {date.year}</Text>
        </View>
        <View style={styles.heroInfoColumn}>
          <Text style={[styles.heroLunarText, { color: colors.onCalendarHero }]}>{t('Âm lịch', 'Lunar date')} {pad(lunar.day)}/{pad(lunar.month)}{lunar.leap ? t(' nhuận', ' leap') : ''}</Text>
          <Text style={[styles.heroCanChi, { color: colors.onCalendarHero }]}>{t('Ngày', 'Day')} {canChi.day} · {t('Tháng', 'Month')} {canChi.month} · {t('Năm', 'Year')} {canChi.year}</Text>
          <DayQuality almanac={almanac} />
        </View>
        <DayDetailsButton onPress={onDetails} clearBackground={photo?.primary} shortLabel={width < 500} />
      </View>
      <DayOverviewEvents events={events} onAddEvent={onAddEvent} clearBackground={photo?.primary} />
    </LinearGradient>
  );
}

function CalendarDay({ date, notesFor, outside, selected, today, onSelect }: {
  date: SolarDate; notesFor: (date: SolarDate, lunar: LunarDate) => readonly DayNote[]; outside: boolean; selected: boolean; today: boolean; onSelect: () => void;
}) {
  const { colors, t, language } = useAppTheme();
  const lunar = solarToLunar(date);
  if (!lunar) return <View style={styles.daySlot} />;

  const events = eventsForDay(date, lunar, notesFor(date, lunar), language);
  const firstEvent = events[0];
  const remaining = events.length - 1;
  const solarColor = selected ? colors.onCalendarSelection : today ? colors.accent : outside ? colors.faint : colors.text;
  const lunarColor = selected ? colors.onCalendarSelection : outside ? colors.faint : lunar.day === 1 ? colors.accent : colors.muted;
  return (
    <View style={styles.daySlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatDate(date)} ${t('dương lịch', 'Gregorian')}, ${formatDate(lunar)}${lunar.leap ? t(' nhuận', ' leap') : ''} ${t('âm lịch', 'lunar')}${today ? t(', hôm nay', ', today') : ''}${events.length > 0 ? t(`, ${events.length} sự kiện`, `, ${events.length} events`) : ''}`}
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
        {firstEvent && (
          <View style={styles.dayEvents}>
            <EventChip title={firstEvent.shortTitle ?? firstEvent.title} calendar={firstEvent.calendar} compact />
            {remaining > 0 && <Text style={[styles.moreEvents, { color: selected ? colors.onCalendarSelection : colors.muted }]}>+{remaining}</Text>}
          </View>
        )}
      </Pressable>
    </View>
  );
}

export default function CalendarScreen() {
  const { colors, t, language, countdownPin, loaded, update } = useAppTheme();
  const { selected, today, select } = useCalendarSelection();
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [eventDialog, setEventDialog] = useState<'details' | 'add' | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [showCountdown, setShowCountdown] = useState(false);
  const { widgetEventDay } = useLocalSearchParams<{ widgetEventDay?: string }>();

  useEffect(() => {
    if (!widgetEventDay || typeof widgetEventDay !== 'string') return;
    const frame = requestAnimationFrame(() => {
      if (widgetEventDay === 'agenda') {
        setShowUpcoming(true);
      } else {
        const date = parseWidgetEventDay(widgetEventDay);
        if (date) {
          select(date);
          setShowUpcoming(false);
          setShowDatePicker(false);
          setEventDialog(null);
          setViewMode('day');
        }
      }
      router.setParams({ widgetEventDay: undefined });
    });
    return () => cancelAnimationFrame(frame);
  }, [widgetEventDay, select]);
  const showModeIcons = useWindowDimensions().width >= 380;
  const dayNotes = useDayNotes();
  const selectedLunar = solarToLunar(selected);
  const selectedKey = formatDate(selected);
  const almanac = selectedLunar ? getDayAlmanac(selected, selectedLunar) : null;
  const selectedEvents = selectedLunar ? eventsForDay(selected, selectedLunar, dayNotes.notesFor(selected, selectedLunar), language) : [];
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
    <Screen compact={viewMode === 'month'}>
      <BrandHeader title={t('Lịch Âm', 'Lunar Calendar')} subtitle={t('Lịch Việt Nam', 'Vietnamese calendar')} action={
        <ActionButton icon="locate-outline" label={t('Hôm nay', 'Today')} onPress={goToToday} disabled={!isSupportedSolar(today)} />
      } />
      {dayNotes.reminderStatus === 'permission' && (
        <Surface style={styles.reminderNotice}>
          <Text style={[styles.legendText, { color: colors.text }]}>
            {t('Bật thông báo để nhận lời nhắc sự kiện.', 'Enable notifications to receive event reminders.')}
          </Text>
          <ActionButton icon="notifications-outline" label={t('Bật thông báo', 'Enable notifications')}
            onPress={() => { void dayNotes.enableReminders(); }} />
        </Surface>
      )}
      {(dayNotes.reminderStatus === 'unavailable' || dayNotes.reminderStatus === 'limited') && (
        <Text accessibilityRole="alert" style={[styles.legendText, { color: colors.error }]}>
          {t('Chưa thể đặt lời nhắc trên thiết bị. Hãy mở lại ứng dụng để thử lại.', 'Reminders could not be scheduled. Reopen the app to retry.')}
        </Text>
      )}
      <View style={styles.calendarActions}>
        <View role="radiogroup" accessibilityLabel={t('Kiểu xem lịch', 'Calendar view')} style={[styles.modeBar, viewMode === 'month' && styles.compactModeBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {viewOptions.map(({ mode, vi, en }) => (
            <Pressable
              key={mode}
              role="radio"
              accessibilityLabel={t(vi, en)}
              aria-checked={mode === viewMode}
              onPress={() => setViewMode(mode)}
              style={[styles.modeButton, viewMode === 'month' && styles.compactModeButton, mode === viewMode && { backgroundColor: colors.soft }]}
            >
              {showModeIcons && <Ionicons aria-hidden name={mode === 'month' ? 'grid-outline' : 'today-outline'} size={17}
                color={mode === viewMode ? colors.accent : colors.muted} />}
              <Text style={[styles.modeText, { color: mode === viewMode ? colors.accent : colors.muted }]}>{t(vi, en)}</Text>
            </Pressable>
          ))}
        </View>
        <ActionButton label={t('Sắp tới', 'Upcoming')} icon={showModeIcons ? 'list-outline' : undefined}
          onPress={() => setShowUpcoming(true)} />
        {!countdownPin && <IconButton icon="hourglass-outline" label={t('Thêm đếm ngược', 'Add countdown')}
          disabled={!loaded} onPress={() => setShowCountdown(true)} />}
      </View>
      {countdownPin && (
        <CountdownCard pin={countdownPin} today={today} status={dayNotes.status} notesFor={dayNotes.notesFor}
          onOpen={(date) => { select(date); setViewMode('day'); }} onEdit={() => setShowCountdown(true)} />
      )}
      {viewMode === 'day' && selectedLunar && almanac ? (
        <DayView
          date={selected}
          lunar={selectedLunar}
          almanac={almanac}
          eventList={(
            <DayEventList
              key={selectedKey}
              date={selected}
              events={selectedEvents}
              status={dayNotes.status}
              saving={dayNotes.saving}
              onEdit={dayNotes.edit}
              onRemove={dayNotes.remove}
              action={<ActionButton label={t('Thêm sự kiện', 'Add event')} icon="add" onPress={openAddEvent}
                disabled={dayNotes.status !== 'ready' || dayNotes.saving} />}
            />
          )}
          previous={isSupportedSolar(previousDay) ? () => select(previousDay) : undefined}
          next={isSupportedSolar(nextDay) ? () => select(nextDay) : undefined}
          onPickDate={() => setShowDatePicker(true)}
        />
      ) : (
        <>
          {selectedLunar && almanac && (
            <DateHero date={selected} isToday={sameDate(selected, today)} lunar={selectedLunar} almanac={almanac}
              events={selectedEvents} onDetails={openDetails} onAddEvent={openAddEvent} />
          )}
          <Surface style={styles.calendar}>
            <View style={styles.monthHeader}>
              <IconButton icon="chevron-back" label={t('Tháng trước', 'Previous month')} onPress={() => moveMonth(-1)} disabled={!hasPrevious} />
              <DatePickerButton date={selected} onPress={() => setShowDatePicker(true)} />
              <IconButton icon="chevron-forward" label={t('Tháng sau', 'Next month')} onPress={() => moveMonth(1)} disabled={!hasNext} />
            </View>
            <View style={[styles.weekdays, { borderBottomColor: colors.border }]}>
              {(language === 'en' ? englishWeekdayLabels : weekdayLabels).map((label, index) => (
                <Text key={label} style={[styles.weekday, { color: index === 6 ? colors.weekend : colors.muted }]}>{label}</Text>
              ))}
            </View>
            <View style={styles.grid}>
              {calendarDays.map((date) => (
                <CalendarDay
                  key={formatDate(date)}
                  date={date}
                  notesFor={dayNotes.notesFor}
                  outside={date.month !== month}
                  selected={sameDate(date, selected)}
                  today={sameDate(date, today)}
                  onSelect={() => select(date)}
                />
              ))}
            </View>
            <View style={[styles.legend, { borderTopColor: colors.border }]}>
              <Text style={[styles.legendText, { color: colors.muted }]}>{t('Số nhỏ là ngày âm · * Tháng nhuận', 'Small numbers are lunar dates · * Leap month')}</Text>
              <View style={styles.legendEvents}>
                <EventChip title={calendarLabel('solar', t)} calendar="solar" />
                <EventChip title={calendarLabel('lunar', t)} calendar="lunar" />
              </View>
            </View>
          </Surface>
        </>
      )}
      <UpcomingEvents visible={showUpcoming} today={today} status={dayNotes.status} notesFor={dayNotes.notesFor}
        onOpenDate={(date) => {
          setShowUpcoming(false);
          select(date);
          setViewMode('day');
        }} onClose={() => setShowUpcoming(false)} />
      {showCountdown && (
        <CountdownEditor pin={countdownPin} selected={selected} today={today} status={dayNotes.status} notesFor={dayNotes.notesFor}
          onSave={(next) => { update({ countdownPin: next }); setShowCountdown(false); }}
          onClose={() => setShowCountdown(false)} />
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
          onAdd={(input) => dayNotes.add(selectedKey, input)}
          onEdit={dayNotes.edit}
          onRemove={dayNotes.remove}
          onClose={() => setEventDialog(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  reminderNotice: { padding: 8, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  calendarActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeBar: { flex: 1, flexDirection: 'row', borderWidth: 1, borderRadius: radius.control, padding: 4, gap: 4 },
  modeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 6, minHeight: 44, borderRadius: radius.control, gap: 6 },
  modeText: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  compactModeBar: { padding: 2 },
  compactModeButton: { minHeight: 40 },
  hero: { borderRadius: radius.panel, paddingVertical: 9, paddingHorizontal: 11, gap: 6, overflow: 'hidden' },
  heroSummary: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  heroDateColumn: { flexShrink: 0, alignItems: 'flex-start', justifyContent: 'center' },
  heroInfoColumn: { flex: 1, minWidth: 0, gap: 3, justifyContent: 'center' },
  heroLabelText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.9 },
  heroDate: { fontSize: 40, fontWeight: '800', letterSpacing: -1.3, lineHeight: 45 },
  heroMonth: { fontSize: 20, letterSpacing: 0 },
  narrowDate: { fontSize: 33, lineHeight: 39 },
  narrowMonth: { fontSize: 15 },
  heroSubtitle: { fontSize: 12, fontWeight: '500' },
  heroLunarText: { fontSize: 13, fontWeight: '800' },
  heroCanChi: { fontSize: 11, fontWeight: '600' },
  heroOrbit: { position: 'absolute', top: -114, right: -44, width: 230, height: 230, borderRadius: 115, borderWidth: 1, borderColor: '#FFFFFF2A', backgroundColor: '#FFFFFF0D' },
  calendar: { paddingTop: 8, paddingHorizontal: 8, paddingBottom: 7 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 5, paddingBottom: 5, gap: 6 },
  weekdays: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1 },
  weekday: { width: '14.2857%', textAlign: 'center', fontSize: 11, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 2 },
  daySlot: { width: '14.2857%', minHeight: 46, padding: 1 },
  day: { flex: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 5, paddingBottom: 3, minHeight: 44 },
  daySolar: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dayLunar: { fontSize: 10, fontWeight: '600', fontVariant: ['tabular-nums'] },
  dayEvents: { marginTop: 2, alignSelf: 'stretch', paddingHorizontal: 1 },
  moreEvents: { fontSize: 9, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.65 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, borderTopWidth: 1, paddingTop: 5, paddingHorizontal: 5 },
  legendEvents: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendText: { fontSize: 11, fontWeight: '500', flexShrink: 1 },
});
