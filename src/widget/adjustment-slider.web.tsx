import { useAppTheme } from '../ui/theme';
import type { AdjustmentSliderProps } from './adjustment-slider';

export function AdjustmentSlider({ label, min, max, value, onCommit }: AdjustmentSliderProps) {
  const { colors } = useAppTheme();
  return (
    <input type="range" aria-label={label} min={min} max={max} step={1} value={value}
      onChange={(event) => onCommit(Number(event.currentTarget.value))}
      style={{ width: '100%', height: 36, margin: 0, accentColor: colors.accent }} />
  );
}
