import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import type { Language } from '../ui/language';
import { futureEventReminders } from './event-schedule';
import type { DayNote } from './events';
import { formatDate, solarToLunar } from './lunar';
import type { ReminderStatus } from './reminders';

export const supportsEventNotifications = true;
const prefix = 'lunar-calendar:event:';
const channelId = 'calendar-event-reminders';
const slotLimit = 60;
const occurrencesPerEvent = 12;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

function permitsNotifications(status: Notifications.NotificationPermissionsStatus) {
  return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL
    || status.ios?.status === IosAuthorizationStatus.EPHEMERAL;
}

async function ensureChannel(language: Language) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channelId, {
      name: language === 'vi' ? 'Nhắc sự kiện lịch' : 'Calendar event reminders',
      importance: AndroidImportance.HIGH,
    });
  }
}

export async function enableEventNotifications(openSettings: boolean, language: Language) {
  await ensureChannel(language);
  const current = await Notifications.getPermissionsAsync();
  if (permitsNotifications(current)) {
    if (openSettings) await Linking.openSettings();
    return;
  }
  if (current.canAskAgain) await Notifications.requestPermissionsAsync();
  else if (openSettings) await Linking.openSettings();
}

export async function syncEventNotifications(notes: readonly DayNote[], language: Language): Promise<ReminderStatus> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const managed = scheduled.filter(({ identifier }) => identifier.startsWith(prefix));
  const requested = notes.filter(({ schedule }) => schedule?.reminder);
  if (requested.length === 0) {
    await Promise.all(managed.map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier)));
    return 'idle';
  }

  await ensureChannel(language);
  if (!permitsNotifications(await Notifications.getPermissionsAsync())) {
    await Promise.all(managed.map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier)));
    return 'permission';
  }
  if (Platform.OS === 'android'
    && (await Notifications.getNotificationChannelAsync(channelId))?.importance === AndroidImportance.NONE) {
    return 'permission';
  }

  const now = new Date();
  const reminders = requested.flatMap((note) => {
    const next = [];
    for (const reminder of futureEventReminders(note, now)) {
      next.push({ ...reminder, note });
      if (next.length === occurrencesPerEvent) break;
    }
    return next;
  }).sort((a, b) => a.timestamp - b.timestamp || a.note.id.localeCompare(b.note.id));

  const limit = Platform.OS === 'ios' ? Math.max(0, slotLimit - (scheduled.length - managed.length)) : slotLimit;
  const queue = new Map(reminders.slice(0, limit).map(({ note, timestamp, occurrence }) => {
    const date = formatDate(occurrence);
    const lunar = note.calendar === 'lunar' ? solarToLunar(occurrence) : null;
    const lunarDate = lunar ? `${formatDate(lunar)}${lunar.leap ? (language === 'vi' ? ' nhuận' : ' leap') : ''}` : null;
    const body = lunarDate
      ? language === 'vi' ? `${lunarDate} âm lịch · ${date} dương lịch` : `${lunarDate} lunar · ${date} Gregorian`
      : language === 'vi' ? `${date} dương lịch` : `${date} Gregorian`;
    const identifier: string = `${prefix}${note.id}:${timestamp}`;
    return [identifier, { title: note.title, body, date, timestamp }] as const;
  }));

  for (const { identifier, content } of managed) {
    const next = queue.get(identifier);
    if (next && content.title === next.title && content.body === next.body) queue.delete(identifier);
    else await Notifications.cancelScheduledNotificationAsync(identifier);
  }

  for (const [identifier, { timestamp, title, body, date }] of queue) {
    if (timestamp <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title, body, sound: 'default', data: { date } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: timestamp, channelId },
    });
  }
  return limit === 0 && reminders.length > 0 ? 'limited' : 'ready';
}
