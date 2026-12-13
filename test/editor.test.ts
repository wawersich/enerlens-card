// @vitest-environment happy-dom
/**
 * The editor's job is not to lose configuration. Every form a balance quantity
 * can take in YAML must survive the round trip form -> YAML -> form, and a
 * source the user picked must stay put while the fields under it are still
 * empty (REQ E-1, A-1, A-5, G-5).
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DEFAULT_CONSUMER_PALETTE, swatchHex } from "../src/colors";
import { normalizeConfig } from "../src/config";
import { NO_DESIGN, flowDesigns } from "../src/designs";
import type { HomeAssistant, RawConfig } from "../src/types";
import { topSchema, unfoldAll } from "./editor-panels";

type Editor = HTMLElement & {
  setConfig: (c: RawConfig) => void;
  hass: HomeAssistant;
  updateComplete: Promise<unknown>;
  shadowRoot: ShadowRoot | null;
};

type Field = {
  name?: string;
  type?: string;
  flatten?: boolean;
  schema?: Field[];
  selector?: Record<string, unknown>;
};
type Form = HTMLElement & { data: Record<string, unknown>; schema: Field[] };

const hass = {
  states: {},
  locale: { language: "de", number_format: "language" as const },
  language: "de",
  callWS: async () => ({}) as never,
} as HomeAssistant;

/** The reference installation's shape: no signed battery sensor, two entities. */
const SPLIT_BATTERY: RawConfig = {
  type: "custom:enerlens-card",
  entities: {
    solar: "sensor.solar",
    grid: "sensor.grid",
    house: "sensor.house",
    battery: { discharge: "sensor.bat_out", charge: "sensor.bat_in" },
    battery_soc: "sensor.soc",
  },
  update_interval_s: 5,
};

async function mount(config: RawConfig): Promise<Editor> {
  const el = document.createElement("enerlens-card-editor") as Editor;
  el.hass = hass;
  el.setConfig(config);
  document.body.appendChild(el);
  await el.updateComplete;
  await unfoldAll(el);
  return el;
}

/**
 * The rest's colour as the editor writes it: into the rest entry since
 * 30.10.2026 - a colour change is a change to the rest (REQ L-21).
 */
const restColourOf = (config?: RawConfig): string | undefined =>
  (config?.consumers as { type?: string; color?: string }[] | undefined)?.find(
    (entry) => entry.type === "rest",
  )?.color;

const form = (el: Editor): Form => el.shadowRoot?.querySelector("ha-form") as Form;

/** Every ha-form in the editor - the colours split it into more than one. */
const forms = (el: Editor): Form[] =>
  [...(el.shadowRoot?.querySelectorAll("ha-form") ?? [])] as unknown as Form[];

/** A field anywhere in the nested schema of any of them, by name. */
function findField(el: Editor, name: string): Field | undefined {
  let hit: Field | undefined;
  const walk = (fields: Field[]) => {
    for (const field of fields) {
      if (field.name === name && !field.schema) hit = field;
      if (field.schema) walk(field.schema);
    }
  };
  for (const each of forms(el)) walk(each.schema ?? []);
  return hit;
}

/** Names of all fields under "entities", grids flattened. */
function entityFields(el: Editor): string[] {
  const group = topSchema(el).find((g) => g.name === "entities");
  const names: string[] = [];
  const walk = (fields: Field[]) => {
    for (const f of fields) {
      if (f.schema) walk(f.schema);
      else if (f.name) names.push(f.name);
    }
  };
  walk(group?.schema ?? []);
  return names;
}

function sourceOptions(el: Editor, quantity: string): string[] {
  // Each quantity sits in its own section under "entities" (E-3).
  const field = findField(el, `${quantity}_source`);
  const select = field?.selector?.select as { options: Array<{ value: string }> };
  return select.options.map((o) => o.value);
}

/** Reproduces what ha-form emits when a field changes, then the echo HA sends
 *  back through setConfig. Returns the emitted config. */
async function change(el: Editor, patch: Record<string, unknown>): Promise<RawConfig> {
  let saved: RawConfig | undefined;
  const listener = (ev: Event) => {
    saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
  };
  el.addEventListener("config-changed", listener);
  form(el).dispatchEvent(
    new CustomEvent("value-changed", { detail: { value: { ...form(el).data, ...patch } } }),
  );
  el.removeEventListener("config-changed", listener);
  if (!saved) throw new Error("no config-changed event");
  el.setConfig(saved);
  await el.updateComplete;
  return saved;
}

describe("editor", () => {
  beforeAll(async () => {
    await import("../src/editor");
  });

  describe("reading a configuration", () => {
    it("recognises a split battery and shows its two pickers", async () => {
      const el = await mount(SPLIT_BATTERY);
      expect(form(el).data.battery_source).toBe("split");
      expect(form(el).data.battery_discharge).toBe("sensor.bat_out");
      expect(form(el).data.battery_charge).toBe("sensor.bat_in");
      const names = entityFields(el);
      expect(names).toContain("battery_discharge");
      expect(names).toContain("battery_charge");
      // The single-entity picker is not offered next to the split one.
      expect(names).not.toContain("battery");
    });

    it("recognises an inverted entity", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: { entity: "sensor.grid", invert: true } },
      });
      expect(form(el).data.grid_source).toBe("entity");
      expect(form(el).data.grid).toBe("sensor.grid");
      expect(form(el).data.grid_invert).toBe(true);
    });

    it("reads a missing house as derived and a missing battery as none", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "sensor.grid" },
      });
      expect(form(el).data.house_source).toBe("derived");
      expect(form(el).data.battery_source).toBe("none");
      // No battery, nothing to pick a state of charge for (REQ A-5).
      expect(entityFields(el)).not.toContain("battery_soc");
    });

    it("offers derived only once (REQ A-1)", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "derived", house: "sensor.house" },
      });
      expect(sourceOptions(el, "grid")).toContain("derived");
      expect(sourceOptions(el, "house")).not.toContain("derived");
      expect(sourceOptions(el, "battery")).not.toContain("derived");
    });
  });

  describe("writing a configuration", () => {
    it("keeps the split battery when something else is saved (REQ E-1)", async () => {
      const el = await mount(SPLIT_BATTERY);
      const saved = await change(el, { update_interval_s: 10 });
      expect(saved.update_interval_s).toBe(10);
      expect(saved.entities?.battery).toEqual({
        discharge: "sensor.bat_out",
        charge: "sensor.bat_in",
      });
    });

    it("writes the inverted form only when the switch is on", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "sensor.grid" },
      });
      let saved = await change(el, { grid_invert: true });
      expect(saved.entities?.grid).toEqual({ entity: "sensor.grid", invert: true });
      saved = await change(el, { grid_invert: false });
      // Back to the plain string - no {entity, invert: false} clutter in the YAML.
      expect(saved.entities?.grid).toBe("sensor.grid");
    });

    it("builds a split grid from its two pickers", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "sensor.grid" },
      });
      // Half a split is held in the form, not written (E-1, 29.10.2026) ...
      await expect(change(el, { grid_source: "split" })).rejects.toThrow("no config-changed");
      // ... and written once both pickers are filled.
      const saved = await change(el, { grid_import: "sensor.in", grid_export: "sensor.out" });
      expect(saved.entities?.grid).toEqual({ import: "sensor.in", export: "sensor.out" });
    });

    it("writes derived explicitly, except for the house", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "sensor.grid", house: "sensor.house" },
      });
      let saved = await change(el, { battery_source: "derived" });
      expect(saved.entities?.battery).toBe("derived");
      saved = await change(el, { battery_source: "none", house_source: "derived" });
      expect(saved.entities?.battery).toBeUndefined();
      expect(saved.entities?.house).toBeUndefined();
    });

    it("drops the state of charge with the battery", async () => {
      const el = await mount(SPLIT_BATTERY);
      const saved = await change(el, { battery_source: "none" });
      expect(saved.entities?.battery).toBeUndefined();
      expect(saved.entities?.battery_soc).toBeUndefined();
    });
  });

  describe("form state", () => {
    it("keeps a chosen source while its fields are still empty", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "sensor.grid" },
      });
      const saved = await change(el, { battery_source: "split" });
      // Nothing to write yet - but the form must not snap back to "none".
      expect(saved.entities?.battery).toBeUndefined();
      expect(form(el).data.battery_source).toBe("split");
      expect(entityFields(el)).toContain("battery_discharge");
    });

    it("keeps a half-filled split in the form until both pickers are set", async () => {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar: "sensor.solar", grid: "sensor.grid" },
      });
      await change(el, { battery_source: "split" });
      const saved = await change(el, { battery_discharge: "sensor.bat_out" });
      expect(saved.entities?.battery).toBeUndefined();
      expect(form(el).data.battery_discharge).toBe("sensor.bat_out");
    });

    it("takes an outside edit over its own state", async () => {
      const el = await mount(SPLIT_BATTERY);
      await change(el, { battery_source: "entity" });
      // The YAML editor hands back something we did not emit.
      el.setConfig({ ...SPLIT_BATTERY, entities: { ...SPLIT_BATTERY.entities, grid: "derived" } });
      await el.updateComplete;
      expect(form(el).data.battery_source).toBe("split");
      expect(form(el).data.grid_source).toBe("derived");
    });
  });

  it("round-trips every source form unchanged", async () => {
    const config: RawConfig = {
      type: "custom:enerlens-card",
      entities: {
        solar: { entity: "sensor.solar", invert: true },
        grid: { import: "sensor.in", export: "sensor.out" },
        house: "derived",
        battery: { discharge: "sensor.bat_out", charge: "sensor.bat_in" },
        battery_soc: "sensor.soc",
      },
    };
    const el = await mount(config);
    // An edit elsewhere leaves the entities exactly as typed (issue #19).
    expect((await change(el, { title: "x" })).entities).toEqual(config.entities);
    // Only the edited one is rebuilt; the others stay as typed, house:
    // "derived" included (issue #19).
    const saved = await change(el, { solar_invert: false });
    expect(saved.entities).toEqual({ ...config.entities, solar: "sensor.solar" });
    // Derived by leaving it out once the house itself is edited (REQ A-1).
    const house = await change(el, { house_source: "derived", house: "sensor.x" });
    expect((house.entities as Record<string, unknown>).house).toBeUndefined();
  });
});

