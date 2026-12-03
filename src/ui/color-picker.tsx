import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useAppTheme } from './theme';
import { hexToHsv, hsvToHex, type Hsv } from './theme-colors';
import { radius } from './shape';

const clamp = (number: number) => Math.min(1, Math.max(0, number));
const hueSpectrum = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'] as const;
const horizontalStart = { x: 0, y: 0.5 };
const horizontalEnd = { x: 1, y: 0.5 };
const webTouchStyle = Platform.OS === 'web' ? { touchAction: 'none' } : {};

function ColorTrack({ label, height, onPoint, children }: {
  label: string;
  height: number;
  onPoint: (x: number, y: number) => void;
  children: ReactNode;
}) {
  const { t } = useAppTheme();
  const geometry = useRef({ width: 0, height });
  const origin = useRef({ x: 0, y: 0 });

  function select(x: number, y: number) {
    if (!geometry.current.width) return;
    onPoint(clamp(x / geometry.current.width), clamp(y / geometry.current.height));
  }

  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityHint={t('Chạm hoặc kéo để chọn. Bạn cũng có thể nhập mã màu HEX.', 'Tap or drag to choose. You can also enter a HEX code.')}
      onLayout={({ nativeEvent: { layout } }) => { geometry.current = layout; }}
      style={[styles.track, { height, ...webTouchStyle }]}
      onStartShouldSetResponder={() => true}
      onResponderGrant={({ nativeEvent }) => {
        const { locationX, locationY, pageX, pageY } = nativeEvent;
        origin.current = { x: pageX - locationX, y: pageY - locationY };
        select(locationX, locationY);
      }}
      onResponderMove={({ nativeEvent }) => select(nativeEvent.pageX - origin.current.x, nativeEvent.pageY - origin.current.y)}
      onResponderTerminationRequest={() => false}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>{children}</View>
    </View>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const { t } = useAppTheme();
  const [selection, setSelection] = useState(() => ({ hex: value, hsv: hexToHsv(value) }));
  const hsv = selection.hex === value ? selection.hsv : hexToHsv(value);
  const hue = hsvToHex({ hue: hsv.hue, saturation: 1, value: 1 });

  function pick(next: Hsv) {
    const hex = hsvToHex(next);
    setSelection({ hex, hsv: next });
    onChange(hex);
  }

  return (
    <View style={styles.picker}>
      <ColorTrack label={t('Độ bão hòa và độ sáng', 'Saturation and brightness')} height={122}
        onPoint={(x, y) => pick({ ...hsv, saturation: x, value: 1 - y })}>
        <LinearGradient colors={['#FFFFFF', hue]} start={horizontalStart} end={horizontalEnd} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['#00000000', '#000000']} style={StyleSheet.absoluteFill} />
        <View style={[styles.thumb, {
          left: `${hsv.saturation * 100}%`, top: `${(1 - hsv.value) * 100}%`, backgroundColor: value,
        }]} />
      </ColorTrack>
      <ColorTrack label={t('Dải màu', 'Hue spectrum')} height={32} onPoint={(x) => pick({ ...hsv, hue: x * 360 })}>
        <LinearGradient colors={hueSpectrum} start={horizontalStart} end={horizontalEnd} style={StyleSheet.absoluteFill} />
        <View style={[styles.thumb, { left: `${hsv.hue / 3.6}%`, top: '50%', backgroundColor: hue }]} />
      </ColorTrack>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 8 },
  track: { borderRadius: radius.control, overflow: 'hidden', borderWidth: 1, borderColor: '#8192B34D' },
  thumb: { position: 'absolute', width: 17, height: 17, marginLeft: -8.5, marginTop: -8.5, borderWidth: 2.5,
    borderColor: '#FFFFFF', borderRadius: 12, shadowColor: '#000000', shadowOpacity: 0.8, shadowRadius: 2, elevation: 3 },
});
