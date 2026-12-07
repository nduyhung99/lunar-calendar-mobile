import AsyncStorage from '@react-native-async-storage/async-storage';
import { backdropScopes, backdropStorageKey } from '../backdrop/scopes';
import { recoverRestore } from './transaction';

export const APP_PREFERENCES_KEY = 'lunar-calendar.preferences.v1';
export const DAY_NOTES_KEY = 'lunar-calendar.day-notes.v1';

export const restoreKeys = [APP_PREFERENCES_KEY, DAY_NOTES_KEY, ...backdropScopes.map(backdropStorageKey)];

let queue: Promise<unknown> = Promise.resolve();
export function withDataStorage<T>(operation: () => Promise<T>): Promise<T> {
  const next = queue.then(async () => {
    await recoverRestore(AsyncStorage, restoreKeys);
    return operation();
  });
  queue = next.catch(() => {});
  return next;
}

type RestoreListener = (values: ReadonlyMap<string, string>) => void;
const listeners = new Set<RestoreListener>();

export function onDataRestored(listener: RestoreListener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function notifyDataRestored(values: ReadonlyMap<string, string>) {
  for (const listener of listeners) listener(values);
}
