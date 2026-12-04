import Slider from '@react-native-community/slider';
import { useAppTheme } from '../ui/theme';

export type AdjustmentSliderProps = {
  label: string;
  min: number;
  max: number;
  value: number;
  onPreview: (value: number) => void;
  onCommit: (value: number) => void;
};

export function AdjustmentSlider({ label, min, max, value, onPreview, onCommit }: AdjustmentSliderProps) {
  const { colors } = useAppTheme();
  return (
    <Slider accessibilityLabel={label} minimumValue={min} maximumValue={max} step={1} value={value}
      minimumTrackTintColor={colors.accent} maximumTrackTintColor={colors.border} thumbTintColor={colors.accent}
      onValueChange={onPreview} onSlidingComplete={onCommit} style={{ height: 36 }} />
  );
}
