export const CONTACT_ENDPOINT = 'https://formspree.io/f/meopegdj';

// Keep delivery separate from the UI so success, rejection and timeouts can be tested.
export async function sendContact(data, { fetcher = fetch, timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.ok === false || result?.errors?.length || !result) {
      throw new Error('delivery-failed');
    }
  } finally {
    clearTimeout(timer);
  }
}
