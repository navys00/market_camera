import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import {
  getProductDisplayName,
  getProductHistory,
} from '../../src/data/repositories/productRepository';
import { buildChartSeries } from '../../src/components/PriceChart';
import { MultiStoreChart } from '../../src/components/MultiStoreChart';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = parseInt(id ?? '0', 10);
  const [name, setName] = useState('');
  type HistoryRow = Awaited<ReturnType<typeof getProductHistory>>[number];
  const [history, setHistory] = useState<HistoryRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!productId) return;
      let active = true;
      (async () => {
        try {
          const [n, h] = await Promise.all([
            getProductDisplayName(productId),
            getProductHistory(productId),
          ]);
          if (!active) return;
          setName(n ?? '');
          setHistory(h);
        } catch (e) {
          console.error(e);
        }
      })();
      return () => {
        active = false;
      };
    }, [productId])
  );

  const series = buildChartSeries(history);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{name}</Text>
      <MultiStoreChart series={series} />
      <Text style={styles.section}>История покупок</Text>
      {history.map((h: HistoryRow, i: number) => (
        <View key={i} style={styles.row}>
          <Text style={styles.date}>{h.purchasedAt.slice(0, 10)}</Text>
          <Text style={styles.store}>{h.storeName}</Text>
          <Text style={styles.price}>{h.unitPrice.toFixed(2)} ₽ / {h.unit}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  section: { fontWeight: '600', marginTop: 24, marginBottom: 12 },
  row: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  date: { fontSize: 12, color: '#888' },
  store: { fontSize: 14, fontWeight: '500' },
  price: { fontSize: 14, color: '#1a1a2e', marginTop: 4 },
});
