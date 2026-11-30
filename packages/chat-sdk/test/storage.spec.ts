import { createDefaultStorageAdapter, createLocalStorageAdapter, createMemoryStorageAdapter } from '../src/storage';

describe('storage adapters', () => {
  it('createMemoryStorageAdapter get/set/clear round-trips', () => {
    const storage = createMemoryStorageAdapter();
    expect(storage.get('k')).toBeNull();
    storage.set('k', 'v');
    expect(storage.get('k')).toBe('v');
    storage.clear('k');
    expect(storage.get('k')).toBeNull();
  });

  it('createLocalStorageAdapter round-trips through jsdom localStorage', () => {
    const storage = createLocalStorageAdapter();
    storage.set('dbot:test', 'value');
    expect(window.localStorage.getItem('dbot:test')).toBe('value');
    expect(storage.get('dbot:test')).toBe('value');
    storage.clear('dbot:test');
    expect(window.localStorage.getItem('dbot:test')).toBeNull();
  });

  it('createDefaultStorageAdapter picks localStorage when window is available', () => {
    const storage = createDefaultStorageAdapter();
    storage.set('dbot:default-test', 'v');
    expect(window.localStorage.getItem('dbot:default-test')).toBe('v');
    storage.clear('dbot:default-test');
  });
});
