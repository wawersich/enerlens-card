// @vitest-environment happy-dom
/**
 * The editor preview keeps what was tapped on it (REQ EM-14, 12.12.2026).
 * Home Assistant builds a new preview card on every change in the editor
 * (hui-card: "Rebuild the card ... if we are in preview mode"); the old card
 * hands its look - quick buttons and the energy figures fetched - to the new
 * one. Only from one preview card to the next, only at once, never into the
 * browser's storage. Invented figures (N-9).
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { HomeAssistant } from "../src/types";
import { fakeMotion } from "./motion";

beforeAll(fakeMotion);

const H = 3_600_000;
const NOW = Date.parse("2026-10-19T12:30:00Z");

const CONFIG = {
  type: "custom:enerlens-card",
  memory_id: "prev0001",
  entities: {
    solar: "sensor.solar",
    grid: { import: "sensor.import", export: "sensor.export" },
    house: "sensor.house",
  },
  consumers: [{ entity: "sensor.heat", name: "Heizung" }],
  view: { energy_periods: ["power", "today", "month"] },
};

const STATES: Record<string, string> = {
  "sensor.solar": "300",
  "sensor.import": "0",
  "sensor.export": "100",
  "sensor.house": "200",
  "sensor.heat": "150",
  "sensor.solar2": "100",
};
const MEANS: Record<string, number> = {
  "sensor.solar": 2000,
  "sensor.import": 500,
  "sensor.export": 0,
  "sensor.house": 2500,
  "sensor.heat": 600,
};

type Card = HTMLElement & {
  setConfig: (c: unknown) => void;
  hass: HomeAssistant;
  updateComplete: Promise<unknown>;
  preview?: boolean;
};

/** Every request the cards sent, by type. */
let sent: string[] = [];
/** While set, the hourly figures wait for it (a slow recorder). */
let hold: Promise<void> | undefined;

function fakeHass(): HomeAssistant {
  const states: HomeAssistant["states"] = {};
  for (const [id, state] of Object.entries(STATES)) {
    states[id] = {
      entity_id: id,
      state,
      attributes: { unit_of_measurement: "W" },
      last_changed: "2026-10-19T12:00:00+00:00",
      last_updated: "2026-10-19T12:00:00+00:00",
    };
  }
  return {
    states,
    locale: { language: "de", number_format: "language", time_zone: "server" },
    language: "de",
    config: { time_zone: "UTC" },
    callWS: async (msg: Record<string, unknown>) => {
      sent.push(`${msg.type}${msg.period ? `:${msg.period}` : ""}`);
      if (msg.type === "recorder/get_statistics_metadata") {
        return (msg.statistic_ids as string[])
          .filter((id) => MEANS[id] !== undefined)
          .map((id) => ({
            statistic_id: id,
            mean_type: 1,
            has_mean: true,
            has_sum: false,
            unit_class: "power",
            statistics_unit_of_measurement: "W",
          })) as never;
      }
      if (msg.type !== "recorder/statistics_during_period" || msg.period !== "hour") {
        return {} as never;
      }
      if (hold) await hold;
      const start = Date.parse(String(msg.start_time));
      const out: Record<string, { start: number; mean: number }[]> = {};
      for (const id of msg.statistic_ids as string[]) {
        if (MEANS[id] === undefined) continue;
        out[id] = [];
        for (let t = start; t + H <= Math.floor(Date.now() / H) * H; t += H) {
          out[id].push({ start: t, mean: MEANS[id] });
        }
      }
      return out as never;
    },
  } as HomeAssistant;
}

async function settle(el: Card) {
  for (let i = 0; i < 4; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
  }
}

function build(config: Record<string, unknown>, preview: boolean): Card {
  const el = document.createElement("enerlens-card") as Card;
  // As hui-card builds it: configuration, then hass, then the preview flag.
  el.setConfig(config);
  el.hass = fakeHass();
  if (preview) el.preview = true;
  return el;
}

/** Home Assistant's card editor: the preview stands in its shadow root. */
function dialog(): ShadowRoot {
  const host = document.createElement("hui-dialog-edit-card");
  document.body.appendChild(host);
  return host.attachShadow({ mode: "open" });
}

async function mount(
  config: Record<string, unknown>,
  preview = true,
  where: ParentNode = dialog(),
): Promise<Card> {
  const el = build(config, preview);
  where.appendChild(el);
  await settle(el);
  return el;
}

/** What hui-card does in a preview on every change: a new card in place of the old. */
async function rebuild(old: Card, config: Record<string, unknown>, preview = true) {
  const el = build(config, preview);
  old.replaceWith(el);
  await settle(el);
  return el;
}

const energy = (el: Card) =>
  el.shadowRoot
    ?.querySelector(".energy-chip:not(.pv-scale-chip) .mode-label.active")
    ?.textContent?.trim();
const mode = (el: Card) =>
  el.shadowRoot?.querySelector(".view-chip .mode-label.active")?.textContent?.trim();
