/**
 * Just enough of IndexedDB to see a database emptied: open, a readwrite
 * transaction, clear() per store. Every answer comes asynchronously, as in a
 * browser.
 */
export interface FakeIdb {
  factory: IDBFactory;
  stores: Record<string, Map<string, unknown>>;
  /** Whether anyone deleted the whole database instead of emptying it. */
  deleted: boolean;
  /** Whether a database was created that was not there. */
  created: boolean;
  /** How often it was opened. */
  opened: number;
}

export function fakeIndexedDb(
  content: Record<string, Record<string, unknown>> | undefined,
  /** Transactions that never answer - a hanging Safari. */
  hang = false,
): FakeIdb {
  const later = (f: () => void) => setTimeout(f, 0);
  const state: FakeIdb = {
    factory: undefined as unknown as IDBFactory,
    stores: Object.fromEntries(
      Object.entries(content ?? {}).map(([name, rows]) => [name, new Map(Object.entries(rows))]),
    ),
    deleted: false,
    created: false,
    opened: 0,
  };
  const db = {
    objectStoreNames: { contains: (name: string) => name in state.stores },
    close: () => undefined,
    onversionchange: null,
    createObjectStore: (name: string) => {
      state.stores[name] = new Map();
    },
    transaction: (names: string | string[]) => {
      const tx: Record<string, unknown> = {
        oncomplete: null,
        onerror: null,
        onabort: null,
      };
      const list = Array.isArray(names) ? names : [names];
      for (const n of list) if (!(n in state.stores)) throw new Error(`no store ${n}`);
      const answer = (result: () => unknown, change?: () => void) => {
        const request: Record<string, unknown> = { onsuccess: null, onerror: null };
        if (!hang)
          later(() => {
            change?.();
            request.result = result();
            (request.onsuccess as (() => void) | null)?.();
          });
        return request;
      };
      tx.objectStore = (name: string) => ({
        clear: () =>
          answer(
            () => undefined,
            () => state.stores[name].clear(),
          ),
        getAll: () => answer(() => [...state.stores[name].values()]),
        getAllKeys: () => answer(() => [...state.stores[name].keys()]),
        get: (key: string) => answer(() => state.stores[name].get(key)),
        put: (value: unknown, key?: string) =>
          answer(
            () => undefined,
            () => state.stores[name].set(key ?? String((value as { key: string }).key), value),
          ),
        delete: (key: string) =>
          answer(
            () => undefined,
            () => state.stores[name].delete(key),
          ),
      });
      if (!hang) later(() => later(() => (tx.oncomplete as (() => void) | null)?.()));
      return tx;
    },
  };
  state.factory = {
    open: () => {
      state.opened++;
      const request: Record<string, unknown> = {
        result: db,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
        transaction: { abort: () => undefined },
      };
      later(() => {
        if (content === undefined) {
          // None there yet: the upgrade comes first.
          let aborted = false;
          request.transaction = {
            abort: () => {
              aborted = true;
            },
          };
          (request.onupgradeneeded as (() => void) | null)?.();
          if (aborted) {
            request.error = new Error("AbortError");
            (request.onerror as (() => void) | null)?.();
            return;
          }
          state.created = true;
        }
        (request.onsuccess as (() => void) | null)?.();
      });
      return request;
    },
    deleteDatabase: () => {
      state.deleted = true;
      return {};
    },
  } as unknown as IDBFactory;
  return state;
}
