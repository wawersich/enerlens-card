/**
 * <enerlens-card-editor> - the GUI editor (REQ E-3 to E-6).
 *
 * Built on ha-form, which Home Assistant registers itself: passing it a schema
 * yields native pickers, translated labels and the look of every other card
 * editor. The consumers are a list of our own (REQ E-4): one unfoldable entry
 * each with an ha-form inside, because the object selector could neither
 * unfold a section in an entry nor react to the entity chosen in it.
 *
 * Every form a balance quantity can take in YAML (REQ A-1, ENT-16) is
 * editable here: a single entity with optional sign inversion, the split
 * two-entity form for grid and battery, derived, or - for the battery - none.
 * Each quantity has a source selector and only the fields for the chosen
 * source appear beneath it, so the form never has to guess what a half-filled
 * set of pickers means.
 */
import { type CSSResultGroup, LitElement, type TemplateResult, css, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import {
  DEFAULT_COLORS,
  DEFAULT_CONSUMER_PALETTE,
  DEFAULT_SOC_STOPS,
  type Hsv,
  hexToHsv,
  hslToHsv,
  hsvToHex,
  hsvToHsl,
  swatchHex,
} from "./colors";
import {
  type ConfigNote,
  ENERGY_CHOICES,
  NUMBER_LIMITS,
  SOLAR_PALETTE,
  dashboardCards,
  memoryIdOf,
  newMemoryId,
  normalizeConfig,
} from "./config";
import { EDITOR_NAME } from "./const";
import { NO_DESIGN, designName, flowDesigns } from "./designs";
import { localize } from "./localize";
import type {
  ColorKey,
  Config,
  EnergyChoice,
  EntityRef,
  HomeAssistant,
  RawConfig,
  RingAnimation,
  SocStop,
  SolarSourceConfig,
} from "./types";
import { INDICATOR_SLOTS } from "./types";

/** Power sensors, plus anything measured in W or kW - many template sensors
 *  carry no device_class and would otherwise be unpickable (REQ E-3). */
const POWER_FILTER = [
  { domain: "sensor", device_class: "power" },
  { domain: "sensor", unit_of_measurement: ["W", "kW", "mW", "MW"] },
];

const BATTERY_FILTER = [
  { domain: "sensor", device_class: "battery" },
  { domain: "sensor", unit_of_measurement: "%" },
];

const QUANTITIES = ["solar", "grid", "house", "battery"] as const;

/** Where the consumer panel goes between the form pieces (REQ E-4). */
const CONSUMERS_SLOT = "consumers_slot";

/** The fields of one PV source (PV-1, PV-3, PV-9); its colour is with the others. */
function sourceSchema() {
  return [
    { name: "entity", required: true, selector: { entity: { filter: POWER_FILTER } } },
    { name: "name", selector: { text: {} } },
    {
      name: "kwp",
      selector: { number: { ...limitsOf("entities.solar.kwp"), step: 0.01, mode: "box" } },
    },
    { name: "icon", selector: { icon: {} } },
    { name: "excluded", selector: { boolean: {} } },
    { name: "invert", selector: { boolean: {} } },
  ];
}

/**
 * A PV source as the form holds it (PV-3, PV-9): `house: excluded` as a tick.
 * Its own type, so a form row can never be converted again as if it were YAML
 * - that turned the tick off once (25.10.2026). Half-filled rows have no
 * entity yet.
 */
type SourceFormRow = Omit<Partial<SolarSourceConfig>, "house"> & { excluded: boolean };

/** YAML -> form, once, when the editor opens (toFlat). */
function sourceForm(row: string | SolarSourceConfig): SourceFormRow {
  if (typeof row === "string") return { entity: row, excluded: false };
  const { house, ...rest } = row;
  return { ...rest, excluded: house === "excluded" };
}

/**
 * The PV sources for the YAML (PV-1, PV-9): a row without an entity stays in
 * the form only (E-1), and a single source with nothing else said is written
 * as the plain entity it always was.
 */
function cleanSources(
  value: unknown,
): EntityRef | (string | Record<string, unknown>)[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rows = value.flatMap((row) => {
    const entry = typeof row === "string" ? { entity: row } : isRecord(row) ? row : {};
    if (!nonEmpty(entry.entity)) return [];
    const { excluded, ...rest } = entry as Record<string, unknown>;
    const out = prune({
      ...rest,
      kwp: num(rest.kwp),
      invert: rest.invert === true ? true : undefined,
      house: excluded === true ? "excluded" : undefined,
    }) as Record<string, unknown>;
    return [out];
  });
  if (rows.length === 0) return undefined;
  if (rows.length === 1 && Object.keys(rows[0]).length === 1) return rows[0].entity as string;
  return rows;
}

/** An entity that answers on/off rather than with states of its own. */
function isOnOff(entityId: string): boolean {
  const domain = entityId.split(".")[0];
  return domain === "binary_sensor" || domain === "input_boolean";
}

const OPERATOR_LABELS: ReadonlyArray<[string, string]> = [
  ["=", "="],
  ["!=", "≠"],
  [">", ">"],
  ["<", "<"],
  [">=", "≥"],
  ["<=", "≤"],
];

/** = and != take states as chips, the comparisons one number (REQ L-18). */
const isListOperator = (operator: unknown): boolean =>
  operator === undefined || operator === "" || operator === "=" || operator === "!=";

/**
 * A consumer as the form shows it: the old `charge.show/plugged/unplugged`
 * turned into `show` and `condition` (REQ L-18, E-4). Opening the editor
 * writes nothing; only a change to this consumer writes it back in this form.
 * The card does the same mapping when it reads the YAML, so what the form
 * shows is what the card does.
 */
export function consumerView(entry: Record<string, unknown>): Record<string, unknown> {
  const own = isRecord(entry.condition) ? entry.condition : undefined;
  // A single value or true/false written by hand shows as chips.
  const row =
    own && isListOperator(own.operator) && own.value !== undefined && !Array.isArray(own.value)
      ? { ...entry, condition: { ...own, value: conditionStates(own.value) } }
      : entry;
  const charge = isRecord(row.charge) ? row.charge : undefined;
  // A charge without soc was always dropped whole by the card, its show with
  // it; the form has no place for it and leaves it as written.
  if (!charge || !nonEmpty(charge.soc)) return row;
  const { show, plugged, unplugged, soc, label, ...rest } = charge;
  // Without the old key: the form has no field for it (E-1, roundtrip B).
  const { charge: _old, ...base } = row;
  const view: Record<string, unknown> = { ...base };
  // The old charge is a ring with 0-100 % in the value column and the energy
  // mode (REQ L-20); indicators win where both are written - unless they hold
  // no place, only values: then the ring joins them, as the card does (LZ-1).
  const written = isRecord(row.indicators) ? row.indicators : undefined;
  if (!written || INDICATOR_SLOTS.every((slot) => written[slot] === undefined)) {
    view.indicators = {
      ...rest,
      ...(written ?? {}),
      ring: prune({ entity: soc, label: nonEmpty(label) ? label : undefined }),
      idle_value: written?.idle_value === "power" ? "power" : "ring",
      // Written on: back on an older version the ring stays as it was (LZ-10).
      in_energy: written?.in_energy !== false,
    };
  }
  // The new form wins where both are written (REQ L-18).
  if (nonEmpty(row.show)) return view;
  if (show === "always") view.show = "always";
  else if (show === "plugged" && nonEmpty(plugged)) {
    const off = isOnOff(plugged) ? [] : (states(unplugged) ?? []);
    view.show = "condition";
    view.condition =
      off.length > 0
        ? { entity: plugged, operator: "!=", value: off }
        : { entity: plugged, operator: "=", value: ["on"] };
  }
  return view;
}

/**
 * Marks the rest entry the editor shows while the YAML has none (REQ L-21).
 * It never reaches the YAML: only a change to the rest, or a move across it,
 * turns it into a `type: rest` entry.
 */
const VIRTUAL_REST = "__virtual";

const isRestRow = (row: unknown): boolean => isRecord(row) && row.type === "rest";

/** The consumer list as the form holds it: with a rest entry, at the end if the YAML has none. */
function withRest(consumers: unknown): unknown {
  // Something that is no list stays as the YAML has it (issue #19).
  if (consumers !== undefined && consumers !== null && !Array.isArray(consumers)) return consumers;
  const list: unknown[] = Array.isArray(consumers) ? consumers : [];
  return list.some(isRestRow) ? list : [...list, { type: "rest", [VIRTUAL_REST]: true }];
}

/**
 * The rest entry as the YAML should hold it (REQ L-21): what the rest cannot
 * have left out - an entity, a condition, an idle value - and what is empty.
 */
function cleanRest(entry: Record<string, unknown>): Record<string, unknown> {
  const {
    [VIRTUAL_REST]: _virtual,
    entity: _entity,
    condition: _condition,
    charge: _charge,
    ...kept
  } = entry;
  const extras = isRecord(entry.indicators) ? { ...entry.indicators } : undefined;
  if (extras) extras.idle_value = undefined;
  return (
    prune<Record<string, unknown>>({
      ...kept,
      type: "rest",
      show: entry.show === "always" ? "always" : undefined,
      highlight: cleanHighlight(entry.highlight),
      indicators: cleanIndicators(extras),
    }) ?? { type: "rest" }
  );
}

/**
 * What the consumer's form is handed: the consumer in the new form, its
 * highlight as ticks - { bold, band } -> ["bold", "band"] (L-19).
 */
function formView(row: Record<string, unknown>): Record<string, unknown> {
  const view = energyView(consumerView(row));
  // The switch shows on only for `frame: true`, as the card reads it (LZ-16).
  const { frame, ...unframed } = view;
  const shown = frame === true ? view : unframed;
  const ticks = shown.highlight;
  return isRecord(ticks)
    ? { ...shown, highlight: HIGHLIGHTS.filter((k) => ticks[k] === true) }
    : shown;
}

/**
 * The frame switch as written back (LZ-16): operated, on is `frame: true`
 * and off drops the key; not operated, the entry keeps what it had - a
 * written `false` too.
 */
function writtenFrame(
  before: Record<string, unknown>,
  shownBefore: Record<string, unknown>,
  value: Record<string, unknown>,
): { frame?: unknown } {
  const now = value.frame === true;
  if (now !== (shownBefore.frame === true)) return now ? { frame: true } : { frame: undefined };
  return { frame: before.frame };
}

/**
 * Marks the energy switch of a form that the YAML did not hold on (LZ-10):
 * shown on as the default, so an on from that form is the default again and
 * not written. A row that never passed through a form has no mark and keeps
 * what it says. The key never reaches the YAML.
 */
const ENERGY_SHOWN_DEFAULT = "__in_energy_default";

/**
 * The energy switch as the form shows it: on unless the YAML says false
 * (LZ-5). Only an off is written; an on the YAML already held stays.
 */
function energyView(view: Record<string, unknown>): Record<string, unknown> {
  const extras = isRecord(view.indicators) ? view.indicators : {};
  return {
    ...view,
    indicators: {
      ...extras,
      in_energy: extras.in_energy !== false,
      ...(extras.in_energy !== true ? { [ENERGY_SHOWN_DEFAULT]: true } : {}),
    },
  };
}

/**
 * The form of one consumer, built per entry (REQ E-4, L-18): the condition only
 * for "show: condition", its value as state chips for = and != - offered from
 * the entity's own options, on/off for a switch - and as one number for the
 * comparisons.
 */
function consumerSchema(
  hass: HomeAssistant,
  entry: Record<string, unknown>,
  rest = false,
  /** `list.consumer_frame` is on: every row has its frame, the entry's switch rests (LZ-16). */
  allFramed = false,
) {
  const t = (key: string) => localize(`editor.${key}`, hass);
  const condition = isRecord(entry.condition) ? entry.condition : {};
  const conditionEntity = typeof condition.entity === "string" ? condition.entity : "";
  const options = hass.states?.[conditionEntity]?.attributes?.options;
  const known = isOnOff(conditionEntity)
    ? ["on", "off"]
    : (Array.isArray(options) ? options : []).filter(
        (option): option is string => typeof option === "string",
      );
  const valueField = isListOperator(condition.operator)
    ? {
        name: "value",
        labelKey: "condition_values",
        selector: {
          select: {
            multiple: true,
            custom_value: true,
            mode: "list",
            options: known.map((option) => ({ value: option, label: option })),
          },
        },
      }
    : {
        name: "value",
        labelKey: "condition_number",
        selector: { number: { mode: "box", step: "any" } },
      };
  // Everything beyond the basics sits in one group, "Display" (Markus,
  // 29.10.2026). It is flattened: its fields stay keys of the consumer.
  const display: Record<string, unknown>[] = [
    {
      name: "position",
      selector: {
        select: {
          mode: "dropdown",
          options: [
            { value: "", label: t("position_sorted") },
            { value: "top", label: t("position_top") },
            { value: "bottom", label: t("position_bottom") },
          ],
        },
      },
    },
    {
      name: "show",
      selector: {
        select: {
          mode: "dropdown",
          options: [
            { value: "", label: t("show_power") },
            { value: "always", label: t("show_always") },
            // The rest has no entity of its own to hang a condition on (L-21).
            ...(rest ? [] : [{ value: "condition", label: t("show_condition") }]),
          ],
        },
      },
    },
  ];
  if (entry.show === "condition" && !rest) {
    display.push({
      name: "condition",
      type: "grid",
      schema: [
        // No label: HA's entity picker puts one above the field, which would
        // push it below the operator beside it (Markus 29.10.2026); its
        // placeholder already says what goes in.
        { name: "entity", labelKey: "", selector: { entity: {} } },
        {
          name: "operator",
          labelKey: "condition_operator",
          selector: {
            select: {
              mode: "dropdown",
              // The sign alone is small in HA's select; the words make it
              // readable at a glance (Markus 29.10.2026).
              options: OPERATOR_LABELS.map(([value, sign], i) => ({
                value,
                label: `${sign}  ${t(`operator_${i}`)}`,
              })),
            },
          },
        },
        valueField,
      ],
    });
  }
  // Two ticks, each on its own (REQ L-19). Checkboxes with their text right
  // beside them: switches put the text far left and the switch far right, and
  // two of them took a lot of room (Markus 29.10.2026).
  display.push({
    name: "highlight",
    labelKey: "highlight",
    selector: {
      select: {
        multiple: true,
        mode: "list",
        options: [
          { value: "bold", label: t("highlight_bold") },
          { value: "band", label: t("highlight_band") },
        ],
      },
    },
  });
  // The entry's own frame (LZ-16), beside the highlight it goes with. While
  // the card frames every row it rests, greyed out, showing the YAML's value.
  display.push({
    name: "frame",
    labelKey: "entry_frame",
    selector: { boolean: {} },
    ...(allFramed ? { disabled: true, helperKey: "entry_frame_all" } : {}),
  });
  // Ring, bars and fill, each with a value of its own (REQ L-20); the old
  // state of charge is the ring.
  const indicators = isRecord(entry.indicators) ? entry.indicators : {};
  // Offered where an entity is set, as the card counts a slot (L-20) ...
  const configured = INDICATOR_SLOTS.filter((slot) => {
    const one = indicators[slot];
    return isRecord(one) && nonEmpty(one.entity);
  });
  // ... but open where something is set or was: a slot whose entity is
  // cleared to pick another stays open under the cursor (bug hunt 23.11.2026).
  const opened = INDICATOR_SLOTS.filter((slot) => isRecord(indicators[slot]));
  display.push({
    name: "indicators",
    type: "expandable",
    title: t("indicators"),
    expanded: opened.length > 0,
    schema: [
      ...INDICATOR_SLOTS.map((slot) => ({
        name: slot,
        type: "expandable",
        title: t(`indicator_${slot}`),
        // Open where something is set, closed where nothing is (Markus
        // 29.10.2026); a place opened by hand stays open.
        expanded: opened.includes(slot),
        schema: [
          { name: "entity", labelKey: "indicator_entity", selector: { entity: {} } },
          // Its own name, e.g. a printer's progress (issue #31).
          {
            name: "label",
            labelKey: `indicator_label_${slot === "ring" ? "ring" : "other"}`,
            selector: { text: {} },
          },
          {
            name: "",
            type: "grid",
            schema: [
              {
                name: "min",
                labelKey: "indicator_min",
                selector: { number: { mode: "box", step: "any" } },
              },
              {
                name: "max",
                labelKey: "indicator_max",
                selector: { number: { mode: "box", step: "any" } },
              },
            ],
          },
        ],
      })),
      // The rest has no threshold of a device to fall below (L-21).
      ...(rest
        ? []
        : [
            {
              name: "idle_value",
              labelKey: "idle_value",
              selector: {
                select: {
                  mode: "dropdown",
                  // Only what is there to show (L-20).
                  options: [
                    { value: "", label: t("idle_power") },
                    ...configured.map((slot) => ({ value: slot, label: t(`indicator_${slot}`) })),
                  ],
                },
              },
            },
          ]),
    ],
  });
  return {
    basics: [
      ...(rest
        ? []
        : [{ name: "entity", required: true, selector: { entity: { filter: POWER_FILTER } } }]),
      { name: "name", selector: { text: {} } },
      // No colour here: it has a row with a swatch under "Colours", and two
      // places to set one thing is one place too many.
      { name: "icon", selector: { icon: {} } },
      { name: "min_w", selector: { number: { ...limitsOf("consumers.min_w"), mode: "box" } } },
    ],
    // "Display" is drawn by the editor itself, not as a group of ha-form: the
    // extra values sit in it as a group of their own beside the indicators
    // (Markus 09.11.2026), and ha-form takes no list of ours. Its fields stay
    // keys of the consumer.
    display,
    // The energy switch acts on indicators and values alike: below both, its
    // key in the indicators block.
    energy: [
      {
        name: "indicators",
        type: "grid",
        schema: [{ name: "in_energy", labelKey: "in_energy", selector: { boolean: {} } }],
      },
    ],
  };
}

/**
 * The extra values as the YAML should hold them (REQ L-20): a slot only once it
 * has an entity - the form keeps a half-filled one - min and max only as
 * numbers, the colour of ring and bars, idle_value only for a slot that is
 * there, in_energy only when on.
 */
function cleanIndicators(value: unknown): Record<string, unknown> | undefined {
  if (!isRecord(value)) return undefined;
  const out: Record<string, unknown> = {
    ...unknownKeys(value, [
      ...INDICATOR_SLOTS,
      "idle_value",
      "in_energy",
      "values",
      ENERGY_SHOWN_DEFAULT,
    ]),
  };
  for (const slot of INDICATOR_SLOTS) {
    const one = value[slot];
    if (!isRecord(one) || !nonEmpty(one.entity)) continue;
    const number = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
    out[slot] = prune({
      ...unknownKeys(one, ["entity", "label", "min", "max", "color"]),
      entity: one.entity,
      label: nonEmpty(one.label) ? one.label : undefined,
      min: number(one.min),
      max: number(one.max),
      color: slot !== "fill" && nonEmpty(one.color) ? one.color : undefined,
    });
  }
  const idle = value.idle_value;
  if (typeof idle === "string" && idle !== "power" && out[idle] !== undefined)
    out.idle_value = idle;
  // On is the default (LZ-5): only an off is written, and an on the YAML held.
  if (value.in_energy === false) out.in_energy = false;
  else if (value.in_energy === true && value[ENERGY_SHOWN_DEFAULT] !== true) out.in_energy = true;
  // Text values (LZ-1), placeholders without entity kept (LZ-15); something that is no list stays
  // as written, so the card can still warn about it.
  if (Array.isArray(value.values)) {
    const values = value.values.map(cleanValue).filter((v) => v !== undefined);
    if (values.length > 0) out.values = values;
  } else if (value.values !== undefined) out.values = value.values;
  const hasSlot = INDICATOR_SLOTS.some((slot) => out[slot] !== undefined);
  return hasSlot || out.values !== undefined ? prune(out) : undefined;
}

const VALUE_KEYS = ["entity", "prefix", "decimals"];

/** One text value for the YAML (LZ-1): defaults left out; without entity a placeholder (LZ-15); what is no entry goes. */
function cleanValue(value: unknown): Record<string, unknown> | undefined {
  // An empty entry (`- `) is a placeholder, as the card reads it (LZ-15).
  if (value === null || value === undefined) return {};
  if (!isRecord(value)) return undefined;
  const decimals = value.decimals;
  // Without an entity it is a placeholder and keeps its place: `{}` (LZ-15).
  return (prune({
    ...unknownKeys(value, VALUE_KEYS),
    entity: nonEmpty(value.entity) ? value.entity : undefined,
    // As typed - the card trims; correcting here would fight the keystrokes.
    prefix: nonEmpty(value.prefix) ? value.prefix : undefined,
    decimals:
      decimals === undefined || decimals === null || decimals === "" || decimals === "ha"
        ? undefined
        : typeof decimals === "string" && /^\d$/.test(decimals)
          ? Number(decimals)
          : decimals,
  }) ?? {}) as Record<string, unknown>;
}

/** A text value as its small form shows it: decimals as text, "ha" when unset. */
function valueForm(value: unknown): Record<string, unknown> {
  const v = isRecord(value) ? value : {};
  return {
    ...v,
    entity: typeof v.entity === "string" ? v.entity : "",
    prefix: typeof v.prefix === "string" ? v.prefix : "",
    decimals:
      v.decimals === undefined || v.decimals === null || v.decimals === ""
        ? "ha"
        : String(v.decimals),
  };
}

const HIGHLIGHTS = ["bold", "band"] as const;

/** Only the switches that are on; none on, no highlight in the YAML (REQ L-19). */
function cleanHighlight(value: unknown): Record<string, unknown> | undefined {
  if (!isRecord(value)) return undefined;
  return prune({
    ...unknownKeys(value, ["bold", "band"]),
    bold: value.bold === true ? true : undefined,
    band: value.band === true ? true : undefined,
  });
}

/**
 * The values of = and != as chips: one value or a list, YAML true/false as
 * on/off and numbers as text - what the card reads too (REQ L-18). A value
 * written by hand must survive a change to another consumer.
 */
function conditionStates(value: unknown): string[] | undefined {
  const list = (Array.isArray(value) ? value : [value])
    .map((v) => (v === true ? "on" : v === false ? "off" : typeof v === "number" ? String(v) : v))
    .filter((v): v is string => typeof v === "string" && v.trim() !== "");
  return list.length ? list : undefined;
}

/** One number for the comparisons; a number written as text counts too. */
function conditionNumber(value: unknown): number | undefined {
  const n =
    typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return typeof value === "string" && value.trim() === ""
    ? undefined
    : Number.isFinite(n)
      ? n
      : undefined;
}

/**
 * The condition as the YAML should hold it: only for show: condition, and the
 * value only in the kind its operator takes - chips for = and !=, one number
 * for the comparisons. A list left from = when the operator becomes > is
 * dropped instead of leaving one the card would have to warn about
 * (REQ L-18, E-1).
 */
function cleanCondition(show: unknown, value: unknown): Record<string, unknown> | undefined {
  if (show !== "condition" || !isRecord(value)) return undefined;
  const list = isListOperator(value.operator);
  const kept = list ? conditionStates(value.value) : conditionNumber(value.value);
  return prune({
    ...unknownKeys(value, ["entity", "operator", "value"]),
    entity: nonEmpty(value.entity) ? value.entity : undefined,
    operator: nonEmpty(value.operator) ? value.operator : undefined,
    value: kept,
  });
}

type Quantity = (typeof QUANTITIES)[number];
/** The four nodes plus the rest row, which has an icon but no entity. */
const ICON_KEYS = [...QUANTITIES, "rest"] as const;

/** How a quantity gets its value. "none" exists only for the battery (REQ A-5),
 *  "sources" only for the PV (PV-1). */
type Source = "entity" | "split" | "derived" | "none" | "sources";

const SOURCES: Record<Quantity, Source[]> = {
  solar: ["entity", "sources", "derived"],
  grid: ["entity", "split", "derived"],
  house: ["entity", "derived"],
  battery: ["none", "entity", "split", "derived"],
};

/** Field names of the two-entity form, positive direction first (ENT-16). */
const SPLIT_FIELDS: Partial<Record<Quantity, [string, string]>> = {
  grid: ["grid_import", "grid_export"],
  battery: ["battery_discharge", "battery_charge"],
};

/** The YAML keys behind SPLIT_FIELDS, in the same order. */
const SPLIT_KEYS: Partial<Record<Quantity, [string, string]>> = {
  grid: ["import", "export"],
  battery: ["discharge", "charge"],
};

/** ha-form works on a flat object; the card config is nested. */
interface FlatConfig {
  title?: string;
  layout?: string;
  flow_lines?: string;
  flow_radial?: boolean;
  solar_source?: Source;
  solar?: string;
  solar_invert?: boolean;
  /** Several PV sources as the form holds them (PV-9). */
  solar_sources?: SourceFormRow[];
  grid_source?: Source;
  grid?: string;
  grid_invert?: boolean;
  grid_import?: string;
  grid_export?: string;
  house_source?: Source;
  house?: string;
  house_invert?: boolean;
  battery_source?: Source;
  battery?: string;
  battery_invert?: boolean;
  battery_discharge?: string;
  battery_charge?: string;
  battery_soc?: string;
  grid_status?: string;
  grid_status_outage?: string[];
  grid_status_ok?: string[];
  consumers?: unknown[];
  max_consumers?: number;
  min_consumer_w?: number;
  update_interval_s?: number;
  rest_label?: string;
  appearance?: string;
  list_enabled?: boolean;
  list_always_below?: boolean;
  list_consumer_frame?: boolean;
  list_solar_frame?: boolean;
  list_arc?: boolean;
  /** The history line (LZ-18); the hours as the select hands them, text. */
  list_history_consumers?: boolean;
  list_history_solar?: boolean;
  list_history_place?: string;
  list_history_hours?: number | string;
  list_solar?: boolean;
  list_solar_always?: boolean;
  content_max_width?: number;
  content_align?: string;
  ring_enabled?: boolean;
  ring_solar?: boolean;
  ring_animation?: string;
  power_unit?: string;
  power_decimals?: number;
  power_digits?: number;
  modes?: string[];
  default_mode?: string;
  avg_short_minutes?: number;
  avg_long_minutes?: number;
  energy_periods?: string[];
  default_energy?: string;
  scope?: string[];
  default_scope?: string;
  pv_scales?: string[];
  default_pv_scale?: string;
  quick_style?: string;
  energy_highlight?: boolean;
  expanded_modes?: boolean;
  expanded_energy_periods?: boolean;
  expanded_pv_scales?: boolean;
  expanded_scope?: boolean;
  inactive_lines?: string;
  animation?: string;
  design?: string;
  dot_color?: string;
  dot_size?: number;
  line_width?: number;
  min_w?: number;
  peak_w?: number;
  slow_below_w?: number;
  full_speed_w?: number;
  more_dots_above_w?: number;
  max_dots_at_w?: number;
  max_dots?: number;
  slow_s?: number;
  fast_s?: number;
  color_solar?: string;
  color_house?: string;
  color_grid_import?: string;
  color_grid_export?: string;
  color_battery_charge?: string;
  color_battery_discharge?: string;
  /** The arrows red and green, or each in its direction's colour (C-8). */
  color_arrows?: string;
  color_rest?: string;
  icon_solar?: string;
  icon_grid?: string;
  icon_house?: string;
  icon_battery?: string;
  icon_rest?: string;
  /** Label switches and extra fields per node, `node_<node>_<setting>` (REQ Z-10). */
  [key: `node_${string}`]: unknown;
}

const COLOR_KEYS: readonly ColorKey[] = [
  "solar",
  "house",
  "grid_import",
  "grid_export",
  "battery_charge",
  "battery_discharge",
  "rest",
];

type FlatRecord = Record<string, unknown>;

/** Shown when neither the browser nor our parser makes sense of a value - the
 *  text field still holds it, so nothing is lost, the swatch just says nothing. */
const UNREADABLE = "#888888";
/**
 * What the dot colour starts at when it is switched on.
 *
 * The switch has to mean something the moment it is flipped, so it cannot
 * leave the field empty - empty is the other state. The theme's text colour is
 * the one colour that is readable on either ground without knowing which one
 * the card sits on, which makes it a starting point rather than a choice.
 */
const DOT_COLOR_SEED = "var(--primary-text-color)";

// ---------------------------------------------------------------------------
// Config <-> flat form data
// ---------------------------------------------------------------------------

/** Which source a YAML entry represents. Absent means "derived" for the house
 *  (REQ A-1), "none" for the battery (A-5) and an empty entity picker otherwise.
 *  A YAML key left empty (null, "") is absent too, as for the card (issue #15). */
const isAbsent = (ref: EntityRef | null | undefined): ref is undefined =>
  ref === undefined || ref === null || (typeof ref === "string" && ref.trim() === "");

function sourceOf(quantity: Quantity, ref: EntityRef | undefined): Source {
  if (ref === "derived") return "derived";
  if (quantity === "solar" && Array.isArray(ref)) return "sources";
  if (typeof ref === "string" && !isAbsent(ref)) return "entity";
  if (isRecord(ref) && "entity" in ref) return "entity";
  const keys = SPLIT_KEYS[quantity];
  if (isRecord(ref) && keys && (keys[0] in ref || keys[1] in ref)) return "split";
  // Absent - or something hand-typed the form cannot show (false, 5, a
  // misspelt key): the empty choice, and fromFlat keeps the YAML as it is
  // until this quantity is edited (issue #19).
  return quantity === "house" ? "derived" : quantity === "battery" ? "none" : "entity";
}

function flattenQuantity(quantity: Quantity, ref: EntityRef | undefined, out: FlatRecord): void {
  const source = sourceOf(quantity, ref);
  out[`${quantity}_source`] = source;
  if (source === "sources") {
    // The one conversion to the form (PV-9); YAML is untyped, so a row that is
    // neither entity nor object becomes an empty one, which is never written.
    out[`${quantity}_sources`] = (ref as unknown as unknown[]).map((row) =>
      sourceForm(
        typeof row === "string" || isRecord(row) ? (row as unknown as SolarSourceConfig) : "",
      ),
    );
    return;
  }
  if (typeof ref === "string") {
    if (source === "entity") out[quantity] = ref;
    return;
  }
  const record: unknown = ref;
  if (!isRecord(record)) return;
  const text = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
  if (source === "entity") {
    out[quantity] = text(record.entity);
    out[`${quantity}_invert`] = record.invert === true;
    return;
  }
  const fields = SPLIT_FIELDS[quantity];
  const keys = SPLIT_KEYS[quantity];
  if (source !== "split" || !fields || !keys) return;
  out[fields[0]] = text(record[keys[0]]);
  out[fields[1]] = text(record[keys[1]]);
}

/** Where an extra field lives: inside the circle (not the battery), or with the label. */
const PLACES = ["inside", "label"] as const;
type Place = (typeof PLACES)[number];

const hasPlace = (quantity: Quantity, place: Place): boolean =>
  place === "label" || quantity !== "battery";

/** Whether a node has an extra field the energy switch acts on (LZ-11). */
function nodeHasField(flat: FlatRecord, quantity: Quantity): boolean {
  return PLACES.some(
    (place) =>
      hasPlace(quantity, place) &&
      !(quantity === "grid" && place === "inside") &&
      nonEmpty(flat[`node_${quantity}_${place}_entity`]),
  );
}

/** Only grid and battery have a state word to switch off (REQ Z-4). */
const hasStateWord = (quantity: Quantity): boolean => quantity === "grid" || quantity === "battery";

/**
 * Every setting of the nodes block as a flat form field, defaults filled in:
 * a switch has to show "on" and a slider needs a position even when the YAML
 * says nothing - and the defaults go back out of it in fromFlat (REQ Z-10).
 */
function flattenNodes(config: RawConfig, out: FlatRecord): void {
  const colors = (config.colors ?? {}) as Record<string, unknown>;
  for (const quantity of QUANTITIES) {
    const node = (config.nodes?.[quantity] ?? {}) as Record<string, unknown>;
    const p = `node_${quantity}_`;
    out[`${p}show_name`] = node.show_name !== false;
    if (hasStateWord(quantity)) out[`${p}show_state`] = node.show_state !== false;
    out[`${p}in_energy`] = node.in_energy !== false;
    for (const place of PLACES) {
      if (!hasPlace(quantity, place)) continue;
      const field = (isRecord(node[place]) ? node[place] : {}) as Record<string, unknown>;
      const f = `${p}${place}_`;
      out[`${f}entity`] = field.entity;
      if (place === "inside") out[`${f}position`] = field.position ?? "above";
      else out[`${f}prefix`] = field.prefix;
      // Select fields speak text: 2 from the YAML is "2" in the form.
      // A bare `decimals:` is null in YAML - unset, like an absent one.
      out[`${f}decimals`] =
        field.decimals === undefined || field.decimals === null || field.decimals === ""
          ? "ha"
          : String(field.decimals);
      out[`${f}size`] = field.size ?? 100;
      out[`${f}weight`] = field.weight ?? "normal";
      out[`color_${quantity}_${place}`] = colors[`${quantity}_${place}`];
    }
  }
}

/**
 * What a record holds beyond the keys the form knows. Kept, so a misspelt key
 * survives the first edit and the card can still warn about it.
 */
function unknownKeys(value: unknown, known: readonly string[]): Record<string, unknown> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([key]) => !known.includes(key)));
}

