import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DbotChatWidget } from '../src/dbot-chat-widget';
import type { ChatResponse } from '@deckforgeltd/chat-sdk';

function mockFetchOnce(body: ChatResponse, ok = true) {
  (global.fetch as jest.Mock).mockResolvedValueOnce({
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
}

describe('DbotChatWidget', () => {
  let storageKeyCounter = 0;
  let storageKey: string;

  beforeEach(() => {
    storageKey = `test:${storageKeyCounter++}`;
    global.fetch = jest.fn();
  });

  it('renders closed by default — no panel in the DOM', () => {
    render(<DbotChatWidget relayEndpoint="/relay" storageKey={storageKey} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the panel when the launcher is clicked', async () => {
    const user = userEvent.setup();
    render(<DbotChatWidget relayEndpoint="/relay" storageKey={storageKey} />);

    await user.click(screen.getByRole('button', { name: /open chat/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('renders an optimistic user bubble, then the resolved bot bubble with a citation count and no chunk id anywhere', async () => {
    const user = userEvent.setup();
    const { container } = render(<DbotChatWidget relayEndpoint="/relay" storageKey={storageKey} />);
    await user.click(screen.getByRole('button', { name: /open chat/i }));

    mockFetchOnce({
      threadId: 'thread-1',
      status: 'active',
      message: 'You can reset your password from the sign-in screen.',
      citations: [{ chunkId: 'chunk-abc-123', score: 0.9 }],
    });

    await user.type(screen.getByPlaceholderText(/ask a question/i), 'how do I reset my password?');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    expect(await screen.findByText('how do I reset my password?')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText('You can reset your password from the sign-in screen.')).toBeInTheDocument(),
    );
    expect(screen.getByText('cited 1 source')).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('chunk-abc-123');
  });

  it('shows the decline button only while awaiting_contact', async () => {
    const user = userEvent.setup();
    render(<DbotChatWidget relayEndpoint="/relay" storageKey={storageKey} />);
    await user.click(screen.getByRole('button', { name: /open chat/i }));

    expect(screen.queryByRole('button', { name: /keep chatting/i })).not.toBeInTheDocument();

    mockFetchOnce({
      threadId: 'thread-1',
      status: 'awaiting_contact',
      message: 'Could you share your email so our team can follow up?',
    });
    await user.type(screen.getByPlaceholderText(/ask a question/i), 'I want to talk to a human');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /keep chatting/i })).toBeInTheDocument());

    mockFetchOnce({ threadId: 'thread-1', status: 'abandoned', message: 'No worries.' });
    await user.click(screen.getByRole('button', { name: /keep chatting/i }));

    await waitFor(() => expect(screen.queryByRole('button', { name: /keep chatting/i })).not.toBeInTheDocument());
    const lastCallBody = JSON.parse((global.fetch as jest.Mock).mock.calls[1][1].body);
    expect(lastCallBody.text).toBe("No thanks, I'll keep chatting");
  });

  it('autofills the input with a known email once the thread enters awaiting_contact, without sending it', async () => {
    const user = userEvent.setup();
    render(
      <DbotChatWidget
        relayEndpoint="/relay"
        storageKey={storageKey}
        knownContact={{ email: 'user@example.com' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: /open chat/i }));

    mockFetchOnce({
      threadId: 'thread-1',
      status: 'awaiting_contact',
      message: 'Could you share your email?',
    });
    await user.type(screen.getByPlaceholderText(/ask a question/i), 'talk to a human');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => expect(screen.getByPlaceholderText(/ask a question/i)).toHaveValue('user@example.com'));
    // Autofilled, not auto-sent — only one POST has happened so far.
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
