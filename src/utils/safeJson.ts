export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function safeParseResponseJson<T = any>(resp: Response): Promise<T> {
  const raw = await resp.text();
  const cleaned = raw.replace(/^\uFEFF/, '').trim();

  if (!cleaned) {
    if (!resp.ok) {
      throw new Error(`Request failed with status ${resp.status}. Please try again.`);
    }
    return {} as T;
  }

  const looksHtml =
    cleaned.startsWith('<') ||
    /^<!doctype/i.test(cleaned) ||
    /^<html/i.test(cleaned);

  if (looksHtml) {
    throw new Error(
      'Unable to reach the BIBLETRON server (received a webpage instead of data). If you are offline or reconnecting, switch to Offline Mode (Local AI) or retry.'
    );
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    if (!resp.ok) {
      throw new Error(`Server returned an unexpected response (${resp.status}).`);
    }
    throw new Error(
      'Received an invalid response format from the server. Try retrying or switching to Offline Mode (Local AI).'
    );
  }
}
