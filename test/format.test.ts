import { describe, expect, it } from "vitest";
import {
  axisStepW,
  formatKW,
  formatPower,
  formatSignedPower,
  formatSoc,
  labelStepW,
  localeFor,
  uniqueLabels,
} from "../src/format";
import type { HassEntity, HassLocale, HomeAssistant } from "../src/types";

type NumberFormat = HassLocale["number_format"];

/** Locale data beyond English is optional in some Node builds. */
const HAS_FULL_ICU = Intl.NumberFormat.supportedLocalesOf(["de", "fr", "de-CH"]).length === 3;

function makeHass(
  number_format: NumberFormat,
  language = "de",
  extra: Partial<HomeAssistant> = {},
): HomeAssistant {
  return {
    states: {},
    language,
    locale: { language, number_format },
    callWS: () => Promise.reject(new Error("not used in tests")),
    ...extra,
  };
}

function makeState(state: string, entity_id = "sensor.soc"): HassEntity {
  return {
    entity_id,
    state,
    attributes: { unit_of_measurement: "%", device_class: "battery" },
    last_changed: "2026-09-05T12:00:00+00:00",
    last_updated: "2026-09-05T12:00:00+00:00",
  };
}

/** The two decimals of "x,xx kW" - readable without knowing the separator. */
function decimals(text: string): string {
  return /(\d\d) kW$/.exec(text)?.[1] ?? "";
}

describe("localeFor (all seven number_format values)", () => {
  it("mirrors HA's numberFormatToLocale", () => {
    expect(localeFor(makeHass("language", "nl"))).toBe("nl");
    expect(localeFor(makeHass("system"))).toBeUndefined();
    expect(localeFor(makeHass("comma_decimal"))).toEqual(["en-US", "en"]);
    expect(localeFor(makeHass("decimal_comma"))).toEqual(["de", "es", "it"]);
    expect(localeFor(makeHass("space_comma"))).toEqual(["fr", "sv", "cs"]);
    expect(localeFor(makeHass("quote_decimal"))).toEqual(["de-CH"]);
    expect(localeFor(makeHass("none"))).toBe("en-US");
  });
});

describe("formatKW (REQ K-7)", () => {
  it.skipIf(!HAS_FULL_ICU)("formats 9330 W under every number_format", () => {
    expect(formatKW(9330, makeHass("language", "de"))).toBe("9,33 kW");
    expect(formatKW(9330, makeHass("comma_decimal"))).toBe("9.33 kW");
    expect(formatKW(9330, makeHass("decimal_comma"))).toBe("9,33 kW");
    expect(formatKW(9330, makeHass("space_comma"))).toBe("9,33 kW");
    expect(formatKW(9330, makeHass("quote_decimal"))).toBe("9.33 kW");
    expect(formatKW(9330, makeHass("none"))).toBe("9.33 kW");
  });

  it("follows the system locale for number_format: system", () => {
    const expected = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(9.33);
    expect(formatKW(9330, makeHass("system"))).toBe(`${expected} kW`);
  });

  it("rounds commercially: 1525 W is 1,53 kW, not 1,52", () => {
    expect(decimals(formatKW(1525, makeHass("comma_decimal")))).toBe("53");
    expect(formatKW(1525, makeHass("comma_decimal"))).toBe("1.53 kW");
  });

  it("keeps exactly two decimals", () => {
    expect(formatKW(0, makeHass("comma_decimal"))).toBe("0.00 kW");
    expect(formatKW(123450, makeHass("comma_decimal"))).toBe("123.45 kW");
    expect(decimals(formatKW(9330, makeHass("language", "de")))).toBe("33");
    expect(decimals(formatKW(123450, makeHass("language", "de")))).toBe("45");
  });

  it("never renders negative zero", () => {
    expect(formatKW(-0.001, makeHass("comma_decimal"))).toBe("0.00 kW");
    expect(formatKW(-0, makeHass("comma_decimal"))).toBe("0.00 kW");
    expect(formatKW(-0.001, makeHass("language", "de"))).not.toContain("-");
    expect(formatKW(-4, makeHass("comma_decimal"))).toBe("0.00 kW");
    expect(formatKW(-1600, makeHass("comma_decimal"))).toBe("-1.60 kW");
  });

  it("drops the group separator for number_format: none", () => {
    expect(formatKW(1234500, makeHass("none"))).toBe("1234.50 kW");
    expect(formatKW(1234500, makeHass("comma_decimal"))).toBe("1,234.50 kW");
  });
});

