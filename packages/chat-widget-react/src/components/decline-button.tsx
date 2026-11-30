interface DeclineButtonProps {
  disabled: boolean;
  onDecline: () => void;
}

/**
 * Sends the byte-identical phrase the backend's regex decline-matcher
 * (contact-validation.util.ts's looksLikeDecline, pattern ^no\b) already
 * depends on — not a dedicated decline API, just free text through the
 * normal message channel.
 */
export function DeclineButton({ disabled, onDecline }: DeclineButtonProps) {
  return (
    <div className="dbot-decline-row">
      <button type="button" className="dbot-decline-btn" disabled={disabled} onClick={onDecline}>
        No thanks, keep chatting
      </button>
    </div>
  );
}

export const DECLINE_MESSAGE_TEXT = "No thanks, I'll keep chatting";
