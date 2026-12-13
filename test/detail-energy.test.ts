// @vitest-environment happy-dom
/**
 * The detail window in a period (REQ DF-3, DF-6, DF-7, DF-9): chips, totals
 * that are the card's own, bars mirrored below zero, and the way back to
 * more-info when Home Assistant's chart element does not come. Invented
 * figures (N-9).
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DETAIL_NAME } from "../src/const";
import { detailSetup } from "../src/detail-dialog";
import type { HomeAssistant } from "../src/types";
import { fakeMotion } from "./motion";

const H = 3_600_000;
const NOW = Date.parse("2026-10-19T12:30:00Z");

const CONFIG = {
  type: "custom:enerlens-card",
  entities: {
    solar: "sensor.solar",
    grid: { import: "sensor.import", export: "sensor.export" },
    battery: { discharge: "sensor.out", charge: "sensor.in" },
    battery_soc: "sensor.soc",
    house: "sensor.house",
  },
  view: { energy_periods: ["power", "today", "month"] },
};

const STATES: Record<string, string> = {
  "sensor.solar": "300",
  "sensor.import": "0",
  "sensor.export": "100",
  "sensor.out": "0",
  "sensor.in": "200",
  "sensor.soc": "72",
  "sensor.house": "0",
  "sensor.balcony": "0",
  "sensor.roof": "0",
  "sensor.wallbox": "0",
  "sensor.car": "60",
  "sensor.c1": "200",
  "sensor.gridnet": "-1000",
  "sensor.batnet": "-600",
};

/** Mornings bought, afternoons sold: both directions on one day. */
const MEANS: Record<string, (t: number) => number> = {
  "sensor.solar": (t) => (new Date(t).getUTCHours() >= 8 ? 3000 : 0),
  "sensor.import": (t) => (new Date(t).getUTCHours() < 8 ? 500 : 0),
  "sensor.export": (t) => (new Date(t).getUTCHours() >= 8 ? 1000 : 0),
  "sensor.out": () => 0,
  "sensor.in": (t) => (new Date(t).getUTCHours() >= 8 ? 1000 : 0),
  "sensor.house": () => 500,
  "sensor.balcony": (t) => (new Date(t).getUTCHours() >= 8 ? 200 : 0),
  "sensor.roof": (t) => (new Date(t).getUTCHours() >= 8 ? 2800 : 0),
  "sensor.wallbox": (t) => (new Date(t).getUTCHours() === 9 ? 3700 : 0),
  "sensor.c1": () => 200,
  // Signed: bought before 08:00, sold after.
  "sensor.gridnet": (t) => (new Date(t).getUTCHours() < 8 ? 500 : -1000),
  "sensor.batnet": (t) => (new Date(t).getUTCHours() < 8 ? 300 : -600),
};

/** A month's request waits for this, or fails while `failMonth` is set. */
let holdMonth: Promise<void> | undefined;
let failMonth = false;
/** Means to use instead of MEANS in one test. */
let override: Record<string, (t: number) => number> = {};
/** Where a sensor's statistics begin, in one test. */
let firstRow: Record<string, number> = {};
/** Hours without a row, per sensor, in one test. */
let holes: Record<string, (t: number) => boolean> = {};
const MONTH_START = Date.parse("2026-10-10T00:00:00Z");

