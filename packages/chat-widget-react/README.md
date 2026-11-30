# @deckforgeltd/chat-widget-react

Drop-in React chat widget for a dbot-powered support bot. One install gets you a themeable launcher bubble + chat panel wired up to your own backend relay — no CSS framework dependency, no separate headless-SDK install (`@deckforgeltd/chat-sdk` comes along as a regular dependency).

Supports React 18 and 19, any React-based framework (Next.js, Vite, CRA, Remix, etc).

## Install

```bash
npm install @deckforgeltd/chat-widget-react
```

## Before you mount it: a relay route

The widget never talks to dbot directly — it posts to a route on **your own backend**, which holds your tenant API key and forwards the call. This keeps the secret server-side.

Your route must accept `POST { threadId, text }` and forward to `POST {DBOT_API_BASE_URL}/v1/threads/{threadId}/messages` with header `x-tenant-api-key`, returning dbot's response verbatim. A Next.js Route Handler example:

```ts
// app/api/dbot-relay/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const { threadId, text } = await request.json();
  const upstream = await fetch(`${process.env.DBOT_API_BASE_URL}/v1/threads/${threadId}/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-tenant-api-key': process.env.DBOT_TENANT_API_KEY! },
    body: JSON.stringify({ text }),
  });
  return new NextResponse(await upstream.text(), { status: upstream.status });
}
```

## Usage

```tsx
import { DbotChatWidget } from '@deckforgeltd/chat-widget-react';
import '@deckforgeltd/chat-widget-react/style.css';

export function MyChatWidget() {
  const user = getCurrentUser(); // however your app tracks the logged-in user
  if (!user) return null;

  return (
    <DbotChatWidget
      relayEndpoint="/api/dbot-relay"
      persona={{ name: 'Robin', greeting: "Hi, I'm Robin — how can I help?" }}
      knownContact={{ name: user.fullName, email: user.email }}
    />
  );
}
```

Mount it once, high in your component tree, so it's present across every page a logged-in user sees.

### Props

| Prop | Type | Purpose |
|---|---|---|
| `relayEndpoint` | `string` (required) | Your relay route. |
| `relayHeaders` | `Record<string,string>` | Extra headers your relay needs. |
| `persona` | `{ name, greeting?, avatarUrl? }` | Panel header name/avatar; `greeting` is a local-only first bubble, never sent to the backend. |
| `knownContact` | `{ name?, email?, phone? }` | Autofills (never auto-sends) a matching contact field during escalation. |
| `theme` | `DbotWidgetTheme` | Runtime branding — see below. |
| `storageKey` | `string` | localStorage namespace; only needed for multiple widget instances on one page. |
| `hidden` | `boolean` | Render nothing. The widget does no auth of its own. |
| `onStatusChange` | `(status, previousStatus) => void` | Observe thread status transitions. |
| `className` | `string` | Passed to the widget's root element — pairs with the CSS-file theming path below. |

## Theming — two composable paths

**Runtime prop** — no CSS authoring required:
```tsx
<DbotChatWidget theme={{ primaryColor: '#3150b1', gradient: 'linear-gradient(90deg, #0f97ce, #ca05db)' }} />
```

**Your own CSS file** — target `className` and set any `--dbot-*` variable:
```css
.my-widget { --dbot-color-primary: #3150b1; }
```

Both read/write the same scoped CSS custom properties and compose freely (inline `theme` wins per-property).

## Theme variable reference

| `theme` field | CSS variable | Default |
|---|---|---|
| `primaryColor` | `--dbot-color-primary` | `#2563eb` |
| `gradient` | `--dbot-gradient` | `none` (layers over `primaryColor`) |
| `primaryContrast` | `--dbot-color-primary-contrast` | `#ffffff` |
| `surfaceColor` / `surfaceAltColor` | `--dbot-color-surface` / `--dbot-color-surface-alt` | `#ffffff` / `#f1f1f1` |
| `textColor` / `textMutedColor` | `--dbot-color-text` / `--dbot-color-text-muted` | `#111111` / `#6b7280` |
| `borderColor` | `--dbot-color-border` | `#dddddd` |
| `radius` / `bubbleRadius` | `--dbot-radius` / `--dbot-radius-bubble` | `12px` / `16px` |
| `fontFamily` | `--dbot-font-family` | `inherit` |
| `shadow` | `--dbot-shadow` | `0 8px 30px rgba(0,0,0,0.12)` |
| `launcherSize` | `--dbot-launcher-size` | `56px` |
| `logoUrl` | *(swaps the launcher's default icon for an `<img>`)* | unset → default chat-bubble icon |

## Contact-capture behavior

dbot's backend has no dedicated "submit your contact details" API — escalation
contact capture is ordinary free-text chat turns, regex-matched server-side.
When the bot asks for a contact field and `knownContact` already has a
matching value, the widget **autofills the input with it** (once per
conversation) — it never auto-sends. The user sees exactly what will be sent,
can edit or clear it, and must press Send themselves.

## Known limitations (by design)

- The visible transcript doesn't survive a page reload — the conversation
  thread id persists server-side, but on-screen history is session-only.
- No markdown rendering — bot answers render as plain text.
- Citations show only a count (`cited N source(s)`) — never a raw chunk id.

## License

MIT
