// The real EnerLens card on a docs page, fed with invented values.
//
// Every <div class="card-demo" data-demo="…"> becomes one card. The card is
// the released bundle, unchanged; this file plays Home Assistant around it:
//   - hass.states, renewed every second from one invented day;
//   - history/history_during_period, so "Ø 2 min" and "Ø 15 min" have their
//     window filled at once;
//   - recorder statistics, so the energy button and the history lines work
//     (never a row past now, as in Home Assistant);
//   - ha-card and ha-icon, whose glyphs come from demo/icons.json, built from
//     @mdi/js - no request to a third party.
// A card starts when it scrolls into view; six on one page would otherwise
// all animate on a phone at once.

import { ENERGY_COLOURS, NAMES, THEME, consumers as listOf } from "./shared.js?v=a8f5fbc6";

const ICONS = await fetch(new URL("./icons.json?v=44bc9a3d", import.meta.url)).then((r) => r.json());

customElements.define(
  "ha-card",
  class extends HTMLElement {
    connectedCallback() {
      this.style.display = "block";
      this.style.background = "var(--ha-card-background)";
      this.style.borderRadius = "12px";
      this.style.padding = "0 0 4px";
    }
  },
);
customElements.define(
  "ha-icon",
  class extends HTMLElement {
    // Sized in :host like Home Assistant's own ha-icon - an inline size would
    // be replaced by the card's style attribute on the next render.
    constructor() {
      super();
      this.attachShadow({ mode: "open" }).innerHTML =
        "<style>:host{display:inline-flex;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)}</style><slot></slot>";
    }
    set icon(v) {
      this._icon = v;
      this.draw();
    }
    connectedCallback() {
      this._icon ??= this.getAttribute("icon");
      this.draw();
    }
    draw() {
      const d = ICONS[(this._icon || "").replace(/^mdi:/, "")];
      this.innerHTML = d
        ? `<svg viewBox="0 0 24 24" width="100%" height="100%" style="fill:currentColor"><path d="${d}"></path></svg>`
        : "";
    }
  },
);

await import("./enerlens-card.js?v=616ce4fd");

/* What a tap on a node would open in Home Assistant, said instead. */
const TAP = {
  de: "In Home Assistant öffnet sich hier der Verlauf von",
  en: "In Home Assistant this opens the history of",
};

/* ------------------------------------------------------------ the day
 * One invented day drives everything: live values, history and statistics.
 * The demo clock is shifted so that "now" is half past twelve - a visitor at
 * night still sees the sun. Signed like real sensors: grid + = import,
 * battery + = discharge.
 */
const now0 = new Date();
const SHIFT = (12.5 - (now0.getHours() + now0.getMinutes() / 60)) * 3600e3;

/*
 * The time-of-day slider moves the card's own clock, not only the values:
 * "today" in the energy mode then runs from midnight to the time set. The
 * page's Date is replaced by one running `offset` ahead - one clock for the
 * page, which only a page with a slider does. The clock never runs back: a
 * time earlier than now is that time tomorrow, so the card sees a new day and
 * asks for its figures again (it asks only every five minutes or per day).
 */
const RealDate = Date;
let offset = 0;
function shiftClock() {
  if (globalThis.Date !== RealDate) return;
  offset = SHIFT;
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(RealDate.now() + offset);
      else super(...args);
    }
    static now() {
      return RealDate.now() + offset;
    }
  };
}
function setTimeOfDay(hours) {
  const now = Date.now();
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  let target = midnight.getTime() + hours * 3600e3;
  if (target <= now) target += 86400e3;
  offset += target - now;
}

// The ring scene: the rank of each of the four consumers, step by step. Each
// step moves one segment forward, past one, two or all three of the others.
const RING_LEVELS = [2100, 1500, 1000, 600];
const RING_ORDERS = [
  [0, 1, 2, 3],
  [1, 0, 2, 3],
  [1, 0, 3, 2],
  [2, 1, 3, 0],
  [3, 2, 0, 1],
  [3, 1, 0, 2],
  [0, 2, 1, 3],
];

/**
 * The two moments in which battery and grid work against each other (REQ 4.5,
 * P-14), held still: A - the battery discharges while power is exported;
 * B - it charges while power is drawn from the grid. PV covers the house both
 * times. Signed like the sensors: grid + = import, battery + = discharge.
 */
const TASK_CASES = {
  taskA: { pv: 3000, house: 3000, battery: 500, grid: -500 },
  taskB: { pv: 2000, house: 2000, battery: -1000, grid: 1000 },
};

