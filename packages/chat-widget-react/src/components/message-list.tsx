import { useEffect, useRef } from 'react';
import type { DbotMessage } from '@deckforgeltd/chat-sdk';
import { MessageBubble } from './message-bubble';
import { TypingIndicator } from './typing-indicator';

interface MessageListProps {
  messages: readonly DbotMessage[];
  greeting?: string;
  isSending: boolean;
}

export function MessageList({ messages, greeting, isSending }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, isSending]);

  return (
    <div className="dbot-message-list">
      {/* Purely presentational — never written into DbotClient.messages, never sent to the backend. */}
      {greeting && <MessageBubble message={{ role: 'bot', text: greeting }} />}
      {messages.map((message, index) => (
        <MessageBubble key={index} message={message} />
      ))}
      {isSending && <TypingIndicator />}
      <div ref={bottomRef} />
    </div>
  );
}
