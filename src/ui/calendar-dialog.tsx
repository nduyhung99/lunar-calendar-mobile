import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from './primitives';
import { useAppTheme } from './theme';
import { radius } from './shape';

export function CalendarDialog({ title, label = title, subtitle, closeLabel, busy, expanded, onClose, children, footer }: {
  title: string;
  label?: string;
  subtitle?: string;
  closeLabel: string;
  busy?: boolean;
  expanded?: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  function close() {
    if (!busy) onClose();
  }

  return (
    <Modal visible transparent aria-label={label} animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 12 }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} focusable={false} importantForAccessibility="no" />
        <View accessibilityViewIsModal style={[styles.panel, expanded && styles.expandedPanel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
              {subtitle && <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>}
            </View>
            <IconButton icon="close" label={closeLabel} onPress={close} disabled={busy} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={[styles.scroll, expanded && styles.expandedScroll]} contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
          {footer && <View style={[styles.footer, { borderTopColor: colors.border }]}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#0B142D91', justifyContent: 'flex-end', paddingHorizontal: 12 },
  panel: { width: '100%', maxWidth: 530, maxHeight: '90%', alignSelf: 'center', borderWidth: 1, borderRadius: radius.panel, overflow: 'hidden' },
  expandedPanel: { height: '90%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, paddingBottom: 10 },
  headerText: { flex: 1, gap: 3 },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 13 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  expandedScroll: { flexGrow: 1 },
  body: { padding: 16, paddingTop: 4, gap: 10 },
  footer: { padding: 12, borderTopWidth: 1 },
});
