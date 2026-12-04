import AsyncStorage from '@react-native-async-storage/async-storage';
import { createPhoto, discardPhoto, resolvePhoto } from './files';
import { backdropStorageKey, restoreBackdrop, type Backdrop, type BackdropChange, type BackdropRecord, type BackdropScope } from './scopes';

async function readRecord(scope: BackdropScope, legacyEnabled: boolean) {
  const raw = await AsyncStorage.getItem(backdropStorageKey(scope));
  return restoreBackdrop(raw, legacyEnabled);
}

function renderedBackdrop(scope: BackdropScope, { photo, enabled, primary }: BackdropRecord): Backdrop {
  const uri = resolvePhoto(scope, photo);
  return { uri, enabled: !!uri && enabled, primary };
}

export async function readBackdrop(scope: BackdropScope, legacyEnabled: boolean) {
  const key = backdropStorageKey(scope);
  const raw = await AsyncStorage.getItem(key);
  const record = restoreBackdrop(raw, legacyEnabled);
  if (raw && !raw.startsWith('{')) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(record));
    } catch (error) {
      console.warn('Could not migrate a saved calendar background', error);
    }
  }
  return renderedBackdrop(scope, record);
}

export async function writeBackdrop(scope: BackdropScope, change: BackdropChange, legacyEnabled: boolean) {
  const previous = await readRecord(scope, legacyEnabled);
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
