import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { radius } from '../ui/shape';
import { useAppTheme } from '../ui/theme';
import type { BackdropPickerProps } from './picker';

export function BackdropPicker({ label, disabled, onPhoto, onError }: BackdropPickerProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const blocked = disabled || preparing;

  async function pick(file: File) {
    setPreparing(true);
    const uri = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = uri;
      await image.decode();
      await onPhoto({ uri, width: image.naturalWidth, height: image.naturalHeight });
    } catch {
      onError();
    } finally {
      URL.revokeObjectURL(uri);
      setPreparing(false);
    }
  }

  return (
    <label style={{
      position: 'relative', display: 'inline-flex', minHeight: 44, alignItems: 'center', gap: 7,
      padding: '0 12px', borderRadius: radius.control, background: colors.soft, color: colors.accent,
      opacity: blocked ? 0.4 : 1, outline: focused ? `2px solid ${colors.accent}` : undefined,
      outlineOffset: 2, fontSize: 13, fontWeight: 700,
    }}>
      <Ionicons name="image-outline" size={17} color={colors.accent} aria-hidden />
      {label}
      <input type="file" aria-label={label} accept="image/*" disabled={blocked}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onChange={({ currentTarget }) => {
          const file = currentTarget.files?.[0];
          currentTarget.value = '';
          if (file) void pick(file);
        }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: blocked ? 'default' : 'pointer' }} />
    </label>
  );
}