describe("editor - colours, icons and thresholds", () => {
  it("round-trips colours and icons, leaving soc_stops alone", async () => {
    const config: RawConfig = {
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      colors: {
        grid_export: "#43a047",
        soc_stops: [
          { at: 0, color: "#f00" },
          { at: 100, color: "#0f0" },
        ],
      },
      icons: { house: "mdi:home-lightning-bolt" },
    };
    const el = await mount(config);
    expect(form(el).data.color_grid_export).toBe("#43a047");
    expect(form(el).data.icon_house).toBe("mdi:home-lightning-bolt");
    const saved = await change(el, { color_solar: "var(--warning-color)", icon_grid: "mdi:flash" });
    expect(saved.colors).toEqual({
      grid_export: "#43a047",
      solar: "var(--warning-color)",
      soc_stops: config.colors?.soc_stops,
    });
    expect(saved.icons).toEqual({ house: "mdi:home-lightning-bolt", grid: "mdi:flash" });
  });

  it("brings the dot back when a new card's remainder icon is deleted (E-5)", async () => {
    // The starting configuration carries icons.rest; the card has no default
    // for it, so clearing the field must drop it - and the block with it.
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      icons: { rest: "mdi:cloud-question" },
    });
    expect(form(el).data.icon_rest).toBe("mdi:cloud-question");
    const saved = await change(el, { icon_rest: "" });
    expect(saved.icons).toBeUndefined();
  });

  it("drops the colours block entirely when the last colour is cleared", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      colors: { rest: "#999" },
    });
    const saved = await change(el, { color_rest: "" });
    expect(saved.colors).toBeUndefined();
  });

  it("writes the switch for the list below the cross, and reads it back", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    const saved = await change(el, { list_always_below: true });
    expect(saved.list).toEqual({ enabled: true, always_below: true });
    expect(form(el).data.list_always_below).toBe(true);
  });

  it("writes the frame switch only when on (LZ-8)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    const on = await change(el, { list_consumer_frame: true });
    expect(on.list).toEqual({ enabled: true, consumer_frame: true });
    const off = await change(el, { list_consumer_frame: false });
    expect(off.list).toEqual({ enabled: true });
  });

  it("offers the consumer frame only with the consumer list shown (LZ-8)", async () => {
    const shown = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    expect(findField(shown, "list_consumer_frame")).toBeDefined();
    expect(findField(shown, "list_frame")).toBeUndefined();
    const hidden = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: false, solar: true },
    });
    expect(findField(hidden, "list_consumer_frame")).toBeUndefined();
  });

  it("offers the PV frame only with the PV list on, right below the consumer frame (LZ-8)", async () => {
    const without = await mount({
      type: "custom:enerlens-card",
      entities: { solar: ["sensor.pv1", "sensor.pv2"], grid: "sensor.grid" },
    } as RawConfig);
    expect(findField(without, "list_solar_frame")).toBeUndefined();
    for (const solar of ["sensor.solar", ["sensor.pv1", "sensor.pv2"]]) {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar, grid: "sensor.grid" },
        list: { solar: true },
      } as RawConfig);
      expect(findField(el, "list_solar_frame")?.selector).toEqual({ boolean: {} });
      const names: string[] = [];
      const walk = (fields: Field[]) => {
        for (const f of fields) {
          if (f.name && !f.schema) names.push(f.name);
          if (f.schema) walk(f.schema);
        }
      };
      for (const each of forms(el)) walk(each.schema ?? []);
      expect(names.indexOf("list_solar_frame")).toBe(names.indexOf("list_consumer_frame") + 1);
    }
  });

  it("writes the PV frame only when on, reads it back and takes it out again (LZ-8)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: ["sensor.pv1", "sensor.pv2"], grid: "sensor.grid" },
      list: { solar: true },
    } as RawConfig);
    const on = await change(el, { list_solar_frame: true });
    expect(on.list).toEqual({ solar: true, solar_frame: true });
    const reopened = await mount(on);
    expect(form(reopened).data?.list_solar_frame).toBe(true);
    const off = await change(reopened, { list_solar_frame: false });
    expect(off.list).toEqual({ solar: true });
  });

  it("writes the arc switch only when on, and reads it back (LZ-17)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    const on = await change(el, { list_arc: true });
    expect(on.list).toEqual({ enabled: true, arc: true });
    expect(form(el).data.list_arc).toBe(true);
    const off = await change(el, { list_arc: false });
    expect(off.list).toEqual({ enabled: true });
  });

  it("writes the history line's settings, only what differs from the defaults (LZ-18)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    expect(findField(el, "list_history_consumers")).toBeDefined();
    // Place and hours only once a line is on.
    expect(findField(el, "list_history_place")).toBeUndefined();
    const on = await change(el, { list_history_consumers: true });
    expect(on.list).toEqual({ enabled: true, history: { consumers: true } });
    expect(findField(el, "list_history_place")).toBeDefined();
    expect(findField(el, "list_history_hours")).toBeDefined();
    const set = await change(el, { list_history_place: "below", list_history_hours: "6" });
    expect(set.list).toEqual({
      enabled: true,
      history: { consumers: true, place: "below", hours: 6 },
    });
    expect(form(el).data.list_history_hours).toBe("6");
    const back = await change(el, { list_history_place: "auto", list_history_hours: "12" });
    expect(back.list).toEqual({ enabled: true, history: { consumers: true } });
    const off = await change(el, { list_history_consumers: false });
    expect(off.list).toEqual({ enabled: true });
  });

  it("keeps the history line's place and hours while both switches are off (#19)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true, history: { consumers: true, place: "below", hours: 24 } },
    });
    const off = await change(el, { list_history_consumers: false });
    expect(off.list).toEqual({ enabled: true, history: { place: "below", hours: 24 } });
    const cleared = await change(el, { list_history_consumers: true, list_history_hours: "" });
    expect(cleared.list).toEqual({ enabled: true, history: { consumers: true, place: "below" } });
  });

  it("writes a typed span as a number, and nothing for what is no number (LZ-18)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true, history: { consumers: true } },
    });
    const seven = await change(el, { list_history_hours: "7" });
    expect(seven.list).toEqual({ enabled: true, history: { consumers: true, hours: 7 } });
    // Out of range is written as typed - the card sets it to 24 (rule 7: no correcting).
    const thirty = await change(el, { list_history_hours: "30" });
    expect(thirty.list).toEqual({ enabled: true, history: { consumers: true, hours: 30 } });
    const text = await change(el, { list_history_hours: "abc" });
    expect(text.list).toEqual({ enabled: true, history: { consumers: true } });
  });

  it("offers the PV rows' switch only where PV rows are shown (LZ-18)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: ["sensor.pv1", "sensor.pv2"], grid: "sensor.grid" },
      list: { enabled: true, solar: true },
    });
    expect(findField(el, "list_history_solar")).toBeDefined();
    const without = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    expect(findField(without, "list_history_solar")).toBeUndefined();
  });

  it("offers the PV list with one entity or one source, not with a derived PV (PV-11)", async () => {
    for (const solar of ["sensor.solar", ["sensor.pv1"], ["sensor.pv1", "sensor.pv2"]]) {
      const el = await mount({
        type: "custom:enerlens-card",
        entities: { solar, grid: "sensor.grid" },
      } as RawConfig);
      expect(findField(el, "list_solar")).toBeDefined();
    }
    const derived = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "derived", grid: "sensor.grid", house: "sensor.house" },
    } as RawConfig);
    expect(findField(derived, "list_solar")).toBeUndefined();
  });

  it("offers the history line for one entity's PV row (PV-11, LZ-18)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { solar: true },
    } as RawConfig);
    expect(findField(el, "list_history_solar")).toBeDefined();
  });

  it("offers 'always show all PV sources' only with the PV list on and two sources or more (PV-11)", async () => {
    const offered = async (solar: unknown, list: Record<string, unknown>) =>
      findField(
        await mount({
          type: "custom:enerlens-card",
          entities: { solar, grid: "sensor.grid" },
          list,
        } as RawConfig),
        "list_solar_always",
      ) !== undefined;
    expect(await offered(["sensor.pv1", "sensor.pv2"], { solar: true })).toBe(true);
    expect(await offered(["sensor.pv1", "sensor.pv2"], {})).toBe(false);
    expect(await offered(["sensor.pv1"], { solar: true })).toBe(false);
    expect(await offered("sensor.solar", { solar: true })).toBe(false);
  });

  it("writes 'always show all PV sources' only when on, and takes it out again (PV-11)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: ["sensor.pv1", "sensor.pv2"], grid: "sensor.grid" },
      list: { solar: true },
    } as RawConfig);
    const on = await change(el, { list_solar_always: true });
    expect(on.list).toEqual({ solar: true, solar_always: true });
    const reopened = await mount(on);
    expect(form(reopened).data?.list_solar_always).toBe(true);
    const off = await change(reopened, { list_solar_always: false });
    expect(off.list).toEqual({ solar: true });
  });

  it("shows the radial-lines switch on by default and writes it only when off (L-16)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
    });
    expect(findField(el, "flow_radial")).toBeDefined();
    expect(form(el).data.flow_radial).toBe(true);
    const off = await change(el, { flow_radial: false });
    expect(off.flow).toEqual({ radial: false });
    const reopened = await mount(off);
    expect(form(reopened).data.flow_radial).toBe(false);
    const on = await change(reopened, { flow_radial: true });
    expect(on.flow).toBeUndefined();
  });

  it("keeps an explicit radial: true from older YAML reading as on (L-16)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      flow: { radial: true },
    });
    expect(form(el).data.flow_radial).toBe(true);
    // An edit elsewhere keeps it.
    const titled = await change(el, { title: "Haus" });
    expect(titled.flow).toEqual({ radial: true });
  });

  it("switches radial lines off and on beside other line settings, touching only its key (L-16)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      flow: { lines: "straight", min_w: 5 },
    });
    const off = await change(el, { flow_radial: false });
    expect(off.flow).toEqual({ lines: "straight", min_w: 5, radial: false });
    const reopened = await mount(off);
    const on = await change(reopened, { flow_radial: true });
    expect(on.flow).toEqual({ lines: "straight", min_w: 5 });
  });

  it("offers the arc switch beside the frame switch, named in both languages (LZ-17)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      list: { enabled: true },
    });
    const names: string[] = [];
    const walk = (fields: Field[]) => {
      for (const f of fields) {
        if (f.name && !f.schema) names.push(f.name);
        if (f.schema) walk(f.schema);
      }
    };
    for (const each of forms(el)) walk(each.schema ?? []);
    expect(findField(el, "list_arc")).toBeDefined();
    expect(names).toContain("list_arc");
    expect(names.indexOf("list_arc")).toBe(names.indexOf("list_consumer_frame") + 1);
    const de = (await import("../src/translations/de.json")).default as unknown as Record<
      string,
      Record<string, string>
    >;
    const en = (await import("../src/translations/en.json")).default as unknown as Record<
      string,
      Record<string, string>
    >;
    const labels = (j: Record<string, Record<string, string>>) =>
      Object.values(j)
        .filter((v) => typeof v === "object" && v.list_arc !== undefined)
        .map((v) => v.list_arc);
    expect(labels(de)).toContain("Bogenförmige Liste");
    expect(labels(en)).toContain("Arched list");
  });

  it("writes the ring animation, and keeps it when something else changes (R-4)", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      ring: { animation: "fade" },
    });
    expect(form(el).data.ring_animation).toBe("fade");
    const kept = await change(el, { min_w: 25 });
    expect(kept.ring).toEqual({ animation: "fade" });
    const saved = await change(el, { ring_animation: "jump" });
    expect(saved.ring).toEqual({ animation: "jump" });
    const cleared = await change(el, { ring_animation: "" });
    expect(cleared.ring).toBeUndefined();
  });

  it("writes flow.min_w next to the other flow options", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      flow: { inactive_lines: "dim" },
    });
    const saved = await change(el, { min_w: 25 });
    expect(saved.flow).toEqual({ inactive_lines: "dim", min_w: 25 });
  });
});

describe("editor - consumer list hygiene", () => {
  it("drops cleared fields from a consumer instead of writing empty strings", async () => {
    const el = await mount({
      type: "custom:enerlens-card",
      entities: { solar: "sensor.solar", grid: "sensor.grid" },
      consumers: [{ entity: "sensor.a", name: "A", icon: "mdi:fan" }],
    });
    const saved = await change(el, {
      consumers: [{ entity: "sensor.a", name: "A", icon: "", color: null }],
    });
    expect(saved.consumers).toEqual([{ entity: "sensor.a", name: "A" }]);
  });
});

describe("editor - never writes what the card would refuse (REQ E-1)", () => {
  const base: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  it("holds the state of charge back until a battery entity is picked", async () => {
    const el = await mount(base);
    await change(el, { battery_source: "entity" });
    let saved = await change(el, { battery_soc: "sensor.soc" });
    // Battery not picked yet: no battery_soc in the YAML, but the form keeps it.
    expect(saved.entities?.battery_soc).toBeUndefined();
    expect(form(el).data.battery_soc).toBe("sensor.soc");
    saved = await change(el, { battery: "sensor.bat" });
    expect(saved.entities?.battery).toBe("sensor.bat");
    expect(saved.entities?.battery_soc).toBe("sensor.soc");
  });

  it("drops a consumer row without an entity and a duplicate sensor", async () => {
    const el = await mount(base);
    const saved = await change(el, {
      consumers: [{ name: "orphan" }, { entity: "sensor.a", name: "A" }, { entity: "sensor.a" }],
    });
    expect(saved.consumers).toEqual([{ entity: "sensor.a", name: "A" }]);
  });

  it("writes numbers as typed - no correction mid-keystroke", async () => {
    // Typing "1000" into a box passes through "1"; a correction on "1" would
    // lock the field. The card repairs the order at runtime instead (E-1).
    const el = await mount({ ...base, view: { avg_short_minutes: 5, avg_long_minutes: 15 } });
    const saved = await change(el, { avg_short_minutes: 30 });
    expect(saved.view).toEqual({ avg_short_minutes: 30, avg_long_minutes: 15 });
    expect(form(el).data.avg_short_minutes).toBe(30);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => normalizeConfig(saved)).not.toThrow();
    warn.mockRestore();
  });
});

describe("editor - flow design (P-10)", () => {
  const base: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  it("offers every design this build carries, plus the plain dots", async () => {
    const el = await mount(base);
    const field = findField(el, "design");
    const select = field?.selector?.select as { options: { value: string }[] } | undefined;
    const values = (select?.options ?? []).map((option) => option.value);
    expect(values[0]).toBe(NO_DESIGN);
    for (const design of flowDesigns()) expect(values).toContain(design.id);
    // Every offered value has to survive the card, or the editor breaks E-1.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const value of values) {
      const saved = await change(el, { design: value });
      expect(() => normalizeConfig(saved)).not.toThrow();
    }
    warn.mockRestore();
  });

  it("writes the chosen design and reads it back", async () => {
    const el = await mount(base);
    const design = flowDesigns()[0];
    const saved = await change(el, { design: design.id });
    expect(saved.flow?.design).toBe(design.id);
    expect(form(el).data.design).toBe(design.id);
  });
});

