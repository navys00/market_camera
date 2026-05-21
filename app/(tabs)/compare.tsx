import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  listProducts,
  getProductHistory,
  type ProductListItem,
} from '../../src/data/repositories/productRepository';
import { buildChartSeries } from '../../src/components/PriceChart';
import { MultiStoreChart } from '../../src/components/MultiStoreChart';

export default function CompareScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [storePrices, setStorePrices] = useState<
    { storeName: string; unitPrice: number; purchasedAt: string }[]
  >([]);
  const [series, setSeries] = useState<ReturnType<typeof buildChartSeries>>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listProducts()
        .then((list) => {
          if (active) setProducts(list);
        })
        .catch(console.error);
      return () => {
        active = false;
      };
    }, [])
  );

  const selectProduct = async (id: number) => {
    setSelectedId(id);
    const history = await getProductHistory(id);
    setSeries(buildChartSeries(history));
    const latestByStore = new Map<
      string,
      { unitPrice: number; purchasedAt: string }
    >();
    for (const h of [...history].reverse()) {
      if (!latestByStore.has(h.storeName)) {
        latestByStore.set(h.storeName, {
          unitPrice: h.unitPrice,
          purchasedAt: h.purchasedAt,
        });
      }
    }
    setStorePrices(
      [...latestByStore.entries()].map(([storeName, v]) => ({
        storeName,
        ...v,
      }))
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>Выберите товар для сравнения по магазинам</Text>
      <FlatList
        horizontal
        data={products}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.chip, selectedId === item.id && styles.chipOn]}
            onPress={() => selectProduct(item.id)}
          >
            <Text numberOfLines={2} style={styles.chipText}>
              {item.displayName}
            </Text>
          </Pressable>
        )}
        style={styles.chips}
      />
      {selectedId && (
        <View style={styles.detail}>
          <MultiStoreChart series={series} />
          <Text style={styles.section}>Последняя цена по сетям</Text>
          {storePrices.map((s) => (
            <View key={s.storeName} style={styles.row}>
              <Text style={styles.store}>{s.storeName}</Text>
              <Text style={styles.price}>{s.unitPrice.toFixed(2)} ₽</Text>
              <Text style={styles.date}>{s.purchasedAt.slice(0, 10)}</Text>
            </View>
          ))}
          <Pressable
            style={styles.link}
            onPress={() => router.push(`/product/${selectedId}`)}
          >
            <Text style={styles.linkText}>Подробнее →</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  hint: { color: '#666', marginBottom: 12 },
  chips: { maxHeight: 80, marginBottom: 16 },
  chip: {
    padding: 12,
    marginRight: 8,
    backgroundColor: '#eee',
    borderRadius: 8,
    maxWidth: 140,
  },
  chipOn: { backgroundColor: '#c5d5f0' },
  chipText: { fontSize: 13 },
  detail: { flex: 1 },
  section: { fontWeight: '600', marginTop: 16, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  store: { flex: 1, fontWeight: '500' },
  price: { fontWeight: '600', color: '#1a1a2e' },
  date: { fontSize: 11, color: '#888', width: 72, textAlign: 'right' },
  link: { marginTop: 16 },
  linkText: { color: '#1a1a2e', fontWeight: '600' },
});
