interface LauncherButtonProps {
  open: boolean;
  unreadCount: number;
  logoUrl?: string;
  onClick: () => void;
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M4 4h16v12H7l-3 3V4z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function LauncherButton({ open, unreadCount, logoUrl, onClick }: LauncherButtonProps) {
  return (
    <button
      type="button"
      className="dbot-launcher"
      onClick={onClick}
      aria-label={open ? 'Close chat' : 'Open chat'}
      aria-expanded={open}
    >
      {open ? <CloseIcon /> : logoUrl ? <img src={logoUrl} alt="" /> : <ChatIcon />}
      {!open && unreadCount > 0 && (
        <span className="dbot-badge" aria-label={`${unreadCount} unread message${unreadCount === 1 ? '' : 's'}`}>
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
}