function powers(t, scene, shift = SHIFT) {
  const fixed = TASK_CASES[scene];
  if (fixed) {
    const { pv, house, battery, grid } = fixed;
    return {
      "sensor.s": pv, "sensor.g": grid, "sensor.h": house, "sensor.b": battery,
      "sensor.gi": Math.max(grid, 0), "sensor.ge": Math.max(-grid, 0),
      "sensor.bd": Math.max(battery, 0), "sensor.bc": Math.max(-battery, 0),
    };
  }
  const d = new Date(t + shift);
  // The dots scene stands still at half past twelve: only the dots move.
  const still = scene === "dots";
  const h = still ? 12.5 : d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const s = t / 1000; // seconds, for the small live wobble
  const wave = (period, amp, phase = 0) => (still ? 0 : amp * Math.sin((s / period) * 2 * Math.PI + phase));
  const fast = scene === "fade" ? 0.45 : 1; // the fade scene re-sorts more often
  // Each PV source has its own day by where it faces (PV-4): the roof faces
  // south, west catches the afternoon, the balcony the morning and is held to
  // the 800 W of its inverter. The node shows their sum.
  const sun = (from, to) => (h > from && h < to ? Math.sin((Math.PI * (h - from)) / (to - from)) : 0);
  const lit = (from, to, peak, wobble) => (sun(from, to) > 0 ? Math.max(0, peak * sun(from, to) + wobble) : 0);
  const dim = scene === "outage" ? 0.35 : 1;
  const pv1 = dim * lit(6, 20, 7500, wave(29, 200));
  const pv2 = dim * lit(9, 21, 3500, wave(31, 100, 1));
  const pv3 = dim * Math.min(800, lit(5.5, 17.5, 900, wave(23, 30, 2)));
  // A fourth, shaded source of a few watts, which only the complete list
  // shows; it is part of the arrangement scene only.
  const pv4 = scene === "arrange" ? lit(9, 16, 8, 0) : 0;
  const pv = pv1 + pv2 + pv3 + pv4;
  let c1 = (h < 7 || h > 21 ? 1500 : 2300) + wave(23 * fast, 900);
  let c2 = h >= 9 && h < 15 ? 1700 + wave(17 * fast, 1100, 2) : 0;
  let c3 = h >= 12 && h < 18 ? 850 + wave(11, 150, 1) : 0;
  // The arrangement scene keeps its list short, so the PV rows and the
  // consumers on either side are about even; the fridges fall to the filter.
  let c4 = scene === "arrange" ? 6 : 140;
  let wb = h >= 11 && h < 15 ? 3700 : 0;
  if (scene === "ring") {
    // Four consumers on fixed levels that trade places every four seconds,
    // one move at a time, so each overtake can finish before the next.
    [c1, c2, c3, c4] = RING_ORDERS[Math.floor(s / 4) % RING_ORDERS.length].map((rank) => RING_LEVELS[rank]);
    wb = 0;
  }
  const q1 = 0;
  const q2 = 8;
  const q3 = 3;
  if (scene === "outage") wb = 0;
  // The EV page: a minute of charging, half a minute paused - the row shows
  // the power, then the charge instead (L-15).
  if (scene === "ev") wb = evPhase(t) < 2 / 3 ? 7400 + wave(13, 150) : 0;
  // The page on extra values at the consumers (L-20): a heat pump that runs
  // and rests, a buffer heated now and then, a printer at work - all in the
  // same 90-second round as the car.
  const extras = scene === "consumers";
  const round = evPhase(t);
  const hp = extras ? (round < 0.5 ? 2100 + wave(9, 120) : 25) : 0;
  const rod = extras && round > 0.25 && round < 0.6 ? 1500 : 0;
  // The printer prints on the start page too, its progress as a bar (L-20).
  const printer = extras || scene === "arrange" ? 120 + wave(7, 15) : 0;
  if (extras) {
    wb = round < 2 / 3 ? 7400 + wave(13, 150) : 0;
    c1 = 0;
    c3 = 0;
  }
  const house = 450 + c1 + c2 + c3 + c4 + wb + q1 + q2 + q3 + hp + rod + printer;
  const surplus = pv - house;
  let battery;
  let grid;
  if (scene === "outage") {
    battery = house - pv; // the battery covers everything the sun does not
    grid = 0;
  } else {
    battery = surplus > 0 ? -Math.min(surplus, 2500) : Math.min(-surplus, h > 16 || h < 2 ? 2500 : 0);
    grid = house - pv - battery;
  }
  return {
    "sensor.s": Math.max(pv, 0), "sensor.g": grid, "sensor.h": house, "sensor.b": battery,
    "sensor.gi": Math.max(grid, 0), "sensor.ge": Math.max(-grid, 0),
    "sensor.bd": Math.max(battery, 0), "sensor.bc": Math.max(-battery, 0),
    "sensor.c1": c1, "sensor.c2": c2, "sensor.c3": c3, "sensor.c4": c4, "sensor.wb": wb,
    "sensor.hp": hp, "sensor.rod": rod, "sensor.printer": printer,
    "sensor.q1": q1, "sensor.q2": q2, "sensor.q3": q3,
    // Three PV sources summing to the PV above (REQ 2.17).
    "sensor.pv1": pv1, "sensor.pv2": pv2, "sensor.pv3": pv3, "sensor.pv4": pv4,
  };
}

/** Where the EV page's car is in its 90-second round, 0 to 1. */
const evPhase = (t) => ((t / 1000) % 90) / 90;

/** The car's charge on the EV page: rising while it charges, held while paused. */
const evCharge = (t) => Math.round(40 + 50 * Math.min(evPhase(t) * 1.5, 1));

const entity = (id, state, unit, cls) => ({
  entity_id: id, state: String(state),
  attributes: { unit_of_measurement: unit, ...(cls ? { device_class: cls } : {}), state_class: "measurement" },
  last_changed: "", last_updated: "",
});

function statesAt(t, scene, shift = SHIFT) {
  const out = {};
  for (const [id, w] of Object.entries(powers(t, scene, shift))) out[id] = entity(id, Math.round(w), "W", "power");
  out["sensor.soc"] = entity("sensor.soc", scene === "outage" ? 54 : 68, "%", "battery");
  out["sensor.car"] = entity(
    "sensor.car",
    scene === "ev" || scene === "consumers" ? evCharge(t) : 80,
    "%",
    "battery",
  );
  // The extra values of the consumers page (L-20), along its round.
  const round = evPhase(t);
  const one = (x) => Math.round(x * 10) / 10;
  const hot = round < 0.5 ? 45 + 26 * round : 58 - 16 * (round - 0.5);
  out["sensor.hot_water"] = entity("sensor.hot_water", one(hot), "°C", "temperature");
  out["sensor.flow_temp"] = entity("sensor.flow_temp", round < 0.5 ? 46 : 27, "°C", "temperature");
  const heated = Math.min(Math.max((round - 0.25) / 0.35, 0), 1);
  out["sensor.buffer"] = entity("sensor.buffer", Math.round(35 + 55 * heated), "%");
  // Twice per round, so the print visibly moves on (Markus 29.10.2026).
  out["sensor.print"] = entity("sensor.print", Math.round(((round * 2) % 1) * 100), "%");
  // What the wallbox charged today: rises while it charges, in the first two thirds of the round.
  // The heat pump's energy of today, rising while it runs; the outdoor temperature.
  out["sensor.hp_today"] = entity("sensor.hp_today", one(6.3 + 2.4 * Math.min(round * 2, 1)), "kWh", "energy");
  out["sensor.outdoor"] = entity("sensor.outdoor", one(4.5 + 1.5 * Math.sin(round * 2 * Math.PI)), "°C", "temperature");
  out["sensor.wb_today"] = entity("sensor.wb_today", one(4.2 + 12 * Math.min(round * 1.5, 1)), "kWh", "energy");
  out["sensor.grid_status"] = {
    entity_id: "sensor.grid_status", state: scene === "outage" ? "not_detected" : "ok",
    attributes: { device_class: "enum", options: ["ok", "not_detected"] }, last_changed: "", last_updated: "",
  };
  // Extra values (issue #9): what an installation might have to show.
  out["sensor.pv_today"] = entity("sensor.pv_today", 23.42, "kWh", "energy");
  out["sensor.pv_forecast"] = entity("sensor.pv_forecast", 6.81, "kWh", "energy");
  out["sensor.import_today"] = entity("sensor.import_today", 1.24, "kWh", "energy");
  out["sensor.autarky"] = entity("sensor.autarky", 92, "%");
  out["sensor.battery_left"] = entity("sensor.battery_left", 7.9, "kWh", "energy");
  out["sensor.export_today"] = entity("sensor.export_today", 12.83, "kWh", "energy");
  out["sensor.house_today"] = entity("sensor.house_today", 18.61, "kWh", "energy");
  return out;
}

