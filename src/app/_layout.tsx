import '../styles/global.css';
import '../widgets/widgetTaskHandler';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { initDb } from '../db/db';
import { useAppStore } from '../store';
import { View, Text } from 'react-native';
import * as Notifications from 'expo-notifications';
import { SidebarProvider } from '../components/Sidebar';
import OnboardingModal from '../components/OnboardingModal';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function Layout() {
  useEffect(() => {
    Notifications.requestPermissionsAsync();
  }, []);
  const { isDbReady, setDbReady, loadUserProfile } = useAppStore();

  useEffect(() => {
    async function setup() {
      try {
        await initDb();
        setDbReady(true);
      } catch (e) {
        console.error("DB Init error: ", e);
      }
    }
    setup();
  }, []);

  useEffect(() => {
    if (isDbReady) {
      loadUserProfile();
    }
  }, [isDbReady]);

  if (!isDbReady) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <Text className="text-text">Initializing OS...</Text>
      </View>
    );
  }

  return (
    <SidebarProvider>
      <Stack screenOptions={{ headerShown: false }} />
      <OnboardingModal />
    </SidebarProvider>
  );
}
