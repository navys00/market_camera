import { create } from 'zustand';
import { APP_CONFIG } from '../config/defaults';

type SettingsState = {
  priceThresholdPercent: number;
  notificationsEnabled: boolean;
  setPriceThreshold: (n: number) => void;
  setNotificationsEnabled: (v: boolean) => void;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  priceThresholdPercent: APP_CONFIG.notificationPriceThresholdPercent,
  notificationsEnabled: true,
  setPriceThreshold: (n) => set({ priceThresholdPercent: n }),
  setNotificationsEnabled: (v) => set({ notificationsEnabled: v }),
}));
