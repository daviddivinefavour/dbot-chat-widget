import type { DbotMessage } from '@deckforgeltd/chat-sdk';
import { Citations } from './citations';

interface MessageBubbleProps {
  message: Pick<DbotMessage, 'role' | 'text' | 'citations'>;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  return (
    <div className={`dbot-message dbot-message--${message.role}`}>
      {message.text}
      {message.role === 'bot' && <Citations citations={message.citations} />}
    </div>
  );
}