describe("editor - dot size and line width (K-12)", () => {
  const base: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  it("offers two sliders over exactly the range the card takes (E-1)", async () => {
    const el = await mount(base);
    for (const [name, min] of [
      ["dot_size", 40],
      ["line_width", 30],
    ] as const) {
      const number = findField(el, name)?.selector?.number as Record<string, unknown> | undefined;
      expect(number?.mode, name).toBe("slider");
      expect(number?.min, name).toBe(min);
      expect(number?.max, name).toBe(150);
      expect(number?.unit_of_measurement, name).toBe("%");
    }
  });

  it("shows 100 % when nothing is set, and keeps 100 % out of the YAML", async () => {
    const el = await mount(base);
    expect(form(el).data.dot_size).toBe(100);
    expect(form(el).data.line_width).toBe(100);
    const saved = await change(el, { dot_size: 100, line_width: 100 });
    expect(saved.flow?.dot_size).toBeUndefined();
    expect(saved.flow?.line_width).toBeUndefined();
  });

  it("writes a chosen size and reads it back", async () => {
    const el = await mount(base);
    const saved = await change(el, { dot_size: 70, line_width: 85 });
    expect(saved.flow?.dot_size).toBe(70);
    expect(saved.flow?.line_width).toBe(85);
    expect(normalizeConfig(saved).flow.dotSize).toBe(70);
    const again = await mount(saved);
    expect(form(again).data.dot_size).toBe(70);
    expect(form(again).data.line_width).toBe(85);
  });
});

describe("editor - flow: peak power and fine tuning", () => {
  const base: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  it("writes peak_w and the fine-tuning fields, and reads them back", async () => {
    const el = await mount({ ...base, flow: { peak_w: 3000, max_dots: 4 } });
    expect(form(el).data.peak_w).toBe(3000);
    expect(form(el).data.max_dots).toBe(4);
    const saved = await change(el, { slow_s: 6, fast_s: 2 });
    expect(saved.flow).toEqual({ peak_w: 3000, max_dots: 4, slow_s: 6, fast_s: 2 });
  });

  it("leaves an out-of-order threshold as typed; the card repairs it", async () => {
    const el = await mount({ ...base, flow: { peak_w: 3000 } });
    const saved = await change(el, { more_dots_above_w: 200, min_w: 500 });
    expect(saved.flow).toEqual({ peak_w: 3000, more_dots_above_w: 200, min_w: 500 });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const flow = normalizeConfig(saved).flow;
    // The two set are sorted among themselves; the default between them
    // stays where it fits (E-1, 22.10.2026).
    expect(flow.minW).toBe(200);
    expect(flow.slowBelowW).toBe(250);
    expect(flow.moreDotsAboveW).toBe(500);
    warn.mockRestore();
  });
});

/**
 * The status entity is the one place where the user must name the states
 * themselves, so the editor has to offer them rather than assume them
 * (REQ NS-1, NS-7).
 */
describe("editor - grid status", () => {
  beforeAll(async () => {
    await import("../src/editor");
  });

  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.s", grid: "sensor.g", house: "sensor.h" },
  };

  function statusFields(el: Editor): Field[] {
    const group = topSchema(el).find((g) => g.name === "grid_status");
    return group?.schema ?? [];
  }

  it("keeps the section collapsed - most installations have no such entity", async () => {
    const el = await mount(BASE);
    const panel = el.shadowRoot?.querySelector('.section[data-section="grid_status"]') as
      | (HTMLElement & { expanded?: boolean })
      | null;
    expect(panel).toBeTruthy();
    expect(panel?.expanded).toBeFalsy();
  });

  it("round-trips the long form", async () => {
    const el = await mount({
      ...BASE,
      entities: {
        ...BASE.entities,
        grid_status: { entity: "sensor.status", outage: ["not_detected"], ok: ["ok"] },
      },
    });
    expect(form(el).data.grid_status).toBe("sensor.status");
    expect(form(el).data.grid_status_outage).toEqual(["not_detected"]);
    expect(form(el).data.grid_status_ok).toEqual(["ok"]);
  });

  it("always writes the long form, never a bare entity id", async () => {
    const el = await mount(BASE);
    const saved = await change(el, {
      grid_status: "sensor.status",
      grid_status_outage: ["not_detected"],
      grid_status_ok: ["ok"],
    });
    expect(saved.entities?.grid_status).toEqual({
      entity: "sensor.status",
      outage: ["not_detected"],
      ok: ["ok"],
    });
  });

  it("drops the whole block when the entity is cleared", async () => {
    const el = await mount({
      ...BASE,
      entities: {
        ...BASE.entities,
        grid_status: { entity: "sensor.status", outage: ["not_detected"] },
      },
    });
    const saved = await change(el, { grid_status: "" });
    expect(saved.entities?.grid_status).toBeUndefined();
  });

  it("offers the entity's own states as choices, so nobody has to guess them", async () => {
    const el = document.createElement("enerlens-card-editor") as Editor;
    el.hass = {
      ...hass,
      states: {
        "sensor.status": {
          entity_id: "sensor.status",
          state: "ok",
          attributes: { options: ["ok", "not_detected"] },
          last_changed: "",
          last_updated: "",
        },
      },
    } as HomeAssistant;
    el.setConfig({
      ...BASE,
      entities: {
        ...BASE.entities,
        grid_status: { entity: "sensor.status", outage: ["not_detected"] },
      },
    });
    document.body.appendChild(el);
    await el.updateComplete;
    await unfoldAll(el);

    const outage = statusFields(el).find((f) => f.name === "grid_status_outage");
    const select = outage?.selector?.select as {
      options: Array<{ value: string }>;
      multiple: boolean;
      custom_value: boolean;
    };
    expect(select.options.map((o) => o.value)).toEqual(["ok", "not_detected"]);
    expect(select.multiple).toBe(true);
    // Typing a state the entity does not publish stays possible.
    expect(select.custom_value).toBe(true);
  });
});

describe("editor - the colour rows (REQ C-1, E-3)", () => {
  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  type Row = {
    swatch: HTMLButtonElement;
    text: HTMLElement & { value?: string; placeholder?: string };
    reset: HTMLButtonElement;
  };

  function rows(el: Editor): Record<string, Row> {
    const out: Record<string, Row> = {};
    for (const node of el.shadowRoot?.querySelectorAll(".color") ?? []) {
      const swatch = node.querySelector("button.swatch") as HTMLButtonElement;
      const id = swatch.getAttribute("data-key") ?? "";
      if (!id.startsWith("node:")) continue;
      out[id.slice(5)] = {
        swatch,
        text: node.querySelector("ha-textfield") as Row["text"],
        reset: node.querySelector("button.reset") as HTMLButtonElement,
      };
    }
    return out;
  }

  /** The swatch paints its colour inline; normalise it back to plain hex. */
  const shown = (row: Row): string | null => swatchHex(row.swatch.style.background);

  /** Fires what an element hands back after the user changed it, then feeds the
   *  emitted config through setConfig the way Home Assistant does. */
  async function act(el: Editor, run: () => void): Promise<RawConfig> {
    let saved: RawConfig | undefined;
    const listener = (ev: Event) => {
      saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
    };
    el.addEventListener("config-changed", listener);
    run();
    el.removeEventListener("config-changed", listener);
    if (!saved) throw new Error("no config-changed event");
    el.setConfig(saved);
    await el.updateComplete;
    return saved;
  }

  it("offers one row per colour and keeps them out of the form schema", async () => {
    const el = await mount(BASE);
    expect(Object.keys(rows(el))).toEqual([
      "solar",
      "house",
      "grid_import",
      "grid_export",
      "battery_charge",
      "battery_discharge",
      "rest",
    ]);
    // Colours are ours to render now, but the data stays in the form's hands -
    // that is what keeps a cleared field from writing an empty colour (REQ E-1).
    const sections = [...(el.shadowRoot?.querySelectorAll("ha-form") ?? [])].flatMap(
      (f) => (f as Form).schema,
    );
    expect(sections.find((s) => s.name === "colors")).toBeUndefined();
    expect(form(el).data).toHaveProperty("color_solar");
  });

  it("never uses the native colour input, which would take the dialog with it", async () => {
    // <input type="color"> opens an operating-system popup outside the document.
    // Every pointer event in it reaches the card editor's ha-dialog as a click on
    // nothing, and the dialog closes mid-pick.
    const el = await mount(BASE);
    expect(el.shadowRoot?.querySelector('input[type="color"]')).toBeNull();
  });

  it("shows the default in the swatch while the field is empty", async () => {
    const el = await mount(BASE);
    const rest = rows(el).rest;
    expect(rest.text.value).toBe("");
    // The placeholder names what the empty field stands for.
    expect(rest.text.placeholder).toBe("#7d7d7d");
    expect(shown(rest)).toBe("#7d7d7d");
    expect(rest.reset.disabled).toBe(true);
  });

  it("shows the configured colour, whatever notation it is written in", async () => {
    const el = await mount({ ...BASE, colors: { rest: "rgb(255, 153, 0)" } });
    const rest = rows(el).rest;
    expect(rest.text.value).toBe("rgb(255, 153, 0)");
    expect(shown(rest)).toBe("#ff9900");
    expect(rest.reset.disabled).toBe(false);
  });

  it("keeps the text field, so a theme variable can still be typed (REQ C-1)", async () => {
    const el = await mount(BASE);
    const text = rows(el).solar.text;
    const saved = await act(el, () => {
      text.value = "var(--warning-color)";
      text.dispatchEvent(new Event("input"));
    });
    expect(saved.colors).toEqual({ solar: "var(--warning-color)" });
    expect(rows(el).solar.text.value).toBe("var(--warning-color)");
  });

  it("resets a colour to the default instead of writing an empty one", async () => {
    const el = await mount({ ...BASE, colors: { rest: "#999", solar: "#f90" } });
    const saved = await act(el, () => rows(el).rest.reset.click());
    expect(saved.colors).toEqual({ solar: "#f90" });
    const empty = await act(el, () => rows(el).solar.reset.click());
    expect(empty.colors).toBeUndefined();
    expect(rows(el).solar.text.value).toBe("");
  });
});

describe("editor - a colour row folds its CSS field out (REQ E-3)", () => {
  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  type Parts = {
    row: HTMLElement;
    swatch: HTMLButtonElement;
    css: HTMLElement;
    more: HTMLButtonElement;
    body: HTMLElement;
    text: HTMLElement & { value?: string };
  };

  function row(el: Editor, key: string): Parts {
    const swatch = el.shadowRoot?.querySelector(
      `button.swatch[data-key="node:${key}"]`,
    ) as HTMLButtonElement;
    const node = swatch.closest(".color") as HTMLElement;
    return {
      row: node,
      swatch,
      css: node.querySelector(".css") as HTMLElement,
      more: node.querySelector("button.more") as HTMLButtonElement,
      body: node.querySelector(".body") as HTMLElement,
      text: node.querySelector("ha-textfield") as Parts["text"],
    };
  }

  async function click(el: Editor, button: HTMLButtonElement): Promise<void> {
    button.click();
    await el.updateComplete;
  }

  it("keeps the CSS field away until it is asked for", async () => {
    const el = await mount(BASE);
    const solar = row(el, "solar");
    expect(solar.body.hasAttribute("hidden")).toBe(true);
    expect(solar.more.getAttribute("aria-expanded")).toBe("false");
    // Folded shut, the row still says what it is set to and still picks colours.
    expect(solar.css.textContent?.trim()).toBe("Standard");
    expect(swatchHex(solar.swatch.style.background)).toBe("#ff9800");
  });

  it("folds out on CSS and back again, one row at a time", async () => {
    const el = await mount(BASE);
    await click(el, row(el, "solar").more);
    expect(row(el, "solar").body.hasAttribute("hidden")).toBe(false);
    expect(row(el, "solar").more.getAttribute("aria-expanded")).toBe("true");
    // Its neighbour is unaffected - opening one is not a mode.
    expect(row(el, "rest").body.hasAttribute("hidden")).toBe(true);

    await click(el, row(el, "solar").more);
    expect(row(el, "solar").body.hasAttribute("hidden")).toBe(true);
  });

  it("stays open across a keystroke - the list re-renders on every one", async () => {
    const el = await mount(BASE);
    await click(el, row(el, "solar").more);

    const text = row(el, "solar").text;
    text.value = "var(--warning-color)";
    text.dispatchEvent(new Event("input"));
    await el.updateComplete;

    const after = row(el, "solar");
    expect(after.body.hasAttribute("hidden")).toBe(false);
    expect(after.text.value).toBe("var(--warning-color)");
    // The head reports the new value without being folded out for it.
    expect(after.css.textContent?.trim()).toBe("var(--warning-color)");
  });
});