describe("formatSoc (REQ K-4)", () => {
  it("uses hass.formatEntityState when HA offers it", () => {
    const hass = makeHass("language", "de", {
      formatEntityState: (stateObj) => `${stateObj.state} %`,
    });
    expect(formatSoc(makeState("72"), hass)).toBe("72 %");
  });

  it("adds a space before % for cs, de, fi, fr, sk and sv", () => {
    for (const language of ["cs", "de", "fi", "fr", "sk", "sv"]) {
      expect(formatSoc(makeState("72"), makeHass("comma_decimal", language))).toBe("72 %");
    }
  });

  it("omits the space for every other language", () => {
    for (const language of ["en", "nl", "es", "it"]) {
      expect(formatSoc(makeState("72"), makeHass("comma_decimal", language))).toBe("72%");
    }
  });

  it("keeps the decimals the state carries and follows the locale", () => {
    expect(formatSoc(makeState("72.5"), makeHass("comma_decimal", "en"))).toBe("72.5%");
    expect(formatSoc(makeState("72.50"), makeHass("comma_decimal", "en"))).toBe("72.50%");
    // number_format and language are independent: en-US digits, German spacing.
    expect(formatSoc(makeState("72.55"), makeHass("comma_decimal", "de"))).toBe("72.55 %");
  });

  it("prefers the registry display_precision", () => {
    const hass = makeHass("comma_decimal", "en", {
      entities: { "sensor.soc": { display_precision: 1 } },
    });
    expect(formatSoc(makeState("72"), hass)).toBe("72.0%");
  });

  it("renders an em dash without a state object or a number", () => {
    const hass = makeHass("comma_decimal", "en");
    expect(formatSoc(undefined, hass)).toBe("—");
    expect(formatSoc(makeState("unavailable"), hass)).toBe("—");
    expect(formatSoc(makeState(""), hass)).toBe("—");
  });
});

describe("formatPower - configurable format (REQ K-7)", () => {
  const hass = makeHass("comma_decimal");
  it("kW with one or three decimals", () => {
    expect(formatPower(1525, hass, { unit: "kW", decimals: 1, digits: 3 })).toBe("1.5 kW");
    expect(formatPower(1525, hass, { unit: "kW", decimals: 3, digits: 3 })).toBe("1.525 kW");
  });
  it("whole watts, decimals ignored, grouped per locale", () => {
    expect(formatPower(1525.4, hass, { unit: "W", decimals: 3, digits: 3 })).toBe("1,525 W");
    expect(
      formatPower(1525.4, makeHass("language", "de"), { unit: "W", decimals: 2, digits: 3 }),
    ).toBe("1.525 W");
    expect(formatPower(-0.4, hass, { unit: "W", decimals: 2, digits: 3 })).toBe("0 W");
  });
  it("defaults to kW with two decimals", () => {
    expect(formatPower(9330, hass)).toBe(formatKW(9330, hass));
  });
});

describe("the automatic unit (REQ K-7)", () => {
  const de = {
    locale: { language: "de", number_format: "decimal_comma" },
    language: "de",
  } as unknown as HomeAssistant;
  const show = (w: number, digits = 3) =>
    formatPower(w, de, { unit: "auto", decimals: 2, digits }).replace(/\u00a0|\u202f/g, " ");

  it("writes whole watts below a kilowatt and kilowatts above", () => {
    expect(show(0)).toBe("0 W");
    expect(show(30)).toBe("30 W");
    expect(show(806)).toBe("806 W");
    expect(show(1000)).toBe("1,00 kW");
  });

  it("keeps the significant digits, not the decimal places", () => {
    // A decimal place says something different at every size; this does not.
    expect(show(1234.56)).toBe("1,23 kW");
    expect(show(12345.6)).toBe("12,3 kW");
    expect(show(123456)).toBe("123 kW");
  });

  it("takes the number of digits from the configuration", () => {
    expect(show(10271, 2)).toBe("10 kW");
    expect(show(10271, 3)).toBe("10,3 kW");
    expect(show(10271, 4)).toBe("10,27 kW");
    // Watts stay whole however many digits are asked for.
    expect(show(30, 4)).toBe("30 W");
  });

  it("does not let rounding buy a digit", () => {
    // 9,996 kW at two decimals reads "10,00" - four digits where three were
    // asked for, so the value loses one on the way into the next decade.
    expect(show(9996)).toBe("10,0 kW");
    expect(show(9994)).toBe("9,99 kW");
  });

  it("decides the unit on the rounded number, not the raw one", () => {
    expect(show(999.6)).toBe("1,00 kW");
    expect(show(999.4)).toBe("999 W");
  });

  it("carries the sign, and never a negative zero", () => {
    expect(show(-806)).toBe("-806 W");
    expect(show(-2561)).toBe("-2,56 kW");
    expect(show(-0.2)).toBe("0 W");
  });
});

