import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  listStores,
  createStore,
  updateStore,
  deleteStore,
  type Store,
} from '../../src/data/repositories/storeRepository';

export default function StoresScreen() {
  const [stores, setStores] = useState<Store[]>([]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');

  const load = useCallback(() => {
    listStores().then(setStores);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listStores()
        .then((list) => {
          if (active) setStores(list);
        })
        .catch(console.error);
      return () => {
        active = false;
      };
    }, [])
  );

  const add = async () => {
    if (!name.trim()) return;
    await createStore(name.trim(), address.trim() || null);
    setName('');
    setAddress('');
    load();
  };

  const remove = (store: Store) => {
    Alert.alert('Удалить магазин?', store.name, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteStore(store.id);
            load();
          } catch {
            Alert.alert('Нельзя удалить: есть привязанные чеки');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Название магазина"
        value={name}
        onChangeText={setName}
      />
      <TextInput
        style={styles.input}
        placeholder="Адрес (необязательно)"
        value={address}
        onChangeText={setAddress}
      />
      <Pressable style={styles.btn} onPress={add}>
        <Text style={styles.btnText}>Добавить</Text>
      </Pressable>
      <FlatList
        data={stores}
        keyExtractor={(s) => String(s.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.storeName}>{item.name}</Text>
            {item.address ? (
              <Text style={styles.addr}>{item.address}</Text>
            ) : null}
            <Pressable onPress={() => remove(item)}>
              <Text style={styles.del}>Удалить</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: '#1a1a2e',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  btnText: { color: '#fff', fontWeight: '600' },
  card: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  storeName: { fontSize: 16, fontWeight: '600' },
  addr: { fontSize: 12, color: '#666', marginTop: 4 },
  del: { color: '#c00', marginTop: 8, fontSize: 12 },
});
