import { createDefaultStorageAdapter, type ThreadStorage } from './storage';
import type { Transport } from './transport';
import type { ChatCitation, ThreadStatus } from './types';
import { generateUuidV4 } from './uuid';

const DEFAULT_STORAGE_KEY = 'dbot:threadId';

/** Once a thread lands here, the backend permanently rejects further messages on it. */
const TERMINAL_STATUSES: ReadonlySet<ThreadStatus> = new Set(['escalated', 'abandoned', 'ended']);

interface PersistedThread {
  threadId: string;
  status: ThreadStatus;
}

export interface DbotClientOptions {
  transport: Transport;
  /** Defaults to localStorage in a browser, an in-memory Map otherwise (SSR/tests). */
  storage?: ThreadStorage;
  /** Storage key namespace — override if embedding more than one widget/tenant on one page. */
  storageKey?: string;
}

export interface DbotMessage {
  role: 'user' | 'bot';
  text: string;
  citations?: ChatCitation[];
  createdAt: number;
}

export type DbotClientEvent =
  | { type: 'message'; message: DbotMessage }
  | { type: 'statusChange'; status: ThreadStatus; previousStatus: ThreadStatus }
  | { type: 'error'; error: Error };

type Listener = (event: DbotClientEvent) => void;

/**
 * Headless conversation client — thread id lifecycle, message history, and
 * status tracking, talking through a pluggable Transport. No UI is bundled;
 * build your own on top of `messages`/`status`/`on()`, or wire it into
 * whatever component layer you want later.
 *
 * A terminal thread (escalated/abandoned/ended) is never reused — on load
 * (page reload picking up a terminal thread from storage) or mid-session
 * (a turn that itself ends the thread), the *next* sendMessage() call
 * transparently starts a new thread instead of the backend 400ing it.
 */
export class DbotClient {
  private readonly transport: Transport;
  private readonly storage: ThreadStorage;
  private readonly storageKey: string;
  private readonly listeners = new Set<Listener>();

  private _threadId: string;
  private _status: ThreadStatus;
  private _messages: DbotMessage[] = [];

  constructor(options: DbotClientOptions) {
    this.transport = options.transport;
    this.storage = options.storage ?? createDefaultStorageAdapter();
    this.storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;

    const persisted = this.loadPersistedThread();
    if (persisted && !TERMINAL_STATUSES.has(persisted.status)) {
      this._threadId = persisted.threadId;
      this._status = persisted.status;
    } else {
      this._threadId = generateUuidV4();
      this._status = 'active';
      this.persistThread();
    }
  }

  get threadId(): string {
    return this._threadId;
  }

  get status(): ThreadStatus {
    return this._status;
  }

  get messages(): readonly DbotMessage[] {
    return this._messages;
  }

  /** Subscribe to message/status/error events. Returns an unsubscribe function. */
  on(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async sendMessage(text: string): Promise<DbotMessage> {
    // The current thread already ended (e.g. the previous turn escalated it) — start fresh
    // rather than let the backend 400 a message aimed at a thread it'll never accept again.
    if (TERMINAL_STATUSES.has(this._status)) {
      this.resetThread();
    }

    const userMessage: DbotMessage = { role: 'user', text, createdAt: Date.now() };
    this._messages.push(userMessage);
    this.emit({ type: 'message', message: userMessage });

    try {
      const response = await this.transport.sendMessage(this._threadId, text);
      const botMessage: DbotMessage = {
        role: 'bot',
        text: response.message,
        citations: response.citations,
        createdAt: Date.now(),
      };
      this._messages.push(botMessage);
      this.emit({ type: 'message', message: botMessage });
      this.setStatus(response.status);
      return botMessage;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.emit({ type: 'error', error });
      throw error;
    }
  }

  /** Starts a brand-new conversation — fresh thread id, cleared local history. Server-side data is untouched. */
  resetThread(): void {
    this._messages = [];
    this._threadId = generateUuidV4();
    this.setStatus('active');
    this.persistThread();
  }

  private loadPersistedThread(): PersistedThread | null {
    const raw = this.storage.get(this.storageKey);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof (parsed as Partial<PersistedThread>).threadId === 'string' &&
        typeof (parsed as Partial<PersistedThread>).status === 'string'
      ) {
        return parsed as PersistedThread;
      }
      return null;
    } catch {
      // Pre-existing data from an SDK version that stored a bare thread id string, no status —
      // treat it as active so it's reused once, same as before; it'll self-correct on the next turn.
      return { threadId: raw, status: 'active' };
    }
  }

  private persistThread(): void {
    this.storage.set(this.storageKey, JSON.stringify({ threadId: this._threadId, status: this._status }));
  }

  private setStatus(next: ThreadStatus): void {
    if (next === this._status) return;
    const previousStatus = this._status;
    this._status = next;
    this.persistThread();
    this.emit({ type: 'statusChange', status: next, previousStatus });
  }

  private emit(event: DbotClientEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
