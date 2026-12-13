/**
 * A small IndexedDB stand-in with key ranges - enough for the day cache:
 * open with upgrade, transactions, get/getAll/getAllKeys/put/delete/clear,
 * each with an optional key range. Every answer comes asynchronously, as in
 * a browser. Installs itself as `indexedDB` and `IDBKeyRange`.
 */
interface Range {
  lower: string;
  upper: string;
  lowerOpen: boolean;
  upperOpen: boolean;
}

interface Store {
  keyPath?: string;
  rows: Map<string, unknown>;
}

export interface RangeIdb {
  dbs: Record<string, { version: number; stores: Record<string, Store> }>;
  stats: { tx: number; puts: number; deletes: number; opened: number; getAllKeys: number };
  /** Transactions from now on never answer (a hanging Safari). */
  hang: (on: boolean) => void;
  /** Closes the connections as a browser may do on its own. */
  closeAll: () => void;
}

export function makeIdb(): RangeIdb {
  const dbs: RangeIdb["dbs"] = {};
  const later = (f: () => void) => setTimeout(f, 0);
  const stats = { tx: 0, puts: 0, deletes: 0, opened: 0, getAllKeys: 0 };
  let hanging = false;
  const open: { onclose: (() => void) | null }[] = [];
  const g = globalThis as Record<string, unknown>;
  g.IDBKeyRange = {
    bound: (lower: string, upper: string, lowerOpen = false, upperOpen = false): Range => ({
      lower,
      upper,
      lowerOpen,
      upperOpen,
    }),
  };
  const isRange = (k: unknown): k is Range =>
    typeof k === "object" && k !== null && "lower" in (k as object);
  const inRange = (k: string, r?: Range) =>
    !r ||
    ((r.lowerOpen ? k > r.lower : k >= r.lower) && (r.upperOpen ? k < r.upper : k <= r.upper));
  g.indexedDB = {
    open(name: string, version?: number) {
      stats.opened++;
      const request: Record<string, unknown> = {
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      };
      later(() => {
        const fresh = !dbs[name];
        if (fresh) dbs[name] = { version: 0, stores: {} };
        const state = dbs[name];
        const db: Record<string, unknown> = {
          objectStoreNames: { contains: (n: string) => n in state.stores },
          close: () => undefined,
          onversionchange: null,
          onclose: null,
          createObjectStore: (n: string, o?: { keyPath?: string }) => {
            state.stores[n] = { keyPath: o?.keyPath, rows: new Map() };
          },
          transaction: () => {
            stats.tx++;
            const tx: Record<string, unknown> = { oncomplete: null, onerror: null, onabort: null };
            if (hanging) {
              tx.objectStore = () => {
                const never = () => ({ onsuccess: null, onerror: null });
                return {
                  clear: never,
                  getAll: never,
                  getAllKeys: never,
                  get: never,
                  put: never,
                  delete: never,
                };
              };
              return tx;
            }
            let pending = 0;
            let scheduled = false;
            const done = () => {
              if (pending === 0 && !scheduled) {
                scheduled = true;
                later(() => {
                  if (pending === 0) (tx.oncomplete as (() => void) | null)?.();
                  else scheduled = false;
                });
              }
            };
            const answer = (work: () => unknown) => {
              const req: Record<string, unknown> = { onsuccess: null, onerror: null };
              pending++;
              later(() => {
                req.result = work();
                pending--;
                (req.onsuccess as (() => void) | null)?.();
                done();
              });
              return req;
            };
            tx.objectStore = (n: string) => {
              const s = state.stores[n];
              const sorted = (r?: Range) => [...s.rows.keys()].filter((k) => inRange(k, r)).sort();
              return {
                clear: () => answer(() => s.rows.clear()),
                getAll: (r?: Range) =>
                  answer(() => sorted(r).map((k) => structuredClone(s.rows.get(k)))),
                getAllKeys: (r?: Range) =>
                  answer(() => {
                    stats.getAllKeys++;
                    return sorted(r);
                  }),
                get: (k: string) => answer(() => structuredClone(s.rows.get(k))),
                put: (v: Record<string, unknown>, k?: string) =>
                  answer(() => {
                    stats.puts++;
                    s.rows.set(k ?? String(v[s.keyPath as string]), structuredClone(v));
                  }),
                delete: (k: string | Range) =>
                  answer(() => {
                    stats.deletes++;
                    if (isRange(k)) {
                      for (const key of sorted(k)) s.rows.delete(key);
                    } else s.rows.delete(k);
                  }),
              };
            };
            later(done);
            return tx;
          },
        };
        open.push(db as { onclose: (() => void) | null });
        request.result = db;
        if (fresh || (version !== undefined && version > state.version)) {
          state.version = version ?? 1;
          request.transaction = {
            abort: () => {
              delete dbs[name];
              request.aborted = true;
            },
          };
          (request.onupgradeneeded as (() => void) | null)?.();
          if (request.aborted) {
            (request.onerror as (() => void) | null)?.();
            return;
          }
        }
        (request.onsuccess as (() => void) | null)?.();
      });
      return request;
    },
  };
  return {
    dbs,
    stats,
    hang: (on) => {
      hanging = on;
    },
    closeAll: () => {
      for (const db of open.splice(0)) db.onclose?.();
    },
  };
}
