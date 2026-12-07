import AsyncStorage from '@react-native-async-storage/async-storage';
import { createPhoto, discardPhoto, resolvePhoto } from './files';
import { backdropStorageKey, restoreBackdrop, type Backdrop, type BackdropChange, type BackdropRecord, type BackdropScope } from './scopes';

async function storedRecord(scope: BackdropScope) {
  const own = await AsyncStorage.getItem(backdropStorageKey(scope));
  const inherited = own === null && (scope === 'calendarWide' || scope === 'calendarCompact');
  const raw = inherited ? await AsyncStorage.getItem(backdropStorageKey('widget')) : own;
  return { raw, inherited };
}

export function renderedBackdrop(scope: BackdropScope, { photo, enabled, primary }: BackdropRecord): Backdrop {
  const uri = resolvePhoto(scope, photo);
  return { uri, enabled: !!uri && enabled, primary };
}

export async function readBackdropRecord(scope: BackdropScope, legacyEnabled: boolean) {
  const { raw } = await storedRecord(scope);
  return restoreBackdrop(raw, legacyEnabled);
}

export async function readBackdrop(scope: BackdropScope, legacyEnabled: boolean) {
  const key = backdropStorageKey(scope);
  const { raw, inherited } = await storedRecord(scope);
  const record = restoreBackdrop(raw, legacyEnabled);
  if (raw && (inherited || !raw.startsWith('{'))) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(record));
    } catch (error) {
      console.warn('Could not migrate a saved calendar background', error);
    }
  }
  return renderedBackdrop(scope, record);
}

export async function writeBackdrop(scope: BackdropScope, change: BackdropChange, legacyEnabled: boolean) {
  const { raw } = await storedRecord(scope);
  const previous = restoreBackdrop(raw, legacyEnabled);
  const next = { ...previous };
  if ('asset' in change) {
    next.photo = change.asset ? await createPhoto(scope, change.asset) : null;
    next.enabled = next.photo !== null;
  } else {
    Object.assign(next, change);
  }
  const replaced = next.photo !== previous.photo;
  try {
    await AsyncStorage.setItem(backdropStorageKey(scope), JSON.stringify(next));
  } catch (error) {
    if (replaced) discardPhoto(scope, next.photo);
    throw error;
  }
  if (replaced) discardPhoto(scope, previous.photo);
  return renderedBackdrop(scope, next);
}