/* ------------------------------------------------------- Home Assistant */
const STEP = { "5minute": 300e3, hour: 3600e3, day: 86400e3 };

function callWS(scene, clock) {
  return async (msg) => {
    if (msg.type === "recorder/get_statistics_metadata") {
      return msg.statistic_ids.map((id) => ({
        statistic_id: id, mean_type: 1, has_mean: true, unit_class: "power",
        statistics_unit_of_measurement: "W",
      }));
    }
    if (msg.type === "recorder/statistics_during_period") {
      const step = STEP[msg.period];
      // A closed period asks past its end (EM-17); rows stop at now.
      const end = Math.min(msg.end_time ? Date.parse(msg.end_time) : Date.now(), Date.now());
      const out = Object.fromEntries(msg.statistic_ids.map((id) => [id, []]));
      for (let t = Math.ceil(Date.parse(msg.start_time) / step) * step; t + step <= end; t += step) {
        // A row's mean over its span, sampled every five minutes.
        const n = Math.max(1, Math.round(step / 300e3));
        const sum = {};
        for (let k = 0; k < n; k++) {
          const p = powers(t + (k + 0.5) * (step / n), scene, clock.shift);
          for (const id of msg.statistic_ids) sum[id] = (sum[id] ?? 0) + (p[id] ?? 0);
        }
        for (const id of msg.statistic_ids) out[id].push({ start: t, mean: sum[id] / n });
      }
      return out;
    }
    if (msg.type === "history/history_during_period") {
      // A point every 30 s across the window, as a sensor would have written.
      const start = Date.parse(msg.start_time);
      const end = msg.end_time ? Date.parse(msg.end_time) : Date.now();
      const out = {};
      for (const id of msg.entity_ids) {
        out[id] = [];
        for (let t = start; t <= end; t += 30e3) {
          const state = statesAt(t, scene, clock.shift)[id]?.state;
          if (state !== undefined) out[id].push({ s: state, lu: t / 1000 });
        }
      }
      return out;
    }
    return {};
  };
}

