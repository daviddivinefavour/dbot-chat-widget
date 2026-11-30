# @deckforgeltd/chat-sdk

Client-facing chat SDK for embedding a dbot-powered support widget into a
tenant's own product (website today; other runtimes/languages later). This
is the **POC**: headless core + a `RelayTransport` that talks to *your own*
backend, which in turn holds the real dbot tenant API key server-side.

**Not published anywhere yet** — consumed as an npm workspace package inside
this monorepo (`sdk/js`) while the API surface is still moving. See
`docs/architecture-v1.md` and the chat-pipeline docs in the main repo for
how dbot's backend works; this package only talks to one endpoint of it
(`POST /v1/threads/:threadId/messages`).

## Why a relay, not a direct call from the browser

A tenant's dbot API key is a secret. Shipping it into client-side JS means
anyone can read it out of the page source and send messages — and burn LLM
spend — as that tenant indefinitely. So this SDK never holds that key. You
run a thin backend route (see `examples/relay-express.ts`) that forwards
`{ threadId, text }` to dbot using your key, and the SDK only ever talks to
*that* route.

A second transport (`WidgetTransport`, direct-to-dbot via a short-lived
session token minted from a non-secret public widget key) is planned as a
pure addition later — `DbotClient` never needs to change for it, only which
transport you pass in.

## Install (workspace-local)

```bash
npm install --workspace sdk/js   # from the repo root, if you need to add a dep
```

Build/test from inside `sdk/js`:
```bash
npm run build       # tsup -> dist/ (ESM + CJS + .d.ts)
npm run typecheck
npm test
```

## Quickstart

```ts
import { DbotClient, RelayTransport } from '@deckforgeltd/chat-sdk';

const client = new DbotClient({
  transport: new RelayTransport({ endpoint: '/api/dbot-relay' }),
});

client.on((event) => {
  if (event.type === 'message') {
    console.log(event.message.role, event.message.text);
  }
  if (event.type === 'statusChange') {
    console.log(`thread status: ${event.previousStatus} -> ${event.status}`);
  }
  if (event.type === 'error') {
    console.error('dbot request failed:', event.error);
  }
});

await client.sendMessage('How do I reset my password?');
```

Set up the relay route on your own backend first — copy
`examples/relay-express.ts` as a starting point (framework-agnostic in
spirit: accept `{ threadId, text }`, forward to
`POST <dbot-host>/v1/threads/:threadId/messages` with your
`x-tenant-api-key`, return the response body verbatim).

## API

### `DbotClient`

Headless conversation client — no UI is bundled. Build your own on top of
`messages` / `status` / `on()`.

- `new DbotClient({ transport, storage?, storageKey? })`
- `.threadId: string` — generated on first use, persisted (localStorage by
  default) so a page reload continues the same conversation.
- `.status: ThreadStatus` — `'active' | 'awaiting_contact' | 'escalated' | 'abandoned' | 'ended'`
- `.messages: readonly DbotMessage[]` — in-memory history for this session
  (not fetched from the server; a page reload keeps the thread id but starts
  this list empty again).
- `.sendMessage(text): Promise<DbotMessage>` — appends the user message
  immediately (optimistic), awaits the transport, appends the bot reply,
  updates `.status`.
- `.resetThread()` — starts a new conversation (new thread id, cleared local
  history). Does not delete anything server-side.
- `.on(listener): () => void` — subscribe to `message` / `statusChange` /
  `error` events; call the returned function to unsubscribe.

### `RelayTransport`

- `new RelayTransport({ endpoint, headers?, fetchFn? })`
- POSTs `{ threadId, text }` as JSON to `endpoint`, expects a `ChatResponse`-
  shaped body back (`{ threadId, status, message, citations? }`) — i.e. your
  relay should return dbot's response verbatim, not reshape it.

### Storage adapters

`createLocalStorageAdapter()`, `createMemoryStorageAdapter()`,
`createDefaultStorageAdapter()` (localStorage in a browser, in-memory
otherwise — used automatically if you don't pass `storage`). Useful for SSR
(pass a memory adapter explicitly) or testing.

## A known drift risk, on purpose not fixed yet

`src/types.ts`'s `ChatResponse`/`ThreadStatus` are hand-copied from the
backend's `ChatResponseDto` / `Thread.entity.ts` (`src/modules/chat/dto/chat-response.dto.ts`,
`src/modules/thread/entities/thread.entity.ts` at the repo root). Nothing
enforces they stay in sync today — if the backend's response shape changes,
this package won't notice until something breaks at runtime. The fix is a
tiny shared-types package both sides import from; not done yet because the
contract is still actively moving and a shared package adds a little
workspace-wiring overhead for not much payoff until the shape stabilizes.
Revisit once the backend DTOs stop changing every other PR.
