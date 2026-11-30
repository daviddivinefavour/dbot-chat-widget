import { useMemo, useRef, useSyncExternalStore } from 'react';
import { DbotClient, type DbotClientEvent, type DbotMessage, type Transport, type ThreadStatus } from '@deckforgeltd/chat-sdk';

export interface UseDbotClientOptions {
  transport: Transport;
  storageKey?: string;
  onEvent?: (event: DbotClientEvent) => void;
}

export interface UseDbotClientResult {
  client: DbotClient;
  status: ThreadStatus;
  messages: readonly DbotMessage[];
}

interface Snapshot {
  status: ThreadStatus;
  messages: readonly DbotMessage[];
}

/**
 * Bridges DbotClient's own synchronous event-bus store into React via
 * useSyncExternalStore rather than useState+useEffect. A useEffect-based
 * subscribe has a real gap — an event firing between first render and the
 * subscribe effect mounting would be silently lost (e.g. a fast sendMessage
 * resolving before the listener attaches). useSyncExternalStore closes that
 * gap and stays tearing-safe under concurrent rendering.
 */
export function useDbotClient(options: UseDbotClientOptions): UseDbotClientResult {
  const clientRef = useRef<DbotClient | null>(null);
  if (!clientRef.current) {
    clientRef.current = new DbotClient({ transport: options.transport, storageKey: options.storageKey });
  }
  const client = clientRef.current;

  const snapshotRef = useRef<Snapshot>({ status: client.status, messages: client.messages });

  // Updated on every render (plain mutation, not an effect) so the subscribe
  // closure below — memoized once per `client` — always calls the *current*
  // render's onEvent, which itself closes over that render's latest state.
  // Without this, onEvent would be permanently pinned to whatever closure
  // existed when `subscribe` was first created (stale open/inputValue reads).
  const onEventRef = useRef(options.onEvent);
  onEventRef.current = options.onEvent;

  const subscribe = useMemo(
    () => (onStoreChange: () => void) =>
      client.on((event) => {
        snapshotRef.current = { status: client.status, messages: client.messages };
        onEventRef.current?.(event);
        onStoreChange();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client],
  );

  const getSnapshot = () => snapshotRef.current;

  const { status, messages } = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return { client, status, messages };
}
