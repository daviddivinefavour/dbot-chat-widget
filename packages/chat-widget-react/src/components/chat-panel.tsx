import type { DbotMessage, ThreadStatus } from '@deckforgeltd/chat-sdk';
import type { DbotPersona } from '../types';
import { MessageList } from './message-list';
import { StatusBanner } from './status-banner';
import { DeclineButton } from './decline-button';
import { ChatInputForm } from './chat-input-form';

interface ChatPanelProps {
  persona?: DbotPersona;
  status: ThreadStatus;
  messages: readonly DbotMessage[];
  isSending: boolean;
  inputValue: string;
  onInputChange: (value: string) => void;
  onSend: (text: string) => void;
  onDecline: () => void;
  onClose: () => void;
}

export function ChatPanel({
  persona,
  status,
  messages,
  isSending,
  inputValue,
  onInputChange,
  onSend,
  onDecline,
  onClose,
}: ChatPanelProps) {
  return (
    <div className="dbot-panel" role="dialog" aria-label={persona?.name ? `Chat with ${persona.name}` : 'Chat'}>
      <div className="dbot-panel-header">
        {persona?.avatarUrl && <img src={persona.avatarUrl} alt="" />}
        <span className="dbot-panel-header-name">{persona?.name ?? 'Support'}</span>
        <button type="button" className="dbot-panel-close" onClick={onClose} aria-label="Close chat">
          ×
        </button>
      </div>
      <MessageList messages={messages} greeting={persona?.greeting} isSending={isSending} />
      <StatusBanner status={status} />
      {status === 'awaiting_contact' && <DeclineButton disabled={isSending} onDecline={onDecline} />}
      <ChatInputForm value={inputValue} disabled={isSending} onChange={onInputChange} onSubmit={onSend} />
    </div>
  );
}
