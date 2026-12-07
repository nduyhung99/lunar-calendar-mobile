import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDayNotes } from '../calendar/day-notes';
import { defaultEventReminder, futureEventReminders, isReminderTime, type EventReminder } from '../calendar/event-schedule';
import { builtInObservances, type CalendarType } from '../calendar/events';
import { holidayReminderEvents } from '../calendar/holiday-reminders';
import { formatDate } from '../calendar/lunar';
import { supportsEventNotifications } from '../calendar/reminders';
import { CalendarDialog } from './calendar-dialog';
import { ReminderFields } from './event-schedule-fields';
import { calendarLabel } from './language';
import { ActionButton, Surface } from './primitives';
import { radius } from './shape';
import { useAppTheme } from './theme';

type Holiday = ReturnType<typeof builtInObservances>[number];

export function HolidayReminderSettings() {
  const { colors, t, language, holidayReminders, loaded, update } = useAppTheme();
  const { reminderStatus, enableReminders } = useDayNotes();
  const [open, setOpen] = useState(false);
  const [holiday, setHoliday] = useState<Holiday | null>(null);
  const [reminder, setReminder] = useState<EventReminder | undefined>();
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const holidays = builtInObservances(language);
  const total = Object.keys(holidayReminders ?? {}).length;
  const title = t('Nhắc ngày lễ', 'Holiday reminders');
  const inputTime = hour && minute ? `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}` : '';
  const draft = reminder && { ...reminder, time: inputTime };
  const valid = !draft || isReminderTime(draft.time);
  const previewEvent = holiday && draft && valid ? holidayReminderEvents({ [holiday.id]: draft }, language)[0] : undefined;
  const next = previewEvent ? futureEventReminders(previewEvent, new Date()).next().value : undefined;
  const calendarDate = (item: Holiday) => `${item.day}/${item.month} · ${calendarLabel(item.calendar, t)}`;

  function edit(item: Holiday) {
    const current = holidayReminders?.[item.id] ?? defaultEventReminder;
    const [hours, minutes] = current.time.split(':');
    setHour(hours);
    setMinute(minutes);
    setReminder(current);
    setHoliday(item);
  }

  function save() {
    if (!holiday || !valid || !loaded) return;
    const id = holiday.id;
    update((previous) => {
      const nextReminders = { ...previous.holidayReminders };
      if (draft) nextReminders[id] = draft;
      else delete nextReminders[id];
      return { holidayReminders: Object.keys(nextReminders).length ? nextReminders : undefined };
    });
    Keyboard.dismiss();
    setHoliday(null);
  }

  function permission() {
    if (!supportsEventNotifications || total === 0) return null;
    if (reminderStatus === 'permission') {
      return <ActionButton icon="notifications-outline" label={t('Bật thông báo', 'Enable notifications')}
        onPress={() => { void enableReminders(); }} />;
    }
    if (reminderStatus === 'unavailable' || reminderStatus === 'limited') {
      return <Text accessibilityRole="alert" style={[styles.caption, { color: colors.error }]}>
        {t('Chưa đặt được lịch nhắc trên thiết bị.', 'Could not schedule reminders on this device.')}
      </Text>;
    }
    return null;
  }

  return (
    <Surface style={styles.card}>
      <View style={styles.heading}>
        <Ionicons aria-hidden name="notifications-outline" size={21} color={colors.accent} />
        <View style={styles.fill}>
          <Text accessibilityRole="header" style={[styles.headingText, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.caption, { color: colors.muted }]}>
            {total ? t(`Đã bật nhắc cho ${total} ngày lễ`, `Reminders on for ${total} ${total === 1 ? 'holiday' : 'holidays'}`)
              : t('Chưa bật nhắc ngày lễ', 'No holiday reminders enabled')}
          </Text>
        </View>
        <ActionButton label={t('Chọn ngày lễ', 'Choose holidays')} onPress={() => setOpen(true)} disabled={!loaded} />
      </View>
      {permission()}
      {open && (
        <CalendarDialog expanded={!holiday} title={holiday?.title ?? title} label={holiday?.title ?? title}
          subtitle={holiday ? calendarDate(holiday) : undefined}
          closeLabel={t('Đóng nhắc ngày lễ', 'Close holiday reminders')} onClose={() => { setOpen(false); setHoliday(null); }}>
          {holiday ? (
            <>
              <ReminderFields label={title} reminder={draft} hour={hour} minute={minute} saving={!loaded}
                onChange={setReminder} onHour={(value) => setHour(value.replace(/\D/g, ''))}
                onMinute={(value) => setMinute(value.replace(/\D/g, ''))} />
              {draft && valid && (
                <View accessibilityLiveRegion="polite" style={[styles.preview, { backgroundColor: colors.soft }]}>
                  <Text style={[styles.label, { color: colors.text }]}>{t('Lời nhắc kế tiếp', 'Next reminder')}</Text>
                  <Text style={[styles.caption, { color: colors.text }]}>
                    {next ? `${formatDate(next.day)} · ${draft.time} (UTC+7)` : t('Không có giờ nhắc sắp tới.', 'No upcoming reminder time.')}
                  </Text>
                  {next ? <Text style={[styles.caption, { color: colors.muted }]}>
                    {t('Cho ngày lễ', 'Holiday date')} {formatDate(next.occurrence)}
                  </Text> : null}
                </View>
              )}
              <View style={styles.actions}>
                <ActionButton label={t('Quay lại danh sách', 'Back to holidays')} onPress={() => { Keyboard.dismiss(); setHoliday(null); }} />
                <ActionButton primary label={t('Lưu lời nhắc', 'Save reminder')} disabled={!valid || !loaded} onPress={save} />
              </View>
            </>
          ) : (
            <>
              {permission()}
              {(['solar', 'lunar'] as const).map((calendar: CalendarType) => (
                <View key={calendar} style={styles.group}>
                  <Text accessibilityRole="header" style={[styles.label, { color: colors.text }]}>{calendarLabel(calendar, t)}</Text>
                  {holidays.filter((item) => item.calendar === calendar).map((item) => {
                    const current = holidayReminders?.[item.id];
                    return (
                      <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.title} onPress={() => edit(item)}
                        style={[styles.row, { backgroundColor: colors.field, borderColor: colors.border }]}>
                        <View style={styles.fill}>
                          <Text style={[styles.label, { color: colors.text }]}>{item.title}</Text>
                          <Text style={[styles.caption, { color: colors.muted }]}>{item.day}/{item.month}</Text>
                        </View>
                        <View style={styles.rowEnd}>
                          <Text style={[styles.caption, { color: current ? colors.accent : colors.muted }]}>
                            {!current ? t('Tắt', 'Off') : current.daysBefore === 0
                              ? t(`Trong ngày · ${current.time}`, `On the day · ${current.time}`)
                              : t(`Trước ${current.daysBefore} ngày · ${current.time}`,
                                `${current.daysBefore} ${current.daysBefore === 1 ? 'day' : 'days'} before · ${current.time}`)}
                          </Text>
                          <Ionicons aria-hidden name="chevron-forward" size={16} color={colors.accent} />
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </>
          )}
        </CalendarDialog>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 9 },
  heading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  headingText: { fontWeight: '800', fontSize: 18 },
  fill: { flex: 1, minWidth: 0, gap: 3 },
  caption: { fontSize: 12 },
  label: { fontSize: 14, fontWeight: '700' },
  group: { gap: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  row: { minHeight: 48, borderRadius: radius.control, borderWidth: 1, flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6 },
  rowEnd: { maxWidth: '44%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  preview: { padding: 9, gap: 4, borderRadius: radius.control },
});
