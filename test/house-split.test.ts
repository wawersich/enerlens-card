// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from "vitest";
import { collectExtraIds, normalizeConfig } from "../src/config";
import { ConfigError, type HomeAssistant, type RawConfig } from "../src/types";
import { fakeMotion } from "./motion";

/*
 * The house split (fork): under the house label a bar splits the house's
 * value into parts - house, heating and water, car - with their figures.
 */

beforeAll(fakeMotion);

const ENTITIES = { solar: "sensor.pv", grid: "sensor.grid", house: "sensor.house" };

const SPLIT = [
  { entity: "sensor.rest_kwh", name: "Haus", color: "#7abbe0" },
  { entity: "sensor.heat_kwh", name: "Heizung & Wasser", color: "#e68f4e" },
  { entity: "sensor.car_kwh", name: "Auto", color: "#3a8df7" },
];

function cfg(nodes: Record<string, unknown>): RawConfig {
  return { type: "custom:enerlens-card", entities: { ...ENTITIES }, nodes } as RawConfig;
}

describe("nodes.house.split in the configuration", () => {
  it("reads the parts with name and colour, and watches their entities", () => {
    const config = normalizeConfig(cfg({ house: { split: SPLIT } }));
    expect(config.nodes.house.split).toEqual(SPLIT);
    expect(collectExtraIds(config)).toEqual([
      "sensor.rest_kwh",
      "sensor.heat_kwh",
      "sensor.car_kwh",
    ]);
  });

  it("drops a part without an entity, as the editor can leave one", () => {
    const config = normalizeConfig(cfg({ house: { split: [{ name: "leer" }, SPLIT[0]] } }));
    expect(config.nodes.house.split).toEqual([SPLIT[0]]);
  });

  it("is only for the house", () => {
    const config = normalizeConfig(cfg({ grid: { split: SPLIT } }));
    expect(config.nodes.grid.split).toBeUndefined();
  });

  it("must be a list", () => {
    expect(() => normalizeConfig(cfg({ house: { split: SPLIT[0] } }))).toThrow(ConfigError);
  });
});

function fakeHass(states: Record<string, [string, string]>): HomeAssistant {
  const entities: HomeAssistant["states"] = {};
  for (const [id, [state, unit]] of Object.entries(states)) {
    entities[id] = {
      entity_id: id,
      state,
      attributes: { unit_of_measurement: unit },
      last_changed: "2026-12-21T06:00:00+00:00",
      last_updated: "2026-12-21T06:00:00+00:00",
    };
  }
  return {
    states: entities,
    locale: { language: "de", number_format: "language" },
    language: "de",
    callWS: async () => ({}) as never,
  };
}

const STATES: Record<string, [string, string]> = {
  "sensor.pv": ["0", "W"],
  "sensor.grid": ["400", "W"],
  "sensor.house": ["400", "W"],
  "sensor.rest_kwh": ["1.06", "kWh"],
  "sensor.heat_kwh": ["3.09", "kWh"],
  "sensor.car_kwh": ["19.91", "kWh"],
};

type Card = HTMLElement & {
  setConfig: (c: unknown) => void;
  hass: HomeAssistant;
  updateComplete: Promise<unknown>;
};

describe("house split on the card", () => {
  beforeAll(async () => {
    (globalThis as unknown as Record<string, unknown>).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    await import("../src/enerlens-card");
  });

  async function mount(states = STATES): Promise<ShadowRoot> {
    const el = document.createElement("enerlens-card") as Card;
    el.setConfig(cfg({ house: { split: SPLIT } }));
    el.hass = fakeHass(states);
    document.body.appendChild(el);
    await el.updateComplete;
    return el.shadowRoot as ShadowRoot;
  }

  it("draws one bar part per entity, as long as its share, in its colour", async () => {
    const root = await mount();
    const parts = [...root.querySelectorAll<HTMLElement>(".node.house .split-bar span")];
    expect(parts.map((p) => p.style.flexGrow)).toEqual(["1.06", "3.09", "19.91"]);
    expect(parts.map((p) => p.style.background)).toEqual(["#7abbe0", "#e68f4e", "#3a8df7"]);
  });

  it("writes the figures below, the unit once", async () => {
    const root = await mount();
    const spans = root.querySelectorAll(".node.house .split-values span");
    const values = [...spans].map((s) => s.textContent?.trim()).join(" ");
    expect(values).toBe("1,1 · 3,1 · 19,9 kWh");
    expect(root.querySelector(".node.house .split")?.getAttribute("aria-label")).toBe(
      "Haus 1,1 kWh, Heizung & Wasser 3,1 kWh, Auto 19,9 kWh",
    );
  });

  it("leaves out a part without a number, and draws nothing when all are zero", async () => {
    const root = await mount({ ...STATES, "sensor.car_kwh": ["unavailable", "kWh"] });
    expect(root.querySelectorAll(".node.house .split-bar span")).toHaveLength(2);
    const zero = await mount({
      ...STATES,
      "sensor.rest_kwh": ["0", "kWh"],
      "sensor.heat_kwh": ["0", "kWh"],
      "sensor.car_kwh": ["0", "kWh"],
    });
    expect(zero.querySelector(".node.house .split")).toBeNull();
  });
});
