import { type CSSProperties, useRef, useState } from 'react';
import { RelayTransport } from '@deckforgeltd/chat-sdk';
import type { DbotChatWidgetProps, DbotWidgetTheme } from './types';
import { useDbotClient } from './use-dbot-client';
import { shouldAutofillEmail } from './contact-prefill';
import { LauncherButton } from './components/launcher-button';
import { ChatPanel } from './components/chat-panel';
import { DECLINE_MESSAGE_TEXT } from './components/decline-button';

const THEME_VAR_MAP: Record<keyof Omit<DbotWidgetTheme, 'logoUrl'>, string> = {
  primaryColor: '--dbot-color-primary',
  gradient: '--dbot-gradient',
  primaryContrast: '--dbot-color-primary-contrast',
  surfaceColor: '--dbot-color-surface',
  surfaceAltColor: '--dbot-color-surface-alt',
  textColor: '--dbot-color-text',
  textMutedColor: '--dbot-color-text-muted',
  borderColor: '--dbot-color-border',
  radius: '--dbot-radius',
  bubbleRadius: '--dbot-radius-bubble',
  fontFamily: '--dbot-font-family',
  shadow: '--dbot-shadow',
  launcherSize: '--dbot-launcher-size',
};

function themeToStyle(theme: DbotWidgetTheme | undefined): CSSProperties {
  if (!theme) return {};
  const style: Record<string, string> = {};
  for (const [key, cssVar] of Object.entries(THEME_VAR_MAP)) {
    const value = theme[key as keyof typeof THEME_VAR_MAP];
    if (value !== undefined) style[cssVar] = value;
  }
  return style as CSSProperties;
}

export function DbotChatWidget({
  relayEndpoint,
  relayHeaders,
  persona,
  knownContact,
  theme,
  storageKey,
  hidden,
  onStatusChange,
  className,
}: DbotChatWidgetProps) {
  const transportRef = useRef<RelayTransport | null>(null);
  if (!transportRef.current) {
    transportRef.current = new RelayTransport({ endpoint: relayEndpoint, headers: relayHeaders });
  }

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const offeredEmailRef = useRef(false);

  const { client, status, messages } = useDbotClient({
    transport: transportRef.current,
    storageKey,
    onEvent: (event) => {
      if (event.type === 'message' && event.message.role === 'bot' && !open) {
        setUnreadCount((count) => count + 1);
      }
      if (event.type === 'statusChange') {
        onStatusChange?.(event.status, event.previousStatus);
        if (
          shouldAutofillEmail({
            status: event.status,
            knownEmail: knownContact?.email,
            alreadyOffered: offeredEmailRef.current,
            currentInputValue: inputValue,
          })
        ) {
          offeredEmailRef.current = true;
          setInputValue(knownContact!.email!);
        }
      }
    },
  });

  if (hidden) return null;

  async function send(text: string) {
    setInputValue('');
    setIsSending(true);
    try {
      await client.sendMessage(text);
    } finally {
      setIsSending(false);
    }
  }

  function handleOpen() {
    setOpen((wasOpen) => {
      const nowOpen = !wasOpen;
      if (nowOpen) setUnreadCount(0);
      return nowOpen;
    });
  }

  const rootStyle = themeToStyle(theme);
  const rootClassName = className ? `dbot-widget-root ${className}` : 'dbot-widget-root';

  return (
    <div className={rootClassName} style={rootStyle}>
      <LauncherButton open={open} unreadCount={unreadCount} logoUrl={theme?.logoUrl} onClick={handleOpen} />
      {open && (
        <ChatPanel
          persona={persona}
          status={status}
          messages={messages}
          isSending={isSending}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSend={send}
          onDecline={() => void send(DECLINE_MESSAGE_TEXT)}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
