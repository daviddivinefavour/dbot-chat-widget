import { shouldAutofillEmail } from '../src/contact-prefill';

describe('shouldAutofillEmail', () => {
  const base = {
    status: 'awaiting_contact' as const,
    knownEmail: 'user@example.com',
    alreadyOffered: false,
    currentInputValue: '',
  };

  it('autofills when awaiting_contact, a known email exists, not yet offered, and input is empty', () => {
    expect(shouldAutofillEmail(base)).toBe(true);
  });

  it('does not autofill if already offered this session', () => {
    expect(shouldAutofillEmail({ ...base, alreadyOffered: true })).toBe(false);
  });

  it('does not autofill if there is no known email', () => {
    expect(shouldAutofillEmail({ ...base, knownEmail: undefined })).toBe(false);
  });

  it('does not autofill outside awaiting_contact', () => {
    expect(shouldAutofillEmail({ ...base, status: 'active' })).toBe(false);
  });

  it('does not autofill if the user has already typed something', () => {
    expect(shouldAutofillEmail({ ...base, currentInputValue: 'already typing' })).toBe(false);
  });
});
