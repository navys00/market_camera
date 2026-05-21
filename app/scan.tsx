import { useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { APP_CONFIG } from '../src/config/defaults';
import { useScanStore } from '../src/store/scanStore';
import { logEvent } from '../src/services/analytics';

export default function ScanScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const { frameUris, addFrame, reset } = useScanStore();
  const [capturing, setCapturing] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.center}>
        <Text style={styles.msg}>
          Сканирование чеков доступно только на Android.{'\n\n'}
          Запуск: npx expo prebuild --platform android{'\n'}
          npx expo run:android
        </Text>
        <Pressable style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnText}>Назад</Text>
        </Pressable>
      </View>
    );
  }

  if (!permission?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.msg}>Нужен доступ к камере</Text>
        <Pressable style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Разрешить</Text>
        </Pressable>
      </View>
    );
  }

  const takePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    if (frameUris.length >= APP_CONFIG.maxFramesPerReceipt) {
      Alert.alert('Лимит', `Максимум ${APP_CONFIG.maxFramesPerReceipt} кадров`);
      return;
    }
    setCapturing(true);
    try {
      logEvent('scan_started');
      const photo = await cameraRef.current.takePictureAsync({
        quality: APP_CONFIG.jpegQuality,
      });
      if (photo?.uri) addFrame(photo.uri);
    } finally {
      setCapturing(false);
    }
  };

  const finish = () => {
    if (frameUris.length === 0) {
      Alert.alert('Добавьте хотя бы один кадр');
      return;
    }
    router.push('/preview');
  };

  const cancel = () => {
    reset();
    router.back();
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        <View style={styles.overlay}>
          <Text style={styles.hint}>
            Снимите чек по частям. Кадров: {frameUris.length}/
            {APP_CONFIG.maxFramesPerReceipt}
          </Text>
        </View>
      </CameraView>
      <View style={styles.controls}>
        <Pressable style={styles.secondary} onPress={cancel}>
          <Text>Отмена</Text>
        </Pressable>
        <Pressable style={styles.btn} onPress={takePhoto} disabled={capturing}>
          <Text style={styles.btnText}>Снимок</Text>
        </Pressable>
        <Pressable
          style={[styles.btn, frameUris.length === 0 && styles.disabled]}
          onPress={finish}
        >
          <Text style={styles.btnText}>Готово</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  hint: {
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 8,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    backgroundColor: '#fff',
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  msg: { marginBottom: 16, textAlign: 'center' },
  btn: {
    backgroundColor: '#1a1a2e',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  secondary: { padding: 12 },
  disabled: { opacity: 0.4 },
  btnText: { color: '#fff', fontWeight: '600' },
});
