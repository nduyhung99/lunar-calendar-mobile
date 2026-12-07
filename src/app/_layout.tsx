import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { BackdropProvider } from '../backdrop/provider';
import { DayNotesProvider } from '../calendar/day-notes';
import { CalendarSelectionProvider } from '../calendar/selection';
import type { IconName } from '../ui/primitives';
import { AppThemeProvider, useAppTheme } from '../ui/theme';
import { useTabBarBottomInset } from '../ui/android-platform';
import { radius } from '../ui/shape';
import { WidgetSync } from '../widget/widget-sync';

function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    const { colors } = useAppTheme();
    return (
      <View style={[styles.tabIcon, focused && { backgroundColor: colors.soft }]}>
        <Ionicons name={focused ? active : inactive} color={focused ? colors.accent : colors.muted} size={20} />
      </View>
    );
  };
}

const calendarIcon = tabIcon('calendar', 'calendar-outline');
const convertIcon = tabIcon('swap-horizontal', 'swap-horizontal-outline');
const aboutIcon = tabIcon('information-circle', 'information-circle-outline');
const settingsIcon = tabIcon('settings', 'settings-outline');

function Navigation() {
  const { colors, loaded, t } = useAppTheme();
  const bottomInset = useTabBarBottomInset();
  const [fontsLoaded, fontError] = useFonts(Ionicons.font);

  if (!loaded || (!fontsLoaded && !fontError)) {
    return <View style={[styles.loading, { backgroundColor: colors.background }]}><ActivityIndicator color={colors.accent} /></View>;
  }

  return (
    <CalendarSelectionProvider>
      <WidgetSync />
      <StatusBar style={colors.dark ? 'light' : 'dark'} />
      <Tabs safeAreaInsets={{ bottom: bottomInset }} screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.surface, borderTopColor: colors.border, paddingTop: 4,
          ...(Platform.OS === 'android' ? { height: 54 + bottomInset, paddingBottom: bottomInset } : {}),
        },
      }}>
        <Tabs.Screen name="index" options={{ title: t('Lịch', 'Calendar'), tabBarIcon: calendarIcon }} />
        <Tabs.Screen name="convert" options={{ title: t('Đổi ngày', 'Convert'), tabBarIcon: convertIcon }} />
        <Tabs.Screen name="settings" options={{ title: t('Cài đặt', 'Settings'), tabBarIcon: settingsIcon }} />
        <Tabs.Screen name="about" options={{ title: t('Thông tin', 'About'), tabBarIcon: aboutIcon }} />
      </Tabs>
    </CalendarSelectionProvider>
  );
}

export default function RootLayout() {
  return <AppThemeProvider><BackdropProvider><DayNotesProvider><Navigation /></DayNotesProvider></BackdropProvider></AppThemeProvider>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabIcon: { width: 48, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  tabLabel: { fontSize: 11, fontWeight: '700' },
  tabItem: { maxWidth: 162.5, alignSelf: 'center' },
});
