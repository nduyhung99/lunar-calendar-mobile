import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  defaultEventReminder, futureEventReminders, isReminderTime, previewEventOccurrences, reminderLeadTimes,
  type EventFrequency, type EventReminder, type EventSchedule, type LeapPolicy,
} from '../calendar/event-schedule';
import type { CalendarType } from '../calendar/events';
import { formatDate, solarToLunar, todayInVietnam, type SolarDate } from '../calendar/lunar';
import { supportsEventNotifications } from '../calendar/reminders';
import type { Translate } from './language';
import { radius } from './shape';
import { useAppTheme } from './theme';

export function frequencyLabel(frequency: EventFrequency, t: Translate) {
  switch (frequency) {
    case 'monthly': return t('Hằng tháng', 'Monthly');
    case 'yearly': return t('Hằng năm', 'Yearly');
    default: return t('Không lặp', 'Does not repeat');
  }
}

function Choices<T extends string | number>({ label, value, options, disabled, onChange }: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View role="radiogroup" accessibilityLabel={label} style={styles.options}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable key={option.value} role="radio" accessibilityLabel={option.label} aria-checked={selected}
              disabled={disabled} onPress={() => onChange(option.value)}
              style={[styles.choice, {
                backgroundColor: selected ? colors.soft : colors.field,
                borderColor: selected ? colors.accent : colors.border,
              }]}>
              <Text style={[styles.label, { color: selected ? colors.accent : colors.text }]}>{selected ? '✓ ' : ''}{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const byFrequency = ['once', 'monthly', 'yearly'] as const;

export function EventScheduleFields({ date, calendar, schedule, hour, minute, saving, onChange, onHour, onMinute }: {
  date: SolarDate;
  calendar: CalendarType;
  schedule: EventSchedule;
  hour: string;
  minute: string;
  saving: boolean;
  onChange: (schedule: EventSchedule) => void;
  onHour: (value: string) => void;
  onMinute: (value: string) => void;
}) {
  const { t, colors } = useAppTheme();
  const { frequency, leapPolicy, shortMonth, reminder } = schedule;
  const repeat = frequency !== 'once';
  const lunar = calendar === 'lunar' ? solarToLunar(date) : null;
  const showShortMonth = repeat && (lunar ? lunar.day === 30 : date.day > 28 && (frequency === 'monthly' || date.month === 2));
  const now = new Date();
  const dates = repeat ? previewEventOccurrences(date, calendar, schedule, todayInVietnam(now)) : null;
  const nextReminder = reminder && isReminderTime(reminder.time)
    ? futureEventReminders({ id: '', dateKey: formatDate(date), title: '', calendar, schedule }, now).next().value
    : undefined;

  function dateLabel(value: SolarDate) {
    const moon = calendar === 'lunar' ? solarToLunar(value) : null;
    return moon
      ? `${formatDate(moon)}${moon.leap ? t(' nhuận', ' leap') : ''} ${t('ÂL', 'lunar')} · ${formatDate(value)} ${t('DL', 'Gregorian')}`
      : formatDate(value);
  }

  const leapOptions: { value: LeapPolicy; label: string }[] = [
    { value: 'regular', label: t('Tháng thường', 'Regular months') },
    { value: 'both', label: t('Tính cả tháng nhuận', 'Include leap months') },
  ];
  if (frequency === 'yearly') leapOptions.push({ value: 'leap-only', label: t('Chỉ tháng nhuận', 'Leap month only') });

  return (
    <View style={styles.section}>
      <Choices label={t('Lặp lại', 'Repeat')} value={frequency} disabled={saving}
        options={byFrequency.map((value) => ({ value, label: frequencyLabel(value, t) }))}
        onChange={(value) => onChange({
          ...schedule, frequency: value, leapPolicy: value !== 'yearly' && leapPolicy === 'leap-only' ? 'regular' : leapPolicy,
        })} />
      {repeat && lunar && (
        <Choices label={t('Tháng nhuận', 'Leap months')} value={leapPolicy} options={leapOptions} disabled={saving}
          onChange={(value) => onChange({ ...schedule, leapPolicy: value })} />
      )}
      {showShortMonth && (
        <Choices label={t('Khi tháng thiếu ngày đã chọn', 'When the month is shorter')} value={shortMonth} disabled={saving}
          options={[
            { value: 'last-day', label: t('Dùng ngày cuối tháng', 'Use the last day') },
            { value: 'skip', label: t('Bỏ qua tháng đó', 'Skip that month') },
          ]} onChange={(value) => onChange({ ...schedule, shortMonth: value })} />
      )}
      <ReminderFields label={t('Nhắc sự kiện', 'Event reminder')} reminder={reminder} hour={hour}
        minute={minute} saving={saving} onChange={(next) => onChange({ ...schedule, reminder: next })}
        onHour={onHour} onMinute={onMinute} />
      {(repeat || reminder) && (
        <View accessibilityLiveRegion="polite" style={[styles.preview, { borderColor: colors.border, backgroundColor: colors.soft }]}>
          {dates?.first && (
            <View style={styles.previewItem}>
              <Text style={[styles.label, { color: colors.text }]}>{t('Lần đầu diễn ra', 'First occurrence')}</Text>
              <Text style={[styles.caption, { color: colors.text }]}>{dateLabel(dates.first)}</Text>
            </View>
          )}
          {dates && (
            <View style={styles.previewItem}>
              <Text style={[styles.label, { color: colors.text }]}>{t('Lần lặp kế tiếp', 'Next repeat')}</Text>
              <Text style={[styles.caption, { color: colors.text }]}>{dates.next ? dateLabel(dates.next) :
                t('Không có lần lặp sắp tới trong phạm vi lịch.', 'No upcoming repeat in the supported calendar.')}</Text>
            </View>
          )}
          {reminder && isReminderTime(reminder.time) && (
            <View style={styles.previewItem}>
              <Text style={[styles.label, { color: colors.text }]}>{t('Lời nhắc kế tiếp', 'Next reminder')}</Text>
              <Text style={[styles.caption, { color: colors.text }]}>{nextReminder
                ? `${formatDate(nextReminder.day)} · ${reminder.time} (UTC+7)`
                : t('Không có giờ nhắc sắp tới.', 'No upcoming reminder time.')}</Text>
              {!!nextReminder && repeat && (
                <Text style={[styles.caption, { color: colors.muted }]}>
                  {t('Cho sự kiện ngày', 'For the event on')} {dateLabel(nextReminder.occurrence)}
                </Text>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

export function ReminderFields({ label, reminder, hour, minute, saving, onChange, onHour, onMinute }: {
  label: string;
  reminder?: EventReminder;
  hour: string;
  minute: string;
  saving: boolean;
  onChange: (reminder?: EventReminder) => void;
  onHour: (value: string) => void;
  onMinute: (value: string) => void;
}) {
  const { t, colors } = useAppTheme();
  return (
    <View style={[styles.reminder, { borderColor: colors.border }]}>
      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        <Switch accessibilityLabel={label} value={!!reminder} disabled={saving}
          trackColor={{ false: colors.border, true: colors.accent }}
          onValueChange={(enabled) => onChange(enabled ? defaultEventReminder : undefined)} />
      </View>
      {reminder && (
        <>
          <Choices label={t('Báo trước', 'Notify me')} value={reminder.daysBefore} disabled={saving}
            options={reminderLeadTimes.map((value) => ({ value, label: value === 0 ? t('Trong ngày', 'On the day') : t(`${value} ngày`, `${value} days before`) }))}
            onChange={(daysBefore) => onChange({ ...reminder, daysBefore })} />
          <View style={styles.group}>
            <Text style={[styles.label, { color: colors.text }]}>{t('Giờ nhắc · Việt Nam (UTC+7)', 'Reminder time · Vietnam (UTC+7)')}</Text>
            <View style={styles.time}>
              <TextInput accessibilityLabel={t('Giờ nhắc', 'Reminder hour')} value={hour} onChangeText={onHour}
                inputMode="numeric" maxLength={2} editable={!saving}
                style={[styles.number, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border }]} />
              <Text style={{ color: colors.muted }}>:</Text>
              <TextInput accessibilityLabel={t('Phút nhắc', 'Reminder minute')} value={minute} onChangeText={onMinute}
                inputMode="numeric" maxLength={2} editable={!saving}
                style={[styles.number, { color: colors.text, backgroundColor: colors.field, borderColor: colors.border }]} />
            </View>
            {!isReminderTime(reminder.time) && <Text style={[styles.caption, { color: colors.error }]}>{t('Giờ từ 00 đến 23, phút từ 00 đến 59.', 'Use hours 00–23 and minutes 00–59.')}</Text>}
          </View>
          {!supportsEventNotifications && (
            <Text style={[styles.caption, { color: colors.muted }]}>
              {t('Web xem trước lịch nhắc. Thông báo hiển thị trên bản cài Android hoặc iOS.', 'Web previews the reminder schedule. Notifications appear in the installed Android or iOS app.')}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  group: { gap: 5 },
  label: { fontSize: 13, fontWeight: '700' },
  caption: { fontSize: 13 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { flexGrow: 1, minHeight: 40, paddingHorizontal: 9, paddingVertical: 7, borderWidth: 1, borderRadius: radius.control, justifyContent: 'center', alignItems: 'center' },
  reminder: { gap: 8, borderTopWidth: 1, paddingTop: 4 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 42 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  number: { width: 54, minHeight: 42, textAlign: 'center', fontSize: 16, borderWidth: 1, borderRadius: radius.control },
  preview: { borderWidth: 1, borderRadius: radius.control, padding: 9, gap: 9 },
  previewItem: { gap: 3 },
});
