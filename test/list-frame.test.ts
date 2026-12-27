// @vitest-environment happy-dom
/**
 * The frames around the list rows (REQ LZ-8, LZ-16, PV-12): one switch for
 * consumers and the rest (`list.consumer_frame`), one for the PV rows
 * (`list.solar_frame`), each list on its own.
 */
import { render } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChargeTracker } from "../src/charge";
import { normalizeConfig } from "../src/config";
import { buildBreakdown } from "../src/consumers";
import { buildModel } from "../src/model";
import { renderList, renderSolarSide } from "../src/render/list";
import type { HomeAssistant, RawConfig } from "../src/types";

afterEach(() => vi.restoreAllMocks());

function hassWith(states: Record<string, string>): HomeAssistant {
  const all: HomeAssistant["states"] = {};
  for (const [id, state] of Object.entries(states)) {
    all[id] = {
      entity_id: id,
      state,
      attributes: { unit_of_measurement: "W" },
      last_changed: "",
      last_updated: "",
    };
  }
  return {
    states: all,
    locale: { language: "de", number_format: "language" },
    language: "de",
    callWS: async () => ({}) as never,
  } as HomeAssistant;
}

const LIVE = {
  "sensor.solar": "0",
  "sensor.grid": "3000",
  "sensor.house": "3000",
  "sensor.wallbox": "2000",
  "sensor.pump": "600",
};

function draw(extra: Record<string, unknown>, stacked = false): HTMLElement {
  const cfg = normalizeConfig({
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid", house: "sensor.house" },
    consumers: [
      { entity: "sensor.wallbox", name: "Wallbox", color: "#5c6bc0" },
      { entity: "sensor.pump", name: "Pumpe" },
    ],
    ...extra,
  } as RawConfig);
  const hass = hassWith(LIVE);
  const tracker = new ChargeTracker();
  const model = buildModel(hass, cfg, (e) => tracker.state(hass, e));
  const host = document.createElement("div");
  render(renderList(buildBreakdown(model, cfg), cfg, hass, vi.fn(), stacked), host);
  return host;
}

describe("list.consumer_frame (LZ-8)", () => {
  it("is off by default and reads on", () => {
    const base = {
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
    } as RawConfig;
    expect(normalizeConfig(base).list.consumerFrame).toBe(false);
    expect(normalizeConfig({ ...base, list: { consumer_frame: true } }).list.consumerFrame).toBe(
      true,
    );
  });

  it("draws nothing extra while off", () => {
    const host = draw({});
    expect(host.querySelector(".list")?.classList.contains("framed")).toBe(false);
    expect(host.querySelector(".frame")).toBeNull();
  });

  it("frames every row in its own colour, the rest too", () => {
    const host = draw({ list: { consumer_frame: true } });
    expect(host.querySelector(".list")?.classList.contains("framed")).toBe(true);
    const rows = [...host.querySelectorAll(".rows .row")] as HTMLElement[];
    expect(rows.length).toBe(3);
    for (const row of rows) expect(row.querySelector(".frame")).not.toBeNull();
    expect(rows[0].style.getPropertyValue("--el-frame")).toBe("#5c6bc0");
  });

  it("frames below the cross as well", () => {
    const host = draw({ list: { consumer_frame: true } }, true);
    expect(host.querySelectorAll(".rows .row .frame").length).toBe(3);
  });
});

