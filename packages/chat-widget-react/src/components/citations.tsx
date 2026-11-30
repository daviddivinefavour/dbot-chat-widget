import type { ChatCitation } from '@deckforgeltd/chat-sdk';

interface CitationsProps {
  citations?: ChatCitation[];
}

/**
 * Deliberately renders only a count — never citations[].chunkId or any other
 * internal identifier. Leaking a chunk id into visible bot text was a real
 * backend bug fixed once already (llm-prompt-builders.ts); the UI layer must
 * not reintroduce an equivalent leak on the client side.
 */
export function Citations({ citations }: CitationsProps) {
  if (!citations || citations.length === 0) return null;
  return (
    <div className="dbot-citations">
      cited {citations.length} source{citations.length === 1 ? '' : 's'}
    </div>
  );
}