/** What each field knows, as the card reads it: no prefix inside, no position with the label. */
const FIELD_KEYS: Record<Place, readonly string[]> = {
  inside: ["entity", "position", "decimals", "size", "weight"],
  label: ["entity", "prefix", "decimals", "size", "weight"],
};
const NODE_KEYS = ["show_name", "show_state", "inside", "label", "in_energy"];

/** One extra field for the YAML; nothing at all without its entity (REQ E-1, Z-10). */
function buildField(
  f: FlatRecord,
  quantity: Quantity,
  place: Place,
  previous: unknown,
): Record<string, unknown> | undefined {
  const p = `node_${quantity}_${place}_`;
  const entity = f[`${p}entity`];
  if (!nonEmpty(entity)) return undefined;
  const decimals = f[`${p}decimals`];
  const prefix = f[`${p}prefix`];
  const weight = f[`${p}weight`];
  return prune({
    ...unknownKeys(previous, FIELD_KEYS[place]),
    entity,
    // Each field writes only its own keys - the other one's stay as found.
    ...(place === "inside"
      ? { position: f[`${p}position`] === "below" ? "below" : undefined }
      : // As typed - the card trims; correcting here would fight the keystrokes.
        { prefix: nonEmpty(prefix) ? prefix : undefined }),
    decimals:
      !nonEmpty(decimals) || decimals === "ha"
        ? undefined
        : /^\d$/.test(decimals)
          ? Number(decimals)
          : decimals,
    size: percent(f[`${p}size`]),
    weight: nonEmpty(weight) && weight !== "normal" ? weight : undefined,
  });
}

/** The nodes block: only what differs from the defaults, nothing for a missing battery. */
function buildNodes(f: FlatRecord, withBattery: boolean, previous: unknown): RawConfig["nodes"] {
  const out: Record<string, unknown> = unknownKeys(previous, QUANTITIES);
  for (const quantity of QUANTITIES) {
    if (quantity === "battery" && !withBattery) continue;
    const p = `node_${quantity}_`;
    const before = isRecord(previous) ? previous[quantity] : undefined;
    const old = isRecord(before) ? before : {};
    const node = prune({
      ...unknownKeys(old, NODE_KEYS),
      show_name: f[`${p}show_name`] === false ? false : undefined,
      show_state: hasStateWord(quantity) && f[`${p}show_state`] === false ? false : undefined,
      // On is the default (LZ-11): only an off is written, and an on the YAML
      // held - and only with a field it acts on, else nothing is left over.
      in_energy: !nodeHasField(f, quantity)
        ? undefined
        : f[`${p}in_energy`] === false
          ? false
          : old.in_energy === true
            ? true
            : undefined,
      inside: hasPlace(quantity, "inside")
        ? buildField(f, quantity, "inside", old.inside)
        : undefined,
      label: buildField(f, quantity, "label", old.label),
    });
    if (node) out[quantity] = node;
  }
  return prune(out) as RawConfig["nodes"];
}

/** A field's colour goes with its entity: no colour left behind that no row shows. */
function extraColors(f: FlatRecord, withBattery: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const quantity of QUANTITIES) {
    for (const place of PLACES) {
      if (!hasPlace(quantity, place)) continue;
      const keep =
        (quantity !== "battery" || withBattery) && nonEmpty(f[`node_${quantity}_${place}_entity`]);
      out[`${quantity}_${place}`] = keep ? f[`color_${quantity}_${place}`] : undefined;
    }
  }
  // The battery has no inside field, so no row could ever show this colour.
  out.battery_inside = undefined;
  return out;
}

function toFlat(config: RawConfig): FlatConfig {
  const e = config.entities ?? {};
  // The status entity comes as a bare id or as a block with its state names.
  const status = e.grid_status;
  const statusRecord = typeof status === "object" && status !== null ? status : undefined;
  const out: FlatRecord = {
    title: config.title,
    layout: config.layout,
    flow_lines: config.flow?.lines,
    flow_radial: config.flow?.radial !== false,
    battery_soc: e.battery_soc,
    grid_status: typeof status === "string" ? status : statusRecord?.entity,
    grid_status_outage: statusRecord?.outage,
    grid_status_ok: statusRecord?.ok,
    consumers: withRest(config.consumers),
    max_consumers: config.max_consumers,
    min_consumer_w: config.min_consumer_w,
    update_interval_s: config.update_interval_s,
    rest_label: config.list?.rest_label,
    appearance: config.appearance,
    list_enabled: config.list?.enabled,
    list_always_below: config.list?.always_below,
    list_consumer_frame: config.list?.consumer_frame === true,
    list_solar_frame: config.list?.solar_frame === true,
    list_arc: config.list?.arc === true,
    list_history_consumers: config.list?.history?.consumers === true,
    list_history_solar: config.list?.history?.solar === true,
    list_history_place: config.list?.history?.place ?? "auto",
    list_history_hours: config.list?.history?.hours ?? 12,
    content_max_width: config.content?.max_width,
    content_align: config.content?.align,
    ring_enabled: config.ring?.enabled,
    ring_animation: config.ring?.animation,
    power_unit: config.power?.unit,
    power_decimals: config.power?.decimals,
    power_digits: config.power?.digits,
    // Only a list of names can be shown; anything else stays as written (#19).
    modes: names(config.view?.modes),
    default_mode: config.view?.default_mode,
    avg_short_minutes: config.view?.avg_short_minutes,
    avg_long_minutes: config.view?.avg_long_minutes,
    energy_periods: names(config.view?.energy_periods),
    default_energy: config.view?.default_energy,
    scope: names(config.list?.scope),
    default_scope: config.list?.default_scope,
    inactive_lines: config.flow?.inactive_lines,
    animation: config.flow?.animation,
    design: config.flow?.design,
    dot_color: config.flow?.dot_color,
    // A slider needs a position; 100 % is what an absent value means (K-12).
    dot_size: config.flow?.dot_size ?? 100,
    line_width: config.flow?.line_width ?? 100,
    min_w: config.flow?.min_w,
    peak_w: config.flow?.peak_w,
    slow_below_w: config.flow?.slow_below_w,
    full_speed_w: config.flow?.full_speed_w,
    more_dots_above_w: config.flow?.more_dots_above_w,
    max_dots_at_w: config.flow?.max_dots_at_w,
    max_dots: config.flow?.max_dots,
    slow_s: config.flow?.slow_s,
    fast_s: config.flow?.fast_s,
  };
  for (const quantity of QUANTITIES)
    flattenQuantity(quantity, e[quantity] as EntityRef | undefined, out);
  out.pv_scales = names(config.view?.pv_scales);
  out.quick_style = config.view?.quick_style;
  out.energy_highlight = config.view?.energy_highlight;
  // One switch per quick button; a single name counts as a list (QB-14).
  const expanded = expandedList(config.view?.expanded);
  for (const q of QUICK_NAMES) out[`expanded_${q}`] = expanded.includes(q) ? true : undefined;
  out.default_pv_scale = config.view?.default_pv_scale;
  out.list_solar = config.list?.solar;
  out.list_solar_always = config.list?.solar_always === true;
  out.ring_solar = config.ring?.solar;
  const colors = (config.colors ?? {}) as Record<string, unknown>;
  for (const key of COLOR_KEYS) out[`color_${key}`] = colors[key];
  out.color_arrows = colors.arrows;
  out.soc_stops = colors.soc_stops;
  flattenNodes(config, out);
  const icons = (config.icons ?? {}) as Record<string, unknown>;
  for (const key of ICON_KEYS) out[`icon_${key}`] = icons[key];
  return out as FlatConfig;
}

const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

/** The card's refusal of a configuration, or undefined when it takes it. */
function refuses(config: RawConfig, hass?: HomeAssistant): unknown {
  try {
    normalizeConfig(config, hass, []);
    return undefined;
  } catch (error) {
    return error;
  }
}

/**
 * The first quantity whose chosen source is not filled in yet - said in the
 * user's words ("PV: not complete yet") rather than the card's rule about
 * three of four, which names the wrong cause (E-1, 29.10.2026).
 */
function incompleteOf(flat: FlatRecord, hass?: HomeAssistant): string | undefined {
  for (const quantity of QUANTITIES) {
    const source =
      (flat[`${quantity}_source`] as Source | undefined) ?? sourceOf(quantity, undefined);
    if (source !== "entity" && source !== "split" && source !== "sources") continue;
    if (buildRef(quantity, flat) !== undefined) continue;
    return localize("editor.incomplete", hass, { name: localize(`node.${quantity}`, hass) });
  }
  return undefined;
}

/**
 * The YAML entry for one quantity. Returns undefined while the chosen source
 * is not filled in yet - a half-configured split stays in the form state, not
 * in the config. Where that leaves the card short of a quantity, _emit does
 * not write at all and the editor names what is missing (E-1, 29.10.2026).
 */
function buildRef(quantity: Quantity, flat: FlatRecord): EntityRef | undefined {
  const source =
    (flat[`${quantity}_source`] as Source | undefined) ?? sourceOf(quantity, undefined);
  switch (source) {
    case "none":
      return undefined;
    case "derived":
      // The house is derived by leaving it out (REQ A-1); the others say so.
      return quantity === "house" ? undefined : "derived";
    case "entity": {
      const entity = flat[quantity];
      if (!nonEmpty(entity)) return undefined;
      return flat[`${quantity}_invert`] === true ? { entity, invert: true } : entity;
    }
    case "sources":
      return cleanSources(flat[`${quantity}_sources`]) as EntityRef | undefined;
    case "split": {
      const fields = SPLIT_FIELDS[quantity];
      const keys = SPLIT_KEYS[quantity];
      if (!fields || !keys) return undefined;
      const positive = flat[fields[0]];
      const negative = flat[fields[1]];
      if (!nonEmpty(positive) || !nonEmpty(negative)) return undefined;
      return { [keys[0]]: positive, [keys[1]]: negative } as EntityRef;
    }
  }
}

/** "" and null from a cleared field read as unset. */
const opt = <T>(v: T | null | ""): T | undefined => (v === null || v === "" ? undefined : v);

/** A number box hands back undefined, null or "" when cleared - never NaN, but
 *  be safe about that too. */
function num(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

/** A size in percent: 100 is the default and stays out of the YAML (K-12). */
function percent(v: unknown): number | undefined {
  const n = num(v);
  return n === 100 ? undefined : n;
}

/** Chips from a multi-select: cleared entries dropped, an empty list omitted. */
function states(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const list = v.filter(
    (entry): entry is string => typeof entry === "string" && entry.trim() !== "",
  );
  return list.length ? list : undefined;
}

/**
 * The object selector leaves "" or null when a field is cleared, keeps a row
 * whose entity picker was emptied, and lets the same sensor be picked twice.
 * None of that belongs in the YAML (REQ E-4): empty fields go, a row without an
 * entity goes, a duplicate keeps its first appearance.
 */
function cleanConsumers(value: unknown): RawConfig["consumers"] {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const list: Record<string, unknown>[] = [];
  let rest = false;
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    // The rest entry at its place; the one the editor only shows is not
    // written (REQ L-21), a second one never.
    if (entry.type === "rest" && !rest) {
      if (entry[VIRTUAL_REST] === true) continue;
      rest = true;
      list.push(cleanRest(entry));
      continue;
    }
    // A further rest entry, or a kind of entry this version does not know:
    // the card skips it with a warning, the editor leaves it as written.
    if (entry.type !== undefined) {
      const as = kept(entry);
      if (isRecord(as)) list.push(as);
      continue;
    }
    const cleaned = prune<Record<string, unknown>>({
      ...entry,
      charge: cleanCharge(entry.charge),
      condition: cleanCondition(entry.show, entry.condition),
      highlight: cleanHighlight(entry.highlight),
      indicators: cleanIndicators(entry.indicators),
    });
    const entity = cleaned?.entity;
    if (!cleaned || typeof entity !== "string" || seen.has(entity)) continue;
    seen.add(entity);
    list.push(cleaned);
  }
  return list.length ? (list as unknown as RawConfig["consumers"]) : undefined;
}

/**
 * A consumer's state of charge as the YAML should hold it (REQ L-15, E-4):
 * empty fields gone, the unplugged list only with entries, and nothing at all
 * until a state-of-charge entity is chosen - the form keeps the half-filled
 * section, the configuration does not need it.
 */
function cleanCharge(value: unknown): Record<string, unknown> | undefined {
  if (!isRecord(value)) return undefined;
  // What the form hides is not written either: the plug only matters for
  // show: plugged, and an on/off plug has no "unplugged" states - a list left
  // over from a status sensor would otherwise read every "off" as plugged in.
  const waits = value.show === "plugged";
  const text = (v: unknown): string | undefined => (nonEmpty(v) ? v : undefined);
  const plugged = waits ? text(value.plugged) : undefined;
  const charge = prune({
    // Keys the form has no field for stay as they are (issue #19).
    ...unknownKeys(value, ["soc", "show", "plugged", "unplugged", "label"]),
    soc: text(value.soc),
    label: text(value.label),
    show: text(value.show),
    plugged,
    unplugged: plugged && !isOnOff(plugged) ? states(value.unplugged) : undefined,
  });
  return charge && nonEmpty(charge.soc) ? charge : undefined;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Undefined values are dropped so removing an option clears it from the YAML
 *  instead of leaving a null behind. */
function prune<T extends Record<string, unknown>>(obj: T): T | undefined {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null && value !== "") out[key] = value;
  }
  return Object.keys(out).length ? (out as T) : undefined;
}

/**
 * The history line's block (LZ-18): only what differs from the defaults, the
 * hours as a number, keys the form has no field for kept; no empty block.
 */
function historyBlock(flat: FlatConfig, rawList: unknown): Record<string, unknown> | undefined {
  const raw =
    rawList && typeof rawList === "object"
      ? (rawList as Record<string, unknown>).history
      : undefined;
  // A number as typed - the card sets it to its limits; a cleared field or
  // what is no number is the default (E-1), never corrected while typing.
  const typed = String(flat.list_history_hours ?? "").trim();
  const n = typed === "" ? Number.NaN : Number(typed);
  const hours = Number.isFinite(n) && n !== 12 ? n : undefined;
  return prune({
    ...unknownKeys(raw, ["consumers", "solar", "place", "hours"]),
    consumers: flat.list_history_consumers === true ? true : undefined,
    solar: flat.list_history_solar === true ? true : undefined,
    place:
      flat.list_history_place === "inline" || flat.list_history_place === "below"
        ? flat.list_history_place
        : undefined,
    hours,
  });
}

/** The names in a YAML list; anything else is no list the form can show. */
function names(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.filter((p): p is string => typeof p === "string") : undefined;
}

/** A quick button's ticked values in their fixed order; none = not set (QB-6). */
function choices(value: unknown, allowed: readonly string[]): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const picked = allowed.filter((p) => value.includes(p));
  return picked.length > 0 ? picked : undefined;
}

/**
 * A start value only while it is ticked: unticking it takes it out - a click,
 * not a keystroke (QB-6). With nothing ticked in the YAML it stays as written.
 */
