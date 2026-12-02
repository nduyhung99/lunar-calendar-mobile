import { StyleSheet, Text } from 'react-native';
import type { CalendarType } from '../calendar/events';
import { useAppTheme } from './theme';

export function EventChip({ title, calendar, compact = false }: {
  title: string; calendar: CalendarType; compact?: boolean;
}) {
  const { colors } = useAppTheme();
  const palette = colors.events[calendar];

  return (
    <Text
      numberOfLines={compact ? 1 : undefined}
      maxFontSizeMultiplier={compact ? 1.2 : undefined}
      style={[
        styles.chip,
        compact && styles.compact,
        { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
      ]}
    >
      {title}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', maxWidth: '100%', borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2, fontSize: 11, fontWeight: '700' },
  compact: { alignSelf: 'stretch', paddingHorizontal: 2, paddingVertical: 0, textAlign: 'center', fontSize: 9, lineHeight: 13, includeFontPadding: false },
});
