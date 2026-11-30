export { DbotChatWidget } from './dbot-chat-widget';
export type { DbotChatWidgetProps, DbotWidgetTheme, DbotPersona, DbotKnownContact } from './types';

export { useDbotClient } from './use-dbot-client';
export type { UseDbotClientOptions, UseDbotClientResult } from './use-dbot-client';

// Re-exported so a consumer that wants direct access (e.g. building its own
// transport, or reading ThreadStatus for its own UI) doesn't need a second
// package install.
export { RelayTransport } from '@deckforgeltd/chat-sdk';
export type { ThreadStatus, DbotMessage, ChatCitation, Transport } from '@deckforgeltd/chat-sdk';
