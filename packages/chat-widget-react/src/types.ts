import type { ThreadStatus } from '@deckforgeltd/chat-sdk';

/**
 * Every field maps to a `--dbot-*` CSS custom property on the widget's own root
 * element (see styles.css) — only the fields a caller provides are set inline;
 * everything else falls through to the package's built-in default. A tenant can
 * also skip this entirely and target the same `--dbot-*` variables from its own
 * CSS via `className` — both paths read/write the same variable surface and
 * compose (inline style wins per-property over an external class rule).
 */
export interface DbotWidgetTheme {
  primaryColor?: string;
  gradient?: string;
  primaryContrast?: string;
  surfaceColor?: string;
  surfaceAltColor?: string;
  textColor?: string;
  textMutedColor?: string;
  borderColor?: string;
  radius?: string;
  bubbleRadius?: string;
  fontFamily?: string;
  shadow?: string;
  launcherSize?: string;
  /** Replaces the default chat-bubble launcher icon with this image. */
  logoUrl?: string;
}

export interface DbotPersona {
  name: string;
  /** Shown as a purely local, non-persisted leading bubble — never sent to the backend. */
  greeting?: string;
  /** Shown in the panel header next to the persona name. Distinct from theme.logoUrl (the launcher's brand mark). */
  avatarUrl?: string;
}

export interface DbotKnownContact {
  name?: string;
  email?: string;
  phone?: string;
}

export interface DbotChatWidgetProps {
  /** Your own backend route that forwards to dbot's POST /v1/threads/:threadId/messages, holding the real tenant API key server-side. */
  relayEndpoint: string;
  relayHeaders?: Record<string, string>;
  persona?: DbotPersona;
  knownContact?: DbotKnownContact;
  theme?: DbotWidgetTheme;
  /** localStorage namespace — override if embedding more than one widget/tenant on one page. */
  storageKey?: string;
  /** Caller-controlled escape hatch — the widget does no auth of its own. */
  hidden?: boolean;
  onStatusChange?: (status: ThreadStatus, previousStatus: ThreadStatus) => void;
  className?: string;
}