describe("editor - the colour wheel lives inside the dialog (REQ E-3)", () => {
  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  };

  const swatchOf = (el: Editor, key: string) =>
    el.shadowRoot?.querySelector(`button.swatch[data-key="node:${key}"]`) as HTMLButtonElement;
  const wheel = (el: Editor) => el.shadowRoot?.querySelector(".picker") as HTMLElement | null;

  async function open(el: Editor, key: string): Promise<HTMLElement> {
    swatchOf(el, key).click();
    await el.updateComplete;
    const panel = wheel(el);
    if (!panel) throw new Error("no picker");
    return panel;
  }

  /** happy-dom lays nothing out, so the strip is given a box to measure. */
  function box(node: Element, width: number, height: number): void {
    (node as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () =>
      ({ left: 0, top: 0, width, height, right: width, bottom: height }) as DOMRect;
  }

  function pointer(type: string, x: number, y: number): Event {
    const ev = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(ev, { clientX: x, clientY: y, pointerId: 1, button: 0 });
    return ev;
  }

  it("opens under the swatch, in our own shadow root", async () => {
    const el = await mount(BASE);
    expect(wheel(el)).toBeNull();
    const panel = await open(el, "solar");
    // Inside the editor, so the surrounding ha-dialog keeps the pointer events.
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(el.shadowRoot?.contains(panel)).toBe(true);
    expect(swatchOf(el, "solar").getAttribute("aria-expanded")).toBe("true");
    // It starts on the colour the row actually shows.
    expect((panel.querySelector(".foot .hex") as HTMLInputElement).value).toBe("#ff9800");
  });

  it("closes on a second click, on Escape and on a click elsewhere", async () => {
    const el = await mount(BASE);
    await open(el, "solar");
    swatchOf(el, "solar").click();
    await el.updateComplete;
    expect(wheel(el)).toBeNull();

    const panel = await open(el, "solar");
    panel.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await el.updateComplete;
    expect(wheel(el)).toBeNull();

    await open(el, "solar");
    (el.shadowRoot?.querySelector(".scrim") as HTMLElement).dispatchEvent(
      new Event("pointerdown", { bubbles: true }),
    );
    await el.updateComplete;
    expect(wheel(el)).toBeNull();
  });

  it("writes the colour once the drag ends, not on every pixel", async () => {
    const el = await mount(BASE);
    const panel = await open(el, "rest");
    const strip = panel.querySelector(".hue") as HTMLElement;
    box(strip, 200, 15);

    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) => {
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config);
    });

    // A third of the way along the strip is green.
    strip.dispatchEvent(pointer("pointerdown", 66, 7));
    await el.updateComplete;
    strip.dispatchEvent(pointer("pointermove", 100, 7));
    await el.updateComplete;
    // Dragging paints, it does not save.
    expect(seen).toHaveLength(0);
    expect(swatchHex(swatchOf(el, "rest").style.background)).not.toBe("#7d7d7d");

    strip.dispatchEvent(pointer("pointerup", 100, 7));
    await el.updateComplete;
    expect(seen).toHaveLength(1);
    expect(restColourOf(seen[0])).toMatch(/^#[\da-f]{6}$/);
  });

  it("moves on the arrow keys, so the wheel is not the only way in", async () => {
    const el = await mount({ ...BASE, colors: { rest: "#ff0000" } });
    const panel = await open(el, "rest");
    const strip = panel.querySelector(".hue") as HTMLElement;

    let saved: RawConfig | undefined;
    el.addEventListener("config-changed", (ev) => {
      saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
    });
    const key = new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true });
    Object.defineProperty(key, "target", { value: strip });
    panel.dispatchEvent(key);
    await el.updateComplete;

    // Ten degrees along the wheel from red, and written straight away.
    expect(restColourOf(saved)).toBe("#ff2a00");
  });
});

describe("editor - every colour the card has (REQ C-1, C-3, C-4)", () => {
  const WITH_CONSUMERS: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid", battery_soc: "sensor.soc" },
    consumers: [
      { entity: "sensor.heat_pump", name: "Wärmepumpe" },
      { entity: "sensor.fridge", name: "Kühlschränke", color: "#00e81b" },
      { entity: "sensor.dryer" },
    ],
  };

  const idsOf = (el: Editor, kind: string): string[] =>
    [...(el.shadowRoot?.querySelectorAll("button.swatch") ?? [])]
      .map((n) => n.getAttribute("data-key") ?? "")
      .filter((id) => id.startsWith(`${kind}:`));

  const rowOf = (el: Editor, id: string): HTMLElement =>
    (el.shadowRoot?.querySelector(`button.swatch[data-key="${id}"]`) as HTMLElement).closest(
      ".color",
    ) as HTMLElement;

  const swatchOf = (el: Editor, id: string): HTMLButtonElement =>
    el.shadowRoot?.querySelector(`button.swatch[data-key="${id}"]`) as HTMLButtonElement;

  async function act(el: Editor, run: () => void): Promise<RawConfig> {
    let saved: RawConfig | undefined;
    const listener = (ev: Event) => {
      saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
    };
    el.addEventListener("config-changed", listener);
    run();
    el.removeEventListener("config-changed", listener);
    if (!saved) throw new Error("no config-changed event");
    // Whatever the editor writes, the card has to accept (REQ E-1).
    expect(() => normalizeConfig(saved as RawConfig)).not.toThrow();
    el.setConfig(saved);
    await el.updateComplete;
    return saved;
  }

  const typeInto = (row: HTMLElement, value: string): void => {
    const field = row.querySelector("ha-textfield") as HTMLElement & { value?: string };
    field.value = value;
    field.dispatchEvent(new Event("input"));
  };

  describe("consumers", () => {
    it("gives every consumer a row, named the way the list names it", async () => {
      const el = await mount(WITH_CONSUMERS);
      expect(idsOf(el, "consumer")).toEqual(["consumer:0", "consumer:1", "consumer:2"]);
      const names = idsOf(el, "consumer").map((id) =>
        rowOf(el, id).querySelector(".name")?.textContent?.trim(),
      );
      // Without a name of its own a consumer is known by its entity.
      expect(names).toEqual(["Wärmepumpe", "Kühlschränke", "sensor.dryer"]);
    });

    it("shows the palette colour a consumer would get anyway", async () => {
      const el = await mount(WITH_CONSUMERS);
      // Nothing set: the swatch shows what the card paints, by position.
      expect(swatchHex(swatchOf(el, "consumer:0").style.background)).toBe(
        DEFAULT_CONSUMER_PALETTE[0],
      );
      expect(swatchHex(swatchOf(el, "consumer:1").style.background)).toBe("#00e81b");
    });

    it("writes the colour into that consumer and leaves its neighbours alone", async () => {
      const el = await mount(WITH_CONSUMERS);
      const saved = await act(el, () => typeInto(rowOf(el, "consumer:0"), "#d400c5"));
      expect(saved.consumers?.[0]).toEqual({
        entity: "sensor.heat_pump",
        name: "Wärmepumpe",
        color: "#d400c5",
      });
      expect(saved.consumers?.[1]).toEqual({
        entity: "sensor.fridge",
        name: "Kühlschränke",
        color: "#00e81b",
      });
    });

    it("drops the colour rather than writing an empty one", async () => {
      const el = await mount(WITH_CONSUMERS);
      const reset = rowOf(el, "consumer:1").querySelector("button.reset") as HTMLButtonElement;
      const saved = await act(el, () => reset.click());
      expect(saved.consumers?.[1]).toEqual({ entity: "sensor.fridge", name: "Kühlschränke" });
    });

    it("no longer offers a second place to set the same colour", async () => {
      const el = await mount(WITH_CONSUMERS);
      const consumerForm = el.shadowRoot?.querySelector(".consumer ha-form") as Form;
      const names = consumerForm.schema.map((field) => field.name);
      expect(names).not.toContain("color");
      expect(names).toContain("icon");
    });
  });

  describe("state of charge", () => {
    it("starts from the built-in gradient while none is configured", async () => {
      const el = await mount(WITH_CONSUMERS);
      expect(idsOf(el, "stop")).toEqual(["stop:0", "stop:1", "stop:2"]);
      expect(swatchHex(swatchOf(el, "stop:0").style.background)).toBe("#e53935");
      expect(swatchHex(swatchOf(el, "stop:2").style.background)).toBe("#43a047");
    });

    it("pins the two ends, which the card insists on (REQ C-3)", async () => {
      const el = await mount(WITH_CONSUMERS);
      // Ends: no percentage field, no way to remove them.
      for (const id of ["stop:0", "stop:2"]) {
        expect(rowOf(el, id).querySelector("input.percent")).toBeNull();
        expect(rowOf(el, id).querySelector(".at .fixed")?.textContent?.trim()).toBe(
          id === "stop:0" ? "0" : "100",
        );
      }
      expect(rowOf(el, "stop:1").querySelector("input.percent")).not.toBeNull();
    });

    it("writes the whole gradient when one stop changes colour", async () => {
      const el = await mount(WITH_CONSUMERS);
      const saved = await act(el, () => typeInto(rowOf(el, "stop:1"), "#ffcc00"));
      expect(saved.colors?.soc_stops).toEqual([
        { at: 0, color: "#e53935" },
        { at: 50, color: "#ffcc00" },
        { at: 100, color: "#43a047" },
      ]);
    });

    it("keeps a percentage between its neighbours, so the list never runs backwards", async () => {
      const el = await mount(WITH_CONSUMERS);
      const percent = rowOf(el, "stop:1").querySelector("input.percent") as HTMLInputElement;
      const saved = await act(el, () => {
        percent.value = "180";
        percent.dispatchEvent(new Event("change"));
      });
      expect(saved.colors?.soc_stops?.[1].at).toBe(100);
    });

    it("adds a stop in the widest gap and removes only the middle ones", async () => {
      const el = await mount({
        ...WITH_CONSUMERS,
        colors: {
          soc_stops: [
            { at: 0, color: "#f00" },
            { at: 20, color: "#ff0" },
            { at: 100, color: "#0f0" },
          ],
        },
      });
      const add = el.shadowRoot?.querySelector("button.add") as HTMLButtonElement;
      const saved = await act(el, () => add.click());
      // The 20-to-100 gap is the wide one; halfway is 60.
      expect(saved.colors?.soc_stops?.map((s) => s.at)).toEqual([0, 20, 60, 100]);

      const remove = rowOf(el, "stop:2").querySelector("button.reset") as HTMLButtonElement;
      const back = await act(el, () => remove.click());
      expect(back.colors?.soc_stops?.map((s) => s.at)).toEqual([0, 20, 100]);
    });

    it("will not go below the two stops a gradient needs", async () => {
      const el = await mount(WITH_CONSUMERS);
      // The ends carry no remove button at all - there is nothing to press.
      expect(rowOf(el, "stop:0").querySelectorAll("button.reset")).toHaveLength(1);
      const middle = rowOf(el, "stop:1").querySelectorAll("button.reset");
      expect(middle).toHaveLength(2);
    });
  });
});

describe("editor - the other ways into a colour (REQ E-3)", () => {
  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
    consumers: [
      { entity: "sensor.ac_up", name: "Klima OG", color: "#1400ff" },
      { entity: "sensor.ac_store", name: "Klima Speicher" },
    ],
  };

  const swatchOf = (el: Editor, id: string) =>
    el.shadowRoot?.querySelector(`button.swatch[data-key="${id}"]`) as HTMLButtonElement;

  async function open(el: Editor, id: string): Promise<HTMLElement> {
    swatchOf(el, id).click();
    await el.updateComplete;
    return el.shadowRoot?.querySelector(".picker") as HTMLElement;
  }

  async function act(el: Editor, run: () => void): Promise<RawConfig> {
    let saved: RawConfig | undefined;
    const listener = (ev: Event) => {
      saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
    };
    el.addEventListener("config-changed", listener);
    run();
    el.removeEventListener("config-changed", listener);
    if (!saved) throw new Error("no config-changed event");
    el.setConfig(saved);
    await el.updateComplete;
    return saved;
  }

  it("takes a hex value typed straight into the wheel", async () => {
    const el = await mount(BASE);
    const panel = await open(el, "node:rest");
    const hex = panel.querySelector(".hex") as HTMLInputElement;
    expect(hex.value).toBe("#7d7d7d");

    const saved = await act(el, () => {
      hex.value = "#3366cc";
      hex.dispatchEvent(new Event("change"));
    });
    expect(restColourOf(saved)).toBe("#3366cc");
    // The wheel moved with it, rather than staying on the old colour.
    const after = el.shadowRoot?.querySelector(".picker .hex") as HTMLInputElement;
    expect(after.value).toBe("#3366cc");
  });

  it("ignores what it cannot read instead of writing nonsense", async () => {
    const el = await mount(BASE);
    const panel = await open(el, "node:rest");
    const hex = panel.querySelector(".hex") as HTMLInputElement;

    let fired = false;
    el.addEventListener("config-changed", () => {
      fired = true;
    });
    hex.value = "lila bitte";
    hex.dispatchEvent(new Event("change"));
    await el.updateComplete;

    expect(fired).toBe(false);
    // The field goes back to the colour that still applies.
    expect((el.shadowRoot?.querySelector(".picker .hex") as HTMLInputElement).value).toBe(
      "#7d7d7d",
    );
  });

  it("offers the colours this card already uses, each of them once", async () => {
    const el = await mount(BASE);
    const panel = await open(el, "consumer:1");
    const chips = [...panel.querySelectorAll(".used .chip")] as HTMLElement[];
    expect(chips.length).toBeGreaterThan(0);

    // Every suggestion is a different colour.
    const hexes = chips.map((c) => swatchHex(c.style.background));
    expect(new Set(hexes).size).toBe(hexes.length);
    // The blue that is already on the other air conditioner is among them.
    expect(hexes).toContain("#1400ff");
  });

  it("keeps the last consumer's colour, however many are configured", async () => {
    // Seven node colours plus eight own consumer colours used to run past the
    // twelve the list showed, and the last consumer fell off it silently.
    const many: RawConfig = {
      ...BASE,
      consumers: [
        { entity: "sensor.c1", name: "One", color: "#1400ff" },
        { entity: "sensor.c2", name: "Two", color: "#d4c800" },
        { entity: "sensor.c3", name: "Three", color: "#00e81b" },
        { entity: "sensor.c4", name: "Four", color: "#aa00aa" },
        { entity: "sensor.c5", name: "Five", color: "#00aaff" },
        { entity: "sensor.c6", name: "Six", color: "#884400" },
        { entity: "sensor.c7", name: "Seven", color: "#ff0066" },
        { entity: "sensor.c8", name: "Eight", color: "#00e8d7" },
      ],
    };
    const el = await mount(many);
    const panel = await open(el, "consumer:0");
    const titles = [...panel.querySelectorAll(".used .chip")].map((c) => c.getAttribute("title"));
    expect(titles).toContain("#00e8d7");
  });

  it("takes a suggestion as written, so a theme variable stays one", async () => {
    const el = await mount(BASE);
    const panel = await open(el, "consumer:1");
    const chip = [...panel.querySelectorAll(".used .chip")].find(
      (c) => c.getAttribute("title") === "#1400ff",
    ) as HTMLButtonElement;

    const saved = await act(el, () => chip.click());
    expect(saved.consumers?.[1]).toEqual({
      entity: "sensor.ac_store",
      name: "Klima Speicher",
      color: "#1400ff",
    });

    // A node colour written as a theme variable is handed on unchanged.
    const nodePanel = await open(el, "node:rest");
    const themed = [...nodePanel.querySelectorAll(".used .chip")].find((c) =>
      c.getAttribute("title")?.startsWith("var("),
    ) as HTMLButtonElement;
    const withVar = await act(el, () => themed.click());
    expect(restColourOf(withVar)).toMatch(/^var\(--/);
  });
});

