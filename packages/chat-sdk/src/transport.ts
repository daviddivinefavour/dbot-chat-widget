import type { ChatResponse } from './types';

/**
 * The one extension point in this SDK. RelayTransport (this package's only
 * implementation today) posts to your own backend, which holds the real
 * tenant API key server-side. A WidgetTransport (direct-to-dbot, via a
 * short-lived session token minted from a public widget key) is planned as
 * an additive second implementation — DbotClient never needs to change for
 * it, only the transport passed into it.
 */
export interface Transport {
  sendMessage(threadId: string, text: string): Promise<ChatResponse>;
}
