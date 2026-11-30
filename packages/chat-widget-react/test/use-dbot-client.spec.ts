import { act, renderHook } from '@testing-library/react';
import type { ChatResponse, Transport } from '@deckforgeltd/chat-sdk';
import { useDbotClient } from '../src/use-dbot-client';

function makeTransport(impl: Transport['sendMessage']): Transport {
  return { sendMessage: jest.fn(impl) };
}

describe('useDbotClient', () => {
  it('starts active with no messages', () => {
    const { result } = renderHook(() => useDbotClient({ transport: makeTransport(async () => ({} as ChatResponse)) }));
    expect(result.current.status).toBe('active');
    expect(result.current.messages).toEqual([]);
  });

  it('updates status and messages after sendMessage resolves', async () => {
    const transport = makeTransport(async (threadId, text) => ({
      threadId,
      status: 'awaiting_contact',
      message: `echo: ${text}`,
    }));
    const { result } = renderHook(() => useDbotClient({ transport }));

    await act(async () => {
      await result.current.client.sendMessage('hello');
    });

    expect(result.current.status).toBe('awaiting_contact');
    expect(result.current.messages.map((m) => m.text)).toEqual(['hello', 'echo: hello']);
  });

  it('reuses the same DbotClient instance across re-renders', () => {
    const { result, rerender } = renderHook(() =>
      useDbotClient({ transport: makeTransport(async () => ({} as ChatResponse)) }),
    );
    const first = result.current.client;
    rerender();
    expect(result.current.client).toBe(first);
  });
});