describe("list.solar_frame: a frame around the PV rows (LZ-8, PV-12)", () => {
  type Pv = { list?: Record<string, unknown>; layout?: string; energy?: boolean; w?: number };

  /** The PV rows the card would hand the list: one per source, in its colour. */
  function setup(opts: Pv, sources = ["sensor.roof", "sensor.west"]) {
    const cfg = normalizeConfig({
      type: "custom:enerlens-card",
      entities: {
        solar: sources.length === 1 ? sources[0] : sources.map((entity) => ({ entity })),
        grid: "sensor.grid",
        house: "sensor.house",
      },
      consumers: [{ entity: "sensor.wallbox", color: "#5c6bc0" }],
      ...(opts.layout ? { layout: opts.layout } : {}),
      list: { solar: true, ...opts.list },
    } as RawConfig);
    if (opts.energy) {
      cfg.energy = { consumers: {}, roles: {} } as unknown as typeof cfg.energy;
    }
    const hass = hassWith({ ...LIVE, "sensor.roof": "800", "sensor.west": "400" });
    const tracker = new ChargeTracker();
    const model = buildModel(hass, cfg, (e) => tracker.state(hass, e));
    const pv = sources.map((entity, i) => ({
      key: entity,
      entity,
      name: entity,
      color: i === 0 ? "#f57c00" : "#fbc02d",
      w: opts.w ?? 500,
      isRest: false,
    })) as never[];
    return { cfg, hass, breakdown: buildBreakdown(model, cfg), pv };
  }

  function drawPv(opts: Pv, stacked = false, sources?: string[]): HTMLElement {
    const { cfg, hass, breakdown, pv } = setup(opts, sources);
    const host = document.createElement("div");
    render(renderList(breakdown, cfg, hass, vi.fn(), stacked, pv), host);
    return host;
  }

  const list = (host: HTMLElement) => host.querySelector(".list") as HTMLElement;
  const pvRows = (host: HTMLElement) =>
    [...host.querySelectorAll(".pv-rows .row")] as HTMLElement[];

  it("is off by default, reads on, refuses what is not a switch", () => {
    const base = {
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
    } as RawConfig;
    expect(normalizeConfig(base).list.solarFrame).toBe(false);
    expect(normalizeConfig({ ...base, list: { solar_frame: true } }).list.solarFrame).toBe(true);
    expect(() =>
      normalizeConfig({ ...base, list: { solar_frame: "yes" } } as unknown as RawConfig),
    ).toThrow();
  });

  it("reads consumer_frame, and no longer the unreleased list.frame", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const base = {
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
    } as RawConfig;
    expect(normalizeConfig({ ...base, list: { consumer_frame: true } }).list.consumerFrame).toBe(
      true,
    );
    expect(warn).not.toHaveBeenCalled();
    expect(
      normalizeConfig({ ...base, list: { frame: true } } as RawConfig).list.consumerFrame,
    ).toBe(false);
    expect(warn).toHaveBeenCalled();
  });

  it("leaves the PV rows without a frame under consumer_frame alone, only indented", () => {
    const host = drawPv({ list: { consumer_frame: true } });
    expect(list(host).classList.contains("framed")).toBe(true);
    expect(pvRows(host).length).toBe(2);
    expect(host.querySelector(".pv-rows .frame")).toBeNull();
    expect(host.querySelector(".pv-rows")?.classList.contains("framed-block")).toBe(false);
    expect(host.querySelector(".rows")?.classList.contains("framed-block")).toBe(true);
    expect(host.querySelector(".rows .frame")).not.toBeNull();
  });

  it("frames every PV row in its source's colour, the consumers only indented", () => {
    const host = drawPv({ list: { solar_frame: true } });
    expect(list(host).classList.contains("framed")).toBe(true);
    const rows = pvRows(host);
    expect(rows.length).toBe(2);
    for (const row of rows) expect(row.querySelector(".frame:not(.plain)")).not.toBeNull();
    expect(rows[0].style.getPropertyValue("--el-frame")).toBe("#f57c00");
    expect(rows[1].style.getPropertyValue("--el-frame")).toBe("#fbc02d");
    expect(host.querySelector(".pv-rows")?.classList.contains("framed-block")).toBe(true);
    expect(host.querySelector(".rows")?.classList.contains("framed-block")).toBe(false);
    expect(host.querySelector(".rows .frame")).toBeNull();
  });

  it("frames both blocks with both switches", () => {
    const host = drawPv({ list: { solar_frame: true, consumer_frame: true } });
    expect(host.querySelector(".pv-rows")?.classList.contains("framed-block")).toBe(true);
    expect(host.querySelector(".rows")?.classList.contains("framed-block")).toBe(true);
    expect(host.querySelectorAll(".pv-rows .frame:not(.plain)").length).toBe(2);
    expect(host.querySelectorAll(".rows .frame:not(.plain)").length).toBe(2);
  });

  it("counts a consumer's own frame as a framed consumer block", () => {
    const { cfg, hass, breakdown, pv } = setup({ list: { solar_frame: true } });
    cfg.consumers[0].frame = true;
    const host = document.createElement("div");
    render(renderList(breakdown, cfg, hass, vi.fn(), false, pv), host);
    expect(host.querySelector(".rows")?.classList.contains("framed-block")).toBe(true);
  });

  it("frames below the cross as well", () => {
    const host = drawPv({ list: { solar_frame: true } }, true);
    expect(list(host).classList.contains("stacked")).toBe(true);
    expect(host.querySelectorAll(".pv-rows .row .frame:not(.plain)").length).toBe(2);
  });

  it("frames the PV-only list", () => {
    const host = drawPv({ list: { enabled: false, solar_frame: true } });
    expect(host.querySelector(".rows")).toBeNull();
    expect(list(host).classList.contains("framed")).toBe(true);
    expect(host.querySelectorAll(".pv-rows .frame:not(.plain)").length).toBe(2);
  });

  it("frames a single PV source", () => {
    const host = drawPv({ list: { solar_frame: true } }, false, ["sensor.roof"]);
    expect(pvRows(host).length).toBe(1);
    expect(pvRows(host)[0].querySelector(".frame:not(.plain)")).not.toBeNull();
  });

  it("keeps the frame and its colour at 0 W", () => {
    const host = drawPv({ list: { solar_frame: true }, w: 0 });
    expect(pvRows(host)[0].querySelector(".frame:not(.plain)")).not.toBeNull();
    expect(pvRows(host)[0].style.getPropertyValue("--el-frame")).toBe("#f57c00");
  });

  it("keeps the frame in the energy mode", () => {
    const host = drawPv({ list: { solar_frame: true }, energy: true });
    expect(host.querySelectorAll(".pv-rows .frame:not(.plain)").length).toBe(2);
  });

  describe("PV rows on the left (Square · solar left)", () => {
    function drawSide(listOpts: Record<string, unknown>) {
      const { cfg, hass, breakdown, pv } = setup({ layout: "square_left", list: listOpts });
      const side = document.createElement("div");
      render(renderSolarSide(breakdown, cfg, hass, vi.fn(), pv), side);
      const main = document.createElement("div");
      render(renderList(breakdown, cfg, hass, vi.fn(), false, pv, true), main);
      return { side, main };
    }

    it("frames the left rows with solar_frame alone, the consumers stay plain", () => {
      const { side, main } = drawSide({ solar_frame: true });
      expect(side.querySelector(".list")?.classList.contains("framed")).toBe(true);
      expect(side.querySelectorAll(".pv-rows .frame:not(.plain)").length).toBe(2);
      expect(main.querySelector(".list")?.classList.contains("framed")).toBe(false);
      expect(main.querySelector(".frame")).toBeNull();
    });

    it("leaves the left rows alone with consumer_frame alone", () => {
      const { side, main } = drawSide({ consumer_frame: true });
      expect(side.querySelector(".list")?.classList.contains("framed")).toBe(false);
      expect(side.querySelector(".frame")).toBeNull();
      expect(main.querySelector(".list")?.classList.contains("framed")).toBe(true);
      expect(main.querySelectorAll(".rows .frame:not(.plain)").length).toBe(2);
    });
  });
});

