import { type KeyboardEvent, useRef } from 'react';

const MAX_LENGTH = 4000; // mirrors the backend's PostMessageDto @MaxLength(4000)

interface ChatInputFormProps {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
}

export function ChatInputForm({ value, disabled, onChange, onSubmit }: ChatInputFormProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function submit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form
      className="dbot-input-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        maxLength={MAX_LENGTH}
        placeholder="Ask a question…"
        rows={1}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <button type="submit" disabled={disabled || !value.trim()}>
        Send
      </button>
    </form>
  );
}
