export const CONSENT_KEY = 'sipario_consent_v2';
export function readConsent(storage) {
  try {
    const value = JSON.parse(storage.getItem(CONSENT_KEY));
    return value && value.necessary === true && typeof value.youtube === 'boolean'
      ? { necessary: true, youtube: value.youtube }
      : null;
  } catch {
    return null;
  }
}
export function writeConsent(storage, youtube) {
  const value = { necessary: true, youtube: youtube === true };
  try { storage.setItem(CONSENT_KEY, JSON.stringify(value)); } catch { /* Session-only preference when storage is unavailable. */ }
  return value;
}