function offered(value: unknown, ticked: unknown, allowed: readonly string[]): string | undefined {
  if (typeof value !== "string") return undefined;
  const list = choices(ticked, allowed);
  return list === undefined || list.includes(value) ? value : undefined;
}

/** Any grid and battery but a derived one: what the energy mode needs (EM-3). */
function energyReady(flat: FlatConfig): boolean {
  return flat.grid_source !== "derived" && flat.battery_source !== "derived";
}

// ---------------------------------------------------------------------------
// What an edit touched (issue #19)
// ---------------------------------------------------------------------------

const FLOW_FIELDS = [
  "flow_lines",
  "flow_radial",
  "inactive_lines",
  "animation",
  "design",
  "dot_color",
  "dot_size",
  "line_width",
  "min_w",
  "peak_w",
  "slow_below_w",
  "full_speed_w",
  "more_dots_above_w",
  "max_dots_at_w",
  "max_dots",
  "slow_s",
  "fast_s",
];
const VIEW_FIELDS = [
  "quick_style",
  "energy_highlight",
  "expanded_modes",
  "expanded_energy_periods",
  "expanded_pv_scales",
  "expanded_scope",
  "modes",
  "default_mode",
  "avg_short_minutes",
  "avg_long_minutes",
  "energy_periods",
  "default_energy",
  "pv_scales",
  "default_pv_scale",
];
/** The quick buttons by the key of their values, in their fixed order (QB-10). */
const QUICK_NAMES = ["modes", "energy_periods", "pv_scales", "scope"] as const;
const QUICK_STYLES = ["segment", "segment_compact", "single"];

/** `view.expanded` as a list - a single name counts as one (QB-14). */
function expandedList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  return value === undefined || value === null || value === "" ? [] : [value];
}

/**
 * The expanded quick buttons for the YAML, in their fixed order; names the
 * form does not know stay as written (#19). Nothing when none is left.
 */
function expandedOut(flat: FlatRecord, raw: unknown): unknown[] | undefined {
  const known = new Set<unknown>(QUICK_NAMES);
  const list = [
    ...QUICK_NAMES.filter((q) => flat[`expanded_${q}`] === true),
    ...expandedList(raw).filter((entry) => !known.has(entry)),
  ];
  return list.length > 0 ? list : undefined;
}

/** What each quick button offers, in its fixed order (REQ QB-2, EM-2). */
const VIEW_MODES = ["current", "avg_short", "avg_long"];

const LIST_SCOPES = ["filtered", "full"];
const PV_SCALES = ["share", "peak"];
const ALLOWED = { modes: VIEW_MODES, energy_periods: ENERGY_CHOICES, scope: LIST_SCOPES };
/** Shown ticked while nothing is set, and then never written (QB-2, QB-6, QB-8). */
const ENERGY_DEFAULT = ["power", "today", "24h", "week"];
const OWN_GROUP = [
  "title",
  "layout",
  "max_consumers",
  "min_consumer_w",
  "update_interval_s",
  "appearance",
];

/**
 * The part of the YAML a form field writes: a top-level key, a block, or one
 * entry of `entities`. Undefined for a name that is no field of the form -
 * test/editor-malformed.test.ts holds every field to having an owner.
 */
export function fieldOwner(name: string): string | undefined {
  if (OWN_GROUP.includes(name) || name === "consumers") return name;
  if (name === "battery_soc") return "entities.battery_soc";
  if (name.startsWith("grid_status")) return "entities.grid_status";
  for (const quantity of QUANTITIES) {
    const split: readonly string[] = SPLIT_FIELDS[quantity] ?? [];
    if (
      name === quantity ||
      name === `${quantity}_source` ||
      name === `${quantity}_sources` ||
      name === `${quantity}_invert` ||
      split.includes(name)
    )
      return `entities.${quantity}`;
  }
  if (
    name === "rest_label" ||
    name.startsWith("list_") ||
    name === "scope" ||
    name === "default_scope"
  )
    return "list";
  if (name.startsWith("ring_")) return "ring";
  if (name.startsWith("content_")) return "content";
  if (name.startsWith("power_")) return "power";
  if (VIEW_FIELDS.includes(name)) return "view";
  if (FLOW_FIELDS.includes(name)) return "flow";
  if (name.startsWith("color_") || name === "soc_stops") return "colors";
  if (name.startsWith("node_")) return "nodes";
  if (name.startsWith("icon_")) return "icons";
  return undefined;
}

/** Parts the editor writes from another part as well: the state of charge and
 *  the extra fields go with the battery, the extra colours with their fields. */
const DEPENDS: Record<string, readonly string[]> = {
  "entities.battery_soc": ["entities.battery"],
  nodes: ["entities.battery"],
  colors: ["entities.battery", "nodes"],
};

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, i) => same(value, b[i]));
  }
  if (isRecord(a) && isRecord(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every((key) => same(a[key], b[key]));
  }
  return false;
}

/** The parts of the YAML whose fields differ from what the YAML itself gives. */
function touchedParts(flat: FlatRecord, before: FlatRecord): Set<string> {
  const touched = new Set<string>();
  for (const name of new Set([...Object.keys(flat), ...Object.keys(before)])) {
    const owner = fieldOwner(name);
    if (owner && !same(flat[name], before[name])) touched.add(owner);
  }
  for (const [part, on] of Object.entries(DEPENDS)) {
    if (on.some((other) => touched.has(other))) touched.add(part);
  }
  return touched;
}

/**
 * A part nobody edited, as the YAML has it - whatever its shape. Only empty
 * values go, as everywhere the editor writes (REQ E-1, issue #15).
 */
function kept(value: unknown): unknown {
  if (value === null || (typeof value === "string" && value.trim() === "")) return undefined;
  if (Array.isArray(value)) {
    const list = value.map(kept).filter((entry) => entry !== undefined);
    return list.length ? list : undefined;
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const k = key === "values" && Array.isArray(entry) ? keptValues(entry) : kept(entry);
      if (k !== undefined) out[key] = k;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return value;
}

/**
 * A list of text values as kept: an entry without entity - `{}`, `- ` - is a
 * placeholder that holds its place (LZ-15), not an empty one to drop.
 */
function keptValues(list: unknown[]): unknown[] {
  return list.map((entry) =>
    entry === null || (isRecord(entry) && Object.keys(entry).length === 0)
      ? entry
      : (kept(entry) ?? {}),
  );
}

/** A block that is not a block - text, a list - contributes nothing to spread. */
const rec = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

function fromFlat(flat: FlatConfig, previous: RawConfig): RawConfig {
  const f = flat as FlatRecord;
  // Only what an edit touched is rebuilt from the form. The rest goes back as
  // the YAML has it, so a shape the form cannot show - a hand-typed `false`, a
  // misspelt key, text where a block belongs - survives an edit elsewhere
  // (REQ E-1, issue #19).
  const touched = touchedParts(f, toFlat(previous) as FlatRecord);
  const raw = previous as Record<string, unknown>;
  const rawEntities = rec(previous.entities);
  const part = (name: string, build: () => unknown, before: unknown): unknown =>
    touched.has(name) ? build() : kept(before);

  const entities: Record<string, unknown> = { ...rawEntities };
  for (const quantity of QUANTITIES) {
    entities[quantity] = part(
      `entities.${quantity}`,
      () => buildRef(quantity, f),
      rawEntities[quantity],
    );
  }
  const withBattery = entities.battery !== undefined;
  // No battery (none, or not picked yet), no state of charge in the YAML - the
  // form keeps the choice and writes it once the battery is there (REQ A-5).
  entities.battery_soc = part(
    "entities.battery_soc",
    () => (withBattery ? opt(flat.battery_soc) : undefined),
    rawEntities.battery_soc,
  );
  // Always the long form, so the YAML never depends on guessed state names
  // (REQ NS-1). Without an entity the whole block goes.
  entities.grid_status = part(
    "entities.grid_status",
    () => {
      const statusEntity = opt(flat.grid_status);
      return statusEntity
        ? prune({
            // Keys the form has no field for stay as they are (issue #19).
            ...unknownKeys(rawEntities.grid_status, ["entity", "outage", "ok"]),
            entity: statusEntity,
            outage: states(flat.grid_status_outage),
            ok: states(flat.grid_status_ok),
          })
        : undefined;
    },
    rawEntities.grid_status,
  );
  const entityParts = [...(QUANTITIES as readonly string[]), "battery_soc", "grid_status"].map(
    (q) => `entities.${q}`,
  );
  // Entities that are no block at all stay as typed until one of them is set.
  const entitiesOut =
    isRecord(previous.entities) || entityParts.some((name) => touched.has(name))
      ? prune(entities)
      : kept(previous.entities);

  // Numbers are written as typed. Relations between fields (short < long
  // window, the threshold chain) are NOT enforced here: ha-form reports every
  // keystroke, and a correction fired on "1" on the way to "1000" locks the
  // field. The card repairs a wrong order at runtime with a warning (E-1).

  return {
    ...previous,
    type: previous.type,
    title: part("title", () => opt(flat.title), raw.title),
    entities: entitiesOut,
    consumers: part("consumers", () => cleanConsumers(flat.consumers), raw.consumers),
    max_consumers: part("max_consumers", () => num(flat.max_consumers), raw.max_consumers),
    min_consumer_w: part("min_consumer_w", () => num(flat.min_consumer_w), raw.min_consumer_w),
    update_interval_s: part(
      "update_interval_s",
      () => num(flat.update_interval_s),
      raw.update_interval_s,
    ),
    appearance: part("appearance", () => opt(flat.appearance), raw.appearance),
    layout: part("layout", () => opt(flat.layout), raw.layout),
    // A rebuilt block keeps the keys the form has no field for - list.title,
    // view.remember and whatever comes next (issue #19).
    list: part(
      "list",
      () =>
        prune({
          ...unknownKeys(raw.list, [
            "enabled",
            "rest_label",
            "always_below",
            "consumer_frame",
            "solar_frame",
            "arc",
            "history",
            "scope",
            "default_scope",
            "solar",
            "solar_always",
          ]),
          enabled: flat.list_enabled,
          solar: flat.list_solar,
          // Only an on is written (PV-11).
          solar_always: flat.list_solar_always === true ? true : undefined,
          rest_label: flat.rest_label,
          always_below: flat.list_always_below,
          // Only an on is written (LZ-8).
          consumer_frame: flat.list_consumer_frame === true ? true : undefined,
          solar_frame: flat.list_solar_frame === true ? true : undefined,
          // Only an on is written (LZ-17).
          arc: flat.list_arc === true ? true : undefined,
          history: historyBlock(flat, raw.list),
          scope: choices(flat.scope, LIST_SCOPES),
          default_scope: offered(flat.default_scope, flat.scope, LIST_SCOPES),
        }),
      raw.list,
    ),
    ring: part(
      "ring",
      () =>
        prune({
          ...unknownKeys(raw.ring, ["enabled", "animation", "solar"]),
          enabled: flat.ring_enabled,
          solar: flat.ring_solar,
          animation: opt(flat.ring_animation) as RingAnimation | undefined,
        }),
      raw.ring,
    ),
    // The alignment goes with the width: without one it has nothing to place
    // (AN-7). Keys the form has no field for stay.
    content: part(
      "content",
      () => {
        const width = num(f.content_max_width);
        return prune({
          ...unknownKeys(raw.content, ["max_width", "align"]),
          max_width: width,
          align: width === undefined ? undefined : opt(f.content_align),
        });
      },
      raw.content,
    ),
    power: part(
      "power",
      () =>
        prune({
          ...unknownKeys(raw.power, ["unit", "decimals", "digits"]),
          unit: opt(flat.power_unit),
          decimals: num(flat.power_decimals),
          digits: num(flat.power_digits),
        }),
      raw.power,
    ),
    view: part(
      "view",
      () =>
        prune({
          // show_selector is known and not written: it lives on in the lists (QB-7).
          ...unknownKeys(raw.view, [
            "modes",
            "default_mode",
            "avg_short_minutes",
            "avg_long_minutes",
            "show_selector",
            "energy_periods",
            "default_energy",
            "pv_scales",
            "default_pv_scale",
            "quick_style",
            "expanded",
            "energy_highlight",
          ]),
          quick_style: opt(flat.quick_style),
          // On by default: only switching it off is written (QB-15).
          energy_highlight: flat.energy_highlight === false ? false : undefined,
          expanded: expandedOut(
            flat as unknown as FlatRecord,
            isRecord(raw.view) ? raw.view.expanded : undefined,
          ),
          modes: choices(flat.modes, VIEW_MODES),
          default_mode: offered(flat.default_mode, flat.modes, VIEW_MODES),
          avg_short_minutes: num(flat.avg_short_minutes),
          avg_long_minutes: num(flat.avg_long_minutes),
          energy_periods: choices(flat.energy_periods, ENERGY_CHOICES),
          default_energy: offered(flat.default_energy, flat.energy_periods, ENERGY_CHOICES),
          pv_scales: choices(flat.pv_scales, PV_SCALES),
          default_pv_scale: offered(flat.default_pv_scale, flat.pv_scales, PV_SCALES),
        }),
      raw.view,
    ),
    flow: part(
      "flow",
      () =>
        prune({
          ...rec(previous.flow),
          lines: flat.flow_lines,
          // On by default: only an off is written (L-16).
          radial: flat.flow_radial === false ? false : undefined,
          inactive_lines: flat.inactive_lines,
          animation: flat.animation,
          design: flat.design,
          dot_color: opt(flat.dot_color),
          dot_size: percent(flat.dot_size),
          line_width: percent(flat.line_width),
          min_w: num(flat.min_w),
          peak_w: num(flat.peak_w),
          slow_below_w: num(flat.slow_below_w),
          full_speed_w: num(flat.full_speed_w),
          more_dots_above_w: num(flat.more_dots_above_w),
          max_dots_at_w: num(flat.max_dots_at_w),
          max_dots: num(flat.max_dots),
          slow_s: num(flat.slow_s),
          fast_s: num(flat.fast_s),
        }),
      raw.flow,
    ),
    // consumer_palette has no fields of its own; it rides along untouched.
    colors: part(
      "colors",
      () =>
        prune({
          ...rec(previous.colors),
          ...Object.fromEntries(COLOR_KEYS.map((key) => [key, f[`color_${key}`]])),
          // Only once they have been touched - an absent key must not overwrite
          // what the YAML already says.
          ...(f.soc_stops !== undefined ? { soc_stops: f.soc_stops } : {}),
          arrows: f.color_arrows,
          ...extraColors(f, withBattery),
        }),
      raw.colors,
    ),
    nodes: part("nodes", () => buildNodes(f, withBattery, previous.nodes), raw.nodes),
    icons: part(
      "icons",
      () =>
        prune({
          ...unknownKeys(raw.icons, ICON_KEYS),
          ...Object.fromEntries(ICON_KEYS.map((key) => [key, f[`icon_${key}`]])),
        }),
      raw.icons,
    ),
  } as RawConfig;
}

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

/** The fields for one balance quantity: its source selector plus whatever the
 *  chosen source needs. `derivedElsewhere` hides the derived option once another
 *  quantity has taken it - exactly one may be derived (REQ A-1). */
function quantitySchema(
  quantity: Quantity,
  flat: FlatRecord,
  derivedElsewhere: boolean,
  t: (key: string) => string,
) {
  const source =
    (flat[`${quantity}_source`] as Source | undefined) ?? sourceOf(quantity, undefined);
  const options = SOURCES[quantity]
    .filter((s) => s !== "derived" || !derivedElsewhere || source === "derived")
    .map((s) => ({
      value: s,
      label: t(s === "split" ? `source_split_${quantity}` : `source_${s}`),
    }));

  const fields: unknown[] = [
    { name: `${quantity}_source`, selector: { select: { mode: "dropdown", options } } },
  ];
  if (source === "entity") {
    fields.push({
      type: "grid",
      name: "",
      schema: [
        { name: quantity, selector: { entity: { filter: POWER_FILTER } } },
        { name: `${quantity}_invert`, selector: { boolean: {} } },
      ],
    });
  } else if (source === "split") {
    for (const name of SPLIT_FIELDS[quantity] ?? []) {
      fields.push({ name, selector: { entity: { filter: POWER_FILTER } } });
    }
  }
  return fields;
}

/** Choices for how an extra value is written (REQ Z-5); select values are text. */
function decimalsSelector(t: (key: string) => string) {
  return {
    select: {
      mode: "dropdown",
      options: ["ha", "0", "1", "2", "3", "sig2", "sig3", "sig4"].map((value) => ({
        value,
        label: t(`decimals_${value}`),
      })),
    },
  };
}

function weightSelector(t: (key: string) => string) {
  return {
    select: {
      mode: "dropdown",
      options: ["normal", "medium", "bold"].map((value) => ({
        value,
        label: t(`weight_${value}`),
      })),
    },
  };
}

/**
 * One node's section in the labels' group (REQ Z-10): its name, its icon and the
 * state word, then each extra field with its entity first - its other settings appear once the entity is there,
 * because a field without one is dropped and would take them along (E-1).
 */
function nodeSchema(
  quantity: Quantity,
  flat: FlatRecord,
  hass: HomeAssistant,
  t: (key: string) => string,
) {
  const p = `node_${quantity}_`;
  const fields: Record<string, unknown>[] = [
    { name: `${p}show_name`, selector: { boolean: {} } },
    { name: `icon_${quantity}`, selector: { icon: {} } },
  ];
  if (hasStateWord(quantity)) fields.push({ name: `${p}show_state`, selector: { boolean: {} } });
  for (const place of PLACES) {
    if (!hasPlace(quantity, place)) continue;
    const f = `${p}${place}_`;
    fields.push({ name: `${f}entity`, selector: { entity: {} } });
    if (!nonEmpty(flat[`${f}entity`])) continue;
    if (place === "inside") {
      fields.push({
        name: `${f}position`,
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "above", label: t("position_above") },
              { value: "below", label: t("position_below") },
            ],
          },
        },
      });
    } else {
      fields.push({ name: `${f}prefix`, selector: { text: {} } });
    }
    fields.push(
      { name: `${f}decimals`, selector: decimalsSelector(t) },
      {
        name: `${f}size`,
        selector: {
          number: { min: 60, max: 150, step: 5, mode: "slider", unit_of_measurement: "%" },
        },
      },
      { name: `${f}weight`, selector: weightSelector(t) },
    );
  }
  // Only with a field it acts on (LZ-11); inside the grid circle the period's
  // figures take the place, so there only the label field counts.
  if (nodeHasField(flat, quantity))
    fields.push({ name: `${p}in_energy`, selector: { boolean: {} } });
  return {
    name: `node_${quantity}`,
    type: "expandable",
    flatten: true,
    title: localize(`node.${quantity}`, hass),
    schema: fields,
  };
}

/**
 * A line of text at the end of a group: the colours of what it sets up are
 * further down, under "Farben" - on a phone that was not to be found (Z-10).
 */
const COLORS_HINT = { name: "colors_hint", type: "constant" };

/** A group, or a group inside one: the editor draws both itself (_renderGroup). */
function group(name: string, title: string, fields: unknown[]): Record<string, unknown> {
  return { name, type: "expandable", flatten: true, title, schema: fields };
}

/**
 * How the lines run (AN-2, AN-6) - drawn twice, with the card's look and with
 * the flows, since people look for it in both (E-7, Markus 26.12.2026). Both
 * forms carry the same data, so they always show the same.
 */
function lineFields(t: (key: string) => string): Record<string, unknown>[] {
  return [
    {
      name: "flow_lines",
      selector: {
        select: {
          mode: "dropdown",
          options: [
            { value: "curved", label: t("lines_curved") },
            { value: "straight", label: t("lines_straight") },
          ],
        },
      },
    },
    { name: "flow_radial", selector: { boolean: {} } },
  ];
}

/**
 * The deprecated `view.show_selector: false` as quick buttons with one value
 * each, its start value (QB-7). Keys set anew win and stay as written; the
 * list scope only with consumers. Undefined when there is nothing to do, or
 * when the card would reject the configuration anyway.
 *
 * LEGACY (N-12): keeps old cards editable; never remove without Markus'
 * explicit approval (dev-docs/yaml-formats.md).
 */
function translateSelector(config: RawConfig): RawConfig | undefined {
  const view = config.view as Record<string, unknown> | undefined;
  if (!isRecord(view) || view.show_selector !== false) return undefined;
  let card: Config;
  try {
    card = normalizeConfig(config);
  } catch {
    return undefined;
  }
  const { show_selector: _, ...rest } = view;
  const out: RawConfig = {
    ...config,
    view: {
      ...rest,
      // As the card reads them: an empty list counts as not set (QB-6).
      modes: card.view.modes,
      energy_periods:
        (choices(rest.energy_periods, ENERGY_CHOICES) as EnergyChoice[] | undefined) ??
        (card.view.power ? ["power"] : card.view.energyPeriods),
    },
  };
  if (card.consumers.length > 0) {
    out.list = { ...(config.list ?? {}), scope: card.list.scope };
  }
  if (card.view.pvScales.length > 0) {
    (out.view as Record<string, unknown>).pv_scales = card.view.pvScales;
  }
  return out;
}

/** A number field's limits, the card's own (E-1): one table for both. */
function limitsOf(key: string): { min: number; max?: number } {
  const { min, max } = NUMBER_LIMITS[key];
  return max === undefined ? { min } : { min, max };
}

/** The form fields the card may use another value for (E-1). */
const NOTABLE = new Set(
  Object.keys(NUMBER_LIMITS)
    .map((key) => noteField(key))
    .filter((name): name is string => name !== undefined),
);

/** The form field a note of the card belongs to; none for the consumers'. */
function noteField(field: string): string | undefined {
  if (field.startsWith("view.") || field.startsWith("flow.")) return field.slice(5);
  if (field.startsWith("power.") || field.startsWith("content.")) return field.replace(".", "_");
  if (field === "list.history.hours") return "list_history_hours";
  return field.includes(".") || field.includes("[") ? undefined : field;
}

/** The names of the fields an item of the schema holds. */
function fieldNames(item: Record<string, unknown>): string[] {
  const inner = item.schema as Record<string, unknown>[] | undefined;
  if (inner) return inner.flatMap(fieldNames);
  return typeof item.name === "string" ? [item.name] : [];
}

const MODE_LABELS: Record<string, string> = {
  current: "mode_current",
  avg_short: "mode_short",
  avg_long: "mode_long",
};

/**
 * What the quick buttons show while their lists are not set: the defaults,
 * ticked (QB-2). Without a derived grid or battery the energy default holds;
 * with one, power is all the card offers (EM-3).
 */
function shownLists(flat: FlatRecord): {
  modes: string[];
  energy_periods: string[];
  scope: string[];
} {
  // A derived grid or battery leaves power alone, as on the card (EM-3).
  const energy = energyReady(flat as FlatConfig)
    ? (choices(flat.energy_periods, ENERGY_CHOICES) ?? ENERGY_DEFAULT)
    : ["power"];
  return {
    modes: choices(flat.modes, VIEW_MODES) ?? VIEW_MODES,
    energy_periods: energy,
    scope: choices(flat.scope, LIST_SCOPES) ?? LIST_SCOPES,
  };
}

/**
 * What a switch or a select left out of the YAML means, as the card reads it
 * (config.ts): shown so, never written while left alone - an unset switch
 * read as off once, an unset select said nothing at all (25.10.2026).
 */
function shownDefaults(flat: FlatRecord): Record<string, unknown> {
  const consumers =
    Array.isArray(flat.consumers) &&
    flat.consumers.some((entry) => isRecord(entry) && nonEmpty(entry.entity));
  // Only a key really absent takes the default; anything written - a
  // hand-typed "yes" included - is shown and handed back as it is (#19).
  const or = (value: unknown, fallback: unknown) =>
    value === undefined || value === null || value === "" ? fallback : value;
  const layout = or(flat.layout, "cross");
  return {
    list_enabled: or(flat.list_enabled, consumers),
    ring_enabled: or(flat.ring_enabled, consumers),
    ring_solar: or(flat.ring_solar, true),
    quick_style: or(flat.quick_style, "segment"),
    energy_highlight: or(flat.energy_highlight, true),
    layout,
    // Curved for the cross, straight for the others (AN-2).
    flow_lines: or(flat.flow_lines, layout === "cross" ? "curved" : "straight"),
    appearance: or(flat.appearance, "auto"),
    content_align: or(flat.content_align, "center"),
    ring_animation: or(flat.ring_animation, "overtake"),
    power_unit: or(flat.power_unit, "kW"),
    power_decimals: or(flat.power_decimals, 2),
    power_digits: or(flat.power_digits, 3),
    inactive_lines: or(flat.inactive_lines, "show"),
    animation: or(flat.animation, "auto"),
    design: or(flat.design, NO_DESIGN),
  };
}

