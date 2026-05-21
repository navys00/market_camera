import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  Share,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useSettingsStore } from '../../src/store/settingsStore';
import { clearAllData } from '../../src/data/db/database';
import { exportAllData } from '../../src/data/repositories/receiptRepository';
import { testCrash } from '../../src/services/analytics';
import Constants from 'expo-constants';

export default function SettingsScreen() {
  const {
    priceThresholdPercent,
    notificationsEnabled,
    setPriceThreshold,
    setNotificationsEnabled,
  } = useSettingsStore();
  const [thresholdText, setThresholdText] = useState(
    String(priceThresholdPercent)
  );

  const exportJson = async () => {
    const data = await exportAllData();
    const path = `${FileSystem.cacheDirectory}receipt_export_${Date.now()}.json`;
    await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(path, { mimeType: 'application/json' });
    } else {
      await Share.share({ message: JSON.stringify(data) });
    }
  };

  const wipe = () => {
    Alert.alert('Удалить все данные?', 'Действие необратимо', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await clearAllData();
          Alert.alert('Готово', 'Все данные удалены');
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Порог уведомления о цене (%)</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={thresholdText}
        onChangeText={setThresholdText}
        onBlur={() => {
          const n = parseInt(thresholdText, 10);
          if (n > 0 && n < 100) setPriceThreshold(n);
        }}
      />

      <Pressable
        style={styles.row}
        onPress={() => setNotificationsEnabled(!notificationsEnabled)}
      >
        <Text>Уведомления</Text>
        <Text>{notificationsEnabled ? 'Вкл' : 'Выкл'}</Text>
      </Pressable>

      <Pressable style={styles.btn} onPress={exportJson}>
        <Text style={styles.btnText}>Экспорт JSON</Text>
      </Pressable>

      <Pressable style={[styles.btn, styles.danger]} onPress={wipe}>
        <Text style={styles.btnText}>Очистить все данные</Text>
      </Pressable>

      <Pressable
        style={styles.devBtn}
        onPress={() => {
          try {
            testCrash();
          } catch {
            Alert.alert('Crash отправлен (dev build + Firebase)');
          }
        }}
      >
        <Text style={styles.devText}>Тест Crashlytics (dev)</Text>
      </Pressable>

      <Text style={styles.about}>
        ЧекЦены v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  label: { fontWeight: '600', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginBottom: 16,
  },
  btn: {
    backgroundColor: '#1a1a2e',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  danger: { backgroundColor: '#b91c1c' },
  btnText: { color: '#fff', fontWeight: '600' },
  devBtn: { padding: 12, marginTop: 24 },
  devText: { color: '#666', fontSize: 12 },
  about: { marginTop: 32, color: '#888', textAlign: 'center' },
});
