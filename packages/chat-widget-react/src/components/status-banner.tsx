import type { ThreadStatus } from '@deckforgeltd/chat-sdk';

const COPY: Partial<Record<ThreadStatus, string>> = {
  awaiting_contact: "We'll need a way to reach you before connecting you with our team.",
  escalated: "This conversation has been handed off to our team — we'll follow up soon.",
  abandoned: 'No problem — start typing any time to pick the conversation back up.',
};

interface StatusBannerProps {
  status: ThreadStatus;
}

export function StatusBanner({ status }: StatusBannerProps) {
  const copy = COPY[status];
  if (!copy) return null;
  return <div className="dbot-status-banner">{copy}</div>;
}