describe("energy figures (REQ EM-5)", () => {
  const hass = makeHass("decimal_comma");
  const kwh = (meanW: number, hours: number) =>
    formatPower(meanW, hass, { unit: "auto", decimals: 2, digits: 3, energyHours: hours });

  it("writes mean watts over the period as kWh with one decimal", () => {
    expect(kwh(1000, 24)).toBe("24,0 kWh");
    expect(kwh(1062.5, 24)).toBe("25,5 kWh");
    expect(kwh(0, 24)).toBe("0,0 kWh");
  });

  it("says a little is a little rather than nothing", () => {
    expect(kwh(1, 24)).toBe("< 0,1 kWh");
    expect(kwh(2.2, 24)).toBe("0,1 kWh");
    expect(kwh(-0.1, 24)).toBe("0,0 kWh");
  });
});

describe("axis steps a power chart may use", () => {
  // ECharts puts its lines on 0.5 W for a 3 W range; written as whole watts
  // they read 0, 1, 1, 2, 2, 3, 3 W. No step finer than the figures show.
  it("whole watts in watts and auto, the last decimal in fixed kilowatts", () => {
    expect(axisStepW({ unit: "W", decimals: 2, digits: 3 })).toBe(1);
    expect(axisStepW({ unit: "auto", decimals: 2, digits: 3 })).toBe(1);
    expect(axisStepW({ unit: "kW", decimals: 2, digits: 3 })).toBe(10);
    expect(axisStepW({ unit: "kW", decimals: 1, digits: 3 })).toBe(100);
    expect(axisStepW({ unit: "kW", decimals: 3, digits: 3 })).toBe(1);
  });
});

describe("labels a chart axis writes (REQ DF-23)", () => {
  const de = { locale: { language: "de", number_format: "language" } } as unknown as HomeAssistant;
  it("a value that rounds to zero without a minus", () => {
    const kw = { unit: "kW" as const, decimals: 2, digits: 3 };
    expect(formatSignedPower(-3, de, kw)).toBe("0,00 kW");
    expect(formatSignedPower(-20, de, kw)).toBe("−0,02 kW");
    expect(formatSignedPower(-0.4, de, { ...kw, unit: "W" })).toBe("0 W");
    expect(formatSignedPower(-9, de, { ...kw, unit: "W" })).toBe("−9 W");
    expect(formatSignedPower(1500, de, kw)).toBe("1,50 kW");
  });

  it("leaves out a label that reads like the one before, anew on every pass", () => {
    const label = uniqueLabels((v) => `${Math.round(v)} W`);
    expect([1, 1.4, 10, 100].map((v, i) => label(v, i))).toEqual(["1 W", "", "10 W", "100 W"]);
    // The next drawing starts at index 0 again: its first label stands.
    expect(label(100, 0)).toBe("100 W");
  });
});

describe("the step between two figures near a value (REQ DF-23)", () => {
  it("whole watts below a kilowatt, the last significant digit above under auto", () => {
    const auto = { unit: "auto" as const, decimals: 2, digits: 3 };
    expect(labelStepW(-4, auto)).toBe(1);
    expect(labelStepW(-1004, auto)).toBe(10);
    expect(labelStepW(-12_000, auto)).toBe(100);
    expect(labelStepW(-1004, { ...auto, digits: 2 })).toBe(100);
    expect(labelStepW(-1004, { ...auto, unit: "kW", decimals: 1 })).toBe(100);
    expect(labelStepW(-4, { ...auto, unit: "W" })).toBe(1);
  });
});
