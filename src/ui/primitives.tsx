import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from './theme';
import { radius } from './shape';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, compact && styles.compactContent]}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function BrandHeader({ title, subtitle, icon = 'moon', action }: {
  title: string; subtitle: string; icon?: IconName; action?: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.header}>
      <View style={[styles.brand, { backgroundColor: colors.solid }]}>
        <Ionicons name={icon} size={23} color={colors.onSolid} />
      </View>
      <View style={styles.headerText}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>
      </View>
      {action}
    </View>
  );
}

export function Surface({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { colors } = useAppTheme();
  return <View style={[styles.surface, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
}

export function IconButton({ icon, label, onPress, disabled }: {
  icon: IconName; label: string; onPress: () => void; disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { borderColor: colors.border, backgroundColor: colors.field }, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

export function ActionButton({ label, icon, onPress, disabled, primary = false }: {
  label: string; icon?: IconName; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  const { colors } = useAppTheme();
  const ink = primary ? colors.onSolid : colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.action, { backgroundColor: primary ? colors.solid : colors.soft }, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {icon && <Ionicons aria-hidden name={icon} size={17} color={ink} />}
      <Text style={[styles.actionLabel, { color: ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignSelf: 'center', width: '100%', maxWidth: 650, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, gap: 16 },
  compactContent: { paddingTop: 10, paddingBottom: 12, gap: 9 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 2 },
  brand: { width: 44, height: 44, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.8 },
  subtitle: { fontSize: 12, fontWeight: '500', marginTop: 1 },
  surface: { borderRadius: radius.panel, borderWidth: 1 },
  iconButton: { width: 44, height: 44, borderWidth: 1, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  action: { minHeight: 44, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, gap: 7 },
  actionLabel: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
});