/* ------------------------------------------------------------ the scenes */
/** Names of the consumers page (L-20), beside the shared ones. */
const X = {
  de: {
    hot: "Warmwasser", flow: "Vorlauf", buffer: "Pufferspeicher", charge: "Ladung", printer: "3D-Drucker", progress: "Druckfortschritt",
    today: "heute", car: "Auto", hotShort: "WW", flowShort: "VL", outdoor: "Außen",
  },
  en: {
    hot: "Hot water", flow: "Flow", buffer: "Buffer tank", charge: "Charge", printer: "3D printer", progress: "Print progress",
    today: "today", car: "Car", hotShort: "HW", flowShort: "Flow", outdoor: "Outdoor",
  },
};
/** The language of a set of names: the German set has German titles. */
const lang = (t) => (t.title === "Energie" ? "de" : "en");
function config(scene, t, data = {}) {
  // With the quiet ones: the filter button brings them into the list.
  const consumers = listOf(t, { quiet: true });
  // One sensor per direction for grid and battery, so the energy button shows
  // both ways in every scene; in the power view this looks the same as a
  // signed sensor (REQ 2.15).
  const split = {
    solar: "sensor.s", house: "sensor.h", battery_soc: "sensor.soc",
    grid: { import: "sensor.gi", export: "sensor.ge" },
    battery: { discharge: "sensor.bd", charge: "sensor.bc" },
  };
  const base = {
    type: "custom:enerlens-card",
    entities: split,
    consumers,
    // Grid and battery as a traffic light: import and discharge red, export
    // and charge green (Markus, 27.10.2026); Home Assistant's own energy
    // colours stay the card's default.
    colors: {
      grid_import: "#e51414",
      grid_export: "#42af38",
      battery_discharge: "#e51414",
      battery_charge: "#42af38",
    },
    flow: { design: "neutrino", inactive_lines: "dim" },
    // Nothing remembered: several cards on one page must not share a view.
    view: { energy_periods: ["power", "today", "24h", "week"], remember: false },
    update_interval_s: 3,
  };
  // Several PV sources with their rows (PV-7), for the PV and arrangement scenes.
  // Their peaks: at most about 12 kW of 18 kWp at any hour, so "% kWp" always
  // leaves a third of the ring grey (Markus, 27.10.2026: at least a quarter).
  const sources = {
    entities: {
      ...split,
      solar: [
        { entity: "sensor.pv1", name: t.roof, kwp: 12 },
        { entity: "sensor.pv2", name: t.west, kwp: 5 },
        { entity: "sensor.pv3", name: t.balcony, kwp: 1.2 },
      ],
    },
    list: { solar: true },
  };
  switch (scene) {
    case "pv":
      return { ...base, ...sources };
    case "square_right":
    case "square_left":
    case "triangle":
    case "triangle_battery":
      return { ...base, ...sources, layout: scene };
    case "quick":
      // The quick buttons alone, in one style; data-expanded names the ones
      // that show every value side by side (QB-9 to QB-14).
      return {
        ...base,
        ...sources,
        view: {
          ...base.view,
          quick_style: data.style || "segment",
          expanded: (data.expanded || "").split(",").filter(Boolean),
        },
      };
    case "arrange":
      // Driven by the switches above the card (data-controls).
      return {
        ...base,
        ...sources,
        entities: {
          ...sources.entities,
          solar: [...sources.entities.solar, { entity: "sensor.pv4", name: t.shed, kwp: 0.3 }],
        },
        // A 3D printer with its progress above its name (L-20, Markus 29.10.2026).
        consumers: [
          // The heat pump with its hot water as a ring (L-20).
          ...base.consumers.map((c) =>
            c.entity === "sensor.c1"
              ? {
                  ...c,
                  indicators: {
                    ring: { entity: "sensor.hot_water", min: 40, max: 60, label: X[lang(t)].hot },
                  },
                }
              : c,
          ),
          {
            entity: "sensor.printer",
            name: X[lang(t)].printer,
            icon: "mdi:printer-3d-nozzle",
            indicators: {
              bar_top: { entity: "sensor.print", label: X[lang(t)].progress, color: "#e53935" },
            },
          },
        ],
        layout: data.layout,
        // Radial lines are the card's default (L-16): only an off is written.
        ...(data.lines || data.radial === false
          ? { flow: { ...base.flow, ...(data.lines ? { lines: data.lines } : {}), ...(data.radial === false ? { radial: false } : {}) } }
          : {}),
        list: {
          solar: data.pvRows,
          enabled: data.list,
          // The demo's one frame switch frames both lists (LZ-8).
          ...(data.frame ? { consumer_frame: true, ...(data.pvRows ? { solar_frame: true } : {}) } : {}),
          ...(data.arc ? { arc: true } : {}),
        },
        ...(data.expanded ? { view: { ...base.view, expanded: data.expanded.split(",") } } : {}),
      };
    case "period":
      // The energy chapter: PV sources with peak power, so "% kWp" shows the
      // ring grow and shrink with the sun - in power first, the capacity
      // factor of a period a tap away. Colours blend rather than overtake:
      // calmer while the slider moves.
      return {
        ...base,
        ...sources,
        ring: { animation: "fade" },
        view: {
          ...base.view,
          // Yesterday beside the defaults: a closed period (EM-17).
          energy_periods: ["power", "today", "yesterday", "24h", "week"],
          pv_scales: ["share", "peak"],
          default_pv_scale: "peak",
          expanded: ["energy_periods", "pv_scales"],
        },
      };
    case "energy":
      return {
        ...base,
        // Only this card carries a title: it shows energy, the others power.
        title: t.title,
        view: { ...base.view, energy_periods: ["power", "today", "yesterday", "24h", "week"], default_energy: "24h" },
      };
    case "ev":
      // A wallbox with its car: the ring always there, the list short.
      return {
        ...base,
        consumers: consumers.map((c) =>
          c.entity === "sensor.wb"
            ? {
                ...c,
                show: "always",
                indicators: { ring: { entity: "sensor.car" }, idle_value: "ring" },
              }
            : c,
        ),
        view: { ...base.view, energy_periods: ["power"], modes: ["current"] },
      };
    case "outagetoggle":
      // The outage page: a plain card, no quick buttons, no list; the switch
      // above it takes the grid away and gives it back.
      return {
        ...base,
        entities: { ...split, grid_status: { entity: "sensor.grid_status", outage: ["not_detected"], ok: ["ok"] } },
        // One scope: no filter button over a card without a list.
        list: { enabled: false, scope: ["filtered"] },
        view: { ...base.view, modes: ["current"], energy_periods: ["power"] },
      };
    case "outage":
      return {
        ...base,
        entities: { ...split, grid_status: { entity: "sensor.grid_status", outage: ["not_detected"], ok: ["ok"] } },
      };
    case "consumers":
      // Every extra value at once, with pinning and highlighting (L-18 to L-20);
      // the switches above the card (data-controls) take parts away.
      return { ...base, ...consumersScene(t, data), view: { ...base.view, energy_periods: ["power"], modes: ["current"] } };
    case "pills": {
      // The start page: few consumers, each in its frame, on an arc around
      // the house, with several values as text, radial lines and a history
      // line (LZ-8, LZ-17, L-16, LZ-18); the switches take the four apart.
      const c = consumersScene(t, {
        cvalues: "on", cframe: data.pframe ?? "on", cpin: "on", chigh: "band", cbars: "off",
        cring: "on", cfill: "on", cidle: "value",
      });
      return {
        ...base,
        ...c,
        list: {
          ...(c.list ?? {}),
          ...((data.parc ?? "on") === "on" ? { arc: true } : {}),
          // The history line of each row (LZ-18), from the invented day's statistics.
          ...((data.phist ?? "on") === "on" ? { history: { consumers: true } } : {}),
        },
        flow: { ...base.flow, ...((data.pradial ?? "on") === "on" ? {} : { radial: false }) },
        view: { ...base.view, energy_periods: ["power"], modes: ["current"] },
      };
    }
    case "extras":
      return {
        ...base,
        nodes: {
          solar: {
            show_name: false,
            inside: { entity: "sensor.pv_today", decimals: 1 },
            label: { entity: "sensor.pv_forecast", prefix: t.forecast, decimals: 1 },
          },
          grid: { label: { entity: "sensor.import_today", prefix: t.imported, decimals: 1 } },
          house: { show_name: false, label: { entity: "sensor.autarky", prefix: t.autarky, decimals: 0 } },
          battery: { label: { entity: "sensor.battery_left", prefix: t.left, decimals: 1 } },
        },
      };
    case "ring":
      // The ring alone in a plain cross: no list, no quick buttons; the
      // switch above picks how it follows the new order.
      return {
        ...base,
        list: { enabled: false, scope: ["filtered"] },
        view: { ...base.view, modes: ["current"], energy_periods: ["power"] },
        ring: { animation: data.ring ?? "overtake" },
        update_interval_s: 2,
      };
    case "dots":
      // Constant values, so nothing re-sorts: only the dots move, in the
      // design, number and speed switched above.
      return {
        ...base,
        ...sources,
        list: { solar: true, scope: ["filtered"] },
        view: { ...base.view, modes: ["current"], energy_periods: ["power"], pv_scales: ["share"] },
        flow: {
          ...base.flow,
          design: data.design ?? "electron",
          max_dots: Number(data.dots ?? 5),
          dot_size: Number(data.dotsize ?? 100),
          ...speedOf(Number(data.speed ?? SPEED_DEFAULT)),
        },
      };
    case "nodes":
      // Driven by the switches above the card (data-controls): the same extra
      // values at every node, placed and styled as switched.
      return { ...base, nodes: extraNodes(t, data) };
    case "batterytask":
      // Fixed values (TASK_CASES), no list: only the lines between the four
      // nodes matter, as the battery's task (switched above) has them.
      return {
        ...base,
        consumers: [],
        list: { enabled: false },
        ring: { enabled: false },
        view: { ...base.view, modes: ["current"], energy_periods: ["power"] },
        flow: { ...base.flow, battery_task: data.task ?? "zero_grid" },
      };
    case "fade":
      return { ...base, ring: { animation: "fade" }, update_interval_s: 2 };
    case "below":
      return { ...base, list: { always_below: true } };
    default:
      return base;
  }
}

/**
 * The speed slider: seconds per run at the top of the range (fast_s), from
 * slower than slow to fast. The low end (slow_s) keeps the card's own ratio,
 * 5 to 1.8 - at the default step 7 that gives the card's defaults.
 */
