/**
 * A development build keeps its days in the page only - and still empties the
 * browser's database when told to, as the installed card's days are there
 * (REQ QB-16 (c)). Without a database, it creates none.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeIndexedDb } from "./fake-idb";

vi.mock("../src/const", async (original) => ({
  ...(await original<typeof import("../src/const")>()),
  BUILD_ID: "abc1234+",
}));

describe("clearing from a development build (QB-16)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    (globalThis as { indexedDB?: unknown }).indexedDB = undefined;
  });

  it("empties the database the installed card wrote", async () => {
    const { clearCache } = await import("../src/energy-cache");
    const idb = fakeIndexedDb({ days: { a: 1 }, meta: { a: { key: "a" } } });
    (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    await clearCache();
    expect(idb.stores.days.size).toBe(0);
    expect(idb.stores.meta.size).toBe(0);
    expect(idb.deleted).toBe(false);
  });

  it("creates no database where there is none", async () => {
    const { clearCache } = await import("../src/energy-cache");
    const idb = fakeIndexedDb(undefined);
    (globalThis as { indexedDB?: unknown }).indexedDB = idb.factory;
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    await clearCache();
    expect(idb.created).toBe(false);
  });
});
