/**
 * Defaults for open questions (TZ §13) — v1.1
 */
export const APP_CONFIG = {
  appName: 'ЧекЦены',
  bundleId: 'com.marketcamera.receiptprices',
  fuzzyMatchThreshold: 0.85,
  notificationPriceThresholdPercent: 5,
  notificationCompareSameStore: true,
  notificationMinIntervalHours: 24,
  notifyOnPriceDecrease: true,
  maxFramesPerReceipt: 5,
  jpegQuality: 0.85,
  maxImageSidePx: 2048,
  exportPhotosAsPaths: true,
  recentStoresQuickPick: 5,
  validateReceiptTotal: true,
  stripWeightFromMatching: true,
} as const;
