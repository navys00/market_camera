import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useScanStore } from '../src/store/scanStore';
import { useSettingsStore } from '../src/store/settingsStore';
import type { ParsedLineItem } from '../src/parser/types';
import {
  listStores,
  createStore,
  getRecentStoreIds,
  type Store,
} from '../src/data/repositories/storeRepository';
import { saveReceipt } from '../src/data/repositories/receiptRepository';
import { getAllAliases } from '../src/data/repositories/productRepository';
import { findSimilarProducts } from '../src/domain/productMatcher';
import { checkPriceChangeAndNotify } from '../src/services/notifications';
import { APP_CONFIG } from '../src/config/defaults';
import { logEvent } from '../src/services/analytics';

type EditableItem = ParsedLineItem & { linkToProductId?: number };

export default function ConfirmScreen() {
  const router = useRouter();
  const { parsed, rawOcrText, frameUris, reset } = useScanStore();
  const { priceThresholdPercent, notificationsEnabled } = useSettingsStore();
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState<number | null>(null);
  const [newStoreName, setNewStoreName] = useState('');
  const [purchasedAt, setPurchasedAt] = useState(
    parsed?.purchaseDate ?? new Date().toISOString().slice(0, 10)
  );
  const [items, setItems] = useState<EditableItem[]>(parsed?.items ?? []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listStores().then(async (s) => {
      setStores(s);
      const recent = await getRecentStoreIds(APP_CONFIG.recentStoresQuickPick);
      if (recent[0] && s.find((x) => x.id === recent[0])) {
        setStoreId(recent[0]);
      }
    });
  }, []);

  const updateItem = (index: number, patch: Partial<EditableItem>) => {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, ...patch } : it))
    );
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        rawName: 'Новый товар',
        lineTotal: 0,
        unitPrice: 0,
        quantity: 1,
        unit: 'pcs',
        confidence: 'low',
        sourceLineIndexes: [],
      },
    ]);
  };

  const createStoreAndSelect = async () => {
    if (!newStoreName.trim()) return;
    const id = await createStore(newStoreName.trim());
    const updated = await listStores();
    setStores(updated);
    setStoreId(id);
    setNewStoreName('');
  };

  const save = async () => {
    if (!storeId) {
      Alert.alert('Выберите магазин');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Добавьте хотя бы одну позицию');
      return;
    }
    setSaving(true);
    try {
      const receiptId = await saveReceipt({
        storeId,
        purchasedAt: `${purchasedAt}T12:00:00.000Z`,
        parsed: parsed ?? { items: [], warnings: [] },
        rawOcrText,
        photoUris: frameUris,
        items,
      });
      logEvent('scan_saved', { receiptId });

      if (notificationsEnabled) {
        const aliases = await getAllAliases();
        const storeName = stores.find((s) => s.id === storeId)?.name ?? '';
        for (const it of items) {
          const unitPrice =
            it.unitPrice ??
            (it.quantity && it.quantity > 0
              ? it.lineTotal / it.quantity
              : it.lineTotal);
          const match = aliases.find(
            (a) =>
              a.rawName === it.rawName ||
              it.linkToProductId === a.productId
          );
          if (match) {
            await checkPriceChangeAndNotify({
              productId: match.productId,
              productName: it.rawName,
              storeId,
              storeName,
              newUnitPrice: unitPrice,
              purchasedAt: `${purchasedAt}T12:00:00.000Z`,
              thresholdPercent: priceThresholdPercent,
            });
          }
        }
      }

      reset();
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Ошибка', e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.label}>Магазин</Text>
      <View style={styles.row}>
        {stores.map((s) => (
          <Pressable
            key={s.id}
            style={[styles.chip, storeId === s.id && styles.chipActive]}
            onPress={() => setStoreId(s.id)}
          >
            <Text>{s.name}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="Новый магазин"
          value={newStoreName}
          onChangeText={setNewStoreName}
        />
        <Pressable style={styles.smallBtn} onPress={createStoreAndSelect}>
          <Text style={styles.smallBtnText}>+</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Дата покупки</Text>
      <TextInput
        style={styles.input}
        value={purchasedAt}
        onChangeText={setPurchasedAt}
        placeholder="YYYY-MM-DD"
      />

      {parsed?.warnings.map((w, i) => (
        <Text key={i} style={styles.warn}>
          {w}
        </Text>
      ))}

      <Text style={styles.label}>Позиции ({items.length})</Text>
      {items.map((item, index) => (
        <ItemEditor
          key={index}
          item={item}
          onChange={(p) => updateItem(index, p)}
          onRemove={() => removeItem(index)}
          onLink={(productId) => updateItem(index, { linkToProductId: productId })}
        />
      ))}

      <Pressable onPress={addItem}>
        <Text style={styles.addLine}>+ Добавить позицию</Text>
      </Pressable>

      <Pressable
        style={[styles.saveBtn, saving && styles.disabled]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.saveText}>Сохранить чек</Text>
      </Pressable>
    </ScrollView>
  );
}

function ItemEditor({
  item,
  onChange,
  onRemove,
  onLink,
}: {
  item: EditableItem;
  onChange: (p: Partial<EditableItem>) => void;
  onRemove: () => void;
  onLink: (productId: number) => void;
}) {
  const [similar, setSimilar] = useState<
    { productId: number; displayName: string; score: number }[]
  >([]);

  useEffect(() => {
    getAllAliases().then((aliases) => {
      setSimilar(findSimilarProducts(item.rawName, aliases));
    });
  }, [item.rawName]);

  return (
    <View style={styles.itemCard}>
      <View style={styles.confRow}>
        <Text style={styles.conf}>{item.confidence}</Text>
        <Pressable onPress={onRemove}>
          <Text style={styles.del}>Удалить</Text>
        </Pressable>
      </View>
      <TextInput
        style={styles.input}
        value={item.rawName}
        onChangeText={(rawName) => onChange({ rawName })}
      />
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.qty]}
          value={String(item.quantity ?? 1)}
          keyboardType="decimal-pad"
          onChangeText={(t) =>
            onChange({ quantity: parseFloat(t.replace(',', '.')) || 1 })
          }
        />
        <TextInput
          style={[styles.input, styles.price]}
          value={String(item.lineTotal)}
          keyboardType="decimal-pad"
          onChangeText={(t) => {
            const lineTotal = parseFloat(t.replace(',', '.')) || 0;
            const qty = item.quantity ?? 1;
            onChange({
              lineTotal,
              unitPrice: qty > 0 ? Math.round((lineTotal / qty) * 100) / 100 : lineTotal,
            });
          }}
        />
      </View>
      {similar.length > 0 && (
        <View>
          <Text style={styles.simLabel}>Похожие:</Text>
          {similar.map((s) => (
            <Pressable key={s.productId} onPress={() => onLink(s.productId)}>
              <Text style={styles.sim}>
                {s.displayName} ({Math.round(s.score * 100)}%)
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    flex: 1,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#eee',
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: { backgroundColor: '#c5d5f0' },
  warn: { color: '#b45309', fontSize: 12, marginBottom: 4 },
  itemCard: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  confRow: { flexDirection: 'row', justifyContent: 'space-between' },
  conf: { fontSize: 11, color: '#888', textTransform: 'uppercase' },
  del: { color: '#c00', fontSize: 12 },
  qty: { flex: 0.35 },
  price: { flex: 0.6 },
  simLabel: { fontSize: 11, color: '#666' },
  sim: { fontSize: 12, color: '#1a1a2e', paddingVertical: 4 },
  addLine: { color: '#1a1a2e', marginVertical: 12 },
  saveBtn: {
    backgroundColor: '#1a1a2e',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 24,
  },
  saveText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.5 },
  smallBtn: {
    backgroundColor: '#1a1a2e',
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallBtnText: { color: '#fff', fontSize: 20 },
});
