import { useRef, useState } from 'react';
import { Image, StyleSheet, Switch, Text, View } from 'react-native';
import { ActionButton, Surface } from '../ui/primitives';
import { radius } from '../ui/shape';
import { useAppTheme } from '../ui/theme';
import { BackdropPicker } from './picker';
import { useBackdrops } from './provider';
import type { BackdropChange, BackdropScope } from './scopes';

export function PhotoBackgroundControls({ scope, title }: { scope: BackdropScope; title?: string }) {
  const { colors, t } = useAppTheme();
  const { backdrops, loaded, updateBackdrop } = useBackdrops();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const running = useRef(false);
  const { uri, enabled, primary } = backdrops[scope];
  const choose = uri ? t('Đổi ảnh', 'Change photo') : t('Chọn ảnh', 'Choose photo');

  async function change(next: BackdropChange) {
    if (!loaded || running.current) return;
    running.current = true;
    setBusy(true);
    setError(false);
    try {
      await updateBackdrop(scope, next);
    } catch {
      setError(true);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.controls}>
      {title && <Text accessibilityRole="header" style={[styles.label, { color: colors.text }]}>{title}</Text>}
      {title && uri && <Image aria-hidden source={{ uri }} resizeMode="cover" style={styles.thumbnail} />}
      <View style={styles.buttons}>
        <BackdropPicker label={busy ? t('Đang xử lý…', 'Working…') : choose} disabled={!loaded || busy}
          onPhoto={(asset) => change({ asset })} onError={() => setError(true)} />
        {uri && <ActionButton label={t('Gỡ ảnh', 'Remove photo')} icon="close-outline" disabled={busy}
          onPress={() => { void change({ asset: null }); }} />}
      </View>
      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: colors.text }]}>{t('Dùng ảnh nền', 'Use background photo')}</Text>
        <Switch accessibilityLabel={t('Dùng ảnh nền', 'Use background photo')} value={enabled} disabled={!uri || busy}
          trackColor={{ false: colors.border, true: colors.accent }} onValueChange={(value) => { void change({ enabled: value }); }} />
      </View>
      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: colors.text }]}>{t('Dùng ảnh làm nền chính', 'Use photo as the main background')}</Text>
        <Switch accessibilityLabel={t('Dùng ảnh làm nền chính', 'Use photo as the main background')} value={primary} disabled={!uri || !enabled || busy}
          trackColor={{ false: colors.border, true: colors.accent }} onValueChange={(value) => { void change({ primary: value }); }} />
      </View>
      {error && <Text accessibilityRole="alert" style={[styles.label, { color: colors.error }]}>
        {t('Không thể cập nhật ảnh nền. Vui lòng thử lại.', 'Could not update the background photo. Try again.')}
      </Text>}
    </View>
  );
}

export function CalendarPhotoSettings() {
  const { colors, t } = useAppTheme();
  return (
    <Surface style={styles.card}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Ảnh nền khung ngày', 'Calendar background photos')}</Text>
      <PhotoBackgroundControls scope="month" title={t('Theo tháng', 'Month view')} />
      <PhotoBackgroundControls scope="day" title={t('Theo ngày', 'Day view')} />
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 14 },
  title: { fontSize: 20, fontWeight: '800' },
  controls: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36, gap: 8 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  thumbnail: { width: '100%', maxWidth: 320, height: 84, borderRadius: radius.control },
});
