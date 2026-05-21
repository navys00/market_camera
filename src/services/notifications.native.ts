import * as Notifications from 'expo-notifications';
import { APP_CONFIG } from '../config/defaults';
import { getLastPriceInStore } from '../data/repositories/productRepository';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function checkPriceChangeAndNotify(params: {
  productId: number;
  productName: string;
  storeId: number;
  storeName: string;
  newUnitPrice: number;
  purchasedAt: string;
  thresholdPercent: number;
}): Promise<void> {
  const prev = await getLastPriceInStore(
    params.productId,
    params.storeId,
    params.purchasedAt
  );
  if (prev == null || prev <= 0) return;

  const changePct = ((params.newUnitPrice - prev) / prev) * 100;
  const absChange = Math.abs(changePct);

  if (absChange < params.thresholdPercent) return;
  if (changePct < 0 && !APP_CONFIG.notifyOnPriceDecrease) return;

  const dir = changePct > 0 ? '+' : '';
  const sign = changePct > 0 ? 'выросла' : 'снизилась';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Изменение цены',
      body: `${params.productName}: ${dir}${changePct.toFixed(0)}% ${sign} в ${params.storeName} (${prev.toFixed(2)} → ${params.newUnitPrice.toFixed(2)} ₽)`,
    },
    trigger: null,
  });
}
