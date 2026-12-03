import { StyleSheet, Text } from 'react-native';
import type { CalendarType } from '../calendar/events';
import { useAppTheme } from './theme';
import { radius } from './shape';

export function EventChip({ title, calendar, compact = false, singleLine = false }: {
  title: string; calendar: CalendarType; compact?: boolean; singleLine?: boolean;
}) {
  const { colors } = useAppTheme();
  const palette = colors.events[calendar];
  const characters = singleLine ? Array.from(title) : [];
  const label = characters.length > 20 ? characters.slice(0, 19).join('').trimEnd() + '…' : title;

  return (
    <Text
      accessibilityLabel={label !== title ? title : undefined}
      numberOfLines={compact || singleLine ? 1 : undefined}
      maxFontSizeMultiplier={compact ? 1.2 : undefined}
      style={[
        styles.chip,
        compact && styles.compact,
        singleLine && styles.singleLine,
        { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
      ]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', maxWidth: '100%', borderWidth: 1, borderRadius: radius.small, paddingHorizontal: 6, paddingVertical: 2, fontSize: 11, fontWeight: '700' },
  singleLine: { flexShrink: 1, minWidth: 0 },
  compact: { alignSelf: 'stretch', paddingHorizontal: 2, paddingVertical: 0, textAlign: 'center', fontSize: 9, lineHeight: 13, includeFontPadding: false },
});