const tapEnergy = async (el: Card) => {
  el.shadowRoot?.querySelector<HTMLElement>(".energy-chip:not(.pv-scale-chip)")?.click();
  await settle(el);
};
const inner = (el: Card) => el as unknown as Record<string, unknown>;
const edited = (c: Record<string, unknown>) => ({ ...c, title: "Geändert" });

describe("the editor preview keeps its look across a rebuild (EM-14)", () => {
  beforeAll(async () => {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    await import("../src/enerlens-card");
  });
  afterAll(() => vi.useRealTimers());
  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
    sent = [];
    hold = undefined;
    // The cards just removed left their look; the next test is a dialog opened anew.
    vi.setSystemTime(Date.now() + 60_000);
  });

  it("keeps a tapped period, without fetching it again", async () => {
    const el = await mount(CONFIG);
    expect(energy(el)).toBe("kW");
    await tapEnergy(el);
    expect(energy(el)).toBe("Heute");
    const fetched = sent.filter((s) => s === "recorder/statistics_during_period:hour").length;
    const next = await rebuild(el, edited(CONFIG));
    expect(energy(next)).toBe("Heute");
    expect(sent.filter((s) => s === "recorder/statistics_during_period:hour").length).toBe(fetched);
  });

  it("keeps a tapped period with the default periods, which wait for the statistics check", async () => {
    const c = { ...CONFIG, view: {} };
    const el = await mount(c);
    await tapEnergy(el);
    expect(energy(el)).toBe("Heute");
    const next = await rebuild(el, edited(c));
    expect(energy(next)).toBe("Heute");
  });

  it("keeps the tapped average", async () => {
    const el = await mount(CONFIG);
    const before = mode(el);
    el.shadowRoot?.querySelector<HTMLElement>(".view-chip")?.click();
    await settle(el);
    const tapped = mode(el);
    expect(tapped).not.toBe(before);
    const next = await rebuild(el, edited(CONFIG));
    expect(mode(next)).toBe(tapped);
  });

  it("keeps the list scope and the PV scale", async () => {
    const c = {
      ...CONFIG,
      entities: {
        ...CONFIG.entities,
        solar: [
          { entity: "sensor.solar", kwp: 5 },
          { entity: "sensor.solar2", kwp: 2 },
        ],
      },
      view: { ...CONFIG.view, pv_scales: ["share", "peak"] },
      list: { scope: ["filtered", "full"] },
    };
    const el = await mount(c);
    const showAll = !inner(el)._showAll;
    const scale = inner(el)._pvScale === "peak" ? "share" : "peak";
    inner(el)._showAll = showAll;
    inner(el)._pvScale = scale;
    const next = await rebuild(el, edited(c));
    expect(inner(next)._showAll).toBe(showAll);
    expect(inner(next)._pvScale).toBe(scale);
  });

  it("takes a changed start value instead of the tapped one (QB-4)", async () => {
    const el = await mount(CONFIG);
    el.shadowRoot?.querySelector<HTMLElement>(".view-chip")?.click();
    await settle(el);
    await tapEnergy(el);
    const next = await rebuild(el, {
      ...CONFIG,
      view: { ...CONFIG.view, default_mode: "avg_long", default_energy: "month" },
    });
    expect(inner(next)._mode).toBe("avg_long");
    expect(inner(next)._energyPeriod).toBe("month");
  });

  it("drops a tapped period no longer offered", async () => {
    const el = await mount(CONFIG);
    await tapEnergy(el);
    const next = await rebuild(el, { ...CONFIG, view: { energy_periods: ["power", "month"] } });
    expect(energy(next)).toBe("kW");
  });

  it("starts in kW again when the dialog is opened anew", async () => {
    const el = await mount(CONFIG);
    await tapEnergy(el);
    el.remove();
    vi.setSystemTime(Date.now() + 5_000);
    const reopened = await mount(CONFIG);
    expect(energy(reopened)).toBe("kW");
  });

  it("hands nothing to a card with another memory id", async () => {
    const el = await mount(CONFIG);
    await tapEnergy(el);
    const other = await rebuild(el, { ...CONFIG, memory_id: "other001" });
    expect(energy(other)).toBe("kW");
  });

  it("hands nothing over without a memory id: two cards could not be told apart", async () => {
    const { memory_id: _, ...plain } = CONFIG;
    const el = await mount(plain);
    await tapEnergy(el);
    const next = await rebuild(el, edited(plain));
    expect(energy(next)).toBe("kW");
  });

  it("keeps the figures shown while an option that splits them is typed, and asks once it rests", async () => {
    const el = await mount(CONFIG);
    await tapEnergy(el);
    const solar = () => el.shadowRoot?.querySelector(".node.solar .value")?.textContent?.trim();
    const shown = solar();
    expect(shown).toContain("kWh");
    const hours = () => sent.filter((s) => s === "recorder/statistics_during_period:hour").length;
    const before = hours();
    let card = el;
    for (const min_w of [1, 12, 120]) {
      card = await rebuild(card, { ...CONFIG, flow: { min_w } });
      expect(energy(card)).toBe("Heute");
      expect(card.shadowRoot?.querySelector(".node.solar .value")?.textContent?.trim()).toBe(shown);
    }
    expect(hours()).toBe(before);
    await new Promise((r) => setTimeout(r, 2_200));
    await settle(card);
    expect(hours()).toBe(before + 1);
    expect(energy(card)).toBe("Heute");
  });

  it("asks a closed period again once an option that splits it rests, though it was final (EM-17, EM-14)", async () => {
    const c = { ...CONFIG, view: { energy_periods: ["power", "last_month"] } };
    const el = await mount(c);
    await tapEnergy(el);
    expect(energy(el)).toBe("Letzter Monat");
    const hours = () => sent.filter((s) => s === "recorder/statistics_during_period:hour").length;
    const before = hours();
    const next = await rebuild(el, { ...c, flow: { min_w: 120 } });
    await new Promise((r) => setTimeout(r, 2_300));
    await settle(next);
    expect(hours()).toBeGreaterThan(before);
    expect(inner(next)._energyStale).toBe(false);
  });

  it("takes the last of two quick taps on long periods while typing rests (EM-14)", async () => {
    const c = { ...CONFIG, view: { energy_periods: ["power", "year", "365d"] } };
    const el = await mount(c);
    // Within the two seconds after the configuration came: both taps wait.
    await tapEnergy(el);
    await tapEnergy(el);
    expect(energy(el)).toBe("365 Tage");
    vi.setSystemTime(Date.now() + 2_500);
    await new Promise((r) => setTimeout(r, 2_300));
    await settle(el);
    expect(inner(el)._energyPending).toBeUndefined();
    expect(inner(el)._period).toBe("365d");
  });

  it("does not hold a long period back after an edit that keeps the figures (EM-14)", async () => {
    const c = { ...CONFIG, view: { energy_periods: ["power", "year"] } };
    let el = await mount(c);
    vi.setSystemTime(Date.now() + 5_000);
    el = await rebuild(el, edited(c));
    const before = sent.length;
    await tapEnergy(el);
    await new Promise((r) => setTimeout(r, 300));
    await settle(el);
    expect(sent.slice(before).some((s) => s.startsWith("recorder/statistics_during_period"))).toBe(
      true,
    );
  });

  it("does not bring in a period after tapping back to kW (no tap, no fetch)", async () => {
    const c = { ...CONFIG, view: { default_energy: "today" } };
    const el = await mount(c);
    await tapEnergy(el);
    expect(energy(el)).toBe("Heute");
    // Back to kW: every period, then power again.
    for (let i = 0; i < 6 && energy(el) !== "kW"; i++) await tapEnergy(el);
    expect(energy(el)).toBe("kW");
    const hours = sent.filter((s) => s === "recorder/statistics_during_period:hour").length;
    const next = await rebuild(el, {
      ...c,
      entities: { ...c.entities, house: "sensor.heat" },
    });
    await settle(next);
    expect(energy(next)).toBe("kW");
    expect(sent.filter((s) => s === "recorder/statistics_during_period:hour").length).toBe(hours);
  });

  it("keeps a tapped period still loading, and shows it once it is there", async () => {
    const el = await mount(CONFIG);
    let release = () => {};
    hold = new Promise<void>((r) => {
      release = r;
    });
    await tapEnergy(el);
    const next = await rebuild(el, edited(CONFIG));
    expect(energy(next)).toBe("Heute");
    release();
    hold = undefined;
    await settle(next);
    expect(next.shadowRoot?.querySelector(".node.solar .value")?.textContent).toContain("kWh");
  });

  it("keeps the averages gathered so far", async () => {
    const el = await mount(CONFIG);
    const buffer = inner(el)._buffer;
    const next = await rebuild(el, edited(CONFIG));
    expect(inner(next)._buffer).toBe(buffer);
  });

  it("hands nothing over outside the card editor, e.g. on a dashboard being edited", async () => {
    const el = await mount(CONFIG, true, document.body);
    await tapEnergy(el);
    const next = await rebuild(el, edited(CONFIG));
    expect(energy(next)).toBe("kW");
    // Nor does a card moved on such a dashboard leave a look for the editor.
    const moved = await mount(CONFIG, true, document.body);
    await tapEnergy(moved);
    document.body.appendChild(moved);
    await settle(moved);
    const opened = await mount(CONFIG);
    expect(energy(opened)).toBe("kW");
  });

  it("never takes a look on a dashboard, and stores none from the preview", async () => {
    const el = await mount(CONFIG);
    await tapEnergy(el);
    const dashboard = await rebuild(el, CONFIG, false);
    expect(energy(dashboard)).toBe("kW");
    expect(Object.keys(localStorage).filter((k) => k.includes("energy"))).toEqual([]);
  });

  it("asks for the history lines once, across rebuilds too (issue #17)", async () => {
    const c = { ...CONFIG, list: { history: { consumers: true } } };
    const el = await mount(c);
    const lines = () =>
      sent.filter((s) => s === "recorder/statistics_during_period:5minute").length;
    const first = lines();
    expect(first).toBeGreaterThan(0);
    let card = el;
    for (const min_w of [5, 6, 7]) card = await rebuild(card, { ...c, flow: { min_w } });
    expect(lines()).toBe(first);
  });
});