function fakeHass(): HomeAssistant {
  const states: HomeAssistant["states"] = {};
  for (const [id, state] of Object.entries(STATES)) {
    states[id] = {
      entity_id: id,
      state,
      attributes: { unit_of_measurement: id.includes("soc") ? "%" : "W" },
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
      if (msg.type === "recorder/get_statistics_metadata") {
        return (msg.statistic_ids as string[])
          .filter((id) => MEANS[id])
          .map((id) => ({ statistic_id: id, has_mean: true, unit_class: "power" })) as never;
      }
      if (msg.type !== "recorder/statistics_during_period" || msg.period !== "hour") {
        return {} as never;
      }
      const start = Date.parse(String(msg.start_time));
      if (start < MONTH_START) {
        if (holdMonth) await holdMonth;
        if (failMonth) throw new Error("recorder busy");
      }
      const out: Record<string, { start: number; mean: number }[]> = {};
      for (const id of msg.statistic_ids as string[]) {
        const mean = override[id] ?? MEANS[id];
        if (!mean) continue;
        out[id] = [];
        for (let t = start; t + H <= Math.floor(Date.now() / H) * H; t += H) {
          if (t < (firstRow[id] ?? 0)) continue;
          if (holes[id]?.(t)) continue;
          out[id].push({ start: t, mean: mean(t) });
        }
      }
      return out as never;
    },
  };
}

type Card = HTMLElement & {
  setConfig: (c: unknown) => void;
  hass: HomeAssistant;
  updateComplete: Promise<unknown>;
};
type Dialog = HTMLElement & {
  showDialog: (p: unknown) => Promise<void>;
  closeDialog: () => boolean;
  updateComplete: Promise<unknown>;
};
/** What the stand-in for HA's chart element was given. */
type Chart = HTMLElement & {
  data: { name: string; data: [number, number | null][]; itemStyle?: { color?: string } }[];
  options: { xAxis: { min: number; max: number } };
};

async function settle(el: { updateComplete: Promise<unknown> }) {
  for (let i = 0; i < 6; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
  }
}

async function mount(config: Record<string, unknown> = CONFIG) {
  const el = document.createElement("enerlens-card") as Card;
  el.setConfig(config);
  el.hass = fakeHass();
  document.body.appendChild(el);
  await settle(el);
  return el;
}

const cardChip = (el: Card) => el.shadowRoot?.querySelector<HTMLElement>(".energy-chip");
const cardLabel = (el: Card) =>
  cardChip(el)?.querySelector(".mode-label.active")?.textContent?.trim();
const text = (e?: Element | null) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();

/** Taps a node's target and opens the window the card asked for. */
async function open(el: Card, key: string, index = 0) {
  let params: unknown;
  el.addEventListener("show-dialog", (ev) => {
    params = (ev as CustomEvent).detail.dialogParams;
  });
  const hits = el.shadowRoot?.querySelectorAll<HTMLElement>(`.node.${key} .hit`);
  hits?.[index]?.click();
  const dialog = document.createElement(DETAIL_NAME) as Dialog;
  document.body.appendChild(dialog);
  await dialog.showDialog(params);
  await settle(dialog);
  return dialog;
}

const chips = (d: Dialog) => [
  ...(d.shadowRoot?.querySelectorAll<HTMLElement>("[role=radio]") ?? []),
];
const chart = (d: Dialog) => d.shadowRoot?.querySelector<Chart>(".chart.energy");

