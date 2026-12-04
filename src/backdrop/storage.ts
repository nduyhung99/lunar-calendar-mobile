import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { prepareBackdrop } from './photo';
import { backdropDirectory, backdropStorageKey, type BackdropScope } from './scopes';

const directory = new Directory(Paths.document, backdropDirectory);

function storedFile(scope: BackdropScope, filename: string | null) {
  if (!filename || !new RegExp(`^${scope}-[a-z0-9-]+\\.jpg$`).test(filename)) return null;
  return new File(directory, filename);
}

function deleteCopy(file: File | null) {
  try {
    if (file?.exists) file.delete();
  } catch (error) {
    console.warn('Could not remove a previous calendar background', error);
  }
}

export async function readBackdrop(scope: BackdropScope) {
  const file = storedFile(scope, await AsyncStorage.getItem(backdropStorageKey(scope)));
  return file?.exists ? file.uri : null;
}

export async function writeBackdrop(scope: BackdropScope, asset: ImagePickerAsset | null) {
  const key = backdropStorageKey(scope);
  const previous = storedFile(scope, await AsyncStorage.getItem(key));
  if (!asset) {
    await AsyncStorage.removeItem(key);
    deleteCopy(previous);
    return null;
  }

  directory.create({ intermediates: true, idempotent: true });
  const filename = `${scope}-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
  const next = new File(directory, filename);
  const prepared = await prepareBackdrop(asset);
  const temporary = new File(prepared.uri);
  try {
    await temporary.move(next);
    await AsyncStorage.setItem(key, filename);
  } catch (error) {
    deleteCopy(next);
    deleteCopy(temporary);
    throw error;
  }
  deleteCopy(previous);
  return next.uri;
}
