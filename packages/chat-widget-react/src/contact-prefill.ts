import type { ThreadStatus } from '@deckforgeltd/chat-sdk';

/**
 * The backend has no dedicated contact-prefill field — contact capture is
 * free-text regex extraction server-side (email/phone/name, matched in order).
 * So "prefill" here means autofilling the input with a known value the user
 * can review/edit/clear before sending — never auto-sending on their behalf.
 * Auto-sending an unconfirmed, cookie-derived email as if the user typed it
 * would be silently wrong when stale and surprising even when correct.
 *
 * One-shot per mounted widget instance — fires once when `awaiting_contact`
 * is first entered with a known email on hand, never again even if the bot
 * later asks for a different field (phone/name) we don't have a value for.
 */
export function shouldAutofillEmail(args: {
  status: ThreadStatus;
  knownEmail: string | undefined;
  alreadyOffered: boolean;
  currentInputValue: string;
}): boolean {
  if (args.alreadyOffered) return false;
  if (!args.knownEmail) return false;
  if (args.status !== 'awaiting_contact') return false;
  return args.currentInputValue === '';
}
