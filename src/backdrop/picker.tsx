import { launchImageLibraryAsync } from 'expo-image-picker';
import { useRef } from 'react';
import { ActionButton } from '../ui/primitives';
import type { BackdropAsset } from './scopes';

export type BackdropPickerProps = {
  label: string;
  disabled: boolean;
  onPhoto: (asset: BackdropAsset) => Promise<void>;
  onError: () => void;
};

export function BackdropPicker({ label, disabled, onPhoto, onError }: BackdropPickerProps) {
  const running = useRef(false);
  async function pick() {
    if (running.current) return;
    running.current = true;
    try {
      const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (!result.canceled && result.assets[0]) await onPhoto(result.assets[0]);
    } catch {
      onError();
    } finally {
      running.current = false;
    }
  }
  return <ActionButton label={label} icon="image-outline" disabled={disabled} onPress={() => { void pick(); }} />;
}
