// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { normalizeConfig } from "../src/config";
import { RING_INSET_PX, ringGeometry } from "../src/render/ring";
import { SOURCE_KEY_PREFIX, sourceSegments } from "../src/sources";
import { ConfigError, type HomeAssistant, type RawConfig } from "../src/types";
import { fakeMotion } from "./motion";

/*
 * The source ring at the house (REQ R-7): where the house's power comes from,
 * PV, battery and grid, from the same split that moves the dots.
 */

beforeAll(fakeMotion);

const ENTITIES = {
  solar: "sensor.pv",
  grid: "sensor.grid",
  house: "sensor.house",
  battery: "sensor.bat",
};

function cfg(over: Record<string, unknown> = {}): RawConfig {
  return { type: "custom:enerlens-card", entities: { ...ENTITIES }, ...over } as RawConfig;
}

const key = (connection: string) => `${SOURCE_KEY_PREFIX}${connection}`;

describe("ring.house in the configuration (R-7)", () => {
  it("shows the consumers unless asked otherwise - existing cards stay as they are", () => {
    const config = normalizeConfig(cfg({ consumers: [{ entity: "sensor.heat" }] }));
    expect(config.ring.house).toBe("consumers");
    expect(config.ring.enabled).toBe(true);
  });

  it("asked for the sources, the ring is on without any consumer", () => {
    const config = normalizeConfig(cfg({ ring: { house: "sources" } }));
    expect(config.ring.house).toBe("sources");
    expect(config.ring.enabled).toBe(true);
  });

  it("both rings need no consumers either", () => {
    const config = normalizeConfig(cfg({ ring: { house: "both" } }));
    expect(config.ring.house).toBe("both");
    expect(config.ring.enabled).toBe(true);
  });

  it("an explicit ring.enabled: false still wins", () => {
    const config = normalizeConfig(cfg({ ring: { house: "sources", enabled: false } }));
    expect(config.ring.enabled).toBe(false);
  });

  it("an unknown value is refused, like every other choice", () => {
    expect(() => normalizeConfig(cfg({ ring: { house: "origin" } }))).toThrow(ConfigError);
  });
});

describe("two rings at the house (R-7)", () => {
  const NODE = 90;
  const px = 100 / (NODE - 2 * RING_INSET_PX);
  const edges = (band: "full" | "outer" | "inner") => {
    const { r, strokeWidth } = ringGeometry(NODE, band);
    return { outer: r + strokeWidth / 2, inner: r - strokeWidth / 2, strokeWidth };
  };

  it("the outer ring lies where and as wide as the other nodes' border: the same outline", () => {
    // The one ring is centred on the node's outer edge (K-14).
    const contour = ringGeometry(NODE).r;
    expect(edges("outer").outer).toBeCloseTo(contour, 6);
    expect(edges("outer").strokeWidth).toBeCloseTo(2 * px, 6);
  });

  it("the inner ring follows inside it, after a gap", () => {
    const gap = edges("outer").inner - edges("inner").outer;
    expect(gap).toBeCloseTo(1 * px, 6);
    expect(edges("inner").strokeWidth).toBeCloseTo(5 * px, 6);
  });
});

describe("sourceSegments (R-7)", () => {
  const config = normalizeConfig(cfg({ ring: { house: "sources" } }));

  it("shares of PV, battery and grid in their node colours, in a fixed order", () => {
    const segments = sourceSegments(
      { grid_house: 500, solar_house: 1500, battery_house: 1000, solar_grid: 4000 },
      config,
    );
    expect(segments.map((s) => s.key)).toEqual([
      key("solar_house"),
      key("battery_house"),
      key("grid_house"),
    ]);
    expect(segments.map((s) => s.share)).toEqual([0.5, 1 / 3, 1 / 6]);
    expect(segments.map((s) => s.color)).toEqual([
      config.colors.solar,
      config.colors.battery_discharge,
      config.colors.grid_import,
    ]);
  });

  it("counts only what reaches the house - export and charging are left out", () => {
    const segments = sourceSegments(
      { solar_house: 800, solar_grid: 3000, solar_battery: 2000, grid_battery: 900 },
      config,
    );
    expect(segments).toEqual([
      { key: key("solar_house"), share: 1, color: config.colors.solar, isRest: false },
    ]);
  });

  it("a connection below flow.min_w gets no segment, as it gets no dots", () => {
    const segments = sourceSegments(
      { solar_house: 2000, grid_house: config.flow.minW - 1 },
      config,
    );
    expect(segments.map((s) => s.key)).toEqual([key("solar_house")]);
  });

  it("nothing reaching the house: no ring", () => {
    expect(sourceSegments({}, config)).toEqual([]);
    expect(sourceSegments({ solar_grid: 1000 }, config)).toEqual([]);
  });
});

