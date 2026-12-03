import Ionicons from '@expo/vector-icons/Ionicons';
import * as Application from 'expo-application';
import * as Clipboard from 'expo-clipboard';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import project from '../../package.json';
import { canDownloadApk, downloadApk } from '../ui/android-platform';
import { ActionButton, BrandHeader, Screen, Surface, type IconName } from '../ui/primitives';
import { radius } from '../ui/shape';
import { useAppTheme } from '../ui/theme';

const androidRelease = 'android-apk';
const repository = 'https://github.com/nduyhung99/lunar-calendar-mobile';

function publicLink(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const installers = [
  { name: 'Android', icon: 'logo-android', workflow: 'build-android.yml',
    installUrl: publicLink(process.env.EXPO_PUBLIC_ANDROID_INSTALL_URL) ?? `${repository}/releases/download/${androidRelease}/lunar-calendar.apk` },
  { name: 'iOS', icon: 'logo-apple', workflow: 'build-ios.yml',
    installUrl: publicLink(process.env.EXPO_PUBLIC_IOS_INSTALL_URL) },
] as const satisfies readonly { name: 'Android' | 'iOS'; icon: IconName; workflow: string; installUrl: string | null }[];

export default function AboutScreen() {
  const { colors, t } = useAppTheme();
  const [message, setMessage] = useState<'copied' | 'copyError' | 'linkError' | 'downloading' | 'unavailable' | 'downloadError' | 'permission' | null>(null);
  const [downloading, setDownloading] = useState(false);
  const native = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
  const version = (native ? Application.nativeApplicationVersion : null) ?? Constants.expoConfig?.version ?? project.version;
  const build = native ? Application.nativeBuildVersion : null;
  const platform = Platform.OS === 'android' ? 'Android' : Platform.OS === 'ios' ? 'iOS' : 'Web';
  const facts = [
    { label: t('Phiên bản', 'Version'), value: version },
    { label: t('Nền tảng', 'Platform'), value: platform },
    ...(build ? [{ label: t('Số bản dựng', 'Build number'), value: build }] : []),
    { label: 'Expo SDK', value: project.dependencies.expo.replace(/^~?(\d+).*$/, '$1') },
  ];

  async function open(url: string) {
    setMessage(null);
    try {
      await Linking.openURL(url);
    } catch {
      setMessage('linkError');
    }
  }

  async function copy(url: string) {
    setMessage(null);
    try {
      setMessage(await Clipboard.setStringAsync(url) ? 'copied' : 'copyError');
    } catch {
      setMessage('copyError');
    }
  }

  async function install(name: 'Android' | 'iOS', url: string) {
    if (!canDownloadApk || name !== 'Android' || !new URL(url).pathname.toLowerCase().endsWith('.apk')) {
      await open(url);
      return;
    }

    setDownloading(true);
    setMessage(null);
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (response.status === 404) {
        setMessage('unavailable');
        return;
      }
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
        setMessage('downloadError');
        return;
      }
      setMessage(await downloadApk(url) ? 'downloading' : 'permission');
    } catch {
      setMessage('downloadError');
    } finally {
      setDownloading(false);
    }
  }

  const messages = {
    copied: t('Đã sao chép liên kết cài đặt.', 'Installation link copied.'),
    copyError: t('Không thể sao chép liên kết.', 'Could not copy the link.'),
    linkError: t('Không thể mở liên kết.', 'Could not open the link.'),
    downloading: t('Đã bắt đầu tải APK vào thư mục Tải xuống.', 'APK download started in the Downloads folder.'),
    unavailable: t('Chưa có APK công khai để tải.', 'No public APK is available yet.'),
    downloadError: t('Không thể tải APK. Vui lòng thử lại.', 'Could not download the APK. Try again.'),
    permission: t('Cần quyền lưu tệp để tải APK trên thiết bị này.', 'File storage permission is required on this device.'),
  };

  return (
    <Screen>
      <BrandHeader title={t('Thông tin', 'About')} subtitle={t('Phiên bản và bản cài đặt', 'Version and installers')} icon="information-circle-outline" />

      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Lịch Âm', 'Lunar Calendar')}</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          {t('Lịch Việt Nam, đổi ngày âm dương và ghi chú sự kiện dùng được khi ngoại tuyến.',
            'Vietnamese calendar, lunar–Gregorian conversion, and event notes are available offline.')}
        </Text>
        <View style={[styles.factList, { borderColor: colors.border }]}>
          {facts.map(({ label, value }) => (
            <View key={label} style={styles.fact}>
              <Text style={[styles.body, { color: colors.muted }]}>{label}</Text>
              <Text selectable style={[styles.value, { color: colors.text }]}>{value}</Text>
            </View>
          ))}
        </View>
        <ActionButton label={t('Mã nguồn trên GitHub', 'Source on GitHub')} icon="logo-github" onPress={() => { void open(repository); }} />
      </Surface>

      <Surface style={styles.card}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('Bản cài đặt', 'Installers')}</Text>
        <Text style={[styles.body, { color: colors.muted }]}>
          {t('Nút tạo bản cài mở GitHub Actions. Người có quyền ghi vào repo chọn Run workflow rồi lấy liên kết bản dựng ở mục Summary.',
            'Build buttons open GitHub Actions. People with repository write access can choose Run workflow and find the build link in Summary.')}
        </Text>
        {installers.map(({ name, icon, workflow, installUrl }) => (
          <View key={name} style={[styles.installer, { backgroundColor: colors.field, borderColor: colors.border }]}>
            <View style={styles.platform}>
              <Ionicons name={icon} color={colors.accent} size={20} />
              <Text accessibilityRole="header" style={[styles.platformName, { color: colors.text }]}>{name}</Text>
            </View>
            <Text style={[styles.body, { color: colors.muted }]}>
              {name === 'Android'
                ? t('Tạo tệp APK đã ký để tải và chia sẻ.', 'Build a signed APK for download and sharing.')
                : t('Cài thử trên thiết bị đã đăng ký hoặc tạo tệp IPA để gửi lên TestFlight.',
                  'Install on registered devices, or build an IPA for submission to TestFlight.')}
            </Text>
            <ActionButton primary icon="build-outline" label={t(`Tạo bản cài ${name}`, `Build ${name} installer`)}
              onPress={() => { void open(`${repository}/actions/workflows/${workflow}`); }} />
            {installUrl && (
              <View style={styles.actions}>
                <View style={styles.linkButton}>
                  <ActionButton
                    label={name === 'Android' ? t('Tải APK', 'Download APK') : t('Mở bản cài', 'Open installer')}
                    icon="download-outline" disabled={name === 'Android' && downloading}
                    onPress={() => { void install(name, installUrl); }} />
                </View>
                <View style={styles.linkButton}>
                  <ActionButton label={t('Sao chép liên kết', 'Copy link')} icon="copy-outline" onPress={() => { void copy(installUrl); }} />
                </View>
              </View>
            )}
          </View>
        ))}
        {message && <Text accessibilityLiveRegion="polite"
          style={[styles.body, { color: message === 'copied' || message === 'downloading' ? colors.accent : colors.error }]}>{messages[message]}</Text>}
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, gap: 10 },
  title: { fontSize: 20, fontWeight: '800' },
  body: { fontSize: 13, lineHeight: 19 },
  factList: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 8, gap: 6 },
  fact: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  value: { fontSize: 14, fontWeight: '700' },
  installer: { gap: 8, borderWidth: 1, borderRadius: radius.control, padding: 10 },
  platform: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  platformName: { fontSize: 16, fontWeight: '800' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  linkButton: { flexGrow: 1 },
});
