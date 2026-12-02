import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandHeader, Screen, Surface, type IconName } from '../ui/primitives';
import { accents, useAppTheme, type Accent, type Appearance } from '../ui/theme';

const appearances: { key: Appearance; title: string; icon: IconName }[] = [
  { key: 'system', title: 'Theo hệ thống', icon: 'phone-portrait-outline' },
  { key: 'light', title: 'Sáng', icon: 'sunny-outline' },
  { key: 'dark', title: 'Tối', icon: 'moon-outline' },
];

export default function SettingsScreen() {
  const { appearance, accent, colors, update, storageError } = useAppTheme();

  return (
    <Screen>
      <BrandHeader title="Giao diện" subtitle="Chế độ hiển thị và màu nhấn" icon="color-palette-outline" />
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Chế độ hiển thị</Text>
        <View style={styles.options}>
          {appearances.map(({ key, title, icon }) => {
            const active = key === appearance;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={title}
                aria-checked={active}
                onPress={() => update({ appearance: key })}
                style={[styles.row, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}
              >
                <Ionicons name={icon} size={20} color={active ? colors.accent : colors.muted} />
                <Text style={[styles.rowLabel, { color: colors.text }]}>{title}</Text>
                <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={active ? colors.accent : colors.faint} />
              </Pressable>
            );
          })}
        </View>
      </Surface>
      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Màu nhấn</Text>
        <View style={styles.swatchGrid}>
          {(Object.keys(accents) as Accent[]).map((key) => {
            const active = key === accent;
            const option = accents[key];
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                aria-checked={active}
                onPress={() => update({ accent: key })}
                style={[styles.swatchButton, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.soft : colors.field }]}
              >
                <View style={[styles.swatch, { backgroundColor: option.main }]}>
                  {active && <Ionicons name="checkmark" color="#FFFFFF" size={15} />}
                </View>
                <Text style={[styles.swatchLabel, { color: colors.text }]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Surface>
      {storageError && <Text accessibilityRole="alert" style={[styles.warning, { color: colors.error }]}>Không thể truy cập cài đặt đã lưu trên thiết bị.</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  options: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 13, minHeight: 48, paddingVertical: 9, paddingHorizontal: 12, gap: 10 },
  rowLabel: { fontSize: 14, fontWeight: '700', flex: 1 },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchButton: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 13, minHeight: 48, paddingHorizontal: 9, paddingVertical: 8, gap: 7 },
  swatch: { width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  swatchLabel: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  warning: { fontSize: 13, fontWeight: '600' },
});