function fakeHass(states: Record<string, string>): HomeAssistant {
  const entities: HomeAssistant["states"] = {};
  for (const [id, state] of Object.entries(states)) {
    entities[id] = {
      entity_id: id,
      state,
      attributes: { unit_of_measurement: "W" },
      last_changed: "2026-11-30T10:00:00+00:00",
      last_updated: "2026-11-30T10:00:00+00:00",
    };
  }
  return {
    states: entities,
    locale: { language: "de", number_format: "language" },
    language: "de",
    callWS: async () => ({}) as never,
  };
}

type Card = HTMLElement & {
  setConfig: (c: unknown) => void;
  hass: HomeAssistant;
  updateComplete: Promise<unknown>;
  shadowRoot: ShadowRoot | null;
};

/** 2 kW PV and 1 kW from the battery for a 4 kW house, 1 kW from the grid. */
const STATES = {
  "sensor.pv": "2000",
  "sensor.bat": "1000",
  "sensor.grid": "1000",
  "sensor.house": "4000",
  "sensor.heat": "3000",
};

async function mount(extra: Record<string, unknown>): Promise<Card> {
  const el = document.createElement("enerlens-card") as Card;
  el.setConfig({
    type: "custom:enerlens-card",
    entities: { ...ENTITIES },
    consumers: [{ entity: "sensor.heat", name: "Heat pump" }],
    ...extra,
  });
  el.hass = fakeHass(STATES);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

const houseKeys = (el: Card) =>
  [...(el.shadowRoot?.querySelectorAll(".node.house svg.ring circle.ring-seg") ?? [])].map(
    (c) => (c as SVGElement).dataset.key,
  );

describe("the source ring on the card (R-7)", () => {
  beforeAll(async () => {
    (globalThis as unknown as Record<string, unknown>).ResizeObserver ??= class {
      observe() {}
      disconnect() {}
    };
    await import("../src/enerlens-card");
  });

  afterEach(() => {
    document.body.innerHTML = "";
    localStorage.clear();
  });

  it("by default the house ring still shows the consumers", async () => {
    const el = await mount({});
    const keys = houseKeys(el);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.some((k) => k?.startsWith(SOURCE_KEY_PREFIX))).toBe(false);
  });

  it("with ring.house: sources it shows PV, battery and grid instead", async () => {
    const el = await mount({ ring: { house: "sources" } });
    expect(houseKeys(el).sort()).toEqual(
      [key("battery_house"), key("grid_house"), key("solar_house")].sort(),
    );
    const node = el.shadowRoot?.querySelector(".node.house") as HTMLElement;
    expect(node.classList.contains("has-ring")).toBe(true);
    // The list keeps its consumers: only the ring changes.
    expect(el.shadowRoot?.textContent).toContain("Heat pump");
  });

  it("with ring.house: both the sources go outside, the consumers inside", async () => {
    const el = await mount({ ring: { house: "both" } });
    const keysOf = (selector: string) =>
      [...(el.shadowRoot?.querySelectorAll(`.node.house ${selector} circle.ring-seg`) ?? [])].map(
        (c) => (c as SVGElement).dataset.key,
      );
    expect(el.shadowRoot?.querySelector(".node.house svg.ring.full")).toBeNull();
    expect(keysOf("svg.ring.outer").sort()).toEqual(
      [key("battery_house"), key("grid_house"), key("solar_house")].sort(),
    );
    const inner = keysOf("svg.ring.inner");
    expect(inner.length).toBeGreaterThan(0);
    expect(inner.some((k) => k?.startsWith(SOURCE_KEY_PREFIX))).toBe(false);
  });

  it("ring.enabled: false draws no ring for the sources either", async () => {
    const el = await mount({ ring: { house: "sources", enabled: false } });
    expect(houseKeys(el)).toEqual([]);
  });
});
