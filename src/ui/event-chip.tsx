import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text } from 'react-native';
import type { CalendarType } from '../calendar/events';
import type { Translate } from './language';
import { useAppTheme } from './theme';
import { radius } from './shape';

function eventSourceLabel(personal: boolean, t: Translate) {
  return personal ? t('Cá nhân', 'Personal') : t('Có sẵn', 'Built-in');
}

function EventSourceIcon({ personal, color }: { personal: boolean; color: string }) {
  return <Ionicons aria-hidden name={personal ? 'person-outline' : 'calendar-outline'} size={11} color={color} />;
}

export function EventSourceLabel({ personal }: { personal: boolean }) {
  const { colors, t } = useAppTheme();
  const color = personal ? colors.accent : colors.muted;
  return (
    <Text style={[styles.source, { color }]}>
      <EventSourceIcon personal={personal} color={color} /> {eventSourceLabel(personal, t)}
    </Text>
  );
}

export function EventChip({ title, calendar, personal, compact = false, singleLine = false }: {
  title: string; calendar: CalendarType; personal?: boolean; compact?: boolean; singleLine?: boolean;
}) {
  const { colors, t } = useAppTheme();
  const palette = colors.events[calendar];
  const characters = singleLine ? Array.from(title) : [];
  const label = characters.length > 20 ? characters.slice(0, 19).join('').trimEnd() + '…' : title;

  return (
    <Text
      accessibilityLabel={personal === undefined ? (label !== title ? title : undefined) : `${title} · ${eventSourceLabel(personal, t)}`}
      numberOfLines={compact || singleLine ? 1 : undefined}
      maxFontSizeMultiplier={compact ? 1.2 : undefined}
      style={[
        styles.chip,
        compact && styles.compact,
        singleLine && styles.singleLine,
        { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
      ]}
    >
      {personal !== undefined && <><EventSourceIcon personal={personal} color={palette.text} />{' '}</>}{label}
    </Text>
  );
}

const styles = StyleSheet.create({
  source: { fontSize: 11, fontWeight: '700' },
  chip: { alignSelf: 'flex-start', maxWidth: '100%', borderWidth: 1, borderRadius: radius.small, paddingHorizontal: 6, paddingVertical: 2, fontSize: 11, fontWeight: '700' },
  singleLine: { flexShrink: 1, minWidth: 0 },
  compact: { alignSelf: 'stretch', paddingHorizontal: 2, paddingVertical: 0, textAlign: 'center', fontSize: 9, lineHeight: 13, includeFontPadding: false },
});
