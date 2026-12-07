import type { Language } from '../ui/language';
import type { DayNote } from './events';

export type ReminderStatus = 'idle' | 'ready' | 'syncing' | 'permission' | 'unavailable' | 'limited';
export const supportsEventNotifications = false;
export async function enableEventNotifications(_openSettings: boolean, _language: Language) {}
export async function syncEventNotifications(_notes: readonly DayNote[], _language: Language): Promise<ReminderStatus> {
  return 'idle';
}