/** Which fields and options of a group are locked; a change rebuilds its form. */
function lockKey(fields: unknown): string {
  const locked: string[] = [];
  const walk = (list: unknown) => {
    if (!Array.isArray(list)) return;
    for (const f of list as Record<string, unknown>[]) {
      if (f.disabled) locked.push(String(f.name));
      const select = (
        f.selector as { select?: { options?: { value: unknown; disabled?: boolean }[] } }
      )?.select;
      for (const o of select?.options ?? []) if (o.disabled) locked.push(`${f.name}=${o.value}`);
      walk(f.schema);
    }
  };
  walk(fields);
  return locked.join(",");
}

/** The options of a quick button's list; the last ticked one is locked (QB-6). */
function tickable(ticked: readonly string[], all: readonly string[], label: (v: string) => string) {
  return all.map((value) => ({
    value,
    label: label(value),
    ...(ticked.length === 1 && ticked[0] === value ? { disabled: true } : {}),
  }));
}

function schema(hass: HomeAssistant, flat: FlatRecord) {
  const t = (key: string) => localize(`editor.${key}`, hass);
  const shown = shownLists(flat);
  const powerOn = shown.energy_periods.includes("power");
  // The rest has its entry in the consumer list - as long as that is a list.
  const restInList = Array.isArray(flat.consumers);
  // The rest entry is no consumer: without consumers there is no filter button (L-21).
  const hasConsumers =
    Array.isArray(flat.consumers) && flat.consumers.some((row) => isRecord(row) && !row.type);
  const derivedBy = QUANTITIES.filter((q) => flat[`${q}_source`] === "derived");
  // Several PV sources: their panel, the PV scale, the switches for ring and rows.
  const sources = flat.solar_source === "sources";
  // PV rows exist for one entity or a list of sources, never a derived PV (PV-11).
  const pvRows = sources || flat.solar_source === "entity";
  const sourceRows = (Array.isArray(flat.solar_sources) ? flat.solar_sources : []).filter(
    (row) => isRecord(row) && nonEmpty(row.entity),
  ) as Record<string, unknown>[];
  // What the card can offer (PV-6): shares need two sources, % kWp every peak.
  const canShare = sourceRows.length > 1;
  const canPeak = sourceRows.length > 0 && sourceRows.every((row) => num(row.kwp) !== undefined);
  const scales = (choices(flat.pv_scales, PV_SCALES) ?? PV_SCALES).filter((s) =>
    s === "share" ? canShare : canPeak,
  );
  // One closed section per node, as in "Beschriftung & Zusatzwerte" (E-3):
  // without them the four quantities ran into each other, and what each was
  // about stood only in the small title of its select.
  const entitySections = QUANTITIES.map((q) => {
    const fields = quantitySchema(
      q,
      flat,
      derivedBy.some((d) => d !== q),
      t,
    );
    if (q === "battery" && flat.battery_source !== "none") {
      fields.push({ name: "battery_soc", selector: { entity: { filter: BATTERY_FILTER } } });
    }
    return {
      name: `entities_${q}`,
      type: "expandable",
      flatten: true,
      title: localize(`node.${q}`, hass),
      schema: fields,
    };
  });

  // Enum sensors and input_selects publish their own values, so the two lists
  // can be picked instead of typed - nobody has to know how their integration
  // spells "no grid" (REQ NS-7). Custom values stay allowed for the rest.
  const statusEntity = typeof flat.grid_status === "string" ? flat.grid_status : undefined;
  const statusOptions = statusEntity
    ? (hass.states?.[statusEntity]?.attributes.options as unknown)
    : undefined;
  const stateChoices = (Array.isArray(statusOptions) ? statusOptions : [])
    .filter((option): option is string => typeof option === "string")
    .map((option) => ({ value: option, label: option }));
  const stateSelector = {
    select: { multiple: true, custom_value: true, mode: "list", options: stateChoices },
  };

  return [
    { name: "title", selector: { text: {} } },
    {
      name: "entities",
      type: "expandable",
      flatten: true,
      title: t("entities"),
      schema: [...entitySections, COLORS_HINT],
    },
    {
      name: "nodes",
      type: "expandable",
      flatten: true,
      title: t("nodes"),
      // One section per node; the battery only when there is one (REQ Z-10).
      schema: [
        ...QUANTITIES.filter((q) => q !== "battery" || flat.battery_source !== "none").map((q) =>
          nodeSchema(q, flat, hass, t),
        ),
        COLORS_HINT,
      ],
    },
    // The consumers have a panel of their own, drawn between the form pieces
    // (REQ E-4): the object selector could not unfold a section inside an entry
    // or react to the entity chosen in it. Marked here so render() knows where.
    { name: CONSUMERS_SLOT, type: "constant" },
    {
      name: "grid_status",
      type: "expandable",
      flatten: true,
      title: t("grid_status_section"),
      schema: [
        { name: "grid_status", selector: { entity: {} } },
        { name: "grid_status_outage", selector: stateSelector },
        { name: "grid_status_ok", selector: stateSelector },
      ],
    },
    // Four sub-groups (E-7): with everything in one run, nobody could tell where
    // a setting was. Each list has a sub-group of its own inside "Lists" -
    // lists for battery and grid may follow (Markus 25.12.2026).
    group("display", t("display"), [
      group("display_card", t("display_card"), [
        {
          name: "appearance",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "auto", label: t("appearance_auto") },
                { value: "light", label: t("appearance_light") },
                { value: "dark", label: t("appearance_dark") },
              ],
            },
          },
        },
        // The widest the content gets; where it stands only once it has a
        // width (AN-7, issue #33).
        {
          name: "content_max_width",
          selector: {
            number: { ...limitsOf("content.max_width"), mode: "box", unit_of_measurement: "px" },
          },
        },
        ...(num(flat.content_max_width) === undefined
          ? []
          : [
              {
                name: "content_align",
                selector: {
                  select: {
                    mode: "dropdown",
                    options: [
                      { value: "left", label: t("content_align_left") },
                      { value: "center", label: t("content_align_center") },
                      { value: "right", label: t("content_align_right") },
                    ],
                  },
                },
              },
            ]),
        // Where the nodes stand and how the lines run (AN-1, AN-2, AN-6).
        {
          name: "layout",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "cross", label: t("layout_cross") },
                { value: "square_right", label: t("layout_square_right") },
                { value: "square_left", label: t("layout_square_left") },
                { value: "triangle", label: t("layout_triangle") },
                { value: "triangle_battery", label: t("layout_triangle_battery") },
              ],
            },
          },
        },
        ...lineFields(t),
      ]),
      group("display_lists", t("display_lists"), [
        // What holds for every list first, then a sub-group per list.
        { name: "list_always_below", selector: { boolean: {} } },
        { name: "list_arc", selector: { boolean: {} } },
        {
          name: "min_consumer_w",
          selector: { number: { ...limitsOf("min_consumer_w"), mode: "box" } },
        },
        {
          name: "update_interval_s",
          selector: { number: { ...limitsOf("update_interval_s"), mode: "box" } },
        },
        // The history line's place and hours, once a list has one (LZ-18).
        ...(flat.list_history_consumers === true || flat.list_history_solar === true
          ? [
              {
                name: "list_history_place",
                selector: {
                  select: {
                    mode: "dropdown",
                    options: [
                      { value: "auto", label: t("history_place_auto") },
                      { value: "inline", label: t("history_place_inline") },
                      { value: "below", label: t("history_place_below") },
                    ],
                  },
                },
              },
              // Whole hours as a number field, like the card's other numbers:
              // the select with a typed value drew without room below it and
              // hid the next switch (Markus 20.11.2026).
              {
                name: "list_history_hours",
                selector: {
                  number: {
                    ...limitsOf("list.history.hours"),
                    mode: "box",
                    unit_of_measurement: "h",
                  },
                },
              },
            ]
          : []),
        group("display_consumers", t("display_consumers"), [
          { name: "list_enabled", selector: { boolean: {} } },
          // Each only with its list (LZ-8, LZ-18).
          ...(flat.list_enabled !== false
            ? [
                { name: "list_consumer_frame", selector: { boolean: {} } },
                { name: "list_history_consumers", selector: { boolean: {} } },
              ]
            : []),
          {
            name: "max_consumers",
            selector: { number: { ...limitsOf("max_consumers"), mode: "box" } },
          },
          // The rest's name and icon are set in its entry of the consumer list
          // (L-21) - unless that list is something the form cannot show (#19).
          ...(restInList
            ? []
            : [
                { name: "rest_label", selector: { text: {} } },
                { name: "icon_rest", selector: { icon: {} } },
              ]),
        ]),
        // The PV list: for one entity or a list, not for a derived PV (PV-11).
        ...(pvRows
          ? [
              group("display_solar", t("display_solar"), [
                { name: "list_solar", selector: { boolean: {} } },
                // Every source always: only where there are several to filter (PV-11).
                ...(sources && sourceRows.length > 1 && flat.list_solar === true
                  ? [{ name: "list_solar_always", selector: { boolean: {} } }]
                  : []),
                ...(flat.list_solar === true
                  ? [
                      { name: "list_solar_frame", selector: { boolean: {} } },
                      { name: "list_history_solar", selector: { boolean: {} } },
                    ]
                  : []),
              ]),
            ]
          : []),
      ]),
      group("display_rings", t("display_rings"), [
        { name: "ring_enabled", selector: { boolean: {} } },
        ...(sources ? [{ name: "ring_solar", selector: { boolean: {} } }] : []),
        {
          name: "ring_animation",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "overtake", label: t("ring_overtake") },
                { value: "fade", label: t("ring_fade") },
                { value: "jump", label: t("ring_jump") },
              ],
            },
          },
        },
      ]),
      group("display_figures", t("display_figures"), [
        {
          name: "power_unit",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "auto", label: t("power_auto") },
                { value: "kW", label: t("power_kw") },
                { value: "W", label: t("power_w") },
              ],
            },
          },
        },
        // Each unit is asked the one question it can answer: fixed kilowatts
        // how many decimals, "auto" how much the number should say. Whole
        // watts are whole watts and are asked nothing.
        ...(flat.power_unit === "auto"
          ? [
              {
                name: "power_digits",
                selector: {
                  select: {
                    mode: "dropdown",
                    options: [
                      { value: 2, label: "2" },
                      { value: 3, label: "3" },
                      { value: 4, label: "4" },
                    ],
                  },
                },
              },
            ]
          : []),
        ...(flat.power_unit === "W" || flat.power_unit === "auto"
          ? []
          : [
              {
                name: "power_decimals",
                selector: {
                  select: {
                    mode: "dropdown",
                    options: [
                      { value: 1, label: "1" },
                      { value: 2, label: "2" },
                      { value: 3, label: "3" },
                    ],
                  },
                },
              },
            ]),
      ]),
    ]),
    // One group for the quick buttons (QB-1, QB-6), a part per button: what it
    // offers, and where it starts when it offers more than one value. One
    // group, not three - Markus 22.10.2026: "ist das nicht etwas viel?"
    (() => {
      // One switch per quick button, once it offers more than one value by the
      // configuration - the editor checks no statistics (QB-12, QB-14).
      const expand = (name: string, ticked: readonly unknown[], disabled = false) =>
        ticked.length > 1
          ? [{ name: `expanded_${name}`, disabled, selector: { boolean: {} } }]
          : [];
      const style = [
        {
          name: "quick_style",
          selector: {
            select: {
              mode: "dropdown",
              options: QUICK_STYLES.map((value) => ({ value, label: t(`quick_style_${value}`) })),
            },
          },
        },
      ];
      const smoothing = [
        {
          name: "modes",
          // Means exist only for power: without it there is nothing to choose (QB-5).
          disabled: !powerOn,
          selector: {
            select: {
              multiple: true,
              mode: "list",
              options: tickable(shown.modes, VIEW_MODES, (m) => t(MODE_LABELS[m])),
            },
          },
        },
        {
          name: "avg_short_minutes",
          disabled: !powerOn,
          selector: { number: { ...limitsOf("view.avg_short_minutes"), mode: "box" } },
        },
        {
          name: "avg_long_minutes",
          disabled: !powerOn,
          selector: { number: { ...limitsOf("view.avg_long_minutes"), mode: "box" } },
        },
        ...expand("modes", shown.modes, !powerOn),
      ];
      const energy = [
        {
          name: "energy_periods",
          // Locked, not hidden: the help text says what it waits for (EM-15).
          disabled: !energyReady(flat),
          selector: {
            select: {
              multiple: true,
              mode: "list",
              options: tickable(shown.energy_periods, ENERGY_CHOICES, (p) => t(`energy_${p}`)),
            },
          },
        },
        ...expand("energy_periods", shown.energy_periods, !energyReady(flat)),
        // Only on a quick button that can show a period (QB-15); a single
        // value is a note, not a button (QB-3).
        ...(shown.energy_periods.length > 1 && shown.energy_periods.some((p) => p !== "power")
          ? [{ name: "energy_highlight", selector: { boolean: {} } }]
          : []),
      ];
      const scope = hasConsumers
        ? [
            {
              name: "scope",
              selector: {
                select: {
                  multiple: true,
                  mode: "list",
                  options: tickable(shown.scope, LIST_SCOPES, (v) => t(`scope_${v}`)),
                },
              },
            },
            ...expand("scope", shown.scope),
          ]
        : [];
      // The PV scale (PV-6): only with sources and their ring. A scale the
      // sources cannot give is locked, and the red note says why (QB-5 style).
      const ringOn = flat.ring_solar !== false;
      const scaleShown = sources && ringOn && (canShare || canPeak);
      const pvScale = scaleShown
        ? [
            {
              name: "pv_scales",
              selector: {
                select: {
                  multiple: true,
                  mode: "list",
                  options: tickable(scales, PV_SCALES, (v) => t(`pv_scale_${v}`)).map((o) =>
                    (o.value === "share" && !canShare) || (o.value === "peak" && !canPeak)
                      ? { ...o, disabled: true }
                      : o,
                  ),
                },
              },
            },
            // What the card offers: ticked and possible (PV-6).
            ...expand(
              "pv_scales",
              scales.filter((v) => (v === "share" ? canShare : canPeak)),
            ),
          ]
        : [];
      const pvNotice = !scaleShown
        ? undefined
        : !canPeak
          ? localize("editor_help.pv_scale_peak_locked", hass)
          : !canShare
            ? localize("editor_help.pv_scale_share_locked", hass)
            : undefined;
      return {
        name: "quick_buttons",
        type: "expandable",
        flatten: true,
        title: t("quick_buttons"),
        schema: [...style, ...smoothing, ...energy, ...pvScale, ...scope],
        parts: [
          // For all quick buttons at once (QB-9, QB-12).
          { title: t("group_quick_style"), schema: style },
          {
            title: t("group_smoothing"),
            // In red right above the locked boxes, saying why (Markus 21.10.2026).
            notice: powerOn ? undefined : localize("editor_help.modes_locked", hass),
            schema: smoothing,
          },
          { title: t("group_energy"), schema: energy },
          ...(scaleShown
            ? [{ title: t("group_pv_scale"), notice: pvNotice, schema: pvScale }]
            : []),
          ...(hasConsumers ? [{ title: t("group_scope"), schema: scope }] : []),
        ],
      };
    })(),
    {
      name: "flow",
      type: "expandable",
      flatten: true,
      title: t("flow"),
      schema: [
        { name: "min_w", selector: { number: { ...limitsOf("flow.min_w"), mode: "box" } } },
        { name: "peak_w", selector: { number: { ...limitsOf("flow.peak_w"), mode: "box" } } },
        {
          name: "inactive_lines",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "show", label: t("lines_show") },
                { value: "dim", label: t("lines_dim") },
                { value: "hide", label: t("lines_hide") },
              ],
            },
          },
        },
        {
          name: "animation",
          selector: {
            select: {
              mode: "dropdown",
              options: [
                { value: "auto", label: t("anim_auto") },
                { value: "on", label: t("anim_on") },
                { value: "off", label: t("anim_off") },
              ],
            },
          },
        },
        {
          name: "design",
          selector: {
            select: {
              mode: "dropdown",
              // Built from the designs this build carries, so the editor can
              // never offer one the card would not find (E-1).
              options: [
                { value: NO_DESIGN, label: t("design_none") },
                ...flowDesigns().map((design) => ({
                  value: design.id,
                  label: designName(design, hass),
                })),
              ],
            },
          },
        },
        // Sliders over the card's own range. Their number field can still be
        // typed into; the card draws a value outside to the limit (E-1, K-12).
        {
          name: "dot_size",
          selector: {
            number: {
              ...limitsOf("flow.dot_size"),
              step: 1,
              mode: "slider",
              unit_of_measurement: "%",
            },
          },
        },
        {
          name: "line_width",
          selector: {
            number: {
              ...limitsOf("flow.line_width"),
              step: 1,
              mode: "slider",
              unit_of_measurement: "%",
            },
          },
        },
        {
          name: "flow_fine",
          type: "expandable",
          flatten: true,
          title: t("flow_fine"),
          schema: [
            {
              name: "slow_below_w",
              selector: { number: { ...limitsOf("flow.slow_below_w"), mode: "box" } },
            },
            {
              name: "full_speed_w",
              selector: { number: { ...limitsOf("flow.full_speed_w"), mode: "box" } },
            },
            {
              name: "more_dots_above_w",
              selector: { number: { ...limitsOf("flow.more_dots_above_w"), mode: "box" } },
            },
            {
              name: "max_dots_at_w",
              selector: { number: { ...limitsOf("flow.max_dots_at_w"), mode: "box" } },
            },
            {
              name: "max_dots",
              selector: { number: { ...limitsOf("flow.max_dots"), mode: "box" } },
            },
            {
              name: "slow_s",
              selector: { number: { ...limitsOf("flow.slow_s"), step: 0.1, mode: "box" } },
            },
            {
              name: "fast_s",
              selector: { number: { ...limitsOf("flow.fast_s"), step: 0.1, mode: "box" } },
            },
          ],
        },
        group("flow_course", t("flow_course"), lineFields(t)),
      ],
    },
  ];
}

// ---------------------------------------------------------------------------
// Element
// ---------------------------------------------------------------------------