describe("editor - reading a colour by its channels (REQ E-3)", () => {
  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
    colors: { rest: "#ff9800" },
  };

  const swatchOf = (el: Editor, id: string) =>
    el.shadowRoot?.querySelector(`button.swatch[data-key="${id}"]`) as HTMLButtonElement;

  async function open(el: Editor, id: string): Promise<HTMLElement> {
    swatchOf(el, id).click();
    await el.updateComplete;
    return el.shadowRoot?.querySelector(".picker") as HTMLElement;
  }

  async function mode(el: Editor, name: string): Promise<HTMLElement> {
    const button = [...(el.shadowRoot?.querySelectorAll("button.mode") ?? [])].find(
      (b) => b.textContent?.trim() === name,
    ) as HTMLButtonElement;
    button.click();
    await el.updateComplete;
    return el.shadowRoot?.querySelector(".picker") as HTMLElement;
  }

  const numbers = (panel: HTMLElement): number[] =>
    [...panel.querySelectorAll(".channel .number")].map((n) =>
      Number((n as HTMLInputElement).value),
    );

  it("reads the colour out as RGB and as HSL", async () => {
    const el = await mount(BASE);
    await open(el, "node:rest");
    expect(numbers(await mode(el, "RGB"))).toEqual([255, 152, 0]);
    // The same orange, the way CSS writes hsl(): 36deg, full saturation, half light.
    expect(numbers(await mode(el, "HSL"))).toEqual([36, 100, 50]);
  });

  it("writes when the slider is let go, not while it is moving", async () => {
    const el = await mount(BASE);
    await open(el, "node:rest");
    const panel = await mode(el, "RGB");
    const green = panel.querySelectorAll(".channel .range")[1] as HTMLInputElement;

    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) => {
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config);
    });

    green.value = "0";
    green.dispatchEvent(new Event("input"));
    await el.updateComplete;
    expect(seen).toHaveLength(0);
    // The wheel repaints all the way along, though.
    expect((el.shadowRoot?.querySelector(".picker .reading") as HTMLElement).textContent).toBe(
      "#ff0000",
    );

    green.dispatchEvent(new Event("change"));
    await el.updateComplete;
    expect(seen).toHaveLength(1);
    expect(restColourOf(seen[0])).toBe("#ff0000");
  });

  it("takes a number typed into a channel straight away", async () => {
    const el = await mount(BASE);
    await open(el, "node:rest");
    const panel = await mode(el, "RGB");
    const blue = panel.querySelectorAll(".channel .number")[2] as HTMLInputElement;

    let saved: RawConfig | undefined;
    el.addEventListener("config-changed", (ev) => {
      saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
    });
    blue.value = "255";
    blue.dispatchEvent(new Event("change"));
    await el.updateComplete;
    expect(restColourOf(saved)).toBe("#ff98ff");
  });

  it("stays in the notation it was left in, row after row", async () => {
    const el = await mount(BASE);
    await open(el, "node:rest");
    await mode(el, "HSL");
    // A different row, opened fresh: still HSL.
    swatchOf(el, "node:solar").click();
    await el.updateComplete;
    const panel = el.shadowRoot?.querySelector(".picker") as HTMLElement;
    expect(panel.querySelectorAll(".channel")).toHaveLength(3);
    expect(
      [...panel.querySelectorAll("button.mode")]
        .find((b) => b.getAttribute("aria-pressed") === "true")
        ?.textContent?.trim(),
    ).toBe("HSL");
  });

  it("keeps the hue visible when a channel drives the colour to black", async () => {
    const el = await mount(BASE);
    await open(el, "node:rest");
    const panel = await mode(el, "HSL");
    const light = panel.querySelectorAll(".channel .number")[2] as HTMLInputElement;
    light.value = "0";
    light.dispatchEvent(new Event("change"));
    await el.updateComplete;

    // Black has no hue of its own; the strip must not snap back to red.
    const after = el.shadowRoot?.querySelector(".picker") as HTMLElement;
    expect(numbers(after)[0]).toBe(36);
  });
});

