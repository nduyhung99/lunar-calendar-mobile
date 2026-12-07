import { useState, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { DayAlmanac } from '../calendar/day-almanac';
import { EVENT_TITLE_LIMIT, type CalendarEvent, type CalendarType, type EventInput } from '../calendar/events';
import { formatDate, solarToLunar, vietnamLocalTime, type LunarDate, type SolarDate } from '../calendar/lunar';
import { AlmanacFacts, AlmanacRatingDetails } from './almanac';
import { CalendarDialog } from './calendar-dialog';
import { EventChip, EventSourceLabel } from './event-chip';
import { calendarLabel } from './language';
import { ActionButton, IconButton } from './primitives';
import { useAppTheme } from './theme';
import { radius } from './shape';
import { defaultEventReminder, defaultEventSchedule, eventOccurrences, isReminderTime, parseEventDate } from '../calendar/event-schedule';
import { EventScheduleFields, frequencyLabel } from './event-schedule-fields';

type EventStatus = 'loading' | 'ready' | 'unavailable';
type SaveEvent = (input: EventInput) => Promise<boolean>;
type EditEvent = (id: string, input: EventInput) => Promise<boolean>;

export function DayEvents({ mode, date, lunar, almanac, events, status, saving, onAdd, onEdit, onRemove, onClose }: {
  mode: 'details' | 'add';
  date: SolarDate;
  lunar: LunarDate;
  almanac: DayAlmanac;
  events: readonly CalendarEvent[];
  status: EventStatus;
  saving: boolean;
  onAdd: SaveEvent;
  onEdit: EditEvent;
  onRemove: (id: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const { t } = useAppTheme();
  const quickAdd = mode === 'add';

  return (
    <CalendarDialog
      title={quickAdd ? t('Thêm sự kiện', 'Add event') : t(`Chi tiết ngày ${formatDate(date)}`, `Day details · ${formatDate(date)}`)}
      label={quickAdd ? t('Thêm sự kiện', 'Add event') : t('Chi tiết ngày', 'Day details')}
      subtitle={quickAdd ? `${formatDate(date)} · ${calendarLabel('solar', t)}` :
        `${formatDate(lunar)} · ${calendarLabel('lunar', t)}${lunar.leap ? t(' · Tháng nhuận', ' · Leap month') : ''}`}
      closeLabel={quickAdd ? t('Đóng thêm sự kiện', 'Close add event') : t('Đóng chi tiết ngày', 'Close day details')}
      busy={saving}
      onClose={onClose}
    >
      {quickAdd ? (
        status === 'ready' ? <EventForm date={date} saving={saving} onSave={onAdd} onClose={onClose} /> : <DayEventStatus status={status} />
      ) : (
        <>
          <AlmanacRatingDetails almanac={almanac} />
          <DayEventList date={date} events={events} status={status} saving={saving} onAdd={onAdd} onEdit={onEdit} onRemove={onRemove} />
          <AlmanacFacts date={date} almanac={almanac} lunar={lunar} />
        </>
      )}
    </CalendarDialog>
  );
}

function EventForm({ date, initialEvent, heading, saving, onSave, onClose }: {
  date: SolarDate;
  initialEvent?: CalendarEvent;
  heading?: string;
  saving: boolean;
  onSave: SaveEvent;
  onClose: () => void;
}) {
  const { colors, t } = useAppTheme();
  const [title, setTitle] = useState(initialEvent?.title ?? '');
  const [calendar, setCalendar] = useState<CalendarType>(initialEvent?.calendar ?? 'solar');
  const [schedule, setSchedule] = useState(initialEvent?.schedule ?? defaultEventSchedule);
  const [initialHour, initialMinute] = (initialEvent?.schedule?.reminder ?? defaultEventReminder).time.split(':');
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const [error, setError] = useState('');
  const anchor = initialEvent && 'dateKey' in initialEvent && typeof initialEvent.dateKey === 'string'
    ? parseEventDate(initialEvent.dateKey) ?? date : date;
  const lunarAnchor = calendar === 'lunar' ? solarToLunar(anchor) : null;
  const reminderTime = hour && minute ? `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}` : '';
  const configured = { ...schedule, reminder: schedule.reminder ? { ...schedule.reminder, time: reminderTime } : undefined };
  const validReminder = !configured.reminder || isReminderTime(reminderTime);
  const trimmed = title.trim();
  const validTitle = trimmed.length > 0 && trimmed.length <= EVENT_TITLE_LIMIT;

  function timestampLabel(value: string | undefined) {
    if (!value) return t('Chưa ghi nhận', 'Unknown');
    const local = vietnamLocalTime(new Date(value));
    const [hour, minute] = [local.getUTCHours(), local.getUTCMinutes()].map((number) => String(number).padStart(2, '0'));
    const day = formatDate({ year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate() });
    return `${day} ${hour}:${minute} (UTC+7)`;
  }

  function close() {
    Keyboard.dismiss();
    onClose();
  }

  async function submit() {
    if (!validTitle || !validReminder || saving) return;
    if (configured.frequency !== 'once' && eventOccurrences(anchor, calendar, configured, anchor).next().done) {
      setError(t('Quy tắc lặp này không có ngày nào trong phạm vi lịch.', 'This rule has no dates in the supported calendar.'));
      return;
    }
    setError('');
    if (await onSave({ title: trimmed, calendar, schedule: configured.frequency !== 'once' || configured.reminder ? configured : undefined })) close();
    else setError(t('Không thể lưu sự kiện. Vui lòng thử lại.', 'Could not save the event. Try again.'));
  }

  return (
    <View style={styles.form}>
      {heading && <Text accessibilityRole="header" style={[styles.eventTitle, { color: colors.text }]}>{heading}</Text>}
      <TextInput
        accessibilityLabel={t('Tên sự kiện', 'Event name')}
        placeholder={t('Tên sự kiện', 'Event name')}
        placeholderTextColor={colors.faint}
        keyboardAppearance={colors.dark ? 'dark' : 'light'}
        maxLength={EVENT_TITLE_LIMIT}
        returnKeyType="done"
        value={title}
        editable={!saving}
        onChangeText={setTitle}
        onSubmitEditing={() => { void submit(); }}
        style={[styles.input, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border }]}
      />
      <View accessibilityLabel={t('Loại lịch', 'Calendar type')} role="radiogroup" style={styles.options}>
        {(['solar', 'lunar'] as const).map((option) => (
          <Pressable
            key={option}
            role="radio"
            accessibilityLabel={calendarLabel(option, t)}
            aria-checked={calendar === option}
            disabled={saving}
            onPress={() => setCalendar(option)}
            style={[
              styles.option,
              { backgroundColor: colors.events[option].background, borderColor: calendar === option ? colors.events[option].text : colors.events[option].border },
            ]}
          >
            <Text style={[styles.optionText, { color: colors.events[option].text }]}>
              {calendar === option ? '✓ ' : ''}{calendarLabel(option, t)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        {t('Ngày gốc', 'Original date')} · {formatDate(lunarAnchor ?? anchor)} {calendarLabel(calendar, t)}{lunarAnchor?.leap ? t(' · Tháng nhuận', ' · Leap month') : ''}
      </Text>
      {initialEvent?.schedule && initialEvent.schedule.frequency !== 'once' && (
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {t('Thay đổi áp dụng cho cả chuỗi lặp.', 'Changes apply to the entire series.')}
        </Text>
      )}
      {initialEvent?.personal && (
        <View style={styles.timestamps}>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            {t('Ngày tạo', 'Created')} · {timestampLabel(initialEvent.createdAt)}
          </Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            {t('Sửa lần cuối', 'Last edited')} · {timestampLabel(initialEvent.updatedAt)}
          </Text>
        </View>
      )}
      <EventScheduleFields date={anchor} calendar={calendar} schedule={configured} hour={hour} minute={minute}
        saving={saving} onChange={setSchedule} onHour={(value) => setHour(value.replace(/\D/g, ''))}
        onMinute={(value) => setMinute(value.replace(/\D/g, ''))} />
      <View style={styles.confirm}>
        <ActionButton label={t('Hủy', 'Cancel')} disabled={saving} onPress={close} />
        <ActionButton label={t('Lưu sự kiện', 'Save event')} primary disabled={saving || !validTitle || !validReminder} onPress={() => { void submit(); }} />
      </View>
      {error !== '' && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
    </View>
  );
}

function DayEventStatus({ status }: { status: EventStatus }) {
  const { colors, t } = useAppTheme();
  return (
    <>
      {status === 'loading' && <Text style={{ color: colors.muted }}>{t('Đang tải sự kiện…', 'Loading events…')}</Text>}
      {status === 'unavailable' && (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>{t('Không thể đọc sự kiện đã lưu trên thiết bị.', 'Could not read events stored on this device.')}</Text>
      )}
    </>
  );
}

type EventAction = { kind: 'add' } | { kind: 'edit' | 'remove'; id: string };

export function DayEventList({ date, events, status, saving, onAdd, onEdit, onRemove, action }: {
  date: SolarDate;
  events: readonly CalendarEvent[];
  status: EventStatus;
  saving: boolean;
  onAdd?: SaveEvent;
  onEdit: EditEvent;
  onRemove: (id: string) => Promise<boolean>;
  action?: ReactNode;
}) {
  const { colors, t } = useAppTheme();
  const [active, setActive] = useState<EventAction | null>(null);
  const [error, setError] = useState('');

  function choose(next: EventAction | null) {
    setActive(next);
    setError('');
  }

  async function remove(id: string) {
    setError('');
    if (await onRemove(id)) choose(null);
    else setError(t('Không thể xóa sự kiện. Vui lòng thử lại.', 'Could not delete the event. Try again.'));
  }

  return (
    <>
      <View style={styles.eventHeader}>
        <Text accessibilityRole="header" style={[styles.eventTitle, { color: colors.text }]}>{t('Sự kiện', 'Events')}</Text>
        {!active && action}
      </View>
      {events.length === 0 && status !== 'loading' && (
        <Text style={[styles.subtitle, { color: colors.muted }]}>{t('Ngày này chưa có sự kiện.', 'No events on this date.')}</Text>
      )}
      {events.map((event) => (
        <View key={event.id} style={[styles.eventRow, { borderColor: colors.border, backgroundColor: colors.field }]}>
          {active?.kind === 'edit' && active.id === event.id ? (
            <EventForm date={date} initialEvent={event} heading={t('Sửa sự kiện', 'Edit event')} saving={saving}
              onSave={(input) => onEdit(event.id, input)} onClose={() => choose(null)} />
          ) : (
            <>
              <View style={styles.eventText}>
                <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}</Text>
                <View style={styles.eventMetadata}>
                  <EventChip title={calendarLabel(event.calendar, t)} calendar={event.calendar} />
                  <EventSourceLabel personal={event.personal === true} />
                  {event.schedule && event.schedule.frequency !== 'once' && (
                    <Text style={[styles.subtitle, { color: colors.muted }]}>{frequencyLabel(event.schedule.frequency, t)}</Text>
                  )}
                  {event.schedule?.reminder && (
                    <Text style={[styles.subtitle, { color: colors.muted }]}>{t('Nhắc', 'Reminder')} {event.schedule.reminder.time}</Text>
                  )}
                </View>
              </View>
              {event.personal && !(active?.kind === 'remove' && active.id === event.id) && (
                <View style={styles.rowActions}>
                  <IconButton icon="create-outline" label={t(`Sửa ${event.title}`, `Edit ${event.title}`)} disabled={saving || !!active}
                    onPress={() => choose({ kind: 'edit', id: event.id })} />
                  <IconButton icon="trash-outline" label={t(`Xóa ${event.title}`, `Delete ${event.title}`)} disabled={saving || !!active}
                    onPress={() => choose({ kind: 'remove', id: event.id })} />
                </View>
              )}
              {active?.kind === 'remove' && active.id === event.id && (
                <View style={styles.confirm}>
                  <ActionButton label={t('Hủy', 'Cancel')} disabled={saving} onPress={() => choose(null)} />
                  <ActionButton label={event.schedule && event.schedule.frequency !== 'once'
                    ? t('Xóa cả chuỗi', 'Delete entire series') : t('Xóa sự kiện', 'Delete event')} primary disabled={saving} onPress={() => { void remove(event.id); }} />
                </View>
              )}
            </>
          )}
        </View>
      ))}
      <DayEventStatus status={status} />
      {onAdd && status === 'ready' && (
        active?.kind === 'add'
          ? <EventForm date={date} heading={t('Thêm sự kiện', 'Add event')} saving={saving} onSave={onAdd} onClose={() => choose(null)} />
          : !active && <ActionButton label={t('Thêm sự kiện', 'Add event')} icon="add" disabled={saving} onPress={() => choose({ kind: 'add' })} />
      )}
      {error !== '' && <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  eventHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  subtitle: { fontSize: 13 },
  timestamps: { gap: 2 },
  eventRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: radius.control, padding: 9 },
  eventText: { flex: 1, gap: 5 },
  eventMetadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 3 },
  eventTitle: { fontSize: 15, fontWeight: '700' },
  rowActions: { flexDirection: 'row', gap: 5 },
  form: { width: '100%', gap: 8 },
  input: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderRadius: radius.control, fontSize: 16 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexGrow: 1, paddingHorizontal: 8, paddingVertical: 8, minHeight: 44, borderWidth: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: 13, fontWeight: '700' },
  confirm: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', width: '100%', gap: 6 },
});