describe("the detail window in a period (REQ DF-3)", () => {
  beforeAll(async () => {
    fakeMotion();
    (globalThis as unknown as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    // A stand-in for HA's chart element: it keeps what it was given.
    customElements.define(
      "ha-chart-base",
      class extends HTMLElement {
        data: unknown;
        options: unknown;
        hass: unknown;
        height: unknown;
      },
    );
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    await import("../src/enerlens-card");
  });
  afterAll(() => vi.useRealTimers());
  afterEach(() => {
    holdMonth = undefined;
    failMonth = false;
    override = {};
    firstRow = {};
    holes = {};
    detailSetup.chartTag = "ha-chart-base";
    detailSetup.chartWaitMs = 5000;
    localStorage.clear();
    document.body.innerHTML = "";
  });

  it("offers the card's periods without kW and starts on the card's", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    expect(cardLabel(el)).toBe("Heute");
    const d = await open(el, "grid");
    expect(chips(d).map((c) => text(c))).toEqual(["Heute", "Monat"]);
    expect(chips(d).map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "false"]);
  });

  it("the kWh axis: no line finer than its one decimal, no minus on zero (DF-23)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const y = (
      chart(d)?.options as unknown as {
        yAxis: { minInterval?: number; axisLabel: { formatter: (v: number) => string } };
      }
    ).yAxis;
    expect(y.minInterval).toBe(0.1);
    expect(y.axisLabel.formatter(-0.04)).toBe("0");
  });

  it("the sums' arrows red in, green out, as at the node (C-8)", async () => {
    const el = await mount();
    const d = await open(el, "grid");
    const arrows = [...(d.shadowRoot?.querySelectorAll<HTMLElement>(".sum > span") ?? [])].map(
      (s) => s.getAttribute("style") ?? "",
    );
    expect(arrows).toEqual([
      "color:var(--error-color, #db4437)",
      "color:var(--success-color, #43a047)",
    ]);
  });

  it("the corrected house: its bars are house plus balcony, its total the node's (DF-14)", async () => {
    const el = await mount({
      ...CONFIG,
      entities: {
        ...CONFIG.entities,
        solar: [{ entity: "sensor.solar" }, { entity: "sensor.balcony", house: "excluded" }],
      },
    });
    cardChip(el)?.click();
    await settle(el);
    const node = text(el.shadowRoot?.querySelector(".node.house .value"));
    const d = await open(el, "house");
    const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
    expect(c?.data.map((s) => s.name)).toEqual(["Haus"]);
    const bars = (c?.data[0].data ?? [])
      .map((p) => (Array.isArray(p) ? p[1] : (p as { value: [number, number] }).value[1]))
      .filter((v) => v !== null);
    // 500 W all day, 200 W more from 08:00 - one kWh-bar per hour.
    expect(bars.slice(0, 8).every((v) => v === 0.5)).toBe(true);
    expect(bars.slice(8).every((v) => v === 0.7)).toBe(true);
    const sum = text(d.shadowRoot?.querySelector(".sum b"));
    expect(node).toContain(sum);
  });

  it("PV: one bar per source, stacked, the sum the node's figure (DF-13)", async () => {
    const el = await mount({
      ...CONFIG,
      entities: {
        ...CONFIG.entities,
        solar: [
          { entity: "sensor.roof", name: "Dach" },
          { entity: "sensor.balcony", name: "Balkon" },
        ],
      },
    });
    cardChip(el)?.click();
    await settle(el);
    const node = text(el.shadowRoot?.querySelector(".node.solar .value"));
    const d = await open(el, "solar");
    const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
    expect(c?.data.map((s) => s.name)).toEqual(["Dach", "Balkon"]);
    const at8 = (s: { data: unknown[] }) => {
      const p = s.data[8] as [number, number] | { value: [number, number] };
      return Array.isArray(p) ? p[1] : p.value[1];
    };
    expect(c?.data.map(at8)).toEqual([2.8, 0.2]);
    const sums = [...(d.shadowRoot?.querySelectorAll(".sums > *") ?? [])].map((x) => text(x));
    expect(sums[0]).toMatch(/^PV /);
    expect(node).toContain(sums[0].replace(/^PV /, ""));
    expect(sums.slice(1).map((x) => x.split(" ")[0])).toEqual(["Dach", "Balkon"]);
  });

  it("a wallbox with a charge: its own bars, its total as in the list (DF-15)", async () => {
    const el = await mount({
      ...CONFIG,
      consumers: [
        {
          entity: "sensor.wallbox",
          name: "Wallbox",
          charge: { soc: "sensor.car", show: "always" },
        },
      ],
    });
    cardChip(el)?.click();
    await settle(el);
    let params: unknown;
    el.addEventListener("show-dialog", (ev) => {
      params = (ev as CustomEvent).detail.dialogParams;
    });
    el.shadowRoot?.querySelector<HTMLElement>('.row[data-key="sensor.wallbox"] .row-hit')?.click();
    const d = document.createElement(DETAIL_NAME) as Dialog;
    document.body.appendChild(d);
    await d.showDialog(params);
    await settle(d);
    const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
    expect(c?.data.map((s) => s.name)).toEqual(["Wallbox"]);
    const bars = (c?.data[0].data ?? []).map((p) =>
      Array.isArray(p) ? p[1] : (p as { value: [number, number] }).value[1],
    );
    expect(bars[9]).toBe(3.7);
    expect(text(d.shadowRoot?.querySelector(".sum b"))).toBe("3,7 kWh");
  });

  it("a consumer's standby below zero: bars as they are, adding up to its total (DF-17)", async () => {
    override = { "sensor.wallbox": (t) => (new Date(t).getUTCHours() === 9 ? 3700 : -10) };
    try {
      const el = await mount({
        ...CONFIG,
        consumers: [
          {
            entity: "sensor.wallbox",
            name: "Wallbox",
            charge: { soc: "sensor.car", show: "always" },
          },
        ],
      });
      cardChip(el)?.click();
      await settle(el);
      let params: unknown;
      el.addEventListener("show-dialog", (ev) => {
        params = (ev as CustomEvent).detail.dialogParams;
      });
      el.shadowRoot
        ?.querySelector<HTMLElement>('.row[data-key="sensor.wallbox"] .row-hit')
        ?.click();
      const d = document.createElement(DETAIL_NAME) as Dialog;
      document.body.appendChild(d);
      await d.showDialog(params);
      await settle(d);
      const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
      const bars = (c?.data[0].data ?? [])
        .map((p) => (Array.isArray(p) ? p[1] : (p as { value: [number, number] }).value[1]))
        .filter((v): v is number => v !== null);
      expect(bars[0]).toBe(-0.01);
      const total = bars.reduce((a, v) => a + v, 0);
      expect(text(d.shadowRoot?.querySelector(".sum b"))).toBe(
        `${total.toFixed(1).replace(".", ",")} kWh`,
      );
    } finally {
      override = {};
    }
  });

  it("PV with no source known at all: no figure, as the node shows none (DF-13)", async () => {
    const el = await mount({
      ...CONFIG,
      entities: {
        ...CONFIG.entities,
        solar: [{ entity: "sensor.ghost1" }, { entity: "sensor.ghost2" }],
      },
    });
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "solar");
    const head = text(d.shadowRoot?.querySelector(".sums > .total"));
    expect(head).toBe("PV —");
  });

  it("the rest: house minus the shown consumers, its total that of its row (DF-18)", async () => {
    const el = await mount({ ...CONFIG, consumers: [{ entity: "sensor.c1", name: "Eins" }] });
    cardChip(el)?.click();
    await settle(el);
    const row = text(el.shadowRoot?.querySelector(".row.rest .row-value"));
    let params: unknown;
    el.addEventListener("show-dialog", (ev) => {
      params = (ev as CustomEvent).detail.dialogParams;
    });
    el.shadowRoot?.querySelector<HTMLElement>(".row.rest .row-hit")?.click();
    const d = document.createElement(DETAIL_NAME) as Dialog;
    document.body.appendChild(d);
    await d.showDialog(params);
    await settle(d);
    const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
    const bars = (c?.data[0].data ?? [])
      .map((p) => (Array.isArray(p) ? p[1] : (p as { value: [number, number] }).value[1]))
      .filter((v) => v !== null);
    // 500 W house, 200 W shown: 0.3 kWh each hour.
    expect(bars.every((v) => v === 0.3)).toBe(true);
    expect(text(d.shadowRoot?.querySelector(".sum b"))).toBe(row);
  });

  it("a grid with one signed sensor: its balance hour by hour, the node's figure on top (DF-20)", async () => {
    const el = await mount({ ...CONFIG, entities: { ...CONFIG.entities, grid: "sensor.gridnet" } });
    cardChip(el)?.click();
    await settle(el);
    const node = text(el.shadowRoot?.querySelector(".node.grid .value"));
    const d = await open(el, "grid");
    const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
    const at = (i: number) => {
      const p = c?.data[0].data[i] as [number, number] | { value: [number, number] };
      return Array.isArray(p) ? p[1] : p.value[1];
    };
    expect(at(2)).toBe(0.5);
    expect(at(9)).toBe(-1);
    // The balance as the node writes it, arrow and all (EM-3).
    expect(node).toContain(text(d.shadowRoot?.querySelector(".sum b")));
  });

  it("a signed grid with invert: arrow and balance as at the node (DF-20, EM-3)", async () => {
    const el = await mount({
      ...CONFIG,
      entities: { ...CONFIG.entities, grid: { entity: "sensor.gridnet", invert: true } },
    });
    cardChip(el)?.click();
    await settle(el);
    const nodeArrow = el.shadowRoot?.querySelector(".node.grid .arrow")?.getAttribute("data-arrow");
    const node = text(el.shadowRoot?.querySelector(".node.grid .value"));
    const d = await open(el, "grid");
    const head = d.shadowRoot?.querySelector(".sum");
    expect(head?.querySelector("span")?.textContent).toBe(nodeArrow);
    expect(node).toContain(text(head?.querySelector("b")));
  });

  it("a signed battery: no figure as at the node, charge bars below zero (DF-20, EM-3)", async () => {
    const el = await mount({
      ...CONFIG,
      entities: { ...CONFIG.entities, battery: "sensor.batnet" },
    });
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "battery");
    expect(d.shadowRoot?.querySelector(".sum b")).toBeNull();
    const c = d.shadowRoot?.querySelector<Chart>(".chart.energy");
    const p = c?.data[0].data[9] as unknown as {
      value: [number, number];
      itemStyle?: { color?: string };
    };
    expect(p.value[1]).toBe(-0.6);
    expect(p.itemStyle?.color).toBeTruthy();
  });

  it("totals the card's own figures (DF-3)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const figures = [...(el.shadowRoot?.querySelectorAll(".node.grid .figure") ?? [])].map((f) =>
      text(f),
    );
    const d = await open(el, "grid");
    const sums = [...(d.shadowRoot?.querySelectorAll(".sum") ?? [])].map((s) => text(s));
    // 8 hours bought at 0.5 kW, 4 sold at 1 kW - up to the last full hour.
    expect(sums[0]).toContain("4,0 kWh");
    expect(sums[1]).toContain("4,0 kWh");
    for (const [i, sum] of sums.entries()) {
      expect(figures[i]).toContain(sum.match(/[\d,]+ kWh/)?.[0]);
    }
  });

  it("draws import up and export mirrored below zero, in the card's colours (DF-3, DF-6)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const c = chart(d);
    expect(c, "HA's chart element").toBeTruthy();
    const [up, down] = c?.data ?? [];
    expect(up.name).toBe("Bezug");
    expect(down.name).toBe("Einspeisung");
    const values = (s: typeof up) => s.data.map(([, v]) => v).filter((v) => v !== null) as number[];
    expect(values(up).every((v) => v >= 0)).toBe(true);
    expect(values(down).every((v) => v <= 0)).toBe(true);
    expect(values(up).reduce((a, b) => a + b, 0)).toBeCloseTo(4, 6);
    expect(values(down).reduce((a, b) => a + b, 0)).toBeCloseTo(-4, 6);
    expect(up.itemStyle?.color).toBe("#488fc2");
    expect(down.itemStyle?.color).toBe("#8353d1");
    // The whole day on the axis, the hours to come empty.
    expect(c?.options.xAxis.min).toBe(Date.parse("2026-10-19T00:00:00Z"));
    expect(c?.options.xAxis.max).toBe(Date.parse("2026-10-20T00:00:00Z"));
  });

  it("switches its own period, never the card's (DF-3)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "battery", 1);
    chips(d)[1].click();
    await settle(d);
    expect(chips(d).map((c) => c.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(cardLabel(el)).toBe("Heute");
    const [up, down] = chart(d)?.data ?? [];
    expect(up.name).toBe("Entladen");
    expect(down.name).toBe("Laden");
  });

  it("opens an entity's more-info from its total (DF-9)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const seen: string[] = [];
    d.addEventListener("hass-more-info", (ev) => seen.push((ev as CustomEvent).detail.entityId));
    for (const button of d.shadowRoot?.querySelectorAll<HTMLElement>("button.sum") ?? []) {
      button.click();
    }
    expect(seen).toEqual(["sensor.import", "sensor.export"]);
  });

  it("shows the period tapped last, however slow the one before (DF-10)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    let release = () => {};
    holdMonth = new Promise((r) => {
      release = r;
    });
    chips(d)[1].click();
    await settle(d);
    // Dimmed while it loads, totals included, the chip already on Monat.
    expect(d.shadowRoot?.querySelector(".sums")?.classList.contains("busy")).toBe(true);
    chips(d)[0].click();
    await settle(d);
    release();
    await settle(d);
    expect(chips(d).map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(chart(d)?.options.xAxis.min).toBe(Date.parse("2026-10-19T00:00:00Z"));
    expect(d.shadowRoot?.querySelector(".sums")?.classList.contains("busy")).toBe(false);
  });

  it("goes back to the period it shows when another one fails (DF-3)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const sums = () => [...(d.shadowRoot?.querySelectorAll(".sum") ?? [])].map((x) => text(x));
    const before = sums();
    failMonth = true;
    chips(d)[1].click();
    await settle(d);
    expect(chips(d).map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(sums()).toEqual(before);
  });

  it("moves through the periods by keyboard, one tab stop (DF-9, QB-14)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    expect(chips(d).map((c) => c.tabIndex)).toEqual([0, -1]);
    chips(d)[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await settle(d);
    expect(chips(d).map((c) => c.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    expect(chips(d).map((c) => c.tabIndex)).toEqual([-1, 0]);
    chips(d)[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await settle(d);
    expect(chips(d).map((c) => c.getAttribute("aria-checked"))).toEqual(["true", "false"]);
  });

  it("never shows a period's energy below zero, as the node does not", async () => {
    override = { "sensor.export": () => -300 };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const sums = [...(d.shadowRoot?.querySelectorAll(".sum") ?? [])].map((x) => text(x));
    expect(sums[1]).toContain("0,0 kWh");
    const down = chart(d)?.data[1];
    const values = (down?.data ?? []).map((p) => (Array.isArray(p) ? p[1] : null));
    expect(values.every((v) => v === null || v <= 0)).toBe(true);
  });

  it("draws the same figures again in another theme (DF-6)", async () => {
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const d = (await open(el, "grid")) as Dialog & { hass?: HomeAssistant };
    const hass = fakeHass();
    d.hass = { ...hass, themes: { darkMode: false } };
    await settle(d);
    const before = chart(d)?.data;
    d.hass = { ...hass, themes: { darkMode: true } };
    await settle(d);
    expect(chart(d)?.data, "drawn again").not.toBe(before);
    expect(chart(d)?.data).toEqual(before);
  });

  it("opens more-info instead when HA's chart element never comes (DF-7)", async () => {
    detailSetup.chartTag = "ha-chart-missing";
    detailSetup.chartWaitMs = 20;
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    const seen: string[] = [];
    const order: string[] = [];
    el.addEventListener("hass-more-info", (ev) => {
      seen.push((ev as CustomEvent).detail.entityId);
      order.push("more-info");
    });
    let closed = false;
    document.body.addEventListener("dialog-closed", () => {
      closed = true;
      order.push("closed");
    });
    await open(el, "grid");
    await new Promise((r) => setTimeout(r, 60));
    expect(closed).toBe(true);
    // Today's figures: the node shows export below, its entity is the fallback.
    expect(seen).toHaveLength(1);
    // Closed first: more-info keeps the focus, it does not go back to the node.
    expect(order).toEqual(["closed", "more-info"]);
  });

  it("a late house: the PV window from its own start, grey before the card's (DF-3)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    expect(cardLabel(el)).toBe("Monat ab 5.10.");
    const node = text(el.shadowRoot?.querySelector(".node.solar .value"));
    const d = await open(el, "solar");
    const c = chart(d);
    expect(c?.data.map((s) => s.name)).toEqual(["PV", "PV · gemessen, nicht im Wert der Karte"]);
    const grey = c?.data[1];
    const value = (p: unknown) =>
      Array.isArray(p) ? p[1] : (p as { value: [number, number] }).value[1];
    // 1. to 4.10.: 16 hours of 3 kW a day, grey; nothing grey from the 5th.
    const greyBars = (grey?.data ?? []).map(value);
    expect(greyBars.slice(0, 4)).toEqual([48, 48, 48, 48]);
    expect(greyBars.slice(4).every((v) => v === null)).toBe(true);
    const colour = (c?.data[0].data ?? []).map(value);
    expect(colour.slice(0, 4).every((v) => v === null)).toBe(true);
    expect(colour[4]).toBe(48);
    // On top the full sum; below, why the card counts less, and what it counts.
    const sum = text(d.shadowRoot?.querySelector(".sum b"));
    const late = text(d.shadowRoot?.querySelector(".late"));
    expect(late).toContain("ab 5.10.");
    expect(late).toContain("Haus");
    expect(late).toContain(node.replace(/\s*kWh.*/, ""));
    expect(sum).not.toBe(node);
    expect(Number.parseFloat(sum.replace(/\./g, "").replace(",", "."))).toBeCloseTo(
      Number.parseFloat(node.replace(/\./g, "").replace(",", ".")) + 192,
      0,
    );
  });

  it("a late house: the house window as before, no grey bars (DF-3)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "house");
    expect(chart(d)?.data.map((s) => s.name)).toEqual(["Haus"]);
  });

  it("a late house: the grid window names both of the card's figures (DF-3)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    expect(chart(d)?.data.map((s) => s.name)).toEqual([
      "Bezug",
      "Einspeisung",
      "Bezug · gemessen, nicht im Wert der Karte",
      "Einspeisung · gemessen, nicht im Wert der Karte",
    ]);
    const late = text(d.shadowRoot?.querySelector(".late"));
    expect(late).toMatch(/dort Bezug [\d.,]+ kWh, Einspeisung [\d.,]+ kWh/);
  });

  it("a late house: stacked PV sources all grey before it, each named (DF-3)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount({
      ...CONFIG,
      entities: {
        ...CONFIG.entities,
        solar: [
          { entity: "sensor.roof", name: "Dach" },
          { entity: "sensor.balcony", name: "Balkon" },
        ],
      },
    });
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "solar");
    const series = chart(d)?.data ?? [];
    expect(series.map((s) => s.name)).toEqual([
      "Dach",
      "Balkon",
      "Dach · gemessen, nicht im Wert der Karte",
      "Balkon · gemessen, nicht im Wert der Karte",
    ]);
    expect(series[2].itemStyle?.color).toBe(series[3].itemStyle?.color);
    expect(series[2].itemStyle?.color).not.toBe(series[0].itemStyle?.color);
  });

  it("a late grid direction: the grid window still names both card figures (DF-3)", async () => {
    firstRow = {
      "sensor.house": Date.parse("2026-10-03T00:00:00Z"),
      "sensor.export": Date.parse("2026-10-05T00:00:00Z"),
    };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const late = text(d.shadowRoot?.querySelector(".late"));
    expect(late).toMatch(/dort Bezug [\d.,]+ kWh, Einspeisung [\d.,]+ kWh/);
  });

  it("a late house: grey bars filled in from neighbours are paler (DF-3, EM-11)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const day = Date.parse("2026-10-02T00:00:00Z");
    holes = { "sensor.import": (t) => t >= day && t < day + 24 * H };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    const grey = chart(d)?.data.find((s) => s.name === "Bezug · gemessen, nicht im Wert der Karte");
    const second = grey?.data[1] as unknown as { itemStyle?: { opacity?: number } };
    expect(second?.itemStyle?.opacity).toBe(0.45);
    const first = grey?.data[0] as unknown;
    expect(Array.isArray(first)).toBe(true);
  });

  it("a late house: a consumer's window from its own start, grey before (DF-3)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount({ ...CONFIG, consumers: [{ entity: "sensor.c1", name: "Eins" }] });
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    let params: unknown;
    el.addEventListener("show-dialog", (ev) => {
      params = (ev as CustomEvent).detail.dialogParams;
    });
    el.shadowRoot?.querySelector<HTMLElement>('.row[data-key="sensor.c1"] .row-hit')?.click();
    const d = document.createElement(DETAIL_NAME) as Dialog;
    document.body.appendChild(d);
    await d.showDialog(params);
    await settle(d);
    const names = chart(d)?.data.map((s) => s.name);
    expect(names).toEqual(["Eins", "Eins · gemessen, nicht im Wert der Karte"]);
    const late = text(d.shadowRoot?.querySelector(".late"));
    expect(late).toContain("ab 5.10.");
    // 200 W from the 1st: 4.8 kWh a day, four days before the card's start.
    const sum = text(d.shadowRoot?.querySelector(".sum b"));
    const row = Number.parseFloat(late.replace(/.*dort ([\d.,]+) kWh.*/, "$1").replace(",", "."));
    expect(Number.parseFloat(sum.replace(",", "."))).toBeCloseTo(row + 19.2, 1);
  });

  it("a signed grid: the window's warning per half, the worse counts (DF-3, EM-11)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    // Two days missing before the card's start: filled in from neighbours.
    const from = Date.parse("2026-10-02T00:00:00Z");
    holes = { "sensor.gridnet": (t) => t >= from && t < from + 48 * H };
    const el = await mount({
      ...CONFIG,
      entities: { ...CONFIG.entities, grid: "sensor.gridnet" },
    });
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "grid");
    // 48 of about 444 hours filled: over 10 % for each half - not half that
    // for both together.
    const sum = d.shadowRoot?.querySelector(".sums .sum");
    expect(sum?.className).toContain("warn2");
  });

  it("a late import: the hint names the direction that set the start (EM-9)", async () => {
    firstRow = { "sensor.import": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount();
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "solar");
    expect(text(d.shadowRoot?.querySelector(".late"))).toContain("weil Bezug erst ab dann");
  });

  it("a signed grid and battery: the hint names both halves of the card (DF-3)", async () => {
    firstRow = { "sensor.house": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount({
      ...CONFIG,
      entities: { ...CONFIG.entities, grid: "sensor.gridnet", battery: "sensor.batnet" },
    });
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const grid = text((await open(el, "grid")).shadowRoot?.querySelector(".late"));
    expect(grid).toMatch(/dort Bezug [\d.,]+ kWh, Einspeisung [\d.,]+ kWh/);
    const battery = text((await open(el, "battery")).shadowRoot?.querySelector(".late"));
    expect(battery).toMatch(/dort Entladen [\d.,]+ kWh, Laden [\d.,]+ kWh/);
    expect(battery).not.toContain("—");
  });

  it("a house that is a consumer too: the house window as always (DF-3)", async () => {
    firstRow = { "sensor.import": Date.parse("2026-10-05T00:00:00Z") };
    const el = await mount({ ...CONFIG, consumers: [{ entity: "sensor.house", name: "Haus" }] });
    cardChip(el)?.click();
    await settle(el);
    cardChip(el)?.click();
    await settle(el);
    const d = await open(el, "house");
    expect(chart(d)?.data.map((s) => s.name)).toEqual(["Haus"]);
    expect(text(d.shadowRoot?.querySelector(".late"))).not.toContain("grauen");
  });
});