const FAST_S = [12, 9, 7, 5, 4, 3, 2.4, 1.8, 1.4, 1.1, 0.8];
const SPEED_DEFAULT = 7;
const speedOf = (step) => {
  const fast = FAST_S[step];
  return { fast_s: fast, slow_s: Math.round(((fast * 5) / 1.8) * 10) / 10 };
};

/** The consumers of the "consumers" scene, as the switches set them (L-18 to L-20, LZ-1, LZ-8). */
function consumersScene(t, data) {
  const x = X[lang(t)];
  // Unset (no switches): everything on, as the page describes it.
  const on = (key, dflt = "on") => (data[key] ?? dflt) !== "off";
  const bars = data.cbars ?? "both";
  const high = data.chigh ?? "both";
  const pin = on("cpin");
  const idle = (data.cidle ?? "value") === "value";
  const values = on("cvalues", "off");
  const ind = (o) => {
    const out = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
    // The value column only names an indicator that is there.
    if (!idle || !out[out.idle_value]) delete out.idle_value;
    return Object.keys(out).length ? out : undefined;
  };
  const row = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const highlight = {
    off: undefined, bold: { bold: true }, band: { band: true }, both: { bold: true, band: true },
  }[high];
  const consumers = [
    row({
      entity: "sensor.wb",
      name: t.wb,
      icon: "mdi:ev-station",
      position: pin ? "top" : undefined,
      show: "always",
      highlight,
      indicators: ind({
        ring: on("cring") ? { entity: "sensor.car" } : undefined,
        values: values
          ? [{ entity: "sensor.wb_today", prefix: x.today, decimals: 1 }, { entity: "sensor.car", prefix: x.car }]
          : undefined,
        idle_value: "ring",
      }),
    }),
    row({
      entity: "sensor.hp",
      name: t.c1,
      icon: "mdi:heat-pump-outline",
      min_w: 40,
      show: "always",
      indicators: ind({
        bar_top: bars !== "off" ? { entity: "sensor.hot_water", min: 40, max: 60, label: x.hot } : undefined,
        bar_bottom:
          bars === "both"
            ? { entity: "sensor.flow_temp", min: 20, max: 55, label: x.flow, color: "#e53935" }
            : undefined,
        values: values
          ? [
              { entity: "sensor.hot_water", prefix: x.hotShort },
              { entity: "sensor.flow_temp", prefix: x.flowShort },
              // A second line: two values more make the row one line higher (LZ-1).
              { entity: "sensor.hp_today", prefix: x.today, decimals: 1 },
              { entity: "sensor.outdoor", prefix: x.outdoor, decimals: 1 },
            ]
          : undefined,
        idle_value: "bar_top",
      }),
    }),
    row({
      entity: "sensor.rod",
      name: x.buffer,
      icon: "mdi:water-boiler",
      show: "always",
      indicators: ind({
        fill: on("cfill") ? { entity: "sensor.buffer", label: x.charge } : undefined,
        idle_value: "fill",
      }),
    }),
    row({
      entity: "sensor.printer",
      name: x.printer,
      icon: "mdi:printer-3d-nozzle",
      indicators: ind({
        bar_top: bars !== "off" ? { entity: "sensor.print", label: x.progress } : undefined,
      }),
    }),
    row({
      entity: "sensor.c2",
      name: t.c2,
      icon: "mdi:washing-machine",
      position: pin ? "bottom" : undefined,
      highlight: high === "band" || high === "both" ? { band: true } : undefined,
    }),
    { entity: "sensor.c4", name: t.c4, icon: "mdi:fridge-outline" },
  ];
  return { consumers, ...(data.cframe === "on" ? { list: { consumer_frame: true } } : {}) };
}

/** The extra values of the "nodes" scene, as the switches set them (Z-1 ff.). */
function extraNodes(t, data) {
  const values = {
    solar: [{ entity: "sensor.pv_today", decimals: 1 }, { entity: "sensor.pv_forecast", prefix: t.forecast, decimals: 1 }],
    grid: [{ entity: "sensor.import_today", decimals: 1 }, { entity: "sensor.export_today", prefix: t.exported, decimals: 1 }],
    house: [{ entity: "sensor.autarky", decimals: 0 }, { entity: "sensor.house_today", prefix: t.today, decimals: 1 }],
    // The battery has no value in the circle: it shows two there already.
    battery: [undefined, { entity: "sensor.battery_left", prefix: t.left, decimals: 1 }],
  };
  const style = {
    ...(data.weight && data.weight !== "normal" ? { weight: data.weight } : {}),
    ...(data.size && data.size !== "100" ? { size: Number(data.size) } : {}),
  };
  const nodes = {};
  for (const [key, [inside, label]] of Object.entries(values)) {
    const node = {};
    if (data.name === "off") node.show_name = false;
    // Only grid and battery have a state word ("Einspeisung", "lädt").
    if (data.word === "off" && (key === "grid" || key === "battery")) node.show_state = false;
    if (inside && data.inside !== "off") {
      node.inside = { ...inside, ...(data.inside === "below" ? { position: "below" } : {}), ...style };
    }
    if (data.label !== "off") {
      const { entity, prefix, decimals } = label;
      node.label = { entity, ...(data.label === "prefix" ? { prefix } : {}), decimals, ...style };
    }
    if (Object.keys(node).length) nodes[key] = node;
  }
  return nodes;
}