class EnerLensCardEditor extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _flat: { state: true },
    _openColors: { state: true },
    _picker: { state: true },
    _pickerMode: { state: true },
    _openConsumers: { state: true },
    _openPanels: { state: true },
    _valuesOpen: { state: true },
    _builtSections: { state: true },
    _builtConsumers: { state: true },
    _held: { state: true },
  };

  hass?: HomeAssistant;
  private _config?: RawConfig;
  /** The form's own state. It outlives the config because a chosen source or a
   *  half-filled split has no YAML representation yet (see buildRef). */
  private _flat?: FlatConfig;
  /** What we last emitted, to tell our own echo from an outside edit. */
  private _emitted?: string;
  /**
   * Why the form's state is not written: the card would refuse it (E-1,
   * 29.10.2026). The preview keeps the last valid card meanwhile.
   */
  private _held?: string;
  /** Whether the configuration as it came in is one the card accepts. */
  private _wasValid = true;
  private _validFor?: RawConfig;
  /** Colour rows with their CSS field folded out. Every keystroke re-renders the
   *  list, so this cannot live in the DOM - it would fold shut mid-word. */
  private _openColors: ReadonlySet<string> = new Set();
  /**
   * The dot colour as it was before the switch cleared it.
   *
   * Only for as long as the dialog is open, and deliberately not part of the
   * configuration: ticking the box off and on again is how one looks at the
   * card without the colour, and losing the colour over that would make the
   * switch a trap. Nothing renders from this, so it needs no reactivity.
   */
  private _lastDotColor?: string;
  /** The colour as the CSS field in use was entered: back when it is left empty. */
  private _colorBefore?: string;
  /**
   * The open colour wheel, if any. It lives in our own shadow root rather than
   * in <input type="color">: that one opens an operating-system popup outside
   * the document, and every pointer event in it reaches the card editor's
   * ha-dialog as a click on nothing, which closes the dialog mid-pick.
   */
  private _picker?: { id: string; hsv: Hsv };
  /** Which notation the wheel is being read in. It outlives a single pick, so
   *  someone who works in RGB is not put back on hex at every row. */
  private _pickerMode: "hex" | "rgb" | "hsl" = "hex";
  /**
   * A key per consumer entry, in step with the list, so an unfolded entry stays
   * unfolded - and stays the same entry - when the list is sorted or one above
   * it is removed. Not part of the configuration; rebuilt when the list arrives
   * from outside with a different length.
   */
  private _consumerKeys: number[] = [];
  /** The same for the PV sources (PV-9), counted from the same number: one set
   *  of open and of built entries serves both lists. */
  private _sourceKeys: number[] = [];
  private _nextConsumerKey = 0;
  /** Keys of the unfolded entries, consumers and PV sources. */
  private _openConsumers: ReadonlySet<number> = new Set();
  /**
   * Groups, sub-groups and entries that have been unfolded at least once. Only
   * these carry their ha-form (REQ E-3, EL-I2): ha-form builds the fields of
   * folded groups too, and every entity picker walks all entities of the
   * installation - 47 of them made a cold first open take 1.6 s in Firefox,
   * with only the consumers and colours on screen for the first second. Once
   * built, a form stays, so focus and a half-typed value survive folding.
   */
  private _builtSections: ReadonlySet<string> = new Set();
  private _builtConsumers: ReadonlySet<number> = new Set();
  /**
   * The editor's groups and sub-groups that are unfolded, by name - kept here, not only
   * in the panel, so a group stays open whatever is drawn around it (E-3,
   * Markus 23.11.2026: picking "Mehrere Quellen" folded every group).
   */
  private _openPanels: ReadonlySet<string> = new Set();
  /**
   * The extra values' group of an entry once someone worked in it, by entry
   * key ("rest" for the rest): it stays as they left it, not folded because
   * the last value went (Markus 23.11.2026, editor bug hunt).
   */
  private _valuesOpen: ReadonlyMap<string, boolean> = new Map();

  /**
   * Colour rows are named by their place in a list (`consumer:1`,
   * `indicator:1:ring`, `source:0`, `stop:2`); when the list changes, an open field and
   * the open wheel move with their entry, or close with it (E-3).
   */
  private _remapColors(
    kind: "consumer" | "source" | "stop",
    to: (index: number) => number | undefined,
  ): void {
    const move = (id: string): string | undefined => {
      const parts = id.split(":");
      const own =
        kind === "consumer"
          ? parts[0] === "consumer" || parts[0] === "indicator"
          : parts[0] === kind;
      if (!own) return id;
      const next = to(Number(parts[1]));
      if (next === undefined) return undefined;
      parts[1] = String(next);
      return parts.join(":");
    };
    const open = new Set<string>();
    for (const id of this._openColors) {
      const next = move(id);
      if (next) open.add(next);
    }
    this._openColors = open;
    if (this._picker) {
      const next = move(this._picker.id);
      this._picker = next ? { ...this._picker, id: next } : undefined;
    }
  }

  /** The consumers' colour rows follow a change of the entry keys. */
  private _followKeys(keys: number[]): void {
    const before = this._consumerKeys;
    if (before.length === keys.length && before.every((k, i) => k === keys[i])) return;
    this._remapColors("consumer", (i) => {
      const at = before[i] === undefined ? -1 : keys.indexOf(before[i]);
      return at === -1 ? undefined : at;
    });
  }

  /** Binds a group's panel to `_openPanels`; events of nested panels are not its own. */
  private _panelToggled(name: string, ev: CustomEvent<{ expanded: boolean }>): void {
    if (ev.target !== ev.currentTarget) return;
    if (ev.detail.expanded === this._openPanels.has(name)) return;
    const next = new Set(this._openPanels);
    if (ev.detail.expanded) next.add(name);
    else next.delete(name);
    this._openPanels = next;
  }

  setConfig(config: RawConfig): void {
    this._config = config;
    // HA hands every config-changed back through setConfig. Only a config we
    // did not produce ourselves - a YAML edit, a fresh open - resets the form.
    if (this._flat === undefined || JSON.stringify(config) !== this._emitted) {
      this._flat = toFlat(config);
      // A list from outside is a list of its own: fresh keys, all folded,
      // its colour rows closed - and the stops' too, which may differ.
      this._consumerKeys = [];
      this._sourceKeys = [];
      this._openConsumers = new Set();
      this._remapColors("consumer", () => undefined);
      this._remapColors("source", () => undefined);
      this._remapColors("stop", () => undefined);
      this._valuesOpen = new Map();
    }
    queueMicrotask(() => this._fixOnOpen(config));
  }

  connectedCallback(): void {
    super.connectedCallback();
    // HA may set the configuration before the editor stands in its dialog;
    // only there does it see the dashboard (V-12).
    const config = this._config;
    if (config) queueMicrotask(() => this._fixOnOpen(config));
  }

  /** The configuration the opening fixes were made for - once per config. */
  private _fixedFor?: RawConfig;

  /**
   * What the editor puts right as it opens, in one report: the old
   * show_selector: false becomes fixed quick buttons (QB-7, Markus
   * 21.10.2026); a card without a memory_id gets one, and so does a card
   * whose id the dashboard holds twice - a copy, or its original, which HA
   * does not tell apart (V-12). HA echoes the result; that needs nothing more.
   */
  private _fixOnOpen(config: RawConfig): void {
    if (this._config !== config || this._fixedFor === config || !this.isConnected) return;
    this._fixedFor = config;
    let next = translateSelector(config);
    const id = memoryIdOf(config.memory_id);
    if (id === undefined || this._twiceInDashboard(id)) {
      next = { ...(next ?? config), memory_id: newMemoryId() };
    }
    if (!next) return;
    const translated = next;
    // As if HA had echoed it already: later edits build on it.
    this._config = translated;
    this._fixedFor = translated;
    this._flat = toFlat(translated);
    this._emitted = JSON.stringify(translated);
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: translated },
        bubbles: true,
        composed: true,
      }),
    );
    this.requestUpdate();
  }

  /** The id is on two cards of the dashboard HA's element editor holds (V-12). */
  private _twiceInDashboard(id: string): boolean {
    let at: Node | null = this;
    while (at) {
      const dashboard = (at as { lovelace?: { config?: { views?: unknown } } }).lovelace?.config;
      if (dashboard) {
        const cards = dashboardCards(dashboard.views);
        return cards.filter((c) => memoryIdOf(c.memory_id) === id).length > 1;
      }
      at = at.parentNode ?? (at instanceof ShadowRoot ? at.host : null);
    }
    return false;
  }

  private _label = (item: { name: string }): string => {
    const name = item.name;
    // node_<node>_<setting>: one label per setting, the node is the section (Z-10).
    const nodeSetting = /^node_(?:solar|grid|house|battery)_(.+)$/.exec(name);
    if (nodeSetting) return localize(`editor.node_${nodeSetting[1]}`, this.hass);
    if (name === "grid_status") return localize("editor.grid_status", this.hass);
    if (name.endsWith("_source"))
      return localize(`editor.${name.replace(/_source$/, "")}`, this.hass);
    if (name.endsWith("_invert")) return localize("editor.invert", this.hass);
    // The node is the section around it (Z-10).
    if (name.startsWith("icon_"))
      return localize(`editor.${name === "icon_rest" ? "rest_icon" : "node_icon"}`, this.hass);
    if (QUANTITIES.includes(name as Quantity)) return localize("editor.entity", this.hass);
    if (name === "list_always_below" && this._bothLists())
      return localize("editor.list_always_below_both", this.hass);
    return localize(`editor.${name}`, this.hass);
  };

  /** Consumer list and PV list both shown: "always below" moves both (L-14). */
  private _bothLists(): boolean {
    const shown = this._shownFlat() as FlatRecord;
    // PV rows from one source on, as the card draws them (solar.ts, PV-11):
    // one entity or a list with an entry - a derived PV has none.
    const rows = (Array.isArray(shown.solar_sources) ? shown.solar_sources : []).filter(
      (row) => isRecord(row) && nonEmpty(row.entity),
    );
    const pvRows =
      shown.solar_source === "sources"
        ? rows.length > 0
        : shown.solar_source === "entity" && nonEmpty(shown.solar);
    return pvRows && shown.list_solar === true && shown.list_enabled === true;
  }

  /** Helper text under a field. Empty for the self-explanatory ones - localize
   *  returns the key itself when there is no entry. */
  private _helper = (item: { name: string }): string => {
    // The outage section says it once, above its fields; under the entity
    // picker it only repeated itself (Markus, 18.10.2026).
    if (item.name === "grid_status") return "";
    const flat = (this._flat ?? {}) as FlatRecord;
    if (item.name === "energy_periods" && !energyReady(flat as FlatConfig)) {
      return localize("editor_help.energy_periods_locked", this.hass);
    }
    let key = `editor_help.${item.name.replace(/^node_(?:solar|grid|house|battery)_/, "node_")}`;
    if (item.name.startsWith("color_")) key = "editor_help.color";
    if (item.name === "list_always_below" && this._bothLists())
      key = "editor_help.list_always_below_both";
    if (item.name.endsWith("_source")) return this._sourceHelp(item.name.slice(0, -7) as Quantity);
    const text = localize(key, this.hass);
    if (item.name === "min_consumer_w" || item.name === "max_consumers")
      return this._allListed(text);
    return text === key ? "" : text;
  };

  /**
   * The list scope fixed to every entry (L-12): the thresholds and the maximum
   * then hide nothing. Said at their fields - "min_w doesn't work" (issue #49)
   * was this, two groups away from the field.
   */
  private _allListed(help: string): string {
    const scope = shownLists((this._flat ?? {}) as FlatRecord).scope;
    if (scope.length !== 1 || scope[0] !== "full") return help;
    return `${localize("editor_help.all_listed", this.hass)} ${help}`;
  }

  /**
   * Under the choice of a quantity's source: what "derived" does, and for grid
   * and battery what the energy mode makes of the choice - with one signed
   * sensor it cannot tell the directions apart, with a derived one there is
   * none (EM-3, E-7).
   */
  private _sourceHelp(quantity: Quantity): string {
    const source = ((this._flat ?? {}) as FlatRecord)[`${quantity}_source`];
    const both = quantity === "grid" || quantity === "battery";
    if (source === "entity" && both) return localize(`editor_help.${quantity}_one`, this.hass);
    if (source !== "derived") return "";
    const text = localize("editor_help.derived", this.hass);
    return both ? `${text} ${localize("editor_help.derived_no_energy", this.hass)}` : text;
  }

  /** The form's data: the quick buttons' defaults shown ticked (QB-2). One
   *  object per flat config, so every piece of the form carries the same. */
  private _shownFlat(): FlatConfig {
    const flat = (this._flat ?? {}) as FlatRecord;
    if (this._shown?.from !== flat)
      this._shown = { from: flat, data: { ...flat, ...shownLists(flat), ...shownDefaults(flat) } };
    return this._shown.data as FlatConfig;
  }
  private _shown?: { from: FlatRecord; data: FlatRecord };

  private _valueChanged(ev: CustomEvent<{ value: FlatConfig }>): void {
    // The form keeps exactly what was typed - never a value the editor made up
    // mid-keystroke (see fromFlat).
    const value = { ...(ev.detail.value as FlatRecord) };
    // A default shown ticked and left alone stays unwritten: written out, the
    // energy default would no longer wait for the statistics check (QB-6, QB-8).
    const before = (this._flat ?? {}) as FlatRecord;
    const shown = shownLists(before);
    for (const key of ["modes", "energy_periods", "scope"] as const) {
      const set = choices(before[key], ALLOWED[key]) !== undefined;
      if (!set && same(value[key], shown[key])) value[key] = undefined;
    }
    // The same for a switch or a select: its default shown, written only
    // when changed. A key set before stays written, even at the default.
    const defaults = shownDefaults(before);
    for (const [key, shownValue] of Object.entries(defaults)) {
      const unset = before[key] === undefined || before[key] === null || before[key] === "";
      if (unset && same(value[key], shownValue)) value[key] = undefined;
    }
    this._emit(value as FlatConfig);
  }

  private _emit(changed: FlatConfig): void {
    if (!this._config) return;
    let flat = changed;
    // Several PV sources chosen just now: they appear right below the choice.
    if (
      (flat as FlatRecord).solar_source === "sources" &&
      (this._flat as FlatRecord | undefined)?.solar_source !== "sources"
    ) {
      // The entity chosen so far is the first source, inverted as it was, so
      // nobody picks it twice (C2, Markus 24.11.2026) - only one the user had
      // under "one entity" in a configuration the card accepted: not one left
      // behind when "derived" was chosen, not a hand-typed ref the form cannot
      // show. Otherwise an empty first row to fill in. Rows the form still
      // holds from before are kept, unless none of them has an entity.
      const record = flat as FlatRecord;
      const before = this._flat as FlatRecord | undefined;
      const rows = Array.isArray(record.solar_sources) ? record.solar_sources : [];
      if (!rows.some((row) => isRecord(row) && nonEmpty(row.entity))) {
        const carried =
          before?.solar_source === "entity" &&
          nonEmpty(record.solar) &&
          refuses(this._config, this.hass) === undefined;
        const first: SourceFormRow = carried
          ? {
              entity: record.solar as string,
              ...(record.solar_invert === true ? { invert: true } : {}),
              excluded: false,
            }
          : { excluded: false };
        flat = { ...record, solar_sources: [first] } as FlatConfig;
        this._sourceKeys = [this._nextConsumerKey++];
        this._remapColors("source", () => undefined);
        // Empty, it is the next step (E-3); a sensor carried over is done.
        if (!carried) this._openEntry(this._sourceKeys[0]);
      }
    }
    this._flat = flat;
    const config = fromFlat(flat, this._config);
    // Never write what the card refuses (rule 7, E-1): a source chosen but
    // not filled in yet stays in the form, the preview keeps the last valid
    // card, and the editor says what is missing (29.10.2026, replacing the
    // error card that used to say it).
    // Only a step that turns a valid configuration into a refused one is
    // held: YAML the card refuses already (typed by hand, issue #19) stays
    // editable as it always was.
    try {
      if (this._config !== this._validFor) {
        this._validFor = this._config;
        this._wasValid = refuses(this._config, this.hass) === undefined;
      }
      if (this._wasValid) normalizeConfig(config, this.hass, []);
      this._held = undefined;
    } catch (error) {
      this._held =
        incompleteOf(flat as FlatRecord, this.hass) ??
        (error instanceof Error ? error.message : String(error));
      return;
    }
    this._emitted = JSON.stringify(config);
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }),
    );
  }

  /** One colour changed. An empty field is no colour at all, not an empty one -
   *  that is what puts the default, theme variable and all, back in charge. */
  private _setColor(key: ColorKey, value: string): void {
    if (!this._flat) return;
    const next = value.trim() === "" ? undefined : value;
    // A change to the rest: written into its entry (L-21).
    const rows = this._consumerRows();
    const rest = rows.findIndex(isRestRow);
    if (key === "rest" && rest >= 0) {
      this._writeRest(rows, rest, { color: next });
      return;
    }
    this._emit({ ...(this._flat as FlatRecord), [`color_${key}`]: next } as FlatConfig);
  }

  /**
   * The browser's own reading of a CSS colour: put on a real element, read back
   * computed. Named colours and theme variables resolve in one step that way,
   * including the fallback behind the comma - no parser of ours would know
   * whether the theme defines --energy-solar-color.
   */
  private _probe = (cssColor: string): string => {
    const root = this.shadowRoot;
    if (!root || typeof getComputedStyle === "undefined") return "";
    const probe = document.createElement("span");
    probe.style.display = "none";
    probe.style.color = cssColor;
    // A value CSS cannot parse leaves the property untouched, and the computed
    // colour would then be the inherited one - an answer to a different question.
    if (probe.style.color === "") return "";
    root.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  };

  /**
   * Every colour the card has, in one panel: the seven nodes, the PV sources
   * (PV-9), the extra values (Z-6), the dots, one row per consumer, and the state-of-charge gradient.
   * ha-form has no row that carries a swatch next to the text a theme variable
   * needs, and dropping the text would cost var(--energy-solar-color) (REQ C-1)
   * - so the colours are gathered here instead of being spread across editors.
   */
  private _renderColors(): TemplateResult {
    const t = (key: string) => localize(`editor.${key}`, this.hass);
    return html`
      <ha-expansion-panel
        outlined
        .expanded=${this._openPanels.has("colors")}
        @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => this._panelToggled("colors", ev)}
      >
        <div slot="header" role="heading" aria-level="3">${t("colors")}</div>
        <div class="colors">
          ${
            this._picker
              ? html`<div
                  class="scrim"
                  @pointerdown=${(ev: Event) => {
                    ev.stopPropagation();
                    this._picker = undefined;
                  }}
                ></div>`
              : ""
          }
          <p class="hint">${localize("editor_help.color", this.hass)}</p>
          ${COLOR_KEYS.map((key) => this._renderNodeColor(key))}
          ${this._renderSourceColors()} ${this._renderExtraColors()}
          ${this._renderDotColor()} ${this._renderArrowColors()} ${this._renderConsumerColors()}
          ${this._renderSocStops()}
        </div>
      </ha-expansion-panel>
    `;
  }

  /**
   * Text colours of the extra fields, one row per field that has an entity -
   * with all the other colours, as every colour of the card is (REQ Z-6, Z-10).
   */
  private _renderExtraColors(): TemplateResult | string {
    const flat = (this._flat ?? {}) as FlatRecord;
    const rows: TemplateResult[] = [];
    for (const quantity of QUANTITIES) {
      if (quantity === "battery" && flat.battery_source === "none") continue;
      for (const place of PLACES) {
        if (!hasPlace(quantity, place) || !nonEmpty(flat[`node_${quantity}_${place}_entity`]))
          continue;
        const name = `color_${quantity}_${place}`;
        const raw = flat[name];
        const label = localize(`editor.color_extra_${place}`, this.hass, {
          node: localize(`node.${quantity}`, this.hass),
        });
        rows.push(
          this._colorRow({
            id: `flat:${name}`,
            label,
            name: label,
            value: typeof raw === "string" ? raw : "",
            preset: "var(--secondary-text-color)",
          }),
        );
      }
    }
    if (!rows.length) return "";
    return html`${this._group(localize("editor.colors_extras", this.hass))}${rows}`;
  }

  private _group(title: string): TemplateResult {
    return html`<p class="group">${title}</p>`;
  }

  private _renderNodeColor(key: ColorKey): TemplateResult {
    // The rest's colour belongs to its entry once there is one (L-21).
    const raw =
      key === "rest"
        ? this._restColour()
        : (this._flat as FlatRecord | undefined)?.[`color_${key}`];
    const label = localize(`editor.color_${key}`, this.hass);
    return this._colorRow({
      id: `node:${key}`,
      label,
      name: label,
      value: typeof raw === "string" ? raw : "",
      preset: DEFAULT_COLORS[key],
    });
  }

  /**
   * The dots, which may have one colour of their own (P-13).
   *
   * Here rather than under the design, where it belongs by subject: every
   * colour of the card is in this panel, and a colour outside it would be the
   * only one without a swatch and a wheel - ha-form has no row that carries
   * both those and the text field a theme variable needs (C-1).
   */
  private _renderDotColor(): TemplateResult {
    const raw = (this._flat as FlatRecord | undefined)?.dot_color;
    const own = typeof raw === "string" && raw.trim() !== "";
    const label = localize("editor.dot_color", this.hass);
    return html`
      ${this._group(localize("editor.colors_dots", this.hass))}
      <label class="switch">
        <input
          type="checkbox"
          .checked=${!own}
          @change=${(ev: Event) => {
            const follow = (ev.target as HTMLInputElement).checked;
            if (follow && own) this._lastDotColor = raw as string;
            this._setFlat("dot_color", follow ? "" : (this._lastDotColor ?? DOT_COLOR_SEED));
          }}
        />
        <span>${localize("editor.dot_color_follow", this.hass)}</span>
      </label>
      ${
        own
          ? this._colorRow({
              id: "flat:dot_color",
              label,
              name: label,
              value: raw as string,
              // Only ever shown with a colour set, so the empty state the
              // preset stands for cannot come up here.
              preset: DOT_COLOR_SEED,
              // Emptied to type another one, the row must stay under the
              // fingers (P-13); the tick and this button clear the colour.
              required: true,
              onReset: () => {
                this._lastDotColor = raw as string;
                this._setFlat("dot_color", "");
              },
            })
          : nothing
      }
    `;
  }

  /**
   * The direction arrows red and green, or each in its direction's colour
   * (C-8). Ticked is the default and writes nothing; unticked writes
   * `direction`.
   */
  private _renderArrowColors(): TemplateResult {
    const raw = (this._flat as FlatRecord | undefined)?.color_arrows;
    return html`
      ${this._group(localize("editor.colors_arrows", this.hass))}
      <label class="switch">
        <input
          class="arrow-colors"
          type="checkbox"
          .checked=${raw !== "direction"}
          @change=${(ev: Event) => {
            const red = (ev.target as HTMLInputElement).checked;
            this._setFlat("color_arrows", red ? "" : "direction");
          }}
        />
        <span>${localize("editor.arrow_colors_red_green", this.hass)}</span>
      </label>
    `;
  }

  /** One row per PV source with an entity (PV-9, E-7); empty = its orange tone. */
  private _renderSourceColors(): TemplateResult | string {
    if ((this._flat as FlatRecord | undefined)?.solar_source !== "sources") return "";
    const rows = this._sourceRows();
    if (!rows.some((row) => nonEmpty(row.entity))) return "";
    return html`${this._group(localize("editor.solar_sources", this.hass))}
      ${rows.map((row, index) => {
        if (!nonEmpty(row.entity)) return nothing;
        const name = this._sourceName(row);
        return this._colorRow({
          id: `source:${index}`,
          label: name,
          name,
          value: typeof row.color === "string" ? row.color : "",
          preset: this._sourcePreset(rows, index),
        });
      })}`;
  }

  /** One row per configured consumer. The preset is the palette colour that
   *  consumer would get anyway, so the swatch shows the list as it looks now. */
  private _renderConsumerColors(): TemplateResult {
    // A cleared list comes back as "" from the object selector, not as [] (REQ E-1).
    const raw = (this._flat as FlatRecord | undefined)?.consumers;
    // Numbered in the full list, entries the card skips included: the write
    // (_setConsumerColor) and the card's palette (config.ts) count that way,
    // and a count without them put every colour on the next consumer (C-4).
    const rows = (Array.isArray(raw) ? raw : [])
      .map((entry, index) => ({ entry, index }))
      .filter((row): row is { entry: Record<string, unknown>; index: number } =>
        isRecord(row.entry),
      );
    if (rows.every(({ entry }) => isRestRow(entry) && !isRecord(entry.indicators))) return html``;
    const palette = DEFAULT_CONSUMER_PALETTE;
    let rests = 0;
    return html`
      ${this._group(localize("editor.colors_consumers", this.hass))}
      ${rows.map(({ entry, index }) => {
        const rest = isRestRow(entry);
        if (rest) rests++;
        const name = rest
          ? (this._restView(entry).name as string | undefined) || localize("list.rest", this.hass)
          : (typeof entry.name === "string" && entry.name.trim()) ||
            (typeof entry.entity === "string" ? entry.entity : `#${index + 1}`);
        const own = typeof entry.color === "string" ? entry.color : "";
        // The rest's own colour is the node row above; the palette skips it (C-4, L-21).
        const consumerColor = rest
          ? this._restColour() || DEFAULT_COLORS.rest
          : own || palette[(index - rests) % palette.length];
        // Ring and bars have a colour of their own, empty = the consumer's
        // (REQ L-20); only for a slot that is there. The fill is the mark.
        const view = consumerView(entry);
        const extras = isRecord(view.indicators) ? view.indicators : {};
        const slots = (["ring", "bar_top", "bar_bottom"] as const).filter((slot) => {
          const one = extras[slot];
          return isRecord(one) && nonEmpty(one.entity);
        });
        return html`${
          rest
            ? nothing
            : this._colorRow({
                id: `consumer:${index}`,
                label: name,
                name,
                value: own,
                preset: consumerColor,
              })
        }${slots.map((slot) => {
          const one = extras[slot] as Record<string, unknown>;
          const text = `${name} · ${localize(`editor.indicator_${slot}`, this.hass)}`;
          return this._colorRow({
            id: `indicator:${index}:${slot}`,
            label: text,
            name: text,
            value: typeof one.color === "string" ? one.color : "",
            preset: consumerColor,
          });
        })}`;
      })}
    `;
  }

  /**
   * The gradient behind the battery's fill. The card refuses a list that does
   * not run from 0 to 100 (REQ C-3), so the two ends are fixed here: their
   * colour is editable, their percentage is not, and neither can be removed.
   */
  private _renderSocStops(): TemplateResult {
    const stops = this._socStops();
    if (!stops) {
      // Rows for stops that are not stops would show colours the card does not
      // paint, and the first edit would overwrite what the YAML says (issue #19).
      return html`
        ${this._group(localize("editor.colors_soc", this.hass))}
        <p class="hint">${localize("editor.yaml_only", this.hass)}</p>
      `;
    }
    const last = stops.length - 1;
    return html`
      ${this._group(localize("editor.colors_soc", this.hass))}
      ${stops.map((stop, index) => {
        const fixed = index === 0 || index === last;
        return this._colorRow({
          id: `stop:${index}`,
          label: `${stop.at} %`,
          name: html`
            <span class="at">
              ${
                fixed
                  ? html`<span class="fixed">${stop.at}</span>`
                  : html`<input
                      class="percent"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      .value=${String(stop.at)}
                      aria-label=${localize("editor.color_at", this.hass)}
                      @change=${(ev: Event) => {
                        // On commit, not while typing (rule 7): a value kept at
                        // its neighbour is shown as it is written.
                        const input = ev.target as HTMLInputElement;
                        const kept = this._setStopAt(index, Number(input.value));
                        if (kept !== undefined) input.value = String(kept);
                      }}
                    />`
              }
              <span class="unit">%</span>
            </span>
          `,
          value: stop.color,
          preset: stop.color,
          // A stop without a colour is none (C-3), and there is no default to
          // go back to - so no button for it either.
          required: true,
          trail: fixed
            ? undefined
            : html`<button
                class="reset"
                title=${localize("editor.color_remove", this.hass)}
                aria-label=${localize("editor.color_remove", this.hass)}
                @click=${() => this._removeStop(index)}
              >
                <ha-icon icon="mdi:close"></ha-icon>
              </button>`,
        });
      })}
      <button class="add" @click=${this._addStop}>
        <ha-icon icon="mdi:plus"></ha-icon>${localize("editor.color_add_stop", this.hass)}
      </button>
    `;
  }

  /**
   * The shared row: swatch, what it belongs to, the value, and the CSS field
   * folded away underneath. A plain input of our own - Home Assistant removed
   * <ha-textfield>, and the row unfolded to nothing (E-7). `required`: the
   * colour cannot be empty; an emptied field writes nothing and shows the
   * colour that holds once it is left.
   */
  private _colorRow(opts: {
    id: string;
    label: string;
    name: string | TemplateResult;
    value: string;
    preset: string;
    trail?: TemplateResult;
    required?: boolean;
    onReset?: () => void;
  }): TemplateResult {
    const { id, label, name, value, preset, trail, required } = opts;
    const onReset = opts.onReset ?? (required ? undefined : () => this._applyColor(id, ""));
    const open = this._openColors.has(id);
    const picking = this._picker?.id === id;
    const fieldId = `color-field-${id.replace(":", "-")}`;
    // The swatch shows what the card paints: the configured value where there is
    // one, otherwise the default the empty field stands for. While the wheel is
    // being dragged it shows that instead, so the colour follows the thumb.
    const hex = picking
      ? hsvToHex((this._picker as { hsv: Hsv }).hsv)
      : (swatchHex(value || preset, this._probe) ?? UNREADABLE);
    return html`
      <div class="color ${open ? "open" : ""} ${picking ? "picking" : ""}">
        <div class="head">
          <button
            class="swatch"
            data-key=${id}
            style="background:${hex}"
            aria-label=${`${label} - ${localize("editor.color_pick", this.hass)}`}
            aria-haspopup="dialog"
            aria-expanded=${picking ? "true" : "false"}
            @click=${() => this._togglePicker(id, hex)}
          ></button>
          <span class="name">${name}</span>
          <span class="css">${value || localize("editor.color_default", this.hass)}</span>
          <button
            class="more"
            aria-expanded=${open ? "true" : "false"}
            aria-controls=${fieldId}
            @click=${() => this._toggleColor(id)}
          >
            ${localize("editor.color_css", this.hass)} ${open ? "\u25b4" : "\u25be"}
          </button>
          ${trail ?? ""}
        </div>
        ${picking ? this._renderPicker(hex) : ""}
        <div class="body" id=${fieldId} ?hidden=${!open}>
          <input
            class="css-input"
            type="text"
            autocapitalize="off"
            autocomplete="off"
            spellcheck="false"
            aria-label=${label}
            placeholder=${preset}
            .value=${value}
            @input=${(ev: Event) => {
              const typed = (ev.target as HTMLInputElement).value;
              if (required && typed.trim() === "") return;
              this._applyColor(id, typed);
            }}
            @focus=${() => {
              this._colorBefore = value;
            }}
            @change=${(ev: Event) => {
              const input = ev.target as HTMLInputElement;
              if (!required || input.value.trim() !== "") {
                this._colorBefore = input.value;
                return;
              }
              // Deleted character by character, "#" was written on the way.
              const before = this._colorBefore ?? value;
              input.value = before;
              if (before !== value) this._applyColor(id, before);
            }}
          />
          ${
            onReset
              ? html`<button
                  class="reset"
                  ?disabled=${value === ""}
                  title=${localize("editor.color_reset", this.hass)}
                  aria-label=${localize("editor.color_reset", this.hass)}
                  @click=${onReset}
                >
                  <ha-icon icon="mdi:backup-restore"></ha-icon>
                </button>`
              : nothing
          }
        </div>
      </div>
    `;
  }

  /** The wheel itself: a saturation/value field over a hue strip. */
  private _renderPicker(hex: string): TemplateResult {
    const { h, s: sat, v } = (this._picker as { hsv: Hsv }).hsv;
    return html`
      <div
        class="picker"
        role="dialog"
        aria-label=${localize("editor.color_pick", this.hass)}
        @keydown=${this._pickerKeydown}
      >
        <div
          class="sv"
          tabindex="0"
          role="group"
          aria-label=${localize("editor.color_sv", this.hass)}
          style="--hue:${h}"
          @pointerdown=${(ev: PointerEvent) => this._drag(ev, "sv")}
        >
          <span class="knob" style="left:${sat * 100}%;top:${(1 - v) * 100}%"></span>
        </div>
        <div
          class="hue"
          tabindex="0"
          role="slider"
          aria-label=${localize("editor.color_hue", this.hass)}
          aria-valuemin="0"
          aria-valuemax="360"
          aria-valuenow=${Math.round(h)}
          @pointerdown=${(ev: PointerEvent) => this._drag(ev, "hue")}
        >
          <span class="knob" style="left:${(h / 360) * 100}%"></span>
        </div>
        <div class="foot">
          <span class="chip" style="background:${hex}"></span>
          ${
            this._pickerMode === "hex"
              ? html`<input
                  class="hex"
                  type="text"
                  spellcheck="false"
                  .value=${hex}
                  aria-label=${localize("editor.color_hex", this.hass)}
                  @change=${this._hexTyped}
                />`
              : html`<code class="reading">${hex}</code>`
          }
          <div class="modes" role="group" aria-label=${localize("editor.color_mode", this.hass)}>
            ${(["hex", "rgb", "hsl"] as const).map(
              (mode) => html`<button
                class="mode"
                aria-pressed=${this._pickerMode === mode ? "true" : "false"}
                @click=${() => {
                  this._pickerMode = mode;
                }}
              >
                ${mode.toUpperCase()}
              </button>`,
            )}
          </div>
        </div>
        ${this._pickerMode === "hex" ? "" : this._renderChannels()}
        ${this._renderInUse()}
      </div>
    `;
  }

  /**
   * One slider and one number per channel - the other way people reach for a
   * colour, and the one the native picker offered before it had to go.
   */
  private _renderChannels(): TemplateResult {
    const hsv = (this._picker as { hsv: Hsv }).hsv;
    const rgb = this._pickerMode === "rgb";
    const hsl = hsvToHsl(hsv);
    const channels: Array<{ key: string; label: string; value: number; max: number }> = rgb
      ? (() => {
          const parsed = /^#(..)(..)(..)$/.exec(hsvToHex(hsv));
          const [r, g, b] = parsed
            ? [1, 2, 3].map((i) => Number.parseInt(parsed[i], 16))
            : [0, 0, 0];
          return [
            { key: "r", label: "R", value: r, max: 255 },
            { key: "g", label: "G", value: g, max: 255 },
            { key: "b", label: "B", value: b, max: 255 },
          ];
        })()
      : [
          { key: "h", label: "H", value: Math.round(hsl.h), max: 360 },
          { key: "s", label: "S", value: Math.round(hsl.s * 100), max: 100 },
          { key: "l", label: "L", value: Math.round(hsl.l * 100), max: 100 },
        ];

    return html`
      <div class="channels">
        ${channels.map(
          (channel) => html`
            <label class="channel">
              <span class="tag">${channel.label}</span>
              <input
                class="range"
                type="range"
                min="0"
                max=${channel.max}
                step="1"
                .value=${String(channel.value)}
                @input=${(ev: Event) =>
                  this._setChannel(
                    channel.key,
                    Number((ev.target as HTMLInputElement).value),
                    false,
                  )}
                @change=${(ev: Event) =>
                  this._setChannel(
                    channel.key,
                    Number((ev.target as HTMLInputElement).value),
                    true,
                  )}
              />
              <input
                class="number"
                type="number"
                min="0"
                max=${channel.max}
                step="1"
                .value=${String(channel.value)}
                @change=${(ev: Event) =>
                  this._setChannel(
                    channel.key,
                    Number((ev.target as HTMLInputElement).value),
                    true,
                  )}
              />
            </label>
          `,
        )}
      </div>
    `;
  }

  /** `commit` separates dragging from letting go: the wheel repaints all the
   *  way along, the configuration is written once at the end. */
  private _setChannel(key: string, value: number, commit: boolean): void {
    if (!this._picker || !Number.isFinite(value)) return;
    const hsv = this._picker.hsv;
    let next: Hsv;
    if (key === "r" || key === "g" || key === "b") {
      const parsed = /^#(..)(..)(..)$/.exec(hsvToHex(hsv));
      const rgb = parsed ? [1, 2, 3].map((i) => Number.parseInt(parsed[i], 16)) : [0, 0, 0];
      rgb["rgb".indexOf(key)] = Math.min(255, Math.max(0, Math.round(value)));
      const hex = `#${rgb.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
      // Keep the hue on screen: #000000 and #ffffff carry none of their own.
      next = hexToHsv(hex, hsv.h);
    } else {
      const hsl = hsvToHsl(hsv);
      const clamped = Math.max(0, value);
      if (key === "h") hsl.h = Math.min(360, clamped) % 360;
      if (key === "s") hsl.s = Math.min(100, clamped) / 100;
      if (key === "l") hsl.l = Math.min(100, clamped) / 100;
      next = { ...hslToHsv(hsl), h: hsl.h };
    }
    this._picker = { id: this._picker.id, hsv: next };
    if (commit) this._commitPicker();
  }

  /**
   * The colours this card already uses, as one click each. Two air conditioners
   * are meant to share a blue, and typing the same value twice is how they end
   * up almost sharing one.
   */
  private _renderInUse(): TemplateResult {
    const used = this._coloursInUse();
    if (used.length === 0) return html``;
    return html`
      <div class="used">
        <span class="cap">${localize("editor.color_used", this.hass)}</span>
        <div class="chips">
          ${used.map(
            (entry) => html`<button
              class="chip"
              style="background:${entry.hex}"
              title=${entry.value}
              aria-label=${entry.value}
              @click=${() => this._takeColour(entry.value, entry.hex)}
            ></button>`,
          )}
        </div>
      </div>
    `;
  }

  /** Deduplicated by what they resolve to - five greys that look alike are one
   *  suggestion, and the notation of the first one wins. */
  private _coloursInUse(): Array<{ value: string; hex: string }> {
    const flat = (this._flat ?? {}) as FlatRecord;
    const out: Array<{ value: string; hex: string }> = [];
    const seen = new Set<string>();
    const add = (value: unknown): void => {
      if (typeof value !== "string" || value.trim() === "") return;
      const hex = swatchHex(value, this._probe);
      if (!hex || seen.has(hex)) return;
      seen.add(hex);
      out.push({ value, hex });
    };

    for (const key of COLOR_KEYS) add(flat[`color_${key}`] ?? DEFAULT_COLORS[key]);
    const consumers = Array.isArray(flat.consumers) ? flat.consumers : [];
    // The rest's colour is among the node colours above; it takes no palette place (C-4, L-21).
    let skipped = 0;
    consumers.forEach((entry, index) => {
      if (isRestRow(entry)) skipped++;
      if (!isRecord(entry) || isRestRow(entry)) return;
      add(
        entry.color ??
          DEFAULT_CONSUMER_PALETTE[(index - skipped) % DEFAULT_CONSUMER_PALETTE.length],
      );
    });
    if (flat.solar_source === "sources") {
      const sources = this._sourceRows();
      sources.forEach((row, index) => {
        if (nonEmpty(row.entity))
          add(nonEmpty(row.color) ? row.color : this._sourcePreset(sources, index));
      });
    }
    for (const stop of this._socStops() ?? []) add(stop.color);
    // No cut: a card with a dozen consumers pushed the last of them out of a
    // list that claims to show what the card uses. Repeats are already gone,
    // and the palette cycles, so the list stays short by itself; an extreme
    // configuration scrolls (.used .chips) instead of losing colours.
    return out;
  }

  /** A suggestion is taken as written, so a theme variable stays one. */
  private _takeColour(value: string, hex: string): void {
    if (!this._picker) return;
    this._picker = { id: this._picker.id, hsv: hexToHsv(hex, this._picker.hsv.h) };
    this._applyColor(this._picker.id, value);
  }

  private _hexTyped = (ev: Event): void => {
    const input = ev.target as HTMLInputElement;
    const hex = swatchHex(input.value);
    if (!hex || !this._picker) {
      // Put back by hand, not by re-rendering: lit compares against the value it
      // last wrote, which has not changed, so it would leave the typed text
      // standing there looking accepted.
      if (this._picker) input.value = hsvToHex(this._picker.hsv);
      return;
    }
    this._picker = { id: this._picker.id, hsv: hexToHsv(hex, this._picker.hsv.h) };
    this._applyColor(this._picker.id, hex);
  };

  // -------------------------------------------------------------------------
  // Writing a colour back, wherever it belongs
  // -------------------------------------------------------------------------

  /** An empty value is no colour at all, not an empty one - that is what puts
   *  the default, theme variable and all, back in charge. */
  private _applyColor(id: string, value: string): void {
    const separator = id.indexOf(":");
    const kind = id.slice(0, separator);
    const rest = id.slice(separator + 1);
    if (kind === "flat") this._setFlat(rest, value);
    else if (kind === "node") this._setColor(rest as ColorKey, value);
    else if (kind === "consumer") this._setConsumerColor(Number(rest), value);
    else if (kind === "source") this._setSourceColor(Number(rest), value);
    else if (kind === "stop") this._setStopColor(Number(rest), value);
    else if (kind === "indicator") {
      const [index, slot] = rest.split(":");
      this._setIndicatorColor(Number(index), slot, value);
    }
  }

  /** A colour that is a field of its own rather than one of the colour sets. */
  private _setFlat(name: string, value: string): void {
    if (!this._flat) return;
    const next = value.trim() === "" ? undefined : value;
    this._emit({ ...(this._flat as FlatRecord), [name]: next } as FlatConfig);
  }

  private _setConsumerColor(index: number, value: string): void {
    if (!this._flat) return;
    const flat = this._flat as FlatRecord;
    const list = Array.isArray(flat.consumers) ? [...(flat.consumers as unknown[])] : [];
    if (!isRecord(list[index])) return;
    // Rebuilt without the key rather than with an empty one: an empty colour is
    // a colour, and the palette would stop being the fallback (REQ C-4).
    const { color: _previous, ...rest } = list[index] as Record<string, unknown>;
    list[index] = value.trim() === "" ? rest : { ...rest, color: value };
    this._emit({ ...flat, consumers: list } as FlatConfig);
  }

  private _setSourceColor(index: number, value: string): void {
    const rows = [...this._sourceRows()];
    if (!rows[index]) return;
    const { color: _previous, ...rest } = rows[index];
    rows[index] = value.trim() === "" ? rest : { ...rest, color: value };
    this._writeSources(rows);
  }

  /**
   * The colour of a ring or bar (REQ L-20). A consumer still in the old
   * spelling is written in the new form with it - a change to this consumer.
   */
  private _setIndicatorColor(index: number, slot: string, value: string): void {
    if (!this._flat) return;
    const flat = this._flat as FlatRecord;
    const list = Array.isArray(flat.consumers) ? [...(flat.consumers as unknown[])] : [];
    if (!isRecord(list[index])) return;
    const view = consumerView(list[index] as Record<string, unknown>);
    const extras = isRecord(view.indicators) ? { ...view.indicators } : {};
    const one = isRecord(extras[slot]) ? (extras[slot] as Record<string, unknown>) : undefined;
    if (!one) return;
    const { color: _previous, ...kept } = one;
    extras[slot] = value.trim() === "" ? kept : { ...kept, color: value };
    list[index] = prune({ ...view, indicators: extras });
    this._emit({ ...flat, consumers: list } as FlatConfig);
  }

  /** The stops as they are, or the built-in gradient while none are configured.
   *  Undefined for a hand-typed list the rows cannot show - an unquoted `#` in
   *  YAML leaves a colour null - which stays in the YAML as it is (issue #19). */
  private _socStops(): SocStop[] | undefined {
    const raw = (this._flat as FlatRecord | undefined)?.soc_stops;
    if (raw === undefined || raw === null || raw === "") {
      return DEFAULT_SOC_STOPS.map((stop) => ({ ...stop }));
    }
    const readable =
      Array.isArray(raw) &&
      raw.length >= 2 &&
      raw.every(
        (stop) =>
          isRecord(stop) &&
          typeof stop.at === "number" &&
          Number.isFinite(stop.at) &&
          nonEmpty(stop.color),
      );
    return readable ? (raw as SocStop[]) : undefined;
  }

  private _writeStops(stops: SocStop[]): void {
    if (!this._flat) return;
    this._emit({ ...(this._flat as FlatRecord), soc_stops: stops } as FlatConfig);
  }

  private _setStopColor(index: number, value: string): void {
    // A stop without a colour is not a stop the card accepts (C-3).
    const stops = this._socStops();
    if (value.trim() === "" || !stops) return;
    this._writeStops(stops.map((s, i) => (i === index ? { ...s, color: value } : s)));
  }

  /** Percentages stay in order: the card refuses a list that runs backwards. */
  /** Returns the percentage written, or undefined when nothing was. */
  private _setStopAt(index: number, at: number): number | undefined {
    const stops = this._socStops();
    if (!stops || !Number.isFinite(at) || index <= 0 || index >= stops.length - 1) return undefined;
    const low = stops[index - 1].at;
    const high = stops[index + 1].at;
    const clamped = Math.min(high, Math.max(low, Math.round(at)));
    this._writeStops(stops.map((s, i) => (i === index ? { ...s, at: clamped } : s)));
    return clamped;
  }

  private _removeStop(index: number): void {
    const stops = this._socStops();
    // Two stops are the fewest a gradient can be made of (REQ C-3).
    if (!stops || stops.length <= 2 || index === 0 || index === stops.length - 1) return;
    this._remapColors("stop", (i) => (i < index ? i : i === index ? undefined : i - 1));
    this._writeStops(stops.filter((_, i) => i !== index));
  }

  private _addStop = (): void => {
    const stops = this._socStops();
    if (!stops) return;
    const last = stops.length - 1;
    // Halfway into the widest gap, so a new stop never lands on top of another.
    let at = 50;
    let index = last;
    let widest = -1;
    for (let i = 1; i <= last; i++) {
      const gap = stops[i].at - stops[i - 1].at;
      if (gap > widest) {
        widest = gap;
        index = i;
        at = Math.round((stops[i].at + stops[i - 1].at) / 2);
      }
    }
    const next = [...stops];
    next.splice(index, 0, { at, color: stops[index].color });
    this._remapColors("stop", (i) => (i < index ? i : i + 1));
    this._writeStops(next);
  };

  private _togglePicker(id: string, hex: string): void {
    if (this._picker?.id === id) {
      this._picker = undefined;
      return;
    }
    // The hue of a grey is arbitrary; keeping the one on screen stops the strip
    // from jumping to red the moment someone drags the value down to black.
    this._picker = { id, hsv: hexToHsv(hex, this._picker?.hsv.h ?? 0) };
  }

  /**
   * Dragging on the field or the strip. The pointer is captured so the value
   * keeps following it outside the element, every event is kept to ourselves so
   * the surrounding dialog never sees a stray click, and the configuration is
   * written once on release rather than on every pixel.
   */
  private _drag(ev: PointerEvent, kind: "sv" | "hue"): void {
    const target = ev.currentTarget as HTMLElement;
    ev.preventDefault();
    ev.stopPropagation();
    target.setPointerCapture?.(ev.pointerId);

    const apply = (move: PointerEvent) => {
      if (!this._picker) return;
      const box = target.getBoundingClientRect();
      const x = box.width ? Math.min(1, Math.max(0, (move.clientX - box.left) / box.width)) : 0;
      const y = box.height ? Math.min(1, Math.max(0, (move.clientY - box.top) / box.height)) : 0;
      const hsv = this._picker.hsv;
      this._picker = {
        id: this._picker.id,
        // A grey has no hue to move and a black has no hue to show: dragging the
        // strip would do visibly nothing, which reads as a broken control. Asking
        // for a hue is asking for a colour, so the other two axes come along.
        hsv:
          kind === "hue"
            ? { h: x * 360, s: hsv.s || 1, v: hsv.v || 1 }
            : { ...hsv, s: x, v: 1 - y },
      };
    };

    const stop = () => {
      target.removeEventListener("pointermove", apply);
      target.removeEventListener("pointerup", stop);
      target.removeEventListener("pointercancel", stop);
      this._commitPicker();
    };
    target.addEventListener("pointermove", apply);
    target.addEventListener("pointerup", stop);
    target.addEventListener("pointercancel", stop);
    apply(ev);
  }

  /** Arrow keys move the same two axes; Escape puts the wheel away. */
  private _pickerKeydown(ev: KeyboardEvent): void {
    if (ev.key === "Escape") {
      this._picker = undefined;
      ev.stopPropagation();
      return;
    }
    if (!this._picker) return;
    const onHue = (ev.target as HTMLElement).classList.contains("hue");
    const step = ev.shiftKey ? 10 : 1;
    const hsv = { ...this._picker.hsv };
    switch (ev.key) {
      case "ArrowLeft":
        if (onHue) hsv.h -= step;
        else hsv.s -= step / 100;
        break;
      case "ArrowRight":
        if (onHue) hsv.h += step;
        else hsv.s += step / 100;
        break;
      case "ArrowUp":
        if (onHue) return;
        hsv.v += step / 100;
        break;
      case "ArrowDown":
        if (onHue) return;
        hsv.v -= step / 100;
        break;
      default:
        return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    this._picker = {
      id: this._picker.id,
      hsv: {
        h: ((hsv.h % 360) + 360) % 360,
        s: Math.min(1, Math.max(0, onHue ? hsv.s || 1 : hsv.s)),
        v: Math.min(1, Math.max(0, onHue ? hsv.v || 1 : hsv.v)),
      },
    };
    this._commitPicker();
  }

  private _commitPicker(): void {
    if (this._picker) this._applyColor(this._picker.id, hsvToHex(this._picker.hsv));
  }

  private _toggleColor(id: string): void {
    const next = new Set(this._openColors);
    if (!next.delete(id)) next.add(id);
    this._openColors = next;
  }

  render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config || !this._flat) return nothing;
    return html`${
      this._held
        ? html`<p class="field-note held-note" role="alert">
            ${localize("editor.held", this.hass, { message: this._held })}
          </p>`
        : nothing
    }${this._renderBody()}`;
  }

  private _renderBody(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config || !this._flat) return nothing;
    // What the card would use instead of what is typed, said at the field -
    // worked out once per configuration, not on every state update.
    if (this._notesFor !== this._config) {
      this._notesFor = this._config;
      this._notes = this._notesOf(this._config);
    }
    const all = schema(this.hass, this._flat as FlatRecord);
    // The consumers have their own panel where the object selector used to be,
    // and the colours, last, one of theirs. All form pieces carry the same
    // data, so any one of them may report any field.
    const slot = all.findIndex((item) => item.name === CONSUMERS_SLOT);
    return html`${this._renderPieces(all.slice(0, slot))}${this._renderConsumers()}${this._renderPieces(
      all.slice(slot + 1),
    )}${this._renderColors()}`;
  }

  /** What the card uses instead of what was typed, per form field (E-1). */
  private _notes = new Map<string, string>();
  private _notesFor?: RawConfig;

  private _notesOf(config: RawConfig): Map<string, string> {
    const found: ConfigNote[] = [];
    try {
      normalizeConfig(config, this.hass, found);
    } catch {
      // A configuration the card refuses shows HA's error card; nothing to add.
    }
    // A limit says more than an order: the first note of a field stands.
    const firsts = found.filter(
      (note, i) => found.findIndex((other) => other.field === note.field) === i,
    );
    return new Map(
      firsts.flatMap((note): [string, string][] => {
        // A PV source's by its entity (PV-1): the form may hold an empty row
        // the YAML does not have, and the places would not match.
        const at = /^entities\.solar\[(\d+)\]\.kwp$/.exec(note.field);
        const source = at && (config.entities?.solar as unknown as unknown[])?.[Number(at[1])];
        const name = isRecord(source) ? `kwp:${source.entity}` : noteField(note.field);
        if (!name) return [];
        // Say what must hold, not what the card does about it (Markus 22.10.2026).
        const { min, max } = NUMBER_LIMITS[note.field.replace(/\[\d+\]/, "")] ?? { min: 0 };
        const key =
          note.reason === "order" ? `editor.note_order_${name}` : `editor.note_${note.reason}`;
        const text = localize(key, this.hass, { min, max: max ?? "" });
        return [[name, text === key ? localize("editor.note_order", this.hass) : text]];
      }),
    );
  }

  /**
   * One ha-form for a run of fields - cut after each field the card uses
   * another value for, with the note in red right under it (E-1,
   * 22.10.2026). The field keeps what was typed (rule 7).
   */
  private _form(items: readonly Record<string, unknown>[]): TemplateResult {
    const out: TemplateResult[] = [];
    let run: Record<string, unknown>[] = [];
    for (const item of items) {
      run.push(item);
      // Cut after every field that may get a note, noted now or not: the
      // forms stay the same while typing, and the field typed keeps its
      // element and its focus when a note appears (rule 7).
      const names = fieldNames(item);
      if (!names.some((name) => NOTABLE.has(name))) continue;
      const noted = names.filter((name) => this._notes.has(name));
      // The form and its notes as one piece: a note that comes or goes must
      // not shift the forms after it - Lit draws this list by position, and
      // a shifted form was rebuilt under the field being typed in (rule 7,
      // two bug hunts 23.11.2026: focus gone after the first digit).
      out.push(
        html`${this._haForm(run)}${noted.map(
          (name) => html`<p class="field-note" role="note">${this._notes.get(name)}</p>`,
        )}`,
      );
      run = [];
    }
    if (run.length > 0 || out.length === 0) out.push(this._haForm(run));
    return html`${out}`;
  }

  private _haForm(items: readonly Record<string, unknown>[]): TemplateResult {
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${this._shownFlat()}
        .schema=${items}
        .computeLabel=${this._label}
        .computeHelper=${this._helper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  /**
   * A run of schema items: plain fields go into one ha-form, each group becomes
   * a panel of our own that builds its form on first unfolding (REQ E-3,
   * EL-I2) - at every depth, so a red note always stands right under its field
   * (E-1) and an open group is known to be open. The groups are flattened: the
   * form inside reads and reports the same flat data the whole schema did.
   *
   * Named, not by place: a group that comes or goes must not make Lit build
   * the ones after it anew (E-3).
   */
  private _renderPieces(items: readonly Record<string, unknown>[], level = 3): TemplateResult {
    const pieces: {
      key: string;
      group?: Record<string, unknown>;
      fields: Record<string, unknown>[];
    }[] = [];
    for (const item of items) {
      const last = pieces[pieces.length - 1];
      if (item.type === "expandable")
        pieces.push({ key: String(item.name), group: item, fields: [] });
      else if (last && !last.group) last.fields.push(item);
      else pieces.push({ key: `after:${last?.key ?? ""}`, fields: [item] });
    }
    return html`${repeat(
      pieces,
      (piece) => piece.key,
      (piece) => (piece.group ? this._renderGroup(piece.group, level) : this._form(piece.fields)),
    )}`;
  }

  /**
   * What is inside a group: its fields and sub-groups - or, for the quick
   * buttons, one form per part under a heading of its own. HA's checkboxes
   * keep their look when only `disabled` changes, until the pointer passes
   * over them; a new form draws them as they are (Markus 21.10.2026,
   * smoothing locked without power).
   */
  private _renderInside(item: Record<string, unknown>, level: number): unknown {
    const parts = item.parts as Record<string, unknown>[] | undefined;
    if (!parts) return this._renderPieces(item.schema as Record<string, unknown>[], level + 1);
    // Each part framed, its name on the frame: plain headings between the
    // fields did not read as three groups (Markus 22.10.2026).
    return parts.map(
      (part) => html`<fieldset class="part">
        <legend class="part-title">${part.title}</legend>
        ${part.notice ? html`<p class="section-notice" role="note">${part.notice}</p>` : nothing}
        ${keyed(lockKey(part.schema), this._form(part.schema as Record<string, unknown>[]))}
      </fieldset>`,
    );
  }

  private _renderGroup(item: Record<string, unknown>, level: number): TemplateResult {
    const name = String(item.name);
    const built = this._builtSections.has(name);
    // ha-form-expandable put the group's own help above its fields.
    const help = localize(`editor_help.${name}`, this.hass);
    const description = help === `editor_help.${name}` ? "" : help;
    return html`
      <ha-expansion-panel
        outlined
        class=${level === 3 ? "section" : "fold"}
        data-section=${name}
        .expanded=${this._openPanels.has(name)}
        @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => this._panelToggled(name, ev)}
        @expanded-will-change=${(ev: CustomEvent<{ expanded: boolean }>) => {
          // Before the panel measures its content, so it unfolds to full height.
          if (ev.target !== ev.currentTarget || !ev.detail.expanded || built) return;
          this._builtSections = new Set([...this._builtSections, name]);
        }}
      >
        <div slot="header" role="heading" aria-level=${level}>${item.title}</div>
        <div class="section-content">
          ${description ? html`<p class="section-description">${description}</p>` : nothing}
          ${built ? this._renderInside(item, level) : nothing}
          ${built && name === "entities_solar" ? this._renderSources() : nothing}
        </div>
      </ha-expansion-panel>
    `;
  }

  // --- PV sources (PV-1, PV-3, PV-9) -------------------------------------------

  /** The sources as the form holds them, half-filled ones included. */
  private _sourceRows(): SourceFormRow[] {
    const raw = (this._flat as FlatRecord | undefined)?.solar_sources;
    return Array.isArray(raw) ? (raw as SourceFormRow[]) : [];
  }

  private _writeSources(rows: SourceFormRow[]): void {
    if (!this._flat) return;
    this._emit({ ...(this._flat as FlatRecord), solar_sources: rows } as FlatConfig);
  }

  /** What a source is called: its name, its sensor's, or the sensor. YAML may hold anything (#19). */
  private _sourceName(row: SourceFormRow): string {
    const entity = nonEmpty(row.entity) ? row.entity : "";
    const friendly = this.hass?.states?.[entity]?.attributes?.friendly_name;
    return (
      (nonEmpty(row.name) && row.name.trim()) ||
      (typeof friendly === "string" && friendly) ||
      entity ||
      localize("editor.source_new", this.hass)
    );
  }

  /** The tone the card gives a source without a colour of its own (PV-10): by
   *  its place among those written - a row without an entity is not. */
  private _sourcePreset(rows: readonly SourceFormRow[], index: number): string {
    const at = rows.slice(0, index).filter((row) => nonEmpty(row.entity)).length;
    return SOLAR_PALETTE[at % SOLAR_PALETTE.length];
  }

  /** A new row stays in the form until it has an entity; the YAML only gets it then (E-1). */
  private _addSource = (): void => {
    const rows = this._sourceRows();
    const key = this._nextConsumerKey++;
    this._sourceKeys = [...this._keysFor(rows.length, this._sourceKeys), key];
    this._openEntry(key);
    this._writeSources([...rows, { excluded: false }]);
  };

  private _removeSource(index: number): void {
    this._remapColors("source", (i) => (i < index ? i : i === index ? undefined : i - 1));
    this._sourceKeys = this._sourceKeys.filter((_, i) => i !== index);
    this._writeSources(this._sourceRows().filter((_, i) => i !== index));
  }

  /**
   * The PV sources, right below the choice that brings them (PV-9): an entry
   * to unfold each, like the consumers, but no sorting - the card orders them
   * by power anyway (PV-7).
   */
  private _renderSources(): TemplateResult | typeof nothing {
    if ((this._flat as FlatRecord | undefined)?.solar_source !== "sources") return nothing;
    const t = (key: string) => localize(`editor.${key}`, this.hass);
    const rows = this._sourceRows();
    const keys = this._keysFor(rows.length, this._sourceKeys);
    return html`
      <div class="consumers sources">
        ${this._group(t("solar_sources"))}
        <p class="hint">${localize("editor_help.solar_sources", this.hass)}</p>
        ${repeat(
          rows,
          (_, index) => keys[index],
          (row, index) =>
            this._renderSource(row, index, keys[index], this._sourcePreset(rows, index)),
        )}
        <button class="add-consumer" type="button" @click=${this._addSource}>
          <ha-icon icon="mdi:plus"></ha-icon>${t("source_add")}
        </button>
        <p class="hint">${t("colors_hint")}</p>
      </div>
    `;
  }

  private _renderSource(
    row: SourceFormRow,
    index: number,
    key: number,
    preset: string,
  ): TemplateResult {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    const form = (schema: unknown[]) => html`<ha-form
      .hass=${this.hass}
      .data=${row}
      .schema=${schema}
      .computeLabel=${this._sourceLabel}
      .computeHelper=${this._sourceHelper}
      @value-changed=${(ev: CustomEvent<{ value: SourceFormRow }>) => {
        ev.stopPropagation();
        const next = [...this._sourceRows()];
        next[index] = ev.detail.value;
        this._writeSources(next);
      }}
    ></ha-form>`;
    // Cut after the peak power, which may get a note - noted now or not, so
    // the forms stay the same while typing (rule 7).
    const fields = sourceSchema();
    const cut = fields.findIndex((f) => f.name === "kwp") + 1;
    const note = this._notes.get(`kwp:${row.entity}`);
    return html`
      <ha-expansion-panel
        outlined
        class="source-entry"
        .expanded=${this._openConsumers.has(key)}
        @expanded-will-change=${(ev: CustomEvent<{ expanded: boolean }>) => this._buildEntry(key, ev)}
        @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => this._entryToggled(key, ev)}
      >
        <div slot="header" class="consumer-head">
          <ha-icon
            class="consumer-icon"
            icon=${nonEmpty(row.icon) ? row.icon : "mdi:solar-power"}
            style="color:${nonEmpty(row.color) ? row.color : preset}"
          ></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">${this._sourceName(row)}</span>
            ${nonEmpty(row.entity) ? html`<small>${row.entity}</small>` : nothing}
          </span>
          ${this._removeButton(t("source_remove"), () => this._removeSource(index))}
        </div>
        ${
          this._builtConsumers.has(key)
            ? html`<div class="entry-body">
                ${form(fields.slice(0, cut))}${
                  note ? html`<p class="field-note" role="note">${note}</p>` : nothing
                }${form(fields.slice(cut))}
              </div>`
            : nothing
        }
      </ha-expansion-panel>
    `;
  }

  private _sourceLabel = (item: { name: string }): string =>
    localize(`editor.pv_source_${item.name}`, this.hass);

  private _sourceHelper = (item: { name: string }): string => {
    const key = `editor_help.pv_source_${item.name}`;
    const text = localize(key, this.hass);
    return text === key ? "" : text;
  };

  // --- consumers (REQ E-4, L-15) -----------------------------------------------

  /** The entries as the form holds them, half-filled ones included. */
  private _consumerRows(): unknown[] {
    const raw = (this._flat as FlatRecord | undefined)?.consumers;
    return Array.isArray(raw) ? raw : [];
  }

  /** Keys in step with the rows; a list from outside starts a fresh set. */
  private _keysFor(count: number, keys = this._consumerKeys): number[] {
    while (keys.length < count) keys.push(this._nextConsumerKey++);
    if (keys.length > count) keys.length = count;
    return keys;
  }

  /** An entry about to unfold: built before the panel measures it (REQ E-3, EL-I2). */
  private _buildEntry(key: number, ev: CustomEvent<{ expanded: boolean }>): void {
    if (ev.target !== ev.currentTarget || !ev.detail.expanded) return;
    if (this._builtConsumers.has(key)) return;
    this._builtConsumers = new Set([...this._builtConsumers, key]);
  }

  /** Nested panels bubble theirs too; only this entry's own counts. */
  private _entryToggled(key: number, ev: CustomEvent<{ expanded: boolean }>): void {
    if (ev.target !== ev.currentTarget) return;
    const next = new Set(this._openConsumers);
    if (ev.detail.expanded) next.add(key);
    else next.delete(key);
    this._openConsumers = next;
  }

  /** Opened from code, so the panel announces nothing: built here, and kept
   *  when it is folded like any other (REQ E-3). */
  private _openEntry(key: number): void {
    this._openConsumers = new Set([...this._openConsumers, key]);
    if (!this._builtConsumers.has(key))
      this._builtConsumers = new Set([...this._builtConsumers, key]);
  }

  private _removeButton(label: string, remove: () => void): TemplateResult {
    return html`<button
      class="remove"
      type="button"
      aria-label=${label}
      title=${label}
      @click=${(ev: Event) => {
        ev.stopPropagation();
        remove();
      }}
      @keydown=${(ev: Event) => {
        // The panel header treats Enter and Space as "toggle" and cancels
        // them; kept here they press the button instead.
        ev.stopPropagation();
      }}
    >
      <ha-icon icon="mdi:close"></ha-icon>
    </button>`;
  }

  private _writeConsumers(rows: unknown[], keys: number[]): void {
    if (!this._flat) return;
    this._followKeys(keys);
    this._consumerKeys = keys;
    this._emit({ ...(this._flat as FlatRecord), consumers: rows } as FlatConfig);
  }

  private _renderConsumers(): TemplateResult {
    const t = (key: string) => localize(`editor.${key}`, this.hass);
    const rows = this._consumerRows();
    const keys = this._keysFor(rows.length);
    // The palette skips the rest entry, as the card does (C-4, L-21).
    let rests = 0;
    const items = rows.map((row, index) => {
      const rest = isRestRow(row);
      if (rest) rests++;
      // Only the first rest entry counts; a further one, or a type this
      // version does not know, is shown as skipped (L-21).
      const ignored = isRecord(row) && row.type !== undefined && !(rest && rests === 1);
      return { row, index, key: keys[index], colour: index - rests, ignored };
    });
    return html`
      <ha-expansion-panel
        outlined
        class="consumers-panel"
        .expanded=${this._openPanels.has("consumers")}
        @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => this._panelToggled("consumers", ev)}
      >
        <div slot="header" role="heading" aria-level="3">${t("consumers")}</div>
        <div class="consumers">
          <p class="hint">${localize("editor_help.consumers_list", this.hass)}</p>
          ${this._renderHeldWarning(rows)}
          <ha-sortable handle-selector=".handle" @item-moved=${this._moveConsumer}>
            <div class="consumer-list">
              ${repeat(
                items,
                (item) => item.key,
                (item) =>
                  item.ignored
                    ? this._renderIgnored(item.row as Record<string, unknown>, item.index)
                    : isRestRow(item.row)
                      ? this._renderRest(item.row as Record<string, unknown>, item.index, item.key)
                      : this._renderConsumer(item.row, item.index, item.key, item.colour),
              )}
            </div>
          </ha-sortable>
          <button class="add-consumer" type="button" @click=${this._addConsumer}>
            <ha-icon icon="mdi:plus"></ha-icon>${t("consumer_add")}
          </button>
          <p class="hint">${t("colors_hint")}</p>
        </div>
      </ha-expansion-panel>
    `;
  }

  /**
   * Held rows take their places of `max_consumers` first (REQ L-4, 29.10.2026);
   * once they fill it, no other consumer can appear - said here, not hidden.
   */
  private _renderHeldWarning(rows: readonly unknown[]): TemplateResult | typeof nothing {
    const limit = this._config?.max_consumers;
    if (typeof limit !== "number" || !Number.isFinite(limit)) return nothing;
    // Counted as the card reads them: an entity, and `always` or a condition
    // that is complete - an unfinished one is the standard (E-1).
    const seen = new Set<string>();
    const held = rows.filter((row) => {
      if (!isRecord(row) || !nonEmpty(row.entity) || seen.has(row.entity)) return false;
      seen.add(row.entity);
      const view = consumerView(row);
      if (view.show === "always") return true;
      const condition = cleanCondition(view.show, view.condition);
      return Boolean(condition?.entity && condition.operator && condition.value !== undefined);
    }).length;
    if (held < limit) return nothing;
    return html`<p class="hint warn">
      ${localize("editor_help.consumers_held_limit", this.hass, { held, limit })}
    </p>`;
  }

  private _renderConsumer(
    raw: unknown,
    index: number,
    key: number,
    colourIndex: number,
  ): TemplateResult {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    const row = isRecord(raw) ? raw : {};
    const entity = typeof row.entity === "string" ? row.entity : "";
    const friendly = this.hass?.states?.[entity]?.attributes?.friendly_name;
    const title =
      (typeof row.name === "string" && row.name.trim()) ||
      (typeof friendly === "string" && friendly) ||
      entity ||
      t("consumer_new");
    const view = consumerView(row);
    const extras = isRecord(view.indicators) ? view.indicators : {};
    // Two badges, each naming only what is set (Markus 09.11.2026): the
    // indicators with their kinds in brackets - "Indicator (ring)" - and,
    // below it, the extra values.
    const set = (slot: string) =>
      isRecord(extras[slot]) && nonEmpty((extras[slot] as Record<string, unknown>).entity);
    const kinds = [
      set("ring") ? t("badge_ring") : "",
      set("bar_top") || set("bar_bottom") ? t("badge_bars") : "",
      set("fill") ? t("badge_fill") : "",
    ].filter(Boolean);
    const badges = [
      kinds.length > 0
        ? `${t(kinds.length === 1 ? "badge_indicator" : "badge_indicators")} (${kinds.join(", ")})`
        : "",
      Array.isArray(extras.values) && extras.values.some((v) => isRecord(v) && nonEmpty(v.entity))
        ? t("values")
        : "",
    ].filter(Boolean);
    const palette = DEFAULT_CONSUMER_PALETTE;
    const colour =
      typeof row.color === "string" && row.color.trim() !== ""
        ? row.color
        : palette[colourIndex % palette.length];
    return html`
      <ha-expansion-panel
        outlined
        class="consumer"
        .expanded=${this._openConsumers.has(key)}
        @expanded-will-change=${(ev: CustomEvent<{ expanded: boolean }>) => this._buildEntry(key, ev)}
        @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => this._entryToggled(key, ev)}
      >
        <div slot="header" class="consumer-head">
          ${
            // HA loads its drag helper only for some views; without it the
            // entries move by buttons instead of silently not at all.
            this._moveControls(index)
          }
          <ha-icon
            class="consumer-icon"
            icon=${typeof row.icon === "string" && row.icon ? row.icon : "mdi:flash"}
            style="color:${colour}"
          ></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">${title}</span>
            ${entity ? html`<small>${entity}</small>` : nothing}
          </span>
          ${
            badges.length > 0
              ? html`<span class="badges">${badges.map(
                  (text) =>
                    html`<span class="badge"><ha-icon icon="mdi:gauge"></ha-icon>${text}</span>`,
                )}</span>`
              : nothing
          }
          ${this._removeButton(t("consumer_remove"), () => this._removeConsumer(index))}
        </div>
        ${
          this._builtConsumers.has(key)
            ? html`<div class="entry-body">${this._renderEntryForms(index, key, formView(row), false)}</div>`
            : nothing
        }
      </ha-expansion-panel>
    `;
  }

  /**
   * The rest row as an entry of the list (REQ L-21): no entity, no remove
   * button, draggable like the consumers. Name, icon and colour come from the
   * older keys as long as the entry does not set them.
   */
  private _renderRest(row: Record<string, unknown>, index: number, key: number): TemplateResult {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    const view = this._restView(row);
    const title =
      (typeof view.name === "string" && view.name.trim()) || localize("list.rest", this.hass);
    const colour = this._restColour() || DEFAULT_COLORS.rest;
    return html`
      <ha-expansion-panel
        outlined
        class="rest-entry"
        .expanded=${this._openConsumers.has(key)}
        @expanded-will-change=${(ev: CustomEvent<{ expanded: boolean }>) => this._buildEntry(key, ev)}
        @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => this._entryToggled(key, ev)}
      >
        <div slot="header" class="consumer-head">
          ${this._moveControls(index)}
          <ha-icon
            class="consumer-icon"
            icon=${typeof view.icon === "string" && view.icon ? view.icon : "mdi:cloud-question"}
            style="color:${colour}"
          ></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">${title}</span>
            <small>${t("rest_entry")}</small>
          </span>
        </div>
        ${
          this._builtConsumers.has(key)
            ? html`<div class="entry-body">${this._renderEntryForms(index, key, formView(view), true)}</div>`
            : nothing
        }
      </ha-expansion-panel>
    `;
  }

  /**
   * The forms of an entry (E-4, LZ-10): its basics, then "Display" as a panel
   * of the editor's own - list fields and indicators, the extra values as a
   * group beside the indicators, and below both the energy switch they share.
   * Every form gets the whole entry and hands the whole entry back.
   */
  private _renderEntryForms(
    index: number,
    key: number,
    view: Record<string, unknown>,
    rest: boolean,
  ): TemplateResult {
    const parts = consumerSchema(
      this.hass as HomeAssistant,
      view,
      rest,
      (this._flat as FlatRecord | undefined)?.list_consumer_frame === true,
    );
    const form = (schema: unknown[]) => html`<ha-form
      .hass=${this.hass}
      .data=${view}
      .schema=${schema}
      .computeLabel=${this._consumerLabel}
      .computeHelper=${rest ? this._restHelper : this._consumerHelper}
      @value-changed=${(ev: CustomEvent<{ value: Record<string, unknown> }>) => {
        ev.stopPropagation();
        if (rest) this._setRest(index, ev.detail.value);
        else this._setConsumer(index, ev.detail.value);
      }}
    ></ha-form>`;
    return html`${form(parts.basics)}
      <ha-expansion-panel outlined class="display-panel">
        <!-- The title as an element of its own, as ha-form's groups do: the
             header property keeps room for a second line (Markus 09.11.2026). -->
        <div slot="header" role="heading" aria-level="4">
          ${localize("editor.consumer_display", this.hass)}
        </div>
        <div class="display-body">
          ${
            // Keyed on its locks: HA's switches keep their old look when only
            // `disabled` changes (LZ-16).
            keyed(lockKey(parts.display), form(parts.display))
          } ${this._renderValues(index, key, view, rest)}
          ${form(parts.energy)}
        </div>
      </ha-expansion-panel>`;
  }

  /**
   * The text values of an entry (LZ-10): a list of its own below the entry's
   * form - ha-form has no adding, removing or dragging. Each value is a small
   * form of entity, prefix and decimals; a new one stays here until it has an
   * entity.
   */
  private _renderValues(
    index: number,
    _key: number,
    view: Record<string, unknown>,
    rest: boolean,
  ): TemplateResult {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    const extras = isRecord(view.indicators) ? view.indicators : {};
    const written = Array.isArray(extras.values) ? (extras.values as unknown[]) : [];
    const sortable = customElements.get("ha-sortable") !== undefined;
    // One below the other, at every width (Markus 09.11.2026).
    const schema = [
      { name: "entity", selector: { entity: {} } },
      { name: "prefix", selector: { text: {} } },
      { name: "decimals", selector: decimalsSelector(t) },
    ];
    const list = html`<div class="value-list">
      ${written.map(
        (value, i) => html`<div class="value-row">
          <div class="value-head">
          ${
            sortable
              ? html`<ha-icon class="vhandle" icon="mdi:drag"></ha-icon>`
              : html`<span class="move">
                  ${[-1, 1].map(
                    (step) => html`<button
                      type="button"
                      aria-label=${t(step < 0 ? "value_up" : "value_down")}
                      ?disabled=${i + step < 0 || i + step >= written.length}
                      @click=${() => this._moveValue(index, view, rest, i, i + step)}
                    >
                      <ha-icon icon=${step < 0 ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon>
                    </button>`,
                  )}
                </span>`
          }
          <span class="value-title">${this._valuePlace(i, value)}</span>
          <button
            class="remove"
            type="button"
            aria-label=${t("value_remove")}
            title=${t("value_remove")}
            @click=${() => this._removeValue(index, view, rest, i)}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
          </div>
          <ha-form
            .hass=${this.hass}
            .data=${valueForm(value)}
            .schema=${schema}
            .computeLabel=${(item: { name: string }) => t(`value_${item.name}`)}
            @value-changed=${(ev: CustomEvent<{ value: Record<string, unknown> }>) => {
              ev.stopPropagation();
              this._setValue(index, view, rest, i, ev.detail.value);
            }}
          ></ha-form>
        </div>`,
      )}
    </div>`;
    // A group like the indicators: folded, open where values are set.
    const own = rest ? "rest" : String(_key);
    return html`<ha-expansion-panel
      outlined
      class="values-panel"
      .expanded=${this._valuesOpen.get(own) ?? written.length > 0}
      @expanded-changed=${(ev: CustomEvent<{ expanded: boolean }>) => {
        if (ev.target !== ev.currentTarget) return;
        if (this._valuesOpen.get(own) === ev.detail.expanded) return;
        this._valuesOpen = new Map([...this._valuesOpen, [own, ev.detail.expanded]]);
      }}
    ><div slot="header" role="heading" aria-level="5">${t("values")}</div><div class="values">
      ${
        sortable
          ? html`<ha-sortable
              handle-selector=".vhandle"
              @item-moved=${(ev: CustomEvent<{ oldIndex: number; newIndex: number }>) => {
                // Not the consumer list's move: that one sorts the entries.
                ev.stopPropagation();
                this._moveValue(index, view, rest, ev.detail.oldIndex, ev.detail.newIndex);
              }}
              >${list}</ha-sortable
            >`
          : list
      }
      <button class="add-value" type="button" @click=${() => this._addValue(index, view, rest)}>
        <ha-icon icon="mdi:plus"></ha-icon>${t("value_add")}
      </button>
      <p class="hint">${localize("editor_help.values", this.hass)}</p>
    </div></ha-expansion-panel>`;
  }

  /**
   * Where a value lands in the row, as its block's title (LZ-10, Markus
   * 09.11.2026: the three fields of one value were hard to tell apart):
   * line and side by the rule of LZ-2, and "empty" for a placeholder.
   */
  private _valuePlace(at: number, value: unknown): string {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    const place = localize("editor.value_place", this.hass, {
      line: String(Math.floor(at / 2) + 1),
      side: t(at % 2 === 0 ? "value_left" : "value_right"),
    });
    const empty = !isRecord(value) || !nonEmpty(value.entity);
    return empty ? `${place} · ${t("value_placeholder")}` : place;
  }

  /** Writes an entry with its text values changed (LZ-10), the way its form would. */
  private _writeValues(
    index: number,
    view: Record<string, unknown>,
    rest: boolean,
    values: unknown[],
  ): void {
    // Worked in: the group stays open, even with its last value gone.
    const own = rest ? "rest" : String(this._consumerKeys[index]);
    if (this._valuesOpen.get(own) !== true) {
      this._valuesOpen = new Map([...this._valuesOpen, [own, true]]);
    }
    const extras = isRecord(view.indicators) ? view.indicators : {};
    const next = { ...view, indicators: { ...extras, values } };
    if (rest) this._setRest(index, next);
    else this._setConsumer(index, next);
  }

  private _writtenValues(view: Record<string, unknown>): unknown[] {
    const extras = isRecord(view.indicators) ? view.indicators : {};
    return Array.isArray(extras.values) ? [...(extras.values as unknown[])] : [];
  }

  private _setValue(
    index: number,
    view: Record<string, unknown>,
    rest: boolean,
    at: number,
    form: Record<string, unknown>,
  ): void {
    const values = this._writtenValues(view);
    if (at >= values.length) return;
    // The form handed back as it was shown changes nothing (E-1, GT-4).
    if (JSON.stringify(cleanValue(form)) === JSON.stringify(cleanValue(values[at]))) return;
    values[at] = form;
    this._writeValues(index, view, rest, values);
  }

  /** A new value is written at once, as a placeholder until it has an entity (LZ-15). */
  private _addValue(index: number, view: Record<string, unknown>, rest: boolean): void {
    this._writeValues(index, view, rest, [...this._writtenValues(view), {}]);
  }

  private _removeValue(
    index: number,
    view: Record<string, unknown>,
    rest: boolean,
    at: number,
  ): void {
    const values = this._writtenValues(view);
    if (at >= values.length) return;
    values.splice(at, 1);
    this._writeValues(index, view, rest, values);
  }

  private _moveValue(
    index: number,
    view: Record<string, unknown>,
    rest: boolean,
    from: number,
    to: number,
  ): void {
    const values = this._writtenValues(view);
    if (from < 0 || from >= values.length || to < 0 || to >= values.length || from === to) return;
    const [moved] = values.splice(from, 1);
    values.splice(to, 0, moved);
    this._writeValues(index, view, rest, values);
  }

  /** An entry the card skips: shown so it can be removed, never edited (L-21). */
  private _renderIgnored(row: Record<string, unknown>, index: number): TemplateResult {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    return html`
      <div class="ignored-entry">
        <div class="consumer-head">
          ${this._moveControls(index)}
          <ha-icon class="consumer-icon" icon="mdi:help-circle-outline"></ha-icon>
          <span class="consumer-title">
            <span class="consumer-name">type: ${String(row.type)}</span>
            <small>${t("entry_ignored")}</small>
          </span>
          <button
            class="remove"
            type="button"
            aria-label=${t("consumer_remove")}
            title=${t("consumer_remove")}
            @click=${() => this._removeConsumer(index)}
          >
            <ha-icon icon="mdi:close"></ha-icon>
          </button>
        </div>
      </div>
    `;
  }

  /** The rest as its form shows it: its entry, the older keys where it sets nothing (N-12). */
  private _restView(row: Record<string, unknown>): Record<string, unknown> {
    const flat = (this._flat ?? {}) as FlatRecord;
    // Without `type`: the form has no field for it, _writeRest puts it back.
    const { [VIRTUAL_REST]: _virtual, type: _type, ...entry } = row;
    return (prune({
      ...entry,
      name: nonEmpty(entry.name) ? entry.name : flat.rest_label,
      icon: nonEmpty(entry.icon) ? entry.icon : flat.icon_rest,
    }) ?? {}) as Record<string, unknown>;
  }

  /** The rest's colour as the card takes it: its entry's, else colors.rest. */
  private _restColour(): string {
    const flat = (this._flat ?? {}) as FlatRecord;
    const row = this._consumerRows().find(isRestRow) as Record<string, unknown> | undefined;
    const own = row?.color;
    if (typeof own === "string" && own.trim() !== "") return own;
    return typeof flat.color_rest === "string" ? flat.color_rest : "";
  }

  /**
   * Writes the rest entry: what it had, the values of the older keys it did
   * not set, then the change - and the older keys go in the same step, so the
   * YAML never holds both (REQ L-21, N-12).
   */
  private _writeRest(
    rows: unknown[],
    index: number,
    change: Record<string, unknown>,
    keys = [...this._consumerKeys],
  ): void {
    if (!this._flat) return;
    const flat = this._flat as FlatRecord;
    const before = isRecord(rows[index]) ? (rows[index] as Record<string, unknown>) : {};
    const { [VIRTUAL_REST]: _virtual, ...entry } = before;
    const next = [...rows];
    next[index] = prune({
      name: flat.rest_label,
      icon: flat.icon_rest,
      color: flat.color_rest,
      ...entry,
      ...change,
      type: "rest",
    });
    this._followKeys(keys);
    this._consumerKeys = keys;
    this._emit({
      ...flat,
      consumers: next,
      rest_label: undefined,
      icon_rest: undefined,
      color_rest: undefined,
    } as FlatConfig);
  }

  private _setRest(index: number, value: Record<string, unknown>): void {
    const rows = this._consumerRows();
    const before = isRecord(rows[index]) ? (rows[index] as Record<string, unknown>) : {};
    // The form handed back as it was shown changes nothing (E-1).
    if (JSON.stringify(formView(this._restView(before))) === JSON.stringify(value)) return;
    const ticks = value.highlight;
    const change = Array.isArray(ticks)
      ? {
          ...value,
          highlight: {
            ...unknownKeys(before.highlight, [...HIGHLIGHTS]),
            bold: ticks.includes("bold"),
            band: ticks.includes("band"),
          },
        }
      : value;
    // Cleared fields go, whether HA hands them back empty or leaves them out
    // - also a name or icon the form showed from the older keys.
    const shown = formView(this._restView(before));
    const cleared = Object.fromEntries(
      Object.keys(shown)
        .filter((k) => !(k in change))
        .map((k) => [k, undefined]),
    );
    this._writeRest(rows, index, {
      ...cleared,
      ...change,
      ...writtenFrame(before, shown, value),
    });
  }

  private _restHelper = (item: { name: string; labelKey?: string }): string => {
    if (item.name === "min_w") return localize("editor_help.rest_min_w", this.hass);
    if (item.name === "position") return localize("editor_help.rest_position", this.hass);
    if (item.name === "show") return localize("editor_help.rest_show", this.hass);
    return this._consumerHelper(item);
  };

  /** Drag handle, or up/down buttons where HA has not loaded its drag helper. */
  private _moveControls(index: number): TemplateResult {
    const t = (k: string) => localize(`editor.${k}`, this.hass);
    return customElements.get("ha-sortable")
      ? html`<ha-icon
          class="handle"
          icon="mdi:drag"
          @click=${(ev: Event) => ev.stopPropagation()}
          @keydown=${(ev: Event) => ev.stopPropagation()}
        ></ha-icon>`
      : html`<span class="move">
          ${[-1, 1].map(
            (step) => html`<button
              type="button"
              aria-label=${t(step < 0 ? "consumer_up" : "consumer_down")}
              ?disabled=${index + step < 0 || index + step >= this._consumerRows().length}
              @click=${(ev: Event) => {
                ev.stopPropagation();
                this._moveTo(index, index + step);
              }}
              @keydown=${(ev: Event) => ev.stopPropagation()}
            >
              <ha-icon icon=${step < 0 ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon>
            </button>`,
          )}
        </span>`;
  }

  private _consumerLabel = (item: { name: string; labelKey?: string }): string => {
    if (item.labelKey === "") return "";
    if (item.labelKey) return localize(`editor.${item.labelKey}`, this.hass);
    const own = `editor.consumer_${item.name}`;
    const text = localize(own, this.hass);
    return text === own ? localize(`editor.${item.name}`, this.hass) : text;
  };

  private _consumerHelper = (item: {
    name: string;
    labelKey?: string;
    helperKey?: string;
  }): string => {
    if (item.helperKey) return localize(`editor_help.${item.helperKey}`, this.hass);
    if (item.labelKey === "") return "";
    const key = `editor_help.${item.labelKey ?? `consumer_${item.name}`}`;
    const text = localize(key, this.hass);
    if (item.name === "min_w") return this._allListed(text);
    return text === key ? "" : text;
  };

  private _setConsumer(index: number, value: Record<string, unknown>): void {
    const rows = [...this._consumerRows()];
    // A change to this consumer writes it in the new form (REQ L-18, E-4);
    // the form handed back as it was shown changes nothing (E-1).
    const before = rows[index];
    const unchanged =
      isRecord(before) && JSON.stringify(formView(before)) === JSON.stringify(value);
    // Ticks back into { bold, band }, keys the form has no field for kept (#19).
    const ticks = value.highlight;
    const written = Array.isArray(ticks)
      ? {
          ...value,
          highlight: {
            ...unknownKeys(isRecord(before) ? before.highlight : undefined, [...HIGHLIGHTS]),
            bold: ticks.includes("bold"),
            band: ticks.includes("band"),
          },
        }
      : value;
    const own = isRecord(before) ? before : {};
    const { frame: _shown, ...withoutFrame } = written;
    const framed = prune({ ...withoutFrame, ...writtenFrame(own, formView(own), value) }) ?? {};
    rows[index] = unchanged ? before : consumerView(framed);
    this._writeConsumers(rows, [...this._consumerKeys]);
  }

  /** A new entry stays in the form until it has an entity; the YAML only gets it then (E-1). */
  private _addConsumer = (): void => {
    const before = this._consumerRows();
    const keys = [...this._keysFor(before.length)];
    // Before a rest that is not in the YAML yet: it stays last, and is not
    // written by being passed (L-21).
    const last = before[before.length - 1];
    const at = isRecord(last) && last[VIRTUAL_REST] === true ? before.length - 1 : before.length;
    const rows = [...before];
    const key = this._nextConsumerKey++;
    rows.splice(at, 0, {});
    keys.splice(at, 0, key);
    this._openEntry(key);
    this._writeConsumers(rows, keys);
  };

  private _removeConsumer(index: number): void {
    const rows = [...this._consumerRows()];
    const keys = [...this._consumerKeys];
    rows.splice(index, 1);
    keys.splice(index, 1);
    this._writeConsumers(rows, keys);
  }

  private _moveConsumer = (ev: CustomEvent<{ oldIndex: number; newIndex: number }>): void => {
    ev.stopPropagation();
    this._moveTo(ev.detail.oldIndex, ev.detail.newIndex);
  };

  private _moveTo(oldIndex: number, newIndex: number): void {
    const rows = [...this._consumerRows()];
    const keys = [...this._consumerKeys];
    if (oldIndex === newIndex || oldIndex >= rows.length) return;
    const restBefore = rows.findIndex(isRestRow);
    rows.splice(newIndex, 0, ...rows.splice(oldIndex, 1));
    keys.splice(newIndex, 0, ...keys.splice(oldIndex, 1));
    // The rest moved, or something across it: its place now says something,
    // so a rest the YAML did not have is written there (L-21).
    const restAfter = rows.findIndex(isRestRow);
    const virtual = isRecord(rows[restAfter]) && rows[restAfter][VIRTUAL_REST] === true;
    if (virtual && restAfter !== restBefore) {
      this._writeRest(rows, restAfter, {}, keys);
      return;
    }
    this._writeConsumers(rows, keys);
  }

  static styles: CSSResultGroup = css`
    /*
     * One gap between the panels, whoever draws them.
     *
     * The consumers and the colours cannot live in a schema (C-1, E-4), so the
     * editor is several pieces. ha-form spaces its own rows and stops at the
     * last one: the seams between the pieces would have no gap at all while
     * every other panel has one. 24 px is what ha-form puts between its rows.
     */
    :host {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    ha-form {
      display: block;
    }

    /* A group and a sub-group, drawn as ha-form-expandable draws its own. */
    .section,
    .fold {
      display: block;
      --expansion-panel-content-padding: 0;
      border-radius: var(--ha-border-radius-md);
      --ha-card-border-radius: var(--ha-border-radius-md);
    }

    .section-content {
      padding: 12px;
    }

    .section-description {
      margin: 0 0 24px;
    }

    /* Sub-groups close together, the fields around them with ha-form's gap. */
    .fold + .fold {
      margin-top: 12px;
    }

    ha-form + .fold,
    .field-note + .fold,
    .fold + ha-form {
      margin-top: 24px;
    }

    /* The PV sources below the choice that brings them (PV-9). */
    .sources {
      margin-top: 8px;
    }

    .part {
      margin: 0 0 16px;
      padding: 4px 12px 12px;
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
      border-radius: 12px;
      min-width: 0;
    }

    .part:last-child {
      margin-bottom: 0;
    }

    .part-title {
      padding: 0 6px;
      font-size: 1.05em;
      font-weight: 500;
      color: var(--primary-color);
    }

    .field-note {
      margin: -8px 0 16px;
      padding: 0 16px;
      font-size: 0.9em;
      color: var(--error-color, #db4437);
    }

    .section-notice {
      margin: 0 0 16px;
      color: var(--error-color, #db4437);
    }

    /* The consumers (REQ E-4): one unfoldable entry each, its form inside. */
    .consumers {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 8px 0 4px;
    }

    .consumer-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* No padding around the content: it stays below the title when folded
       and pushes the name off the middle (16 px, Markus 09.11.2026). The room
       goes inside the content instead. */
    .consumer,
    .source-entry,
    .rest-entry {
      --expansion-panel-summary-padding: 0 8px 0 4px;
      --expansion-panel-content-padding: 0;
    }

    .entry-body {
      padding: 4px 12px 12px;
    }

    /* An entry the card skips (L-21): framed like the others, nothing to unfold. */
    .ignored-entry {
      border: 1px solid var(--divider-color);
      border-radius: var(--ha-card-border-radius, 12px);
      padding: 8px 8px 8px 4px;
      color: var(--secondary-text-color);
    }

    .consumer-head {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      width: 100%;
    }

    .handle {
      cursor: grab;
      color: var(--secondary-text-color);
      padding: 4px;
    }

    .consumer-icon {
      flex: none;
    }

    .consumer-title {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }

    .consumer-name,
    .consumer-title small {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .consumer-title small {
      color: var(--secondary-text-color);
    }

    /* One badge below the other: indicators, then extra values. */
    .badges {
      flex: none;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
    }

    .badge {
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: 0.8em;
      padding: 2px 8px;
      border-radius: 10px;
      color: var(--primary-color);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
      --mdc-icon-size: 14px;
    }

    .move {
      display: flex;
      flex-direction: column;
    }

    .move button {
      background: none;
      border: 0;
      padding: 0;
      cursor: pointer;
      color: var(--secondary-text-color);
      display: flex;
      --mdc-icon-size: 18px;
    }

    .move button:disabled {
      opacity: 0.3;
      cursor: default;
    }

    .remove,
    .add-consumer,
    .add-value {
      background: none;
      border: 0;
      cursor: pointer;
      color: var(--secondary-text-color);
      font: inherit;
    }

    .remove {
      flex: none;
      padding: 6px;
      border-radius: 50%;
      display: flex;
    }

    .add-consumer,
    .add-value {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 18px;
      color: var(--primary-color);
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
      font-weight: 500;
    }

    .remove:focus-visible,
    .add-consumer:focus-visible,
    .add-value:focus-visible {
      outline: 2px solid var(--primary-color);
    }

    /* Text values of an entry (LZ-10): below its form, one small form each. */
    .values {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 0 4px;
    }

    /* "Display" of an entry and its groups (LZ-10): panels of the editor's
       own, looking like the groups of ha-form around them. */
    /* As ha-form's own groups: no padding around the content, which would
       stay below the title when folded (16 px measured, Markus 09.11.2026),
       the room inside the content instead. */
    .display-panel,
    .values-panel {
      display: block;
      --expansion-panel-content-padding: 0;
      border-radius: 6px;
      --ha-card-border-radius: 6px;
    }

    .display-panel {
      margin-top: 8px;
    }

    .display-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 12px;
    }

    .values-panel .values {
      padding: 0 12px 12px;
    }

    .value-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* One block per value: a frame around its three fields, a head line
       saying where it lands (Markus 09.11.2026). */
    .value-row {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 4px 8px 8px;
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
      border-radius: 8px;
    }

    .value-head {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .value-title {
      flex: 1;
      min-width: 0;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }

    .value-row ha-form {
      min-width: 0;
    }

    .vhandle {
      flex: none;
      cursor: grab;
      color: var(--secondary-text-color);
    }

    .colors {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 0 4px;
    }

    /* A plain checkbox, because this one is not a form field but a choice
       about whether the field below it exists at all. */
    .switch {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 2px 0 6px;
      cursor: pointer;
      font-size: 0.95em;
    }

    .switch input {
      accent-color: var(--primary-color);
      width: 18px;
      height: 18px;
      margin: 0;
    }

    .hint.warn {
      color: var(--warning-color, #ffa600);
    }

    .hint {
      margin: 0 0 4px;
      color: var(--secondary-text-color);
      font-size: 0.85em;
    }

    /* Name and colour first; the CSS field folds out under them. Seven text
       fields at once are a wall - and most of them are never touched. */
    /* Which of the three kinds of colour follows. */
    .group {
      margin: 14px 0 2px;
      color: var(--secondary-text-color);
      font-size: 0.8em;
      font-weight: 500;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .at {
      display: inline-flex;
      align-items: baseline;
      gap: 2px;
      font-variant-numeric: tabular-nums;
    }

    .at .percent {
      width: 3.4em;
      padding: 2px 4px;
      border: none;
      border-bottom: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 4px 4px 0 0;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font: inherit;
      font-variant-numeric: tabular-nums;
    }

    .at .fixed {
      display: inline-block;
      width: 3.4em;
      padding: 2px 4px;
      color: var(--secondary-text-color);
    }

    .at .unit {
      color: var(--secondary-text-color);
    }

    .add {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-top: 8px;
      padding: 6px 10px 6px 6px;
      border: none;
      border-radius: 16px;
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-size: 0.9em;
      cursor: pointer;
    }

    .add:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.08));
    }

    .add ha-icon {
      --mdc-icon-size: 18px;
    }

    .color {
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      padding-bottom: 6px;
    }

    .color:last-child {
      border-bottom: none;
    }

    .head {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .head .name {
      flex: 1;
      min-width: 0;
    }

    /* What is set, in the notation it was written in - so a theme variable is
       readable without folding the row out. */
    .head .css {
      max-width: 42%;
      color: var(--secondary-text-color);
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 0.8em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .more {
      flex: none;
      padding: 4px 2px;
      border: none;
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-size: 0.8em;
      font-family: var(--code-font-family, ui-monospace, monospace);
      cursor: pointer;
      white-space: nowrap;
    }

    .body {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 0 2px 40px;
    }

    /* Wins over the display above, which the UA rule alone would not. */
    .body[hidden] {
      display: none;
    }

    /* 16 px: below that iOS zooms the page in when the field is tapped. */
    .css-input {
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      padding: 8px 10px;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 6px;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 16px;
    }

    .css-input:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: -1px;
    }

    /* The swatch is a button now: it opens the wheel below, in this shadow root,
       where the surrounding dialog can see what is going on. */
    .swatch {
      flex: none;
      width: 30px;
      height: 30px;
      padding: 0;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 7px;
      cursor: pointer;
    }

    .scrim {
      position: fixed;
      inset: 0;
      z-index: 1;
    }

    /* Only the row being picked is lifted over the scrim. */
    .color.picking {
      position: relative;
      z-index: 2;
    }

    .picker {
      margin: 8px 0 2px;
      padding: 10px;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 10px;
      background: var(--card-background-color, var(--ha-card-background, #fff));
      box-shadow: var(--ha-card-box-shadow, 0 4px 14px rgba(0, 0, 0, 0.22));
      display: flex;
      flex-direction: column;
      gap: 10px;
      touch-action: none;
    }

    .picker .sv {
      position: relative;
      height: 128px;
      border-radius: 7px;
      cursor: crosshair;
      background:
        linear-gradient(to top, #000, transparent),
        linear-gradient(to right, #fff, hsl(var(--hue) 100% 50%));
    }

    .picker .hue {
      position: relative;
      height: 15px;
      border-radius: 8px;
      cursor: ew-resize;
      background: linear-gradient(
        to right,
        #f00 0%,
        #ff0 17%,
        #0f0 33%,
        #0ff 50%,
        #00f 67%,
        #f0f 83%,
        #f00 100%
      );
    }

    .picker .knob {
      position: absolute;
      width: 13px;
      height: 13px;
      margin: -7px 0 0 -7px;
      border: 2px solid #fff;
      border-radius: 50%;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45);
      pointer-events: none;
    }

    .picker .hue .knob {
      top: 50%;
    }

    .picker :is(.sv, .hue):focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }

    .picker .foot {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .picker .foot .chip {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      border: 1px solid var(--divider-color, #c8c8c8);
    }

    .picker .foot .hex {
      flex: 1;
      min-width: 0;
      padding: 4px 6px;
      border: none;
      border-bottom: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 4px 4px 0 0;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 0.85em;
    }

    .picker .foot .hex:focus {
      outline: none;
      border-bottom-color: var(--primary-color);
    }

    .picker .foot .reading {
      flex: 1;
      min-width: 0;
      font-family: var(--code-font-family, ui-monospace, monospace);
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }

    .modes {
      flex: none;
      display: flex;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 6px;
      overflow: hidden;
    }

    .mode {
      padding: 3px 7px;
      border: none;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-size: 0.7em;
      letter-spacing: 0.04em;
      cursor: pointer;
    }

    .mode[aria-pressed="true"] {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }

    .channels {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .channel {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .channel .tag {
      flex: none;
      width: 1.2em;
      color: var(--secondary-text-color);
      font-size: 0.85em;
      text-align: center;
    }

    .channel .range {
      flex: 1;
      min-width: 0;
      accent-color: var(--primary-color);
    }

    .channel .number {
      flex: none;
      width: 3.6em;
      padding: 2px 4px;
      border: none;
      border-bottom: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 4px 4px 0 0;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
      color: var(--primary-text-color);
      font: inherit;
      font-size: 0.85em;
      font-variant-numeric: tabular-nums;
    }

    .used .cap {
      display: block;
      margin-bottom: 5px;
      color: var(--secondary-text-color);
      font-size: 0.75em;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .used .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      /* Five rows of 22 px chips plus their gaps - beyond that it scrolls,
         so the popup cannot grow past the dialog. */
      max-height: 140px;
      overflow-y: auto;
    }

    .used .chip {
      width: 22px;
      height: 22px;
      padding: 0;
      border: 1px solid var(--divider-color, #c8c8c8);
      border-radius: 6px;
      cursor: pointer;
    }

    .used .chip:hover {
      transform: scale(1.12);
    }

    .reset {
      flex: none;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
    }

    .reset:hover:not([disabled]) {
      background: var(--divider-color, rgba(0, 0, 0, 0.1));
    }

    .reset[disabled] {
      opacity: 0.3;
      cursor: default;
    }
  `;
}

if (!customElements.get(EDITOR_NAME)) {
  customElements.define(EDITOR_NAME, EnerLensCardEditor);
}
