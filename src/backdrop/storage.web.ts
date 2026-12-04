import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ImagePickerAsset } from 'expo-image-picker';
import { prepareBackdrop } from './photo';
import { backdropStorageKey, type BackdropScope } from './scopes';

export async function readBackdrop(scope: BackdropScope) {
  const saved = await AsyncStorage.getItem(backdropStorageKey(scope));
  return saved?.startsWith('data:image/jpeg;base64,') ? saved : null;
}

export async function writeBackdrop(scope: BackdropScope, asset: ImagePickerAsset | null) {
  const key = backdropStorageKey(scope);
  if (!asset) {
    await AsyncStorage.removeItem(key);
    return null;
  }
  const image = await prepareBackdrop(asset, true);
  if (!image.base64) throw new Error('Calendar background could not be converted to JPEG');
  const uri = `data:image/jpeg;base64,${image.base64}`;
  await AsyncStorage.setItem(key, uri);
  return uri;
}
