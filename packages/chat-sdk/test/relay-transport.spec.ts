import { RelayTransport } from '../src/relay-transport';
import type { ChatResponse } from '../src/types';

/** jsdom doesn't implement the Fetch API's Response class, and RelayTransport only ever
 * touches .ok/.status/.json()/.text() — a minimal fake covers that surface without depending
 * on a particular fetch polyfill being present in the test environment. */
function fakeResponse(options: { ok: boolean; status: number; body?: unknown; text?: string }): Response {
  return {
    ok: options.ok,
    status: options.status,
    json: async () => options.body,
    text: async () => options.text ?? '',
  } as Response;
}

describe('RelayTransport', () => {
  it('throws if constructed without an endpoint', () => {
    expect(() => new RelayTransport({ endpoint: '' })).toThrow('requires an `endpoint`');
  });

  it('posts { threadId, text } as JSON to the configured endpoint', async () => {
    const chatResponse: ChatResponse = { threadId: 't1', status: 'active', message: 'hi', citations: [] };
    const fetchFn = jest.fn().mockResolvedValue(fakeResponse({ ok: true, status: 200, body: chatResponse }));

    const transport = new RelayTransport({ endpoint: 'https://example.com/relay', fetchFn });
    const result = await transport.sendMessage('t1', 'hello');

    expect(fetchFn).toHaveBeenCalledWith(
      'https://example.com/relay',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ threadId: 't1', text: 'hello' }),
      }),
    );
    expect(result).toEqual(chatResponse);
  });

  it('merges custom headers with the content-type header', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(fakeResponse({ ok: true, status: 200, body: { threadId: 't1', status: 'active', message: 'hi' } }));
    const transport = new RelayTransport({
      endpoint: 'https://example.com/relay',
      headers: { 'x-session': 'abc' },
      fetchFn,
    });

    await transport.sendMessage('t1', 'hello');

    const [, requestInit] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(requestInit.headers).toEqual({ 'content-type': 'application/json', 'x-session': 'abc' });
  });

  it('throws a descriptive error on a non-ok response', async () => {
    const fetchFn = jest.fn().mockResolvedValue(fakeResponse({ ok: false, status: 404, text: 'tenant not found' }));
    const transport = new RelayTransport({ endpoint: 'https://example.com/relay', fetchFn });

    await expect(transport.sendMessage('t1', 'hello')).rejects.toThrow(
      'Relay request failed with 404: tenant not found',
    );
  });

  it('throws if the response body does not match the expected ChatResponse shape', async () => {
    const fetchFn = jest.fn().mockResolvedValue(fakeResponse({ ok: true, status: 200, body: { unexpected: true } }));
    const transport = new RelayTransport({ endpoint: 'https://example.com/relay', fetchFn });

    await expect(transport.sendMessage('t1', 'hello')).rejects.toThrow(
      'did not match the expected ChatResponse shape',
    );
  });

  it('throws if no fetch implementation is available', async () => {
    const transport = new RelayTransport({ endpoint: 'https://example.com/relay', fetchFn: undefined });
    const originalFetch = globalThis.fetch;
    // @ts-expect-error -- deliberately simulating an environment with no global fetch
    delete globalThis.fetch;

    await expect(transport.sendMessage('t1', 'hello')).rejects.toThrow('No fetch implementation available');

    globalThis.fetch = originalFetch;
  });
});