describe("editor - the consumer list (REQ E-4, L-15)", () => {
  const STATES = {
    "sensor.status": {
      entity_id: "sensor.status",
      state: "available",
      attributes: { options: ["none", "available", "charging"] },
      last_changed: "",
      last_updated: "",
    },
  };
  const withStates = { ...hass, states: STATES } as unknown as HomeAssistant;

  async function mountList(config: RawConfig): Promise<Editor> {
    const el = document.createElement("enerlens-card-editor") as Editor;
    el.hass = withStates;
    el.setConfig(config);
    document.body.appendChild(el);
    await el.updateComplete;
    await unfoldAll(el);
    return el;
  }

  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
    consumers: [
      { entity: "sensor.wallbox", name: "Wallbox" },
      { entity: "sensor.pump", name: "Pump" },
    ],
  };

  const entries = (el: Editor) => [...(el.shadowRoot?.querySelectorAll(".consumer") ?? [])];
  const titles = (el: Editor) =>
    entries(el).map((e) => e.querySelector(".consumer-name")?.textContent?.trim());
  const consumerForm = (el: Editor, index: number) =>
    entries(el)[index].querySelector("ha-form") as Form;

  /** Collects the config the editor emits while `run` acts on it. */
  async function act(el: Editor, run: () => void): Promise<RawConfig> {
    let saved: RawConfig | undefined;
    const listener = (ev: Event) => {
      saved = (ev as CustomEvent<{ config: RawConfig }>).detail.config;
    };
    el.addEventListener("config-changed", listener);
    run();
    el.removeEventListener("config-changed", listener);
    if (!saved) throw new Error("no config-changed event");
    el.setConfig(saved);
    await el.updateComplete;
    return saved;
  }

  const setRow = (el: Editor, index: number, value: Record<string, unknown>) =>
    act(el, () =>
      consumerForm(el, index).dispatchEvent(
        new CustomEvent("value-changed", { detail: { value }, bubbles: true, composed: true }),
      ),
    );

  it("draws one unfoldable entry per consumer, in order", async () => {
    const el = await mountList(BASE);
    expect(titles(el)).toEqual(["Wallbox", "Pump"]);
  });

  it("shows the energy switch on and writes only an off (LZ-5, LZ-10)", async () => {
    const ring = { ring: { entity: "sensor.car" } };
    const el = await mountList({
      ...BASE,
      consumers: [{ entity: "sensor.wallbox", indicators: ring }],
    });
    const shown = consumerForm(el, 0).data as { indicators: Record<string, unknown> };
    expect(shown.indicators.in_energy).toBe(true);
    const off = await setRow(el, 0, {
      ...consumerForm(el, 0).data,
      indicators: { ...shown.indicators, in_energy: false },
    });
    expect(off.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      indicators: { ...ring, in_energy: false },
    });
    const view = consumerForm(el, 0).data as { indicators: Record<string, unknown> };
    const on = await setRow(el, 0, {
      ...consumerForm(el, 0).data,
      indicators: { ...view.indicators, in_energy: true },
    });
    // On is the default: nothing written.
    expect(on.consumers?.[0]).toEqual({ entity: "sensor.wallbox", indicators: ring });
  });

  describe("text values (LZ-10)", () => {
    const valueForms = (el: Editor, index: number) =>
      [...entries(el)[index].querySelectorAll(".value-row ha-form")] as Form[];
    const setValue = (el: Editor, index: number, at: number, value: Record<string, unknown>) =>
      act(el, () =>
        valueForms(el, index)[at].dispatchEvent(
          new CustomEvent("value-changed", { detail: { value }, bubbles: true, composed: true }),
        ),
      );
    const WITH = {
      ...BASE,
      consumers: [
        {
          entity: "sensor.wallbox",
          indicators: {
            values: [{ entity: "sensor.today", prefix: "heute" }, { entity: "sensor.car" }],
          },
        },
      ],
    };

    it("shows one small form per value, decimals as text", async () => {
      const el = await mountList(WITH);
      const forms = valueForms(el, 0);
      expect(forms).toHaveLength(2);
      expect(forms[0].data).toMatchObject({
        entity: "sensor.today",
        prefix: "heute",
        decimals: "ha",
      });
      // Each value in a block of its own, titled with where it lands (LZ-10).
      const titles = [...entries(el)[0].querySelectorAll(".value-row .value-title")].map((e) =>
        e.textContent?.trim(),
      );
      expect(titles).toEqual([
        "Zeile 1 · links, unter dem Namen",
        "Zeile 1 · rechts, unter der Leistung",
      ]);
    });

    it("writes a change: prefix as typed, decimals as a number, ha left out", async () => {
      const el = await mountList(WITH);
      const saved = await setValue(el, 0, 1, {
        entity: "sensor.car",
        prefix: "Auto",
        decimals: "1",
      });
      expect(saved.consumers?.[0]).toEqual({
        entity: "sensor.wallbox",
        indicators: {
          values: [
            { entity: "sensor.today", prefix: "heute" },
            { entity: "sensor.car", prefix: "Auto", decimals: 1 },
          ],
        },
      });
    });

    it("writes a new value at once as a placeholder, and keeps its place without entity (LZ-15)", async () => {
      const el = await mountList(BASE);
      const add = entries(el)[0].querySelector(".add-value") as HTMLButtonElement;
      const added = await act(el, () => add.click());
      expect(added.consumers?.[0]).toEqual({
        entity: "sensor.wallbox",
        name: "Wallbox",
        indicators: { values: [{}] },
      });
      expect(valueForms(el, 0)).toHaveLength(1);
      const typed = await setValue(el, 0, 0, { entity: "", prefix: "heute", decimals: "ha" });
      expect(typed.consumers?.[0].indicators).toEqual({ values: [{ prefix: "heute" }] });
      const picked = await setValue(el, 0, 0, {
        entity: "sensor.today",
        prefix: "heute",
        decimals: "ha",
      });
      expect(picked.consumers?.[0].indicators).toEqual({
        values: [{ entity: "sensor.today", prefix: "heute" }],
      });
    });

    it("keeps a placeholder through a change elsewhere in the card (LZ-15)", async () => {
      const el = await mountList({
        ...BASE,
        consumers: [
          {
            entity: "sensor.wallbox",
            indicators: { values: [{ entity: "sensor.a" }, {}, null, { entity: "sensor.b" }] },
          },
        ],
      } as unknown as RawConfig);
      const forms = [...(el.shadowRoot?.querySelectorAll("ha-form") ?? [])] as Form[];
      const top = forms.find((f) =>
        (f.schema as { name?: string }[]).some((x) => x.name === "title"),
      ) as Form;
      const saved = await act(el, () =>
        top.dispatchEvent(
          new CustomEvent("value-changed", {
            detail: { value: { ...top.data, title: "Neu" } },
            bubbles: true,
            composed: true,
          }),
        ),
      );
      expect(saved.title).toBe("Neu");
      expect(
        (saved.consumers?.[0] as { indicators?: { values?: unknown[] } }).indicators?.values,
      ).toEqual([{ entity: "sensor.a" }, {}, null, { entity: "sensor.b" }]);
    });

    it("keeps a value's place when its entity is cleared (LZ-15)", async () => {
      const el = await mountList(WITH);
      const saved = await setValue(el, 0, 0, { entity: "", prefix: "heute", decimals: "ha" });
      expect(saved.consumers?.[0].indicators).toEqual({
        values: [{ prefix: "heute" }, { entity: "sensor.car" }],
      });
    });

    it("removes a value, and the block with its last one", async () => {
      const el = await mountList(WITH);
      const remove = () =>
        act(el, () =>
          (entries(el)[0].querySelector(".value-row .remove") as HTMLButtonElement).click(),
        );
      const one = await remove();
      expect(one.consumers?.[0]).toEqual({
        entity: "sensor.wallbox",
        indicators: { values: [{ entity: "sensor.car" }] },
      });
      const none = await remove();
      expect(none.consumers?.[0]).toEqual({ entity: "sensor.wallbox" });
    });

    it("moves a value down", async () => {
      const el = await mountList(WITH);
      const down = entries(el)[0].querySelectorAll(
        ".value-row .move button",
      )[1] as HTMLButtonElement;
      const saved = await act(el, () => down.click());
      expect(saved.consumers?.[0].indicators?.values?.map((v) => v.entity)).toEqual([
        "sensor.car",
        "sensor.today",
      ]);
    });

    it("keeps the old charge's ring next to values when the consumer is changed (review)", async () => {
      const el = await mountList({
        ...BASE,
        consumers: [
          {
            entity: "sensor.wallbox",
            charge: { soc: "sensor.car" },
            indicators: { values: [{ entity: "sensor.today" }] },
          },
        ],
      });
      const saved = await setRow(el, 0, { ...consumerForm(el, 0).data, name: "Box" });
      expect(saved.consumers?.[0]).toEqual({
        entity: "sensor.wallbox",
        name: "Box",
        indicators: {
          ring: { entity: "sensor.car" },
          idle_value: "ring",
          in_energy: true,
          values: [{ entity: "sensor.today" }],
        },
      });
    });

    it("gives the rest values too, written as its entry", async () => {
      const el = await mountList(BASE);
      const rest = el.shadowRoot?.querySelector(".rest-entry") as HTMLElement;
      rest.dispatchEvent(new CustomEvent("expanded-will-change", { detail: { expanded: true } }));
      await el.updateComplete;
      (rest.querySelector(".add-value") as HTMLButtonElement).click();
      await el.updateComplete;
      const form = rest.querySelector(".value-row ha-form") as Form;
      const saved = await act(el, () =>
        form.dispatchEvent(
          new CustomEvent("value-changed", {
            detail: { value: { entity: "sensor.today", prefix: "", decimals: "ha" } },
            bubbles: true,
            composed: true,
          }),
        ),
      );
      expect(saved.consumers?.at(-1)).toEqual({
        type: "rest",
        indicators: { values: [{ entity: "sensor.today" }] },
      });
    });
  });

  it("keeps another consumer's in_energy: true when one is changed (LZ-10)", async () => {
    const held = { ring: { entity: "sensor.car" }, idle_value: "ring" as const, in_energy: true };
    const el = await mountList({
      ...BASE,
      consumers: [
        { entity: "sensor.wallbox", indicators: held },
        { entity: "sensor.pump", name: "Pump" },
      ],
    });
    const saved = await setRow(el, 1, { ...consumerForm(el, 1).data, name: "Heat pump" });
    expect(saved.consumers?.[0]).toEqual({ entity: "sensor.wallbox", indicators: held });
  });

  it("writes no in_energy after two edits of a consumer without it (LZ-10, GT-4)", async () => {
    const ring = { ring: { entity: "sensor.car" } };
    const el = await mountList({
      ...BASE,
      consumers: [{ entity: "sensor.wallbox", indicators: ring }],
    });
    await setRow(el, 0, { ...consumerForm(el, 0).data, name: "A" });
    const saved = await setRow(el, 0, { ...consumerForm(el, 0).data, name: "Ab" });
    expect(saved.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      name: "Ab",
      indicators: ring,
    });
  });

  it("writes no in_energy after off and on again (LZ-10)", async () => {
    const ring = { ring: { entity: "sensor.car" } };
    const el = await mountList({
      ...BASE,
      consumers: [{ entity: "sensor.wallbox", indicators: { ...ring, in_energy: false } }],
    });
    const data = consumerForm(el, 0).data as { indicators: Record<string, unknown> };
    expect(data.indicators.in_energy).toBe(false);
    const saved = await setRow(el, 0, {
      ...data,
      indicators: { ...data.indicators, in_energy: true },
    });
    expect(saved.consumers?.[0]).toEqual({ entity: "sensor.wallbox", indicators: ring });
  });

  it("keeps an in_energy: true the YAML holds (LZ-10)", async () => {
    const indicators = { ring: { entity: "sensor.car" }, in_energy: true };
    const el = await mountList({
      ...BASE,
      consumers: [{ entity: "sensor.wallbox", indicators }],
    });
    const saved = await setRow(el, 0, { ...consumerForm(el, 0).data, name: "Box" });
    expect(saved.consumers?.[0]).toEqual({ entity: "sensor.wallbox", name: "Box", indicators });
  });

  it("keeps a new entry in the form until it has an entity (E-1)", async () => {
    const el = await mountList(BASE);
    const add = el.shadowRoot?.querySelector(".add-consumer") as HTMLButtonElement;
    const saved = await act(el, () => add.click());
    expect(saved.consumers).toHaveLength(2);
    expect(entries(el)).toHaveLength(3);
    expect(() => normalizeConfig(saved)).not.toThrow();
    const filled = await setRow(el, 2, { entity: "sensor.oven" });
    expect(filled.consumers?.map((c) => c.entity)).toEqual([
      "sensor.wallbox",
      "sensor.pump",
      "sensor.oven",
    ]);
  });

  it("removes an entry and leaves the others", async () => {
    const el = await mountList(BASE);
    const remove = entries(el)[0].querySelector(".remove") as HTMLButtonElement;
    const saved = await act(el, () => remove.click());
    expect(saved.consumers).toEqual([{ entity: "sensor.pump", name: "Pump" }]);
  });

  it("sorts by dragging", async () => {
    const el = await mountList(BASE);
    const sortable = el.shadowRoot?.querySelector("ha-sortable") as HTMLElement;
    const saved = await act(el, () =>
      sortable.dispatchEvent(
        new CustomEvent("item-moved", { detail: { oldIndex: 1, newIndex: 0 } }),
      ),
    );
    expect(saved.consumers?.map((c) => c.entity)).toEqual(["sensor.pump", "sensor.wallbox"]);
    expect(titles(el)).toEqual(["Pump", "Wallbox"]);
  });

  it("writes a state of charge into the consumer, cleaned", async () => {
    const el = await mountList(BASE);
    const saved = await setRow(el, 0, {
      entity: "sensor.wallbox",
      name: "Wallbox",
      charge: {
        soc: "sensor.car",
        show: "plugged",
        plugged: "sensor.status",
        unplugged: ["none", ""],
      },
    });
    // A change to this consumer writes it in the new form (REQ L-18, E-4).
    expect(saved.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      name: "Wallbox",
      indicators: { ring: { entity: "sensor.car" }, idle_value: "ring", in_energy: true },
      show: "condition",
      condition: { entity: "sensor.status", operator: "!=", value: ["none"] },
    });
    // The old spelling still works: it becomes the condition of REQ L-18.
    expect(normalizeConfig(saved).consumers[0].hold).toEqual({
      kind: "condition",
      entity: "sensor.status",
      operator: "!=",
      values: ["none"],
    });
  });

  it("turns the old plug into a condition, without states for an on/off plug", async () => {
    const el = await mountList(BASE);
    const onOff = await setRow(el, 0, {
      entity: "sensor.wallbox",
      charge: {
        soc: "sensor.car",
        show: "plugged",
        plugged: "binary_sensor.plug",
        unplugged: ["none"],
      },
    });
    expect(onOff.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      indicators: { ring: { entity: "sensor.car" }, idle_value: "ring", in_energy: true },
      show: "condition",
      condition: { entity: "binary_sensor.plug", operator: "=", value: ["on"] },
    });
    const notWaiting = await setRow(el, 0, {
      entity: "sensor.wallbox",
      charge: { soc: "sensor.car", show: "always", plugged: "sensor.status", unplugged: ["none"] },
    });
    expect(notWaiting.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      indicators: { ring: { entity: "sensor.car" }, idle_value: "ring", in_energy: true },
      show: "always",
    });
  });

  it("moves by buttons where HA has not loaded its drag helper", async () => {
    const el = await mountList(BASE);
    // The test DOM has no ha-sortable, like a view that never loads it.
    const down = entries(el)[0].querySelectorAll(".move button")[1] as HTMLButtonElement;
    const saved = await act(el, () => down.click());
    expect(saved.consumers?.map((c) => c.entity)).toEqual(["sensor.pump", "sensor.wallbox"]);
  });

  it("keeps the same entry unfolded when the list is sorted", async () => {
    const el = await mountList(BASE);
    const second = entries(el)[1] as HTMLElement & { expanded: boolean };
    second.dispatchEvent(new CustomEvent("expanded-changed", { detail: { expanded: true } }));
    await el.updateComplete;
    const sortable = el.shadowRoot?.querySelector("ha-sortable") as HTMLElement;
    await act(el, () =>
      sortable.dispatchEvent(
        new CustomEvent("item-moved", { detail: { oldIndex: 1, newIndex: 0 } }),
      ),
    );
    const open = entries(el).map(
      (e) => (e as HTMLElement & { expanded?: boolean }).expanded === true,
    );
    expect(titles(el)).toEqual(["Pump", "Wallbox"]);
    expect(open).toEqual([true, false]);
  });

  it("leaves a charge without its entity out of the YAML", async () => {
    const el = await mountList(BASE);
    const saved = await setRow(el, 0, {
      entity: "sensor.wallbox",
      name: "Wallbox",
      charge: { label: "Druckfortschritt" },
    });
    expect(saved.consumers?.[0]).toEqual({ entity: "sensor.wallbox", name: "Wallbox" });
    // The form keeps what was typed, so the entry can be finished.
    expect((consumerForm(el, 0).data.charge as Record<string, unknown>).label).toBe(
      "Druckfortschritt",
    );
  });

  /** A field anywhere in the form, groups included. */
  const findField = (list: Field[], name: string): Field | undefined => {
    for (const f of list) {
      if (f.name === name) return f;
      const inner = f.schema ? findField(f.schema, name) : undefined;
      if (inner) return inner;
    }
    return undefined;
  };
  /** The forms of "Display": list fields and indicators, then the energy switch (LZ-10). */
  const displayForms = (el: Editor, index: number) =>
    [...entries(el)[index].querySelectorAll(".display-body > ha-form")] as Form[];
  const displaySchema = (el: Editor, index: number) => displayForms(el, index)[0]?.schema ?? [];
  const indicatorFields = (el: Editor, index: number) =>
    (findField(displaySchema(el, index), "indicators")?.schema ?? []).map((f) => f.name);

  const fields = (el: Editor, index: number) => consumerForm(el, index).schema.map((f) => f.name);
  const displayFields = (el: Editor, index: number) => displaySchema(el, index).map((f) => f.name);
  const conditionField = (el: Editor, index: number, name: string) =>
    findField(displaySchema(el, index), "condition")?.schema?.find((f) => f.name === name);

  it("keeps the charge to its value, and asks for a condition only where it is chosen", async () => {
    const el = await mountList(BASE);
    // Four places for an extra value, then what the value column shows (L-20).
    expect(indicatorFields(el, 0)).toEqual(["ring", "bar_top", "bar_bottom", "fill", "idle_value"]);
    // The energy switch below indicators and values: it acts on both (LZ-10).
    const energy = displayForms(el, 0)[1]?.schema ?? [];
    expect(energy.flatMap((f) => (f.schema ?? []).map((g) => g.name))).toEqual(["in_energy"]);
    // The basics on top, everything else in the editor's own panel "Display",
    // the extra values as a group between indicators and switch.
    expect(fields(el, 0)).toEqual(["entity", "name", "icon", "min_w"]);
    const body = entries(el)[0].querySelector(".display-panel .display-body");
    expect([...(body?.children ?? [])].map((c) => c.className || c.tagName.toLowerCase())).toEqual([
      "ha-form",
      "values-panel",
      "ha-form",
    ]);
    expect(displayFields(el, 0)).toEqual(["position", "show", "highlight", "frame", "indicators"]);
    await setRow(el, 0, { entity: "sensor.wallbox", show: "condition" });
    expect(displayFields(el, 0)).toEqual([
      "position",
      "show",
      "condition",
      "highlight",
      "frame",
      "indicators",
    ]);
  });

  it("offers the states of an enum entity, on/off for a switch, a number for a comparison", async () => {
    const el = await mountList(BASE);
    const optionsOf = () =>
      (
        conditionField(el, 0, "value")?.selector?.select as { options: Array<{ value: string }> }
      ).options.map((o) => o.value);
    await setRow(el, 0, {
      entity: "sensor.wallbox",
      show: "condition",
      condition: { entity: "sensor.status", operator: "!=" },
    });
    expect(optionsOf()).toEqual(["none", "available", "charging"]);
    await setRow(el, 0, {
      entity: "sensor.wallbox",
      show: "condition",
      condition: { entity: "binary_sensor.plug", operator: "=" },
    });
    expect(optionsOf()).toEqual(["on", "off"]);
    await setRow(el, 0, {
      entity: "sensor.wallbox",
      show: "condition",
      condition: { entity: "sensor.voltage", operator: ">" },
    });
    expect(conditionField(el, 0, "value")?.selector?.number).toBeTruthy();
  });

  it("drops a list when the operator becomes a comparison, never leaving one the card rejects", async () => {
    const el = await mountList(BASE);
    const toNumber = await setRow(el, 0, {
      entity: "sensor.wallbox",
      show: "condition",
      condition: { entity: "sensor.status", operator: ">", value: ["on"] },
    });
    expect(toNumber.consumers?.[0].condition).toEqual({ entity: "sensor.status", operator: ">" });
    expect(() => normalizeConfig(toNumber)).not.toThrow();
    const toList = await setRow(el, 0, {
      entity: "sensor.wallbox",
      show: "condition",
      condition: { entity: "sensor.status", operator: "=", value: 10.5 },
    });
    // A number is a valid value for = as well (REQ L-18): it stays, as text.
    expect(toList.consumers?.[0].condition).toEqual({
      entity: "sensor.status",
      operator: "=",
      value: ["10.5"],
    });
    expect(() => normalizeConfig(toList)).not.toThrow();
  });

  it("keeps a condition written by hand when another consumer changes (review 29.10.2026)", async () => {
    const handWritten = {
      ...BASE,
      consumers: [
        {
          entity: "sensor.wallbox",
          show: "condition",
          condition: { entity: "binary_sensor.plug", operator: "=", value: true },
        },
        {
          entity: "sensor.pump",
          show: "condition",
          condition: { entity: "sensor.voltage", operator: ">", value: "10.5" },
        },
        { entity: "sensor.oven" },
      ],
    } as RawConfig;
    const el = await mountList(handWritten);
    expect(consumerForm(el, 0).data.condition).toMatchObject({ value: ["on"] });
    const saved = await setRow(el, 2, { entity: "sensor.oven", name: "Herd" });
    const before = normalizeConfig(handWritten).consumers.map((c) => c.hold);
    expect(normalizeConfig(saved).consumers.map((c) => c.hold)).toEqual(before);
  });

  it("shows the highlight as two ticks and writes them as switches (REQ L-19)", async () => {
    const el = await mountList({
      ...BASE,
      consumers: [{ entity: "sensor.wallbox", highlight: { band: true } }, BASE.consumers?.[1]],
    } as RawConfig);
    expect(consumerForm(el, 0).data.highlight).toEqual(["band"]);
    const both = await setRow(el, 0, { entity: "sensor.wallbox", highlight: ["bold", "band"] });
    expect(both.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      highlight: { bold: true, band: true },
    });
    const none = await setRow(el, 0, { entity: "sensor.wallbox", highlight: [] });
    expect(none.consumers?.[0]).toEqual({ entity: "sensor.wallbox" });
  });

  it("writes only the highlight switches that are on (REQ L-19)", async () => {
    const el = await mountList(BASE);
    const both = await setRow(el, 0, {
      entity: "sensor.wallbox",
      highlight: { bold: true, band: false },
    });
    expect(both.consumers?.[0]).toEqual({ entity: "sensor.wallbox", highlight: { bold: true } });
    const none = await setRow(el, 0, {
      entity: "sensor.wallbox",
      highlight: { bold: false, band: false },
    });
    expect(none.consumers?.[0]).toEqual({ entity: "sensor.wallbox" });
    // Keys the form has no field for stay (issue #19).
    const extra = await setRow(el, 0, {
      entity: "sensor.wallbox",
      highlight: { band: true, glow: 2 },
    });
    expect(extra.consumers?.[0]).toEqual({
      entity: "sensor.wallbox",
      highlight: { band: true, glow: 2 },
    });
  });

  it("writes no condition the form does not show", async () => {
    const el = await mountList(BASE);
    const saved = await setRow(el, 0, {
      entity: "sensor.wallbox",
      show: "always",
      condition: { entity: "sensor.status", operator: "=", value: ["on"] },
      position: "",
    });
    expect(saved.consumers?.[0]).toEqual({ entity: "sensor.wallbox", show: "always" });
  });

  it("shows an old charge.show in the new form, and writes nothing on opening (REQ L-18)", async () => {
    const legacy = {
      ...BASE,
      consumers: [
        {
          entity: "sensor.wallbox",
          charge: { soc: "sensor.car", show: "plugged", plugged: "binary_sensor.plug" },
        },
        { entity: "sensor.pump", charge: { soc: "sensor.boiler", show: "always" } },
      ],
    } as RawConfig;
    const el = await mountList(legacy);
    expect(consumerForm(el, 0).data).toMatchObject({
      show: "condition",
      condition: { entity: "binary_sensor.plug", operator: "=", value: ["on"] },
      indicators: { ring: { entity: "sensor.car" }, idle_value: "ring", in_energy: true },
    });
    expect(consumerForm(el, 1).data).toMatchObject({ show: "always" });
    // Changing the first consumer leaves the second as it was written.
    const saved = await setRow(el, 0, { ...consumerForm(el, 0).data, name: "Wallbox" });
    expect(saved.consumers?.[1]).toEqual({
      entity: "sensor.pump",
      charge: { soc: "sensor.boiler", show: "always" },
    });
  });

  /** Every spelling of 1.2.0 in one card (REQ L-18, migration). */
  const OLD: RawConfig = {
    ...BASE,
    consumers: [
      {
        entity: "sensor.wallbox",
        name: "Wallbox",
        charge: { soc: "sensor.car", show: "plugged", plugged: "binary_sensor.plug" },
      },
      {
        entity: "sensor.box",
        charge: {
          soc: "sensor.car2",
          show: "plugged",
          plugged: "sensor.status",
          unplugged: ["none", "available"],
        },
      },
      { entity: "sensor.printer", charge: { soc: "sensor.job", label: "Druck", show: "always" } },
      { entity: "sensor.boiler", charge: { soc: "sensor.tank", show: "charging" } },
      { entity: "sensor.oven", name: "Herd" },
    ],
  } as RawConfig;

  it("writes nothing when a 1.2.0 config is only opened (REQ L-18)", async () => {
    const el = document.createElement("enerlens-card-editor") as Editor;
    const written: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) =>
      written.push((ev as CustomEvent<{ config: RawConfig }>).detail.config),
    );
    el.hass = withStates;
    el.setConfig(structuredClone(OLD));
    document.body.appendChild(el);
    await el.updateComplete;
    await unfoldAll(el);
    await el.updateComplete;
    // Whatever else the editor may settle on opening, the consumers stay as written.
    for (const config of written) expect(config.consumers).toEqual(OLD.consumers);
  });

  it("leaves every 1.2.0 consumer as written when another one changes", async () => {
    const el = await mountList(structuredClone(OLD));
    const saved = await setRow(el, 4, { entity: "sensor.oven", name: "Backofen" });
    expect(saved.consumers?.slice(0, 4)).toEqual(OLD.consumers?.slice(0, 4));
    // And the card reads them exactly as before.
    expect(normalizeConfig(saved).consumers.slice(0, 4)).toEqual(
      normalizeConfig(OLD).consumers.slice(0, 4),
    );
  });

  it("writes a 1.2.0 consumer in the new form once it is changed, meaning the same", async () => {
    const el = await mountList(structuredClone(OLD));
    for (const index of [0, 1, 2, 3]) {
      const saved = await setRow(el, index, { ...consumerForm(el, index).data, name: "Neu" });
      const consumer = saved.consumers?.[index] as unknown as Record<string, unknown>;
      expect(consumer.charge).toBeUndefined();
      const now = normalizeConfig(saved).consumers[index];
      const old = normalizeConfig(OLD).consumers[index];
      expect(now.hold).toEqual(old.hold);
      // Same ring, value column and energy mode; only the old whole-percent
      // display is gone - the new form shows the value like any extra (L-20).
      const { percent: _p, ...ring } =
        old.indicators?.slots.ring ?? ({} as Record<string, unknown>);
      expect(now.indicators?.slots.ring).toEqual(ring);
      expect(now.indicators?.idleValue).toBe(old.indicators?.idleValue);
      expect(now.indicators?.inEnergy).toBe(old.indicators?.inEnergy);
    }
  });

  it("warns when the held rows fill the maximum number of consumers (REQ L-4)", async () => {
    const warning = (el: Editor) => el.shadowRoot?.querySelector(".consumers .hint.warn");
    const el = await mountList({ ...BASE, max_consumers: 2 } as RawConfig);
    expect(warning(el)).toBeFalsy();
    await setRow(el, 0, { entity: "sensor.wallbox", show: "always" });
    expect(warning(el)).toBeFalsy();
    await setRow(el, 1, {
      entity: "sensor.pump",
      show: "condition",
      condition: { entity: "binary_sensor.plug", operator: "=", value: ["on"] },
    });
    expect(warning(el)?.textContent).toMatch(/2/);
    // An unfinished condition is the standard for the card, and not counted.
    await setRow(el, 1, { entity: "sensor.pump", show: "condition" });
    expect(warning(el)).toBeFalsy();
  });

  it("marks an entry that has a state of charge", async () => {
    const el = await mountList({
      ...BASE,
      consumers: [{ entity: "sensor.wallbox", charge: { soc: "sensor.car" } }],
    } as RawConfig);
    expect(entries(el)[0].querySelector(".badge")).toBeTruthy();
  });

  it("names in its badges only what is set, values in a badge of their own (Markus 09.11.2026)", async () => {
    const el = await mountList({
      ...BASE,
      consumers: [
        { entity: "sensor.wallbox", charge: { soc: "sensor.car" } },
        { entity: "sensor.pump", indicators: { values: [{ entity: "sensor.today" }, {}] } },
        {
          entity: "sensor.dryer",
          indicators: {
            ring: { entity: "sensor.c" },
            bar_top: { entity: "sensor.a" },
            bar_bottom: { entity: "sensor.b" },
            values: [{ entity: "sensor.today" }],
          },
        },
        { entity: "sensor.fan", indicators: { values: [{}] } },
      ],
    } as RawConfig);
    const badges = (i: number) =>
      [...entries(el)[i].querySelectorAll(".badge")].map((b) => b.textContent?.trim());
    expect(badges(0)).toEqual(["Zusatzanzeige (Ring)"]);
    expect(badges(1)).toEqual(["Zusatzwerte"]);
    expect(badges(2)).toEqual(["Zusatzanzeigen (Ring, Balken)", "Zusatzwerte"]);
    // Placeholders alone set nothing worth a badge.
    expect(badges(3)).toEqual([]);
  });
});

