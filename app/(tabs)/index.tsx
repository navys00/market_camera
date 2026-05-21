import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  listProducts,
  type ProductListItem,
} from '../../src/data/repositories/productRepository';

export default function HomeScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<ProductListItem[]>([]);

  const load = useCallback(async () => {
    const list = await listProducts(search || undefined);
    setProducts(list);
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const list = await listProducts(search || undefined);
          if (active) setProducts(list);
        } catch (e) {
          console.error(e);
        }
      })();
      return () => {
        active = false;
      };
    }, [search])
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Поиск товара..."
        value={search}
        onChangeText={setSearch}
        onSubmitEditing={load}
      />
      <FlatList
        data={products}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Нет товаров. Отсканируйте первый чек.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push(`/product/${item.id}`)}
          >
            <Text style={styles.name}>{item.displayName}</Text>
            {item.lastUnitPrice != null && (
              <Text style={styles.price}>
                {item.lastUnitPrice.toFixed(2)} ₽
                {item.lastStoreName ? ` · ${item.lastStoreName}` : ''}
              </Text>
            )}
            {item.lastPurchasedAt && (
              <Text style={styles.date}>{item.lastPurchasedAt.slice(0, 10)}</Text>
            )}
          </Pressable>
        )}
      />
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/scan')}
      >
        <Text style={styles.fabText}>+ Сканировать чек</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  search: {
    margin: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
  },
  card: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  name: { fontSize: 16, fontWeight: '600' },
  price: { fontSize: 14, color: '#1a1a2e', marginTop: 4 },
  date: { fontSize: 12, color: '#888', marginTop: 2 },
  empty: { textAlign: 'center', color: '#888', marginTop: 48 },
  fab: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: '#1a1a2e',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  fabText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
