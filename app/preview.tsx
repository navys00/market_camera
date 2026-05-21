import { useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useScanStore } from '../src/store/scanStore';
import { recognizeReceiptFrames } from '../src/ocr/recognize';
import { parseReceiptFromOcr } from '../src/parser/parseReceipt';
import { logEvent, logParseError } from '../src/services/analytics';

export default function PreviewScreen() {
  const router = useRouter();
  const { frameUris, removeFrame, setParseResult } = useScanStore();
  const [loading, setLoading] = useState(false);

  const runOcr = async () => {
    setLoading(true);
    try {
      const { ocrLines, rawText } = await recognizeReceiptFrames(frameUris);
      const parsed = parseReceiptFromOcr(ocrLines);
      if (parsed.items.length === 0) {
        logParseError('no items parsed');
        Alert.alert(
          'Мало данных',
          'Не удалось найти позиции. Отредактируйте на следующем экране или переснимите.'
        );
      }
      setParseResult(parsed, rawText);
      logEvent('scan_saved', { items: parsed.items.length });
      router.push('/confirm');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'OCR error';
      logParseError(msg);
      Alert.alert(
        'Ошибка OCR',
        'ML Kit доступен только в development build (expo prebuild). ' + msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView horizontal style={styles.scroll}>
        {frameUris.map((uri, i) => (
          <View key={uri} style={styles.thumbWrap}>
            <Image source={{ uri }} style={styles.thumb} />
            <Pressable onPress={() => removeFrame(i)}>
              <Text style={styles.remove}>Удалить</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <Pressable
        style={[styles.btn, loading && styles.disabled]}
        onPress={runOcr}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>Распознать</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  scroll: { flexGrow: 0, maxHeight: 280, marginBottom: 24 },
  thumbWrap: { marginRight: 12, alignItems: 'center' },
  thumb: { width: 120, height: 200, borderRadius: 8 },
  remove: { color: '#c00', marginTop: 8, fontSize: 12 },
  btn: {
    backgroundColor: '#1a1a2e',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  disabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
