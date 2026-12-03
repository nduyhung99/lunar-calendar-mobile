import { requireOptionalNativeModule } from 'expo';
import { useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const lunarAndroid = Platform.OS === 'android' ? requireOptionalNativeModule<{
  downloadApk(url: string): Promise<void>;
  navigationBarInset(): Promise<number | null>;
}>('LunarAndroid') : null;

export const canDownloadApk = lunarAndroid !== null;

export async function downloadApk(url: string) {
  if (!lunarAndroid) return false;
  if (Number(Platform.Version) <= 28) {
    const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
    if (permission !== PermissionsAndroid.RESULTS.GRANTED) return false;
  }
  await lunarAndroid.downloadApk(url);
  return true;
}

export function useTabBarBottomInset() {
  const { bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [nativeBottom, setNativeBottom] = useState(0);
  useEffect(() => {
    if (!lunarAndroid) return;
    let active = true;
    const refresh = async () => {
      try {
        const inset = await lunarAndroid.navigationBarInset();
        if (active && inset !== null) setNativeBottom(inset);
      } catch {
        // The safe-area inset is still available if the native window is not ready.
      }
    };
    const initial = requestAnimationFrame(() => { void refresh(); });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      active = false;
      cancelAnimationFrame(initial);
      subscription.remove();
    };
  }, [width, height, bottom]);

  return Math.max(bottom, nativeBottom);
}
