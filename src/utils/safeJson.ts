export class HttpResponseError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpResponseError';
    this.status = status;
  }
}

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

function buildFriendlyGatewayMessage(status: number): string {
  if (status === 404) {
    return 'Unable to reach this BIBLETRON service right now (404). If the app just updated or restarted, please refresh the page and try again.';
  }
  if (status >= 500) {
    return `The BIBLETRON server is temporarily unavailable (${status}). Please try again in a moment.`;
  }
  return `Unable to complete the request (status ${status}). Please try again.`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function safeParseResponseJson<T = any>(resp: Response): Promise<T> {
  const raw = await resp.text();
  const cleaned = raw.replace(/^\uFEFF/, '').trim();

  if (!cleaned) {
    if (!resp.ok) {
      throw new HttpResponseError(resp.status, buildFriendlyGatewayMessage(resp.status));
    }
    return {} as T;
  }

  const looksHtml =
    cleaned.startsWith('<') ||
    /^<!doctype/i.test(cleaned) ||
    /^<html/i.test(cleaned);

  if (looksHtml) {
    throw new HttpResponseError(
      resp.status,
      resp.status >= 400
        ? buildFriendlyGatewayMessage(resp.status)
        : 'Unable to reach the BIBLETRON server (received a webpage instead of data). If you are offline or reconnecting, switch to Offline Mode (Local AI) or retry.'
    );
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    if (!resp.ok) {
      throw new HttpResponseError(resp.status, buildFriendlyGatewayMessage(resp.status));
    }
    throw new HttpResponseError(
      resp.status,
      'Received an invalid response format from the server. Try retrying or switching to Offline Mode (Local AI).'
    );
  }
}

/**
 * Fetches a BIBLETRON endpoint with no-store caching and retries once when an
 * upstream proxy returns a transient non-JSON 404/502/503/504 (e.g. cold start
 * or rolling restart), without masking real Express JSON 404/4xx errors.
 */
export async function resilientFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const requestInit: RequestInit = {
    cache: 'no-store',
    ...init,
  };
  const first = await fetch(input, requestInit);
  const contentType = (first.headers.get('content-type') || '').toLowerCase();
  const isTransientGatewayStatus =
    first.status === 404 || first.status === 502 || first.status === 503 || first.status === 504;

  if (isTransientGatewayStatus && !contentType.includes('application/json')) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return fetch(input, requestInit);
  }
  return first;
}
