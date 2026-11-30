# dbot chat widget

Source repo for the two public npm packages that let a tenant embed a
dbot-powered chat widget in their own product:

- [`packages/chat-sdk`](packages/chat-sdk) — `@deckforgeltd/chat-sdk`, the headless, framework-agnostic client.
- [`packages/chat-widget-react`](packages/chat-widget-react) — `@deckforgeltd/chat-widget-react`, the React UI built on top of it.

See each package's own README for install/usage instructions.

## Development

```bash
npm install
npm run build        # builds both packages, in dependency order via npm workspaces
npm test              # runs both packages' test suites
npm run typecheck
```

## Publishing

Each package publishes independently via npm Trusted Publishing (OIDC —
no npm tokens stored anywhere) from its own GitHub Actions workflow:
`.github/workflows/publish-chat-sdk.yml` and
`.github/workflows/publish-chat-widget-react.yml`, both manually
triggered (`workflow_dispatch`) from the Actions tab. `chat-widget-react`
depends on a published `chat-sdk` release, so publish that one first when
bumping both.

Each package needs its own Trusted Publisher configured once on
npmjs.com (package settings → Trusted Publisher → GitHub Actions →
this repo + the matching workflow filename) before its workflow can
publish without a token.
