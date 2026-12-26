// @vitest-environment happy-dom
/**
 * A list scope fixed to every entry (`list.scope: [full]`) hides nothing, so
 * the minimum power and the maximum of consumers do nothing for the list. The
 * editor says so at those fields (REQ L-12, issue #49: "min_w doesn't work").
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { HomeAssistant, RawConfig } from "../src/types";
import { unfoldAll } from "./editor-panels";

type Editor = HTMLElement & {
  setConfig: (c: RawConfig) => void;
  hass: HomeAssistant;
  updateComplete: Promise<unknown>;
};
type Field = { name?: string; schema?: Field[] };
type Form = HTMLElement & {
  data: Record<string, unknown>;
  schema: Field[];
  computeHelper: (f: Field) => string;
};

beforeAll(async () => {
  await import("../src/editor");
});

async function mount(more: Record<string, unknown>, language = "en"): Promise<Editor> {
  const el = document.createElement("enerlens-card-editor") as Editor;
  el.hass = {
    states: {},
    locale: { language, number_format: "language" },
    language,
    callWS: async () => ({}) as never,
  } as unknown as HomeAssistant;
  el.addEventListener("config-changed", (ev) =>
    el.setConfig((ev as CustomEvent<{ config: RawConfig }>).detail.config),
  );
  el.setConfig({
    type: "custom:enerlens-card",
    memory_id: "abcdefgh",
    entities: { solar: "sensor.s", grid: "sensor.g" },
    consumers: [{ entity: "sensor.a", min_w: 10 }],
    ...more,
  } as RawConfig);
  document.body.appendChild(el);
  await el.updateComplete;
  await unfoldAll(el);
  const rest = el.shadowRoot?.querySelector(".rest-entry");
  rest?.dispatchEvent(new CustomEvent("expanded-will-change", { detail: { expanded: true } }));
  await el.updateComplete;
  return el;
}

/** The help under a field, in the form that draws it. */
function help(el: Editor, name: string, inside = ""): string {
  const forms = [...(el.shadowRoot?.querySelectorAll(`${inside} ha-form`) ?? [])] as Form[];
  const form = forms.find((f) => f.schema.some((x) => x.name === name));
  if (!form) throw new Error(`${name} not drawn`);
  return form.computeHelper({ name });
}
const FIELDS: [string, string][] = [
  ["min_consumer_w", ""],
  ["max_consumers", ""],
  ["min_w", ".consumer"],
];
const HINT = "Hides no consumer at the moment";

describe("a list scope fixed to every entry (L-12, issue #49)", () => {
  it("is said at the fields it takes the effect from, before their own help", async () => {
    const el = await mount({ list: { scope: ["full"] } });
    const plain = await mount({});
    for (const [name, inside] of FIELDS) {
      const text = help(el, name, inside);
      expect(text, name).toMatch(new RegExp(`^${HINT}`));
      expect(text, name).toContain("“List scope”");
      expect(text.endsWith(` ${help(plain, name, inside)}`), name).toBe(true);
    }
    const de = await mount({ list: { scope: ["full"] } }, "de");
    expect(help(de, "min_w", ".consumer")).toMatch(/^Blendet zurzeit keinen Verbraucher aus/);
  });

  it("not while the filter is offered, chosen alone or left unset", async () => {
    for (const list of [undefined, { scope: ["filtered"] }, { scope: ["filtered", "full"] }]) {
      const el = await mount({ list });
      for (const [name, inside] of FIELDS)
        expect(help(el, name, inside), `${name} ${JSON.stringify(list)}`).not.toContain(HINT);
    }
  });

  it("not at the rest, whose own minimum power the scope leaves alone (L-21)", async () => {
    const el = await mount({ list: { scope: ["full"] } });
    expect(help(el, "min_w", ".rest-entry")).not.toContain(HINT);
  });

  it("follows the choice at once", async () => {
    const el = await mount({});
    const forms = [...(el.shadowRoot?.querySelectorAll("ha-form") ?? [])] as Form[];
    const scope = forms.find((f) => f.schema.some((x) => x.name === "scope")) as Form;
    scope.dispatchEvent(
      new CustomEvent("value-changed", { detail: { value: { ...scope.data, scope: ["full"] } } }),
    );
    await el.updateComplete;
    expect(help(el, "min_w", ".consumer")).toContain(HINT);
  });

  it("the old switch-off of the buttons counts, fixed to every entry (QB-7)", async () => {
    const el = await mount({ view: { show_selector: false }, list: { default_scope: "full" } });
    await new Promise((r) => setTimeout(r, 0));
    await el.updateComplete;
    expect(help(el, "min_w", ".consumer")).toContain(HINT);
  });
});
