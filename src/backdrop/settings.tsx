import { launchImageLibraryAsync } from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Surface } from '../ui/primitives';
import { radius } from '../ui/shape';
import { useAppTheme } from '../ui/theme';
import { useBackdrops } from './provider';
import type { BackdropScope } from './scopes';

export function PhotoBackgroundControls({ scope, title }: { scope: BackdropScope; title?: string }) {
  const { colors, t } = useAppTheme();
  const { photos, loaded, setPhoto } = useBackdrops();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const running = useRef(false);
  const uri = photos[scope];
  const choose = uri ? t('Đổi ảnh', 'Change photo') : t('Chọn ảnh', 'Choose photo');

  async function change(remove: boolean) {
    if (!loaded || running.current) return;
    running.current = true;
    setBusy(true);
    setError(false);
    try {
      if (remove) {
        await setPhoto(scope, null);
      } else {
        const result = await launchImageLibraryAsync({ mediaTypes: ['images'] });
        if (!result.canceled && result.assets[0]) await setPhoto(scope, result.assets[0]);
      }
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
        <ActionButton label={busy ? t('Đang xử lý…', 'Working…') : choose} icon="image-outline" disabled={!loaded || busy}
          onPress={() => { void change(false); }} />
        {uri && <ActionButton label={t('Gỡ ảnh', 'Remove photo')} icon="close-outline" disabled={busy}
          onPress={() => { void change(true); }} />}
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
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  thumbnail: { width: '100%', maxWidth: 320, height: 84, borderRadius: radius.control },
});
