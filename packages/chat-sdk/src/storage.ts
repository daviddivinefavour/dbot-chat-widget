export interface ThreadStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  clear(key: string): void;
}

export function createLocalStorageAdapter(): ThreadStorage {
  return {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Private browsing, quota exceeded, etc. — degrade to no persistence rather than throw.
      }
    },
    clear(key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
    },
  };
}

export function createMemoryStorageAdapter(): ThreadStorage {
  const store = new Map<string, string>();
  return {
    get: (key) => store.get(key) ?? null,
    set: (key, value) => {
      store.set(key, value);
    },
    clear: (key) => {
      store.delete(key);
    },
  };
}

/** localStorage when available (browser), an in-memory Map otherwise (SSR, tests, non-browser runtimes). */
export function createDefaultStorageAdapter(): ThreadStorage {
  const hasLocalStorage = typeof window !== 'undefined' && !!window.localStorage;
  return hasLocalStorage ? createLocalStorageAdapter() : createMemoryStorageAdapter();
}