describe("editor: energy periods (REQ EM-15)", () => {
  beforeAll(async () => {
    await import("../src/editor");
  });

  const SPLIT: RawConfig = {
    type: "custom:enerlens-card",
    entities: {
      solar: "sensor.solar",
      grid: { import: "sensor.imp", export: "sensor.exp" },
      battery: { discharge: "sensor.bat_out", charge: "sensor.bat_in" },
      house: "sensor.house",
    },
  };

  it("offers power and every period and writes them under view, in order (QB-2, EM-17)", async () => {
    const el = await mount(SPLIT);
    const field = findField(el, "energy_periods") as Field & { disabled?: boolean };
    const select = field.selector?.select as { multiple: boolean; options: { value: string }[] };
    expect(select.multiple).toBe(true);
    expect(select.options.map((o) => o.value)).toEqual([
      "power",
      "today",
      "yesterday",
      "24h",
      "week",
      "last_week",
      "7d",
      "month",
      "last_month",
      "30d",
      "year",
      "365d",
    ]);
    expect(field.disabled).toBeFalsy();
    const saved = await change(el, { energy_periods: ["month", "today"] });
    expect(saved.view).toEqual({ energy_periods: ["today", "month"] });
    expect(normalizeConfig(saved).view.energyPeriods).toEqual(["today", "month"]);
    expect(normalizeConfig(saved).view.power).toBe(false);
    // Emptied (YAML or clear): the default again, nothing written (QB-6).
    const cleared = await change(el, { energy_periods: [] });
    expect(cleared.view).toBeUndefined();
  });

  it("is open with a signed grid sensor and says what it shows (EM-3, EM-15)", async () => {
    const el = await mount(SPLIT_BATTERY);
    const field = findField(el, "energy_periods") as Field & { disabled?: boolean };
    expect(field.disabled).toBeFalsy();
    const helper = (el as unknown as { _helper: (f: { name: string }) => string })._helper;
    expect(helper({ name: "energy_periods" })).toContain("Saldo");
  });

  it("is locked with a derived grid or battery, and says why (EM-3)", async () => {
    const el = await mount({
      ...SPLIT_BATTERY,
      entities: { ...SPLIT_BATTERY.entities, grid: "derived" },
    });
    const field = findField(el, "energy_periods") as Field & { disabled?: boolean };
    expect(field.disabled).toBe(true);
    const helper = (el as unknown as { _helper: (f: { name: string }) => string })._helper;
    expect(helper({ name: "energy_periods" })).toContain("abgeleitet");
  });

  it("keeps a set choice when the prerequisite goes (E-1)", async () => {
    const el = await mount({ ...SPLIT_BATTERY, view: { energy_periods: ["today"] } });
    const saved = await change(el, { title: "x" });
    expect(saved.view).toEqual({ energy_periods: ["today"] });
  });
});

