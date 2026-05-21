/** Web: локальные push не поддерживаются в MVP */
export async function requestNotificationPermissions(): Promise<boolean> {
  return false;
}

export async function checkPriceChangeAndNotify(): Promise<void> {
  /* noop */
}