/* ------------------------------------------------------------- start */
function start(host, { dark, lang }) {
  const t = NAMES[lang] ?? NAMES.en;
  const tap = TAP[lang] ?? TAP.en;
  const scene = host.dataset.demo || "live";
  const card = document.createElement("enerlens-card");
  const paint = () => {
    const scheme = dark() ? "dark" : "light";
    for (const [k, v] of Object.entries({ ...THEME[scheme], ...ENERGY_COLOURS })) host.style.setProperty(k, v);
  };
  paint();
  // With a slider the page's clock carries the shift (shiftClock), the values not.
  const sliding = (host.dataset.controls ?? "").split(",").includes("time");
  if (sliding) shiftClock();
  const clock = { shift: sliding ? 0 : SHIFT };
  const set = (data) => {
    const c = config(scene, t, data);
    card.setConfig(c);
    return c;
  };
  set(host.dataset);
  // class="header-only": the page shows the card's header, nothing below it.
  if (host.classList.contains("header-only")) {
    const clip = () => {
      const header = card.shadowRoot?.querySelector(".header");
      if (header) host.style.height = `${header.offsetTop + header.offsetHeight + 6}px`;
    };
    new ResizeObserver(clip).observe(host);
    setInterval(clip, 500);
  }
  const ws = callWS(scene, clock);
  // The outage page's switch picks the values of a day with or without grid.
  const now = () => {
    if (scene === "outagetoggle") return host.dataset.outage === "on" ? "outage" : "live";
    // The start page's outage card: in the outage until its switch says off.
    if (scene === "outage") return host.dataset.outage === "off" ? "live" : "outage";
    // The battery-task page's switch picks moment A or B.
    if (scene === "batterytask") return host.dataset.case === "B" ? "taskB" : "taskA";
    return scene;
  };
  const feed = () => {
    card.hass = {
      states: statesAt(Date.now(), now(), clock.shift),
      locale: { language: lang, number_format: "language" },
      language: lang,
      callWS: ws,
    };
  };
  feed();
  host.appendChild(card);
  setInterval(feed, 1000);
  if (host.dataset.controls) controls(host, card, lang, { set, feed, clock });
  addEventListener("themechange", paint);

  // A tap on a node asks Home Assistant for its history dialog; here a note
  // says so instead.
  const note = document.createElement("div");
  note.className = "card-demo-note";
  card.parentElement.appendChild(note);
  let timer;
  card.addEventListener("hass-more-info", (ev) => {
    const id = ev.detail?.entityId ?? "";
    note.textContent = `${tap} ${id}.`;
    note.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => note.classList.remove("show"), 3500);
  });
}

export function startDemos(env) {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        seen.unobserve(e.target);
        start(e.target, env);
      }
    },
    { rootMargin: "200px" },
  );
  for (const host of document.querySelectorAll(".card-demo")) seen.observe(host);
}

/* ------------------------------------------------------- the switches
 * data-controls="layout,lines,radial,arc,pvrows,list,time" puts switches above a card. They
 * change what an editor would change - the configuration - or, for the time
 * of day, the invented day. Below the card the YAML of the changes, only
 * what differs from the defaults, as the editor writes it.
 */
const WORDS = {
  de: {
    layout: "Anordnung", cross: "Kreuz", square_right: "Quadrat · PV rechts", square_left: "Quadrat · PV links",
    triangle: "Dreieck · Haus Mitte", triangle_battery: "Dreieck · Batterie Mitte", lines: "Linienform", curved: "Geschwungen", straight: "Gerade",
    radial: "Linien radial", arc: "Bogenförmige Liste", frame: "Rahmen um Listen-Einträge",
    pframe: "Rahmen", parc: "Bogenförmige Liste", pradial: "Linien radial", phist: "Verlaufslinie", pvrows: "PV-Liste", list: "Verbraucherliste", on: "An", off: "Aus", time: "Tageszeit (erfundener Tag)",
    yaml: "So sieht das in YAML aus:", none: "# alles Standard - nichts einzutragen",
    inside: "Zusatzwert im Kreis", above: "über dem Icon", below: "unter dem Wert",
    label: "Zusatzwert beim Text", plain: "ohne Vorsatz", prefix: "mit Vorsatz",
    weight: "Schriftstärke", normal: "normal", medium: "mittel", bold: "fett",
    size: "Größe", 80: "80 %", 100: "100 %", 130: "130 %",
    name: "Name anzeigen", word: "Zustandswort anzeigen",
    ring: "Animation des Verbraucher-Rings", overtake: "Überholen", fade: "Farben überblenden", jump: "Springen",
    design: "Aussehen der Punkte", d_none: "Einfache Punkte", d_kugeln: "Kugeln", d_partylicht: "Partylicht",
    d_leuchtpunkte: "Leuchtpunkte", d_electron: "Electron", d_proton: "Proton", d_neutrino: "Neutrino",
    dots: "Höchstzahl Punkte", speed: "Tempo", run: "s pro Runde", dotsize: "Punktgröße",
    outage: "Netzausfall",
    case: "Moment", c_A: "A · Akku entlädt bei Einspeisung", c_B: "B · Akku lädt bei Netzbezug",
    task: "Aufgabe des Akkus", t_zero_grid: "zero_grid (Standard)", t_supply_house: "supply_house",
    cring: "Ring (Wallbox)", cbars: "Balken (Wärmepumpe, Drucker)", b_off: "Aus", b_top: "oben", b_both: "oben und unten",
    cfill: "Füllung (Puffer)", cvalues: "Werte als Text", cidle: "Wertspalte ohne Leistung",
    i_value: "Zusatzwert", i_power: "Leistung", cpin: "Anpinnen oben/unten",
    chigh: "Hervorheben", h_off: "Aus", h_bold: "fett", h_band: "Farbband", h_both: "beides", cframe: "Rahmen um Verbraucher-Einträge",
  },
  en: {
    layout: "Arrangement", cross: "Cross", square_right: "Square · solar right", square_left: "Square · solar left",
    triangle: "Triangle · house centre", triangle_battery: "Triangle · battery centre", lines: "Line form", curved: "Curved", straight: "Straight",
    radial: "Radial lines", arc: "Arched list", frame: "Frame around list entries",
    pframe: "Frame", parc: "Arched list", pradial: "Radial lines", phist: "History line", pvrows: "PV list", list: "Consumer list", on: "On", off: "Off", time: "Time of day (invented day)",
    yaml: "This is the YAML:", none: "# all defaults - nothing to set",
    inside: "Extra value in the circle", above: "above the icon", below: "below the value",
    label: "Extra value with the label", plain: "without prefix", prefix: "with prefix",
    weight: "Font weight", normal: "normal", medium: "medium", bold: "bold",
    size: "Size", 80: "80%", 100: "100%", 130: "130%",
    name: "Show name", word: "Show state word",
    ring: "Consumer ring animation", overtake: "Overtake", fade: "Cross-fade colours", jump: "Jump",
    design: "Dot style", d_none: "Plain dots", d_kugeln: "Orbs", d_partylicht: "Party Light",
    d_leuchtpunkte: "Glowing Dots", d_electron: "Electron", d_proton: "Proton", d_neutrino: "Neutrino",
    dots: "Maximum dots", speed: "Speed", run: "s a run", dotsize: "Dot size",
    outage: "Grid outage",
    case: "Moment", c_A: "A · battery discharges during export", c_B: "B · battery charges during import",
    task: "Battery task", t_zero_grid: "zero_grid (default)", t_supply_house: "supply_house",
    cring: "Ring (wallbox)", cbars: "Bars (heat pump, printer)", b_off: "Off", b_top: "top", b_both: "top and bottom",
    cfill: "Fill (buffer)", cvalues: "Values as text", cidle: "Value column without power",
    i_value: "Extra value", i_power: "Power", cpin: "Pin top/bottom",
    chigh: "Highlight", h_off: "Off", h_bold: "bold", h_band: "colour band", h_both: "both", cframe: "Frame around consumer entries",
  },
};

