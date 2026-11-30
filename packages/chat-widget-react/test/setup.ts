import '@testing-library/jest-dom';

// jsdom doesn't implement scrollIntoView — a test-environment gap, not something
// product code should defensively guard against (every real browser has it).
Element.prototype.scrollIntoView = jest.fn();
