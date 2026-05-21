import 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { getDatabase } from '../src/data/db/database';
import { requestNotificationPermissions } from '../src/services/notifications';

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await getDatabase();
        if (mounted) setDbReady(true);
        if (Platform.OS !== 'web') {
          await requestNotificationPermissions();
        }
      } catch (e) {
        if (mounted) {
          setDbError(e instanceof Error ? e.message : 'Ошибка БД');
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (dbError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text>Ошибка инициализации: {dbError}</Text>
      </View>
    );
  }

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 12 }}>Загрузка…</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: true }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="scan" options={{ title: 'Сканирование' }} />
        <Stack.Screen name="preview" options={{ title: 'Кадры чека' }} />
        <Stack.Screen name="confirm" options={{ title: 'Подтверждение' }} />
        <Stack.Screen
          name="product/[id]"
          options={{ title: 'Товар' }}
        />
      </Stack>
    </>
  );
}