describe("editor: quick buttons (REQ QB-1, QB-6, QB-7)", () => {
  beforeAll(async () => {
    await import("../src/editor");
  });

  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: {
      solar: "sensor.solar",
      grid: { import: "sensor.imp", export: "sensor.exp" },
      house: "sensor.house",
    },
    consumers: [{ entity: "sensor.heat" }],
  };
  type Option = { value: string; disabled?: boolean };
  const options = (el: Editor, name: string) =>
    ((findField(el, name)?.selector?.select as { options: Option[] }) ?? { options: [] }).options;
  const helper = (el: Editor, name: string) =>
    (el as unknown as { _helper: (f: { name: string }) => string })._helper({ name });

  it("has one group per quick button and no show_selector any more (QB-1, QB-7)", async () => {
    const el = await mount(BASE);
    const groups = topSchema(el).map((g) => g.name);
    expect(groups).toContain("quick_buttons");
    expect(groups).not.toContain("smoothing");
    expect(options(el, "modes").map((o) => o.value)).toEqual(["current", "avg_short", "avg_long"]);
    expect(options(el, "scope").map((o) => o.value)).toEqual(["filtered", "full"]);
    expect(findField(el, "show_selector")).toBeUndefined();
  });

  it("shows the defaults ticked without writing them (QB-2, QB-6)", async () => {
    const el = await mount(BASE);
    expect(form(el).data.modes).toEqual(["current", "avg_short", "avg_long"]);
    expect(form(el).data.energy_periods).toEqual(["power", "today", "24h", "week"]);
    expect(form(el).data.scope).toEqual(["filtered", "full"]);
    const saved = await change(el, { title: "Energie" });
    expect(saved.view).toBeUndefined();
    expect(saved.list).toBeUndefined();
    // The default stays a default: the card still checks the statistics (QB-8).
    expect(normalizeConfig(saved).view.energyDefault).toBe(true);
  });

  it("treats an empty list in the YAML as the default, unwritten (QB-6)", async () => {
    const el = await mount({
      ...BASE,
      view: { energy_periods: [], modes: [] },
      list: { scope: [] },
    });
    expect(form(el).data.energy_periods).toEqual(["power", "today", "24h", "week"]);
    const saved = await change(el, { title: "Energie" });
    expect(saved.view?.energy_periods ?? []).toEqual([]);
    expect(saved.view?.modes ?? []).toEqual([]);
    expect(normalizeConfig(saved).view.energyDefault).toBe(true);
  });

  it("shows power alone with a derived grid, and the smoothing open (EM-3, QB-5)", async () => {
    const el = await mount({
      ...BASE,
      entities: { ...BASE.entities, grid: "derived", battery: "sensor.bat" },
      view: { energy_periods: ["today"] },
    });
    expect(form(el).data.energy_periods).toEqual(["power"]);
    expect((findField(el, "modes") as Field & { disabled?: boolean }).disabled).toBeFalsy();
  });

  it("keeps the energy default unwritten when another view field changes (QB-6)", async () => {
    const el = await mount(BASE);
    const saved = await change(el, { modes: ["current", "avg_long"] });
    expect(saved.view).toEqual({ modes: ["current", "avg_long"] });
  });

  it("locks the last ticked value instead of letting it go (QB-6)", async () => {
    const el = await mount({ ...BASE, view: { modes: ["avg_long"] } });
    expect(options(el, "modes").find((o) => o.value === "avg_long")?.disabled).toBe(true);
    expect(options(el, "modes").find((o) => o.value === "current")?.disabled).toBeFalsy();
    const two = await mount({ ...BASE, view: { modes: ["current", "avg_long"] } });
    expect(options(two, "modes").some((o) => o.disabled)).toBe(false);
  });

  // No start value field since issue #22 (25.10.2026) - the keys stay valid
  // in YAML: test/editor-roundtrip.test.ts, block D.
  it("drops a start value that is unticked (QB-6)", async () => {
    const el = await mount({ ...BASE, view: { default_mode: "avg_long" } });
    const saved = await change(el, { modes: ["current", "avg_short"] });
    expect(saved.view).toEqual({ modes: ["current", "avg_short"] });
  });

  it("greys the smoothing out without power, and says why (QB-5)", async () => {
    const el = await mount({ ...BASE, view: { energy_periods: ["week"] } });
    for (const name of ["modes", "avg_short_minutes", "avg_long_minutes"]) {
      expect((findField(el, name) as Field & { disabled?: boolean }).disabled, name).toBe(true);
    }
    // In red right above the boxes, saying why (Markus 21.10.2026).
    const group = el.shadowRoot?.querySelector<HTMLElement>(
      '.section[data-section="quick_buttons"]',
    );
    const notice = group?.querySelector(".section-notice");
    expect(notice?.textContent).toContain("Leistung");
    // Right above the smoothing's boxes: after its heading, before its form.
    expect(notice?.previousElementSibling?.textContent?.trim()).toBe("Glättung");
    expect(notice?.nextElementSibling?.localName).toBe("ha-form");
    const open = await mount(BASE);
    const normal = open.shadowRoot?.querySelector('.section[data-section="quick_buttons"]');
    expect(normal?.querySelector(".section-notice")).toBeNull();
  });

  it("names the default in every quick button's help text (QB-6)", async () => {
    const el = await mount(BASE);
    for (const name of ["modes", "energy_periods", "scope"])
      expect(helper(el, name), name).toContain("Standard");
    // The energy default has a condition, and the help says so (QB-8).
    expect(helper(el, "energy_periods")).toContain("Statistik");
  });

  it("turns show_selector: false into fixed quick buttons on opening (QB-7)", async () => {
    const el = document.createElement("enerlens-card-editor") as Editor;
    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) =>
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config),
    );
    el.hass = hass;
    el.setConfig({
      ...BASE,
      view: { show_selector: false, default_mode: "avg_short", remember: true },
    });
    document.body.appendChild(el);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toHaveLength(1);
    expect(seen[0].view).toEqual({
      default_mode: "avg_short",
      modes: ["avg_short"],
      energy_periods: ["power"],
      remember: true,
    });
    expect(seen[0].list).toEqual({ scope: ["filtered"] });
    // HA echoes it back: nothing more to translate.
    el.setConfig(seen[0]);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toHaveLength(1);
  });

  it("translates empty lists as not set, so the card looks the same (QB-7)", async () => {
    const el = document.createElement("enerlens-card-editor") as Editor;
    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) =>
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config),
    );
    el.hass = hass;
    el.setConfig({ ...BASE, view: { show_selector: false, modes: [], default_mode: "avg_long" } });
    document.body.appendChild(el);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    expect(seen[0].view?.modes).toEqual(["avg_long"]);
    expect(normalizeConfig(seen[0]).view.modes).toEqual(["avg_long"]);
  });

  it("writes no list scope in the translation without consumers (QB-7)", async () => {
    const el = document.createElement("enerlens-card-editor") as Editor;
    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) =>
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config),
    );
    el.hass = hass;
    el.setConfig({ ...BASE, consumers: undefined, view: { show_selector: false } });
    document.body.appendChild(el);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    expect(seen[0].list).toBeUndefined();
    expect(seen[0].view).toEqual({ modes: ["current"], energy_periods: ["power"] });
  });
});

describe("editor: every setting with a default names it (HANDOVER 7.15)", () => {
  beforeAll(async () => {
    await import("../src/editor");
  });

  it("says the default in the help text", async () => {
    const el = await mount({ ...SPLIT_BATTERY, consumers: [{ entity: "sensor.heat" }] });
    const helper = (name: string) =>
      (el as unknown as { _helper: (f: { name: string }) => string })._helper({ name });
    const withDefault = [
      "update_interval_s",
      "avg_short_minutes",
      "avg_long_minutes",
      "min_consumer_w",
      "max_consumers",
      "power_unit",
      "power_digits",
      "power_decimals",
      "animation",
      "design",
      "dot_size",
      "line_width",
      "ring_animation",
      "inactive_lines",
      "min_w",
      "appearance",
      "rest_label",
      "list_enabled",
      "ring_enabled",
      "list_always_below",
      "modes",
      "energy_periods",
      "scope",
    ];
    for (const name of withDefault) expect(helper(name), name).toContain("Standard");
  });
});

describe("editor: a memory id per card (REQ V-12)", () => {
  beforeAll(async () => {
    await import("../src/editor");
    await import("../src/enerlens-card");
  });

  const BASE: RawConfig = {
    type: "custom:enerlens-card",
    entities: { solar: "sensor.solar", grid: "sensor.grid", house: "sensor.house" },
  };

  /** Opens the editor and collects what it reports by itself. */
  async function open(config: RawConfig): Promise<{ el: Editor; seen: RawConfig[] }> {
    const el = document.createElement("enerlens-card-editor") as Editor;
    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) =>
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config),
    );
    el.hass = hass;
    el.setConfig(config);
    document.body.appendChild(el);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    return { el, seen };
  }

  it("gives a new card an id of its own (E-5)", () => {
    const card = customElements.get("enerlens-card") as unknown as {
      getStubConfig: () => Record<string, unknown>;
    };
    const one = card.getStubConfig().memory_id;
    const two = card.getStubConfig().memory_id;
    expect(one).toMatch(/^[a-z0-9]{8}$/);
    expect(two).not.toBe(one);
  });

  it("writes an id into a card without one when it opens, once", async () => {
    const { el, seen } = await open(BASE);
    expect(seen).toHaveLength(1);
    expect(String(seen[0].memory_id)).toMatch(/^[a-z0-9]{8}$/);
    // HA echoes it back: nothing more to do.
    el.setConfig(seen[0]);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    expect(seen).toHaveLength(1);
  });

  it("does it in the same step as the show_selector translation (QB-7)", async () => {
    const { seen } = await open({ ...BASE, view: { show_selector: false } });
    expect(seen).toHaveLength(1);
    expect(seen[0].memory_id).toBeTruthy();
    expect(seen[0].view).toEqual({ modes: ["current"], energy_periods: ["power"] });
  });

  it("keeps the undocumented debug block through its own steps and a change (QB-16)", async () => {
    const { el, seen } = await open({
      ...BASE,
      view: { show_selector: false },
      debug: { cache_reset: "on" },
    } as RawConfig);
    expect(seen).toHaveLength(1);
    expect((seen[0] as Record<string, unknown>).debug).toEqual({ cache_reset: "on" });
    expect(findField(el, "debug")).toBeUndefined();
    expect(findField(el, "cache_reset")).toBeUndefined();
    el.setConfig(seen[0]);
    await el.updateComplete;
    const saved = await change(el, { title: "Energie" });
    expect((saved as Record<string, unknown>).debug).toEqual({ cache_reset: "on" });
  });

  it("keeps an id as it is, a name of one's own too, and shows no field for it", async () => {
    const { el, seen } = await open({ ...BASE, memory_id: "Wohnzimmer" });
    expect(seen).toHaveLength(0);
    expect(findField(el, "memory_id")).toBeUndefined();
    const saved = await change(el, { title: "Energie" });
    expect(saved.memory_id).toBe("Wohnzimmer");
  });
});

describe("editor: a new memory id for a copy (REQ V-12)", () => {
  beforeAll(async () => {
    await import("../src/editor");
  });

  /** The editor inside HA's element editor, which holds the dashboard. */
  async function openIn(dashboardCards: RawConfig[], config: RawConfig) {
    const holder = document.createElement("hui-card-element-editor") as HTMLElement & {
      lovelace: unknown;
    };
    holder.lovelace = { config: { views: [{ cards: dashboardCards }] } };
    document.body.appendChild(holder);
    const el = document.createElement("enerlens-card-editor") as Editor;
    const seen: RawConfig[] = [];
    el.addEventListener("config-changed", (ev) =>
      seen.push((ev as CustomEvent<{ config: RawConfig }>).detail.config),
    );
    el.hass = hass;
    el.setConfig(config);
    holder.appendChild(el);
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    return seen;
  }

  const card = (memory_id: string): RawConfig => ({
    type: "custom:enerlens-card",
    memory_id,
    entities: { solar: "sensor.solar", grid: "sensor.grid" },
  });

  it("gives the opened card a new id when its id is there twice", async () => {
    const seen = await openIn([card("twin0000"), card("twin0000")], card("twin0000"));
    expect(seen).toHaveLength(1);
    expect(seen[0].memory_id).toMatch(/^[a-z0-9]{8}$/);
    expect(seen[0].memory_id).not.toBe("twin0000");
  });

  it("leaves an id alone that is there once - the original, or a copy not saved yet", async () => {
    const seen = await openIn([card("solo0000"), card("else0000")], card("solo0000"));
    expect(seen).toHaveLength(0);
  });
});
