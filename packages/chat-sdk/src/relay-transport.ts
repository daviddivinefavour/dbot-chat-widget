import type { Transport } from './transport';
import type { ChatResponse } from './types';

export interface RelayTransportOptions {
  /** Your own backend endpoint that forwards { threadId, text } to dbot's Chat API using your tenant API key server-side. */
  endpoint: string;
  /** Extra headers sent with every request (e.g. your own session auth), if your relay needs them. */
  headers?: Record<string, string>;
  /** Override fetch — useful for testing, or a non-browser runtime. Defaults to globalThis.fetch. */
  fetchFn?: typeof fetch;
}

function isChatResponse(value: unknown): value is ChatResponse {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.threadId === 'string' && typeof candidate.status === 'string' && typeof candidate.message === 'string';
}

/**
 * POC transport: your backend is a thin, transparent proxy in front of
 * dbot's `POST /v1/threads/:threadId/messages` — it holds the real
 * `x-tenant-api-key` secret, this SDK never sees it. Your relay route just
 * needs to accept `{ threadId, text }` and return dbot's response verbatim.
 * See sdk/js/examples/relay-express.ts for a minimal reference route.
 */
export class RelayTransport implements Transport {
  private readonly options: RelayTransportOptions;

  constructor(options: RelayTransportOptions) {
    if (!options.endpoint) {
      throw new Error('RelayTransport requires an `endpoint`');
    }
    this.options = options;
  }

  async sendMessage(threadId: string, text: string): Promise<ChatResponse> {
    const fetchImpl = this.options.fetchFn ?? globalThis.fetch;
    if (!fetchImpl) {
      throw new Error('No fetch implementation available in this environment — pass `fetchFn` explicitly.');
    }

    const response = await fetchImpl(this.options.endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...this.options.headers },
      body: JSON.stringify({ threadId, text }),
    });

    if (!response.ok) {
      let detail = '';
      try {
        detail = await response.text();
      } catch {
        // response body unreadable — fall through with just the status
      }
      throw new Error(`Relay request failed with ${response.status}${detail ? `: ${detail}` : ''}`);
    }

    const data: unknown = await response.json();
    if (!isChatResponse(data)) {
      throw new Error('Relay response did not match the expected ChatResponse shape');
    }
    return data;
  }
}
