import { DbotClient, type DbotClientEvent } from '../src/dbot-client';
import { createMemoryStorageAdapter } from '../src/storage';
import type { Transport } from '../src/transport';
import type { ChatResponse } from '../src/types';

function makeTransport(impl: Transport['sendMessage']): Transport {
  return { sendMessage: jest.fn(impl) };
}

function readPersisted(storage: ReturnType<typeof createMemoryStorageAdapter>, key = 'dbot:threadId') {
  const raw = storage.get(key);
  return raw ? (JSON.parse(raw) as { threadId: string; status: string }) : null;
}

describe('DbotClient', () => {
  it('generates a thread id and persists { threadId, status } to storage', () => {
    const storage = createMemoryStorageAdapter();
    const client = new DbotClient({ transport: makeTransport(async () => ({} as ChatResponse)), storage });

    expect(client.threadId).toMatch(/^[0-9a-f-]{36}$/);
    expect(readPersisted(storage)).toEqual({ threadId: client.threadId, status: 'active' });
  });

  it('reuses a non-terminal thread id/status already present in storage', () => {
    const storage = createMemoryStorageAdapter();
    storage.set('dbot:threadId', JSON.stringify({ threadId: 'existing-thread-id', status: 'awaiting_contact' }));

    const client = new DbotClient({ transport: makeTransport(async () => ({} as ChatResponse)), storage });

    expect(client.threadId).toBe('existing-thread-id');
    expect(client.status).toBe('awaiting_contact');
  });

  it('treats a legacy bare-string persisted value (pre-status-tracking SDK versions) as an active thread', () => {
    const storage = createMemoryStorageAdapter();
    storage.set('dbot:threadId', 'legacy-plain-thread-id');

    const client = new DbotClient({ transport: makeTransport(async () => ({} as ChatResponse)), storage });

    expect(client.threadId).toBe('legacy-plain-thread-id');
    expect(client.status).toBe('active');
  });

  it('starts a fresh thread instead of reusing one that was already terminal in storage (the page-reload case)', () => {
    const storage = createMemoryStorageAdapter();
    storage.set('dbot:threadId', JSON.stringify({ threadId: 'dead-thread', status: 'abandoned' }));

    const client = new DbotClient({ transport: makeTransport(async () => ({} as ChatResponse)), storage });

    expect(client.threadId).not.toBe('dead-thread');
    expect(client.status).toBe('active');
  });

  it('respects a custom storageKey', () => {
    const storage = createMemoryStorageAdapter();
    const client = new DbotClient({
      transport: makeTransport(async () => ({} as ChatResponse)),
      storage,
      storageKey: 'my-widget:thread',
    });

    expect(readPersisted(storage, 'my-widget:thread')?.threadId).toBe(client.threadId);
    expect(storage.get('dbot:threadId')).toBeNull();
  });

  it('sendMessage appends the user message immediately, then the bot reply, and updates status', async () => {
    const response: ChatResponse = {
      threadId: 'irrelevant-here',
      status: 'awaiting_contact',
      message: 'Could you share your email?',
      citations: [{ chunkId: 'c1', score: 0.9 }],
    };
    const client = new DbotClient({
      transport: makeTransport(async () => response),
      storage: createMemoryStorageAdapter(),
    });

    const events: DbotClientEvent[] = [];
    client.on((event) => events.push(event));

    const botMessage = await client.sendMessage('I need help');

    expect(client.messages).toEqual([
      expect.objectContaining({ role: 'user', text: 'I need help' }),
      expect.objectContaining({ role: 'bot', text: response.message, citations: response.citations }),
    ]);
    expect(botMessage).toEqual(expect.objectContaining({ role: 'bot', text: response.message }));
    expect(client.status).toBe('awaiting_contact');

    expect(events.map((e) => e.type)).toEqual(['message', 'message', 'statusChange']);
    const statusEvent = events[2];
    if (statusEvent.type === 'statusChange') {
      expect(statusEvent.previousStatus).toBe('active');
      expect(statusEvent.status).toBe('awaiting_contact');
    } else {
      throw new Error('expected a statusChange event');
    }
  });

  it('passes the current threadId to the transport on every call', async () => {
    const sendMessage = jest.fn(async (): Promise<ChatResponse> => ({
      threadId: 'x',
      status: 'active',
      message: 'ok',
    }));
    const client = new DbotClient({ transport: { sendMessage }, storage: createMemoryStorageAdapter() });

    await client.sendMessage('hello');

    expect(sendMessage).toHaveBeenCalledWith(client.threadId, 'hello');
  });

  it('does not emit a statusChange event when status is unchanged', async () => {
    const client = new DbotClient({
      transport: makeTransport(async () => ({ threadId: 'x', status: 'active', message: 'ok' })),
      storage: createMemoryStorageAdapter(),
    });

    const events: DbotClientEvent[] = [];
    client.on((event) => events.push(event));
    await client.sendMessage('hello');

    expect(events.map((e) => e.type)).toEqual(['message', 'message']);
  });

  it('emits an error event and rethrows when the transport rejects', async () => {
    const client = new DbotClient({
      transport: makeTransport(async () => {
        throw new Error('network down');
      }),
      storage: createMemoryStorageAdapter(),
    });

    const events: DbotClientEvent[] = [];
    client.on((event) => events.push(event));

    await expect(client.sendMessage('hello')).rejects.toThrow('network down');
    expect(events.map((e) => e.type)).toEqual(['message', 'error']);
  });

  it('resetThread clears history, assigns a new thread id, and resets status to active', async () => {
    const storage = createMemoryStorageAdapter();
    const client = new DbotClient({
      transport: makeTransport(async () => ({ threadId: 'x', status: 'escalated', message: 'done' })),
      storage,
    });
    await client.sendMessage('hello');
    const oldThreadId = client.threadId;
    expect(client.status).toBe('escalated');

    client.resetThread();

    expect(client.threadId).not.toBe(oldThreadId);
    expect(client.messages).toEqual([]);
    expect(client.status).toBe('active');
    expect(readPersisted(storage)?.threadId).toBe(client.threadId);
  });

  it('sendMessage automatically starts a new thread when the current one is already terminal (the mid-session case)', async () => {
    const sendMessage = jest.fn(async (): Promise<ChatResponse> => ({
      threadId: 'whatever',
      status: 'active',
      message: 'fresh reply',
    }));
    const client = new DbotClient({ transport: { sendMessage }, storage: createMemoryStorageAdapter() });

    // Drive the thread into a terminal state via a normal turn — no reload involved.
    (sendMessage as jest.Mock).mockResolvedValueOnce({ threadId: 'x', status: 'abandoned', message: 'bye' });
    await client.sendMessage('no thanks');
    const terminalThreadId = client.threadId;
    expect(client.status).toBe('abandoned');

    const events: DbotClientEvent[] = [];
    client.on((event) => events.push(event));

    await client.sendMessage('actually, one more question');

    expect(client.threadId).not.toBe(terminalThreadId);
    expect(client.status).toBe('active');
    // history was cleared by the implicit reset, then repopulated with just this turn
    expect(client.messages).toEqual([
      expect.objectContaining({ role: 'user', text: 'actually, one more question' }),
      expect.objectContaining({ role: 'bot', text: 'fresh reply' }),
    ]);
    expect(sendMessage).toHaveBeenLastCalledWith(client.threadId, 'actually, one more question');
    expect(events.map((e) => e.type)).toEqual(['statusChange', 'message', 'message']);
  });

  it('on() returns an unsubscribe function that stops further delivery', async () => {
    const client = new DbotClient({
      transport: makeTransport(async () => ({ threadId: 'x', status: 'active', message: 'ok' })),
      storage: createMemoryStorageAdapter(),
    });

    const events: DbotClientEvent[] = [];
    const unsubscribe = client.on((event) => events.push(event));
    unsubscribe();
    await client.sendMessage('hello');

    expect(events).toEqual([]);
  });
});