/** Kept for the per-entry tests: draws with its own consumers. */
function drawWith(
  consumers: Record<string, unknown>[],
  extra: Record<string, unknown> = {},
  stacked = false,
  states: Record<string, string> = LIVE,
): HTMLElement {
  const cfg = normalizeConfig({
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid", house: "sensor.house" },
    consumers,
    ...extra,
  } as unknown as RawConfig);
  const hass = hassWith(states);
  const tracker = new ChargeTracker();
  const model = buildModel(hass, cfg, (e) => tracker.state(hass, e));
  const host = document.createElement("div");
  render(renderList(buildBreakdown(model, cfg), cfg, hass, vi.fn(), stacked), host);
  return host;
}

const rowOf = (host: HTMLElement, key: string) =>
  host.querySelector(`.rows .row[data-key="${key}"]`) as HTMLElement;

describe("frame per entry (LZ-16)", () => {
  const base = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  it("reads frame on a consumer and on the rest entry, off by default", () => {
    const cfg = normalizeConfig({
      ...base,
      consumers: [
        { entity: "sensor.wallbox", frame: true },
        { entity: "sensor.pump" },
        { type: "rest", frame: true },
      ],
    } as RawConfig);
    expect(cfg.consumers[0].frame).toBe(true);
    expect(cfg.consumers[1].frame ?? false).toBe(false);
    expect(cfg.rest?.frame).toBe(true);
  });

  it("rejects a frame that is not a switch, like every other switch", () => {
    expect(() =>
      normalizeConfig({
        ...base,
        consumers: [{ entity: "sensor.wallbox", frame: "yes" }],
      } as unknown as RawConfig),
    ).toThrow();
  });

  it("frames only the entry that asks for it, the list takes the framed layout", () => {
    const host = drawWith([
      { entity: "sensor.wallbox", name: "Wallbox", color: "#5c6bc0", frame: true },
      { entity: "sensor.pump", name: "Pumpe" },
    ]);
    expect(host.querySelector(".list")?.classList.contains("framed")).toBe(true);
    const wallbox = rowOf(host, "sensor.wallbox");
    expect(wallbox.querySelector(".frame:not(.plain)")).not.toBeNull();
    expect(wallbox.style.getPropertyValue("--el-frame")).toBe("#5c6bc0");
    const pump = rowOf(host, "sensor.pump");
    expect(pump.querySelector(".frame")).toBeNull();
    expect(pump.style.getPropertyValue("--el-frame")).toBe("");
    expect(rowOf(host, "__rest__").querySelector(".frame")).toBeNull();
  });

  it("frames the rest on its own", () => {
    const host = drawWith([
      { entity: "sensor.wallbox" },
      { entity: "sensor.pump" },
      { type: "rest", frame: true },
    ]);
    expect(rowOf(host, "__rest__").querySelector(".frame:not(.plain)")).not.toBeNull();
    expect(rowOf(host, "sensor.wallbox").querySelector(".frame")).toBeNull();
  });

  it("frames every entry while the card's switch is on, whatever the entry says", () => {
    const host = drawWith([{ entity: "sensor.wallbox", frame: false }, { entity: "sensor.pump" }], {
      list: { consumer_frame: true },
    });
    expect(host.querySelectorAll(".rows .row .frame:not(.plain)").length).toBe(3);
  });

  it("draws the same rows for the card's switch as for every entry's", () => {
    const strip = (host: HTMLElement) => host.innerHTML.replace(/<!--[\s\S]*?-->/g, "");
    for (const stacked of [false, true]) {
      const global = drawWith(
        [{ entity: "sensor.wallbox" }, { entity: "sensor.pump" }],
        { list: { consumer_frame: true } },
        stacked,
      );
      const each = drawWith(
        [
          { entity: "sensor.wallbox", frame: true },
          { entity: "sensor.pump", frame: true },
          { type: "rest", frame: true },
        ],
        {},
        stacked,
      );
      expect(strip(each)).toBe(strip(global));
    }
  });

  it("keeps the framed layout while the framed entry is hidden", () => {
    const host = drawWith(
      [{ entity: "sensor.wallbox", frame: true }, { entity: "sensor.pump" }],
      {},
      false,
      { ...LIVE, "sensor.wallbox": "0", "sensor.house": "1000" },
    );
    expect(rowOf(host, "sensor.wallbox")).toBeNull();
    expect(host.querySelector(".list")?.classList.contains("framed")).toBe(true);
  });

  it("gives a banded entry without frame the frame's shape, without its line", () => {
    const host = drawWith([
      { entity: "sensor.wallbox", frame: true },
      { entity: "sensor.pump", highlight: { band: true } },
    ]);
    const pump = rowOf(host, "sensor.pump");
    expect(pump.querySelector(".frame.plain")).not.toBeNull();
    expect(pump.style.getPropertyValue("--el-frame")).toBe("");
  });

  it("leaves a banded entry as before when no entry is framed", () => {
    const host = drawWith([
      { entity: "sensor.wallbox" },
      { entity: "sensor.pump", highlight: { band: true } },
    ]);
    expect(host.querySelector(".list")?.classList.contains("framed")).toBe(false);
    expect(host.querySelector(".frame")).toBeNull();
  });

  it("does not frame the PV-only list while the consumer list is off", () => {
    const host = drawWith([{ entity: "sensor.wallbox", frame: true }], {
      list: { enabled: false },
    });
    expect(host.querySelector(".framed")).toBeNull();
  });

  it("keeps the frame of an unavailable consumer in the energy mode", () => {
    const cfg = normalizeConfig({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid", house: "sensor.house" },
      consumers: [{ entity: "sensor.wallbox", frame: true }, { entity: "sensor.pump" }],
    } as RawConfig);
    cfg.energy = {
      consumers: { "sensor.wallbox": { tier: 0, note: "" } },
    } as unknown as typeof cfg.energy;
    const hass = hassWith({ ...LIVE, "sensor.wallbox": "unavailable" });
    const tracker = new ChargeTracker();
    const model = buildModel(hass, cfg, (e) => tracker.state(hass, e));
    const wallbox = buildBreakdown(model, cfg, true).entries.find(
      (e) => e.key === "sensor.wallbox",
    );
    expect(wallbox?.powerUnknown).toBe(true);
    expect(wallbox?.frame).toBe(true);
  });
});