function controls(host, card, lang, { set, feed, clock }) {
  const w = WORDS[lang] ?? WORDS.en;
  const state = {
    layout: "cross", lines: undefined, radial: true, frame: false, arc: false, pvRows: true, list: true, expanded: host.dataset.expanded,
    inside: "above", label: "prefix", weight: "normal", size: "100", name: "on", word: "on",
    ring: "overtake", design: "electron", dots: 5, speed: SPEED_DEFAULT, dotsize: 100,
    task: "zero_grid",
    cring: "on", cbars: "both", cfill: "on", cvalues: "off", cidle: "value", cpin: "on", chigh: "both", cframe: "off",
    pframe: "on", parc: "on", pradial: "on", phist: "on",
  };
  // The extra-value switches: name, values, the state key they set.
  const EXTRAS = [
    ["inside", ["off", "above", "below"]], ["label", ["off", "plain", "prefix"]],
    ["weight", ["normal", "medium", "bold"]], ["size", ["80", "100", "130"]],
    ["name", ["on", "off"]], ["word", ["on", "off"]],
    ["ring", ["overtake", "fade", "jump"]],
    ["design", ["none", "kugeln", "partylicht", "leuchtpunkte", "electron", "proton", "neutrino"], "d_"],
    ["task", ["zero_grid", "supply_house"], "t_"],
    // The consumers page (L-18 to L-20, LZ-1, LZ-8).
    ["cring", ["on", "off"]], ["cbars", ["off", "top", "both"], "b_"], ["cfill", ["on", "off"]],
    ["cvalues", ["off", "on"]], ["cidle", ["value", "power"], "i_"], ["cpin", ["on", "off"]],
    ["chigh", ["off", "bold", "band", "both"], "h_"], ["cframe", ["off", "on"]],
    // The start page's framed rows on an arc (LZ-8, LZ-17, L-16).
    ["pframe", ["on", "off"]], ["parc", ["on", "off"]], ["pradial", ["on", "off"]], ["phist", ["on", "off"]],
  ];
  // Sliders: range, and what the label says of a value.
  const decimal = (x) => x.toLocaleString(lang, { maximumFractionDigits: 1 });
  const SLIDERS = [
    // The card takes 2 to 10 dots (flow.max_dots).
    ["dots", 2, 8, (v) => String(v)],
    // flow.dot_size takes 40 to 150 %.
    ["dotsize", 40, 150, (v) => `${v} %`, 10],
    ["speed", 0, FAST_S.length - 1, (v) => `${decimal(speedOf(v).slow_s)} – ${decimal(speedOf(v).fast_s)} ${w.run}`],
  ];
  const sliders = new Map();
  const slide = (key, min, max, text, step = 1) => {
    const g = document.createElement("label");
    g.className = "demo-group demo-time";
    g.innerHTML = `<span class="demo-label">${w[key]} <output>${text(state[key])}</output></span>`;
    const r = document.createElement("input");
    Object.assign(r, { type: "range", min, max, step, value: state[key] });
    r.addEventListener("input", () => {
      state[key] = Number(r.value);
      g.querySelector("output").textContent = text(state[key]);
      apply();
    });
    g.appendChild(r);
    return g;
  };
  let shown;
  // The card in a frame of its own, apart from the switches and the YAML.
  host.classList.add("with-controls");
  const frame = document.createElement("div");
  frame.className = "card-frame";
  host.insertBefore(frame, card);
  frame.appendChild(card);
  const bar = document.createElement("div");
  bar.className = "demo-controls";
  host.insertBefore(bar, frame);
  // data-yaml="off": the switches without the YAML below the card.
  const yaml = document.createElement("div");
  yaml.className = "demo-yaml";
  if (host.dataset.yaml !== "off") host.appendChild(yaml);

  const apply = () => {
    shown = set(state);
    feed();
    draw();
  };
  // The line form the card uses: chosen, or the arrangement's default.
  const lines = () => state.lines ?? (state.layout === "cross" ? "curved" : "straight");
  const choice = (label, values, current, pick, prefix = "") => {
    const g = document.createElement("div");
    g.className = "demo-group";
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", label);
    g.innerHTML = `<span class="demo-label">${label}</span>`;
    const row = document.createElement("div");
    row.className = "demo-choices";
    for (const v of values) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = w[prefix + v];
      b.setAttribute("aria-pressed", String(v === current));
      b.addEventListener("click", () => pick(v));
      row.appendChild(b);
    }
    g.appendChild(row);
    return g;
  };
  const time = () => {
    const g = document.createElement("label");
    g.className = "demo-group demo-time";
    const now = new Date();
    const h = Math.round((now.getHours() + now.getMinutes() / 60) * 4) / 4;
    const text = (x) => `${String(Math.floor(x)).padStart(2, "0")}:${String(Math.round((x % 1) * 60)).padStart(2, "0")}`;
    g.innerHTML = `<span class="demo-label">${w.time} <output>${text(h)}</output></span>`;
    const r = document.createElement("input");
    Object.assign(r, { type: "range", min: 0, max: 23.75, step: 0.25, value: h });
    r.addEventListener("input", () => {
      setTimeOfDay(Number(r.value));
      g.querySelector("output").textContent = text(Number(r.value));
      feed();
    });
    g.appendChild(r);
    return g;
  };
  const want = host.dataset.controls.split(",");
  let slider;
  function draw() {
    // The slider is kept, so a drag is not cut off by a redraw.
    slider ??= want.includes("time") ? time() : undefined;
    bar.replaceChildren(
      ...[
        want.includes("layout") &&
          choice(w.layout, ["cross", "square_right", "square_left", "triangle", "triangle_battery"], state.layout, (v) => {
            state.layout = v;
            apply();
          }),
        want.includes("lines") &&
          choice(w.lines, ["curved", "straight"], lines(), (v) => {
            // The default of the arrangement is no change (as in the editor).
            state.lines = v === (state.layout === "cross" ? "curved" : "straight") ? undefined : v;
            apply();
          }),
        want.includes("radial") &&
          choice(w.radial, ["off", "on"], state.radial ? "on" : "off", (v) => {
            state.radial = v === "on";
            apply();
          }),
        want.includes("frame") &&
          choice(w.frame, ["off", "on"], state.frame ? "on" : "off", (v) => {
            state.frame = v === "on";
            apply();
          }),
        want.includes("arc") &&
          choice(w.arc, ["off", "on"], state.arc ? "on" : "off", (v) => {
            state.arc = v === "on";
            apply();
          }),
        want.includes("pvrows") &&
          choice(w.pvrows, ["on", "off"], state.pvRows ? "on" : "off", (v) => {
            state.pvRows = v === "on";
            apply();
          }),
        want.includes("list") &&
          choice(w.list, ["on", "off"], state.list ? "on" : "off", (v) => {
            state.list = v === "on";
            apply();
          }),
        want.includes("outage") &&
          choice(w.outage, ["off", "on"], host.dataset.outage ?? "off", (v) => {
            host.dataset.outage = v;
            feed();
            apply();
          }),
        want.includes("case") &&
          choice(
            w.case,
            ["A", "B"],
            host.dataset.case ?? "A",
            (v) => {
              host.dataset.case = v;
              feed();
              apply();
            },
            "c_",
          ),
        ...EXTRAS.filter(([key]) => want.includes(key)).map(([key, values, prefix]) =>
          choice(
            w[key],
            values,
            state[key],
            (v) => {
              state[key] = v;
              apply();
            },
            prefix,
          ),
        ),
        ...SLIDERS.filter(([key]) => want.includes(key)).map(([key, min, max, text, step]) => {
          // Kept across redraws, so a drag is not cut off.
          if (!sliders.has(key)) sliders.set(key, slide(key, min, max, text, step));
          return sliders.get(key);
        }),
        slider,
      ].filter(Boolean),
    );
    const out = [];
    if (shown.nodes) out.push(...nodesYaml(shown.nodes));
    if (want.includes("cring") || want.includes("pframe")) {
      out.push(...blockYaml("consumers", shown.consumers));
      const list = [
        shown.list?.consumer_frame && "  consumer_frame: true",
        shown.list?.arc && "  arc: true",
        shown.list?.history?.consumers && "  history:\n    consumers: true",
      ].filter(Boolean);
      if (list.length) out.push("list:", ...list);
      if (want.includes("pframe") && shown.flow?.radial === false) out.push("flow:", "  radial: false");
    }
    if (want.includes("ring") && state.ring !== "overtake") out.push("ring:", `  animation: ${state.ring}`);
    if (want.includes("task") && state.task !== "zero_grid") out.push("flow:", `  battery_task: ${state.task}`);
    if (want.includes("design")) {
      // Only what differs from the card's own defaults (design none, 5 dots,
      // 5 s and 1.8 s a run).
      const flow = [];
      if (state.design !== "none") flow.push(`  design: ${state.design}`);
      if (state.dots !== 5) flow.push(`  max_dots: ${state.dots}`);
      if (state.dotsize !== 100) flow.push(`  dot_size: ${state.dotsize}`);
      if (state.speed !== SPEED_DEFAULT) {
        const { slow_s, fast_s } = speedOf(state.speed);
        flow.push(`  slow_s: ${slow_s}`, `  fast_s: ${fast_s}`);
      }
      if (flow.length) out.push("flow:", ...flow);
    }
    // Only the keys this card has switches for.
    const pvRows = want.includes("pvrows") && state.pvRows;
    const noList = want.includes("list") && !state.list;
    if (state.layout !== "cross") out.push(`layout: ${state.layout}`);
    const noRadial = want.includes("radial") && !state.radial;
    const arc = want.includes("arc") && state.arc;
    const framed = want.includes("frame") && state.frame;
    if (state.lines || noRadial) out.push("flow:");
    if (state.lines) out.push(`  lines: ${state.lines}`);
    if (noRadial) out.push("  radial: false");
    if (pvRows || noList || arc || framed) out.push("list:");
    if (noList) out.push("  enabled: false");
    if (pvRows) out.push("  solar: true");
    if (framed) out.push("  consumer_frame: true");
    if (framed && pvRows) out.push("  solar_frame: true");
    if (arc) out.push("  arc: true");
    if (state.expanded) out.push("view:", `  expanded: [${state.expanded.split(",").join(", ")}]`);
    yaml.innerHTML = `<span class="demo-label">${w.yaml}</span><pre><code></code></pre>`;
    yaml.querySelector("code").textContent = out.length ? out.join("\n") : w.none;
  }
  apply();
}

