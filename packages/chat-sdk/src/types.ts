/**
 * Mirrors the backend's wire contract exactly — ChatResponseDto and ThreadStatus
 * (src/modules/chat/dto/chat-response.dto.ts, src/modules/thread/entities/thread.entity.ts).
 * Kept in sync by hand across the workspace boundary for now; see the SDK README's
 * drift-risk note for why a shared-types package is the planned fix, not done yet.
 */
export type ThreadStatus = 'active' | 'awaiting_contact' | 'escalated' | 'abandoned' | 'ended';

export interface ChatCitation {
  chunkId: string;
  score: number;
}

export interface ChatResponse {
  threadId: string;
  status: ThreadStatus;
  message: string;
  citations?: ChatCitation[];
}
