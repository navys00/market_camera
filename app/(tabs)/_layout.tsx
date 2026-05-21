import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1a1a2e',
        headerStyle: { backgroundColor: '#f5f5f5' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Товары', tabBarLabel: 'Товары' }}
      />
      <Tabs.Screen
        name="compare"
        options={{ title: 'Сравнение', tabBarLabel: 'Сравнение' }}
      />
      <Tabs.Screen
        name="stores"
        options={{ title: 'Магазины', tabBarLabel: 'Магазины' }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Настройки', tabBarLabel: 'Настройки' }}
      />
    </Tabs>
  );
}