/** The nodes block as the docs write it: one line per field, flow style. */
function nodesYaml(nodes) {
  const flow = (o) => `{ ${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(", ")} }`;
  const out = ["nodes:"];
  for (const [key, node] of Object.entries(nodes)) {
    out.push(`  ${key}:`);
    for (const [k, v] of Object.entries(node)) out.push(`    ${k}: ${typeof v === "object" ? flow(v) : v}`);
  }
  return out.length > 1 ? out : [];
}

/** A block as the docs write it: lists and maps nested, small leaf maps in flow style. */
function blockYaml(key, value) {
  const scalar = (v) => (typeof v === "string" && /: |\s#|[{}[\],]|^[\s#&*!|>'"%@`-]|\s$/.test(v) ? JSON.stringify(v) : String(v));
  const leaf = (v) => v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => typeof x !== "object");
  const flow = (o) => `{ ${Object.entries(o).map(([k, v]) => `${k}: ${scalar(v)}`).join(", ")} }`;
  const out = [];
  const walk = (k, v, pad, dash = "") => {
    const head = `${pad}${dash}${k === undefined ? "" : `${k}:`}`;
    if (Array.isArray(v)) {
      out.push(head);
      for (const item of v) {
        if (leaf(item)) out.push(`${pad}  - ${flow(item)}`);
        else {
          // The first key on the dash line, the others below it.
          const [[k0, v0], ...rest] = Object.entries(item);
          walk(k0, v0, `${pad}  `, "- ");
          for (const [k1, v1] of rest) walk(k1, v1, `${pad}    `);
        }
      }
    } else if (leaf(v)) out.push(`${head} ${flow(v)}`);
    else if (v && typeof v === "object") {
      out.push(head);
      for (const [k1, v1] of Object.entries(v)) walk(k1, v1, `${pad}  `);
    } else out.push(`${head} ${scalar(v)}`);
  };
  walk(key, value, "");
  return out;
}
