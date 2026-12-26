/**
 * <enerlens-card> - energy flow card for Home Assistant.
 */
import { LitElement, type TemplateResult, html, nothing } from "lit";
import { AveragingBuffer, fetchHistory } from "./averaging";
import { ChargeTracker } from "./charge";
import {
  collectChargeIds,
  collectEntityIds,
  collectExtraIds,
  dashboardCards,
  memoryIdOf,
  newMemoryId,
  normalizeConfig,
} from "./config";
import {
  BUILD_ID,
  CARD_LABEL,
  CARD_NAME,
  CARD_VERSION,
  DETAIL_NAME,
  EDITOR_NAME,
  EXAMPLE_W,
  REPO_URL,
  STUB_ENTITIES,
} from "./const";
import { buildBreakdown, carries, refreshBreakdownValues } from "./consumers";
import { flowDesign, loadLiveDesigns } from "./designs";
import { CARD_GONE, CARD_GONE_MS } from "./detail-dialog";
import { periodStart } from "./energy";
import {
  CACHE_TIMES,
  cacheClearing,
  clearCache,
  enqueue,
  isLong,
  prepare,
  refreshOne,
  register,
  unregister,
} from "./energy-cache";
import {
  type EnergyView,
  cacheSetup,
  energyChipLabel,
  energyConfig,
  energyKey,
  fetchEnergy,
  firstWeekday,
  hasStatistics,
  lateNote,
  mainEntities,
  periodKey,
  timeZoneOf,
} from "./energy-view";
import { computeFlows, dotParams, planDots } from "./flow";
import { formatPercent, formatPower } from "./format";
import { HistoryLines, wattsFactor } from "./history-fetch";
import { restLine, shapeLine, zeroGaps } from "./history-line";
import { HoldTracker } from "./hold";
import { localize } from "./localize";
import { buildModel, buildModelFrom, readPowerW } from "./model";
import { applyStatus, fetchLastKnownStatus, readStatus, statusOptions } from "./outage";
import { type Arc, arcEase, glideCurve, listArc, listShift } from "./render/arc";
import {
  type DetailNode,
  type DetailRequest,
  labelRoom,
  openDetail,
  openMoreInfo,
  renderCross,
} from "./render/cross";
import { DotLayer, type DotTechnique, detectTechnique } from "./render/dots";
import { FanLayer } from "./render/fan";
import {
  type Box,
  type FieldFan,
  type FieldLay,
  type Obstacle,
  type RadialFan,
  exitDirection,
  fanPath,
  fieldFan,
  placeBlock,
  placeBlocks,
  radialFanTier,
} from "./render/fan-path";
import { NODE_R, VIEW_W, geometryFor, holesPathOf } from "./render/geometry";
import { groundIsDark, seeThrough } from "./render/ground";
import {
  type EnergyChip,
  type ScaleChip,
  renderExampleBanner,
  renderHeader,
  renderOutageBanner,
} from "./render/header";
import {
  GLIDE_MS,
  type HistoryRender,
  RowAnimator,
  renderList,
  renderSolarSide,
} from "./render/list";
import { mayStretchPaths, measurePathZoom } from "./render/path-zoom";
import { RingAnimator, type RingTools } from "./render/ring";
import { growth, sizeFactors } from "./render/sizing";
import { buildSolarRows, refreshSolarRows, rowSources, solarSegments } from "./solar";
import { SolarMemory } from "./solar-memory";
import { styles } from "./styles";
import {
  type Breakdown,
  type Config,
  ConfigError,
  type EnergyChoice,
  type EnergyPeriod,
  type Flows,
  type GridStatusSpec,
  type HomeAssistant,
  type Model,
  type NormalizedConsumer,
  type OutageState,
  type PvScale,
  REST_KEY,
  type RawConfig,
  type Sample,
  type ViewMode,
} from "./types";

/** Preferences kept while view.remember is on (REQ V-11, L-12): the name of
 *  each; the key comes from _memKey - per card with a memory_id (V-12). */
const MODE_KEY = "view-mode";
const SHOW_ALL_KEY = "show-all";
/** The energy chip's choice, "kw" for the power view (REQ EM-2). */
const ENERGY_KEY = "energy-period";
const PV_SCALE_KEY = "pv-scale";
/** The detail window's range in the power view (DF-4): one for all its windows. */
const DETAIL_RANGE_KEY = "detail-range";
/** A period is asked for again this often while it is shown (REQ EM-4). */
const ENERGY_REFRESH_MS = 5 * 60_000;
/** After a failed request, the next one comes this much sooner. */
const ENERGY_RETRY_MS = 30_000;
/**
 * The editor preview's look, handed from one preview card to the next (REQ
 * EM-14, 12.12.2026): Home Assistant builds a new preview card on every
 * change in the editor, and what was tapped on the old one - and the energy
 * figures it fetched - would be gone. Per memory id - which the editor
 * gives every card it opens (V-12); without one two cards could not be told
 * apart - in the page's memory only, never in the browser's storage and never
 * the dashboard's choice.
 */
interface PreviewLook {
  at: number;
  /** The start values the look was tapped against: a changed one wins (QB-4). */
  defaultMode: ViewMode;
  defaultScope: string;
  defaultPvScale: PvScale;
  defaultEnergy: EnergyChoice;
  mode: ViewMode;
  showAll: boolean;
  pvScale: PvScale;
  energyPeriod: EnergyPeriod | null;
  energyChosen: boolean;
  energyPending: EnergyPeriod | null | undefined;
  energyStale: boolean;
  energyKey: string;
  /** When the figures' configuration last changed - kept across a rebuild that keeps it. */
  energyKeyAt: number;
  energyViews: Map<EnergyPeriod, EnergyView>;
  energyAsked: Map<EnergyPeriod, { at: number; start: number; open: boolean }>;
  statsKey: string;
  statsOk: boolean | undefined;
  statsRemembered: boolean;
  statsRetryAt: number;
  lines: HistoryLines;
  buffer: AveragingBuffer | undefined;
  avgLongMinutes: number;
}
const PREVIEW_LOOKS = new Map<string, PreviewLook>();
/** A rebuild puts the new card in place of the old at once; a dialog opened
 *  anew comes later and starts in kW (EM-14). */
const PREVIEW_HANDOVER_MS = 1_000;
/** Typing an option that splits the figures anew (flow.min_w ...): asked for
 *  once the input has rested this long, not on every keystroke (EM-14). */
const PREVIEW_REST_MS = 2_000;

/** Background fill turns per run: the months of the span and some to spare (EM-20). */
const MAX_FILL_TURNS = 16;
/** The fan stops following the rows after this long, should a glide never end. */
const FAN_FOLLOW_MAX_MS = GLIDE_MS + 400;

/** localStorage throws in private mode and can be disabled outright; a lost
 *  preference must never cost more than the preference itself. */
function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not kept, nothing else changes.
  }
}

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** A row's drawn opacity, mid-animation included; 1 where it cannot be read. */
function rowOpacity(row: Element): number {
  const value = Number.parseFloat(getComputedStyle(row).opacity);
  return Number.isNaN(value) ? 1 : value;
}

/** Whether two grid-status settings mean the same thing - the entity and the
 *  state names, in order, which is all a latched outage depends on. */
function sameStatus(a?: GridStatusSpec, b?: GridStatusSpec): boolean {
  if (!a || !b) return a === b;
  const same = (x: string[], y: string[]) =>
    x.length === y.length && x.every((value, i) => value === y[i]);
  return a.entity === b.entity && same(a.outage, b.outage) && same(a.ok, b.ok);
}

/** The placeholders' invented readings, built once so they never count as a change. */
const EXAMPLE_STATES: HomeAssistant["states"] = Object.fromEntries(
  (Object.keys(STUB_ENTITIES) as (keyof typeof STUB_ENTITIES)[]).map((key) => [
    STUB_ENTITIES[key],
    {
      entity_id: STUB_ENTITIES[key],
      state: String(EXAMPLE_W[key]),
      attributes: { unit_of_measurement: "W", device_class: "power" },
      last_changed: "",
      last_updated: "",
    },
  ]),
);

/** Cards on the page, to find twins with the same memory_id (V-12). */
const LIVE = new Set<EnerLensCard>();

const isObject = (value: unknown): value is { views?: unknown } =>
  typeof value === "object" && value !== null;

const isPreview = (card: HTMLElement) =>
  (card as unknown as { preview?: boolean }).preview === true;

/** A node's ancestors from the document down, through shadow roots. */
function composedChain(node: Node): Node[] {
  const chain: Node[] = [];
  let at: Node | null = node;
  while (at) {
    chain.unshift(at);
    at = at.parentNode ?? (at instanceof ShadowRoot ? at.host : null);
  }
  return chain;
}

/** The card stands in Home Assistant's card editor dialog (EM-14). */
function inCardEditor(card: Node): boolean {
  return composedChain(card).some(
    (n) => n instanceof Element && n.localName === "hui-dialog-edit-card",
  );
}

/** Page order across shadow roots - where a dashboard puts each card. */
function composedOrder(a: Node, b: Node): number {
  const pa = composedChain(a);
  const pb = composedChain(b);
  let i = 0;
  while (i < pa.length && i < pb.length && pa[i] === pb[i]) i++;
  if (i >= pa.length || i >= pb.length) return pa.length - pb.length;
  // A shadow root comes before the light children of its host.
  if (pa[i] instanceof ShadowRoot) return -1;
  if (pb[i] instanceof ShadowRoot) return 1;
  return pa[i].compareDocumentPosition(pb[i]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

class EnerLensCard extends LitElement {
  static styles = styles;

  static properties = {
    // The setter below decides when hass is worth a render. Lit would wrap it
    // and render on every hass - and Home Assistant hands over a new one
    // whenever any entity anywhere changes (REQ T-3, EL-I1).
    hass: { attribute: false, noAccessor: true },
    _model: { state: true },
    _showAll: { state: true },
    _pvScale: { state: true },
    _outage: { state: true },
    _scale: { state: true },
    _seeThrough: { state: true },
  };

  private _hass?: HomeAssistant;
  private _config?: Config;
  private _rawConfig?: RawConfig;
  private _entityIds: string[] = [];
  /** State-of-charge and plugged entities: watched, never averaged (REQ L-15). */
  private _chargeIds: string[] = [];
  /** Entities of the extra fields: watched, never averaged (REQ Z-9). */
  private _extraIds: string[] = [];
  private readonly _charge = new ChargeTracker();
  /** The last value of each PV source: night or fault (REQ PV-2). */
  private readonly _solarMemory = new SolarMemory();
  /** Hands the model a consumer's charge as the tracker knows it now. */
  private readonly _chargeOf = (entity: string) =>
    this._charge.state(this._hass as HomeAssistant, entity);
  /** Conditions remember their last answer across an unavailable sensor (REQ L-18). */
  private readonly _holds = new HoldTracker();
  /** A period has no "now" to ask a condition about; only `always` holds there. */
  private readonly _heldOf = (consumer: NormalizedConsumer) =>
    this._holds.held(consumer, this._period !== null);
  private _model?: Model;
  /** Snapshot the list, ring and dots work from - advanced on the tick. */
  private _tickModel?: Model;
  private _tickTimer?: ReturnType<typeof setInterval>;
  private readonly _rows = new RowAnimator();
  /** Latest entries by key - the fan needs colour and value per row. */
  private _lastEntries = new Map<string, { w: number; color: string; threshold: number }>();
  /** The PV rows as last rendered - the PV fan reads them like the consumers' (PV-7). */
  private _lastSolar = new Map<string, { w: number; color: string; threshold: number }>();
  /** The fan from the PV rows into the PV node (PV-7). */
  private _solarFan?: FanLayer;
  private _mode: ViewMode = "current";
  private _buffer?: AveragingBuffer;
  /** The buffer the history was last fetched for (REQ V-6, issue #16). */
  private _historyFor?: AveragingBuffer;
  /** Oldest sample time when the window is not yet full (REQ V-6). */
  private _since?: string;
  private _resizeObserver?: ResizeObserver;
  private _intersectionObserver?: IntersectionObserver;
  private _dots?: DotLayer;
  /** The spur replaces the dots while a design is chosen (P-10). */
  private _designsPickedUp = false;
  private _warnedDesign?: string;
  private _fan?: FanLayer;
  private readonly _ring = new RingAnimator();
  /** The PV ring moves on its own: two rings in one animator would mix their ranks. */
  private readonly _solarRing = new RingAnimator();
  /** Frame loop that keeps the fan on the rows while they glide. */
  private _fanFollow?: number;
  /** When the fan stops following the rows, should a glide never end. */
  private _fanFollowUntil = 0;
  /**
   * Whether each fan was found clear for radial lines at rest (L-16). While
   * rows move the answer is kept, so no line flips between two looks.
   */
  private readonly _radialOk: { consumer?: boolean; solar?: boolean } = {};
  /** The step of the radial fallback each fan took at rest (L-16, 09.12.2026). */
  private readonly _radialTier: { consumer?: number; solar?: number } = {};
  /**
   * The last decision per fan with what it was made from, to half a pixel:
   * a draw with the same geometry takes it again - the steps cost up to five
   * full checks - and a value update that moves nothing keeps its step.
   */
  private _radialMemo: {
    consumer?: { key: string; lines?: Map<string, string>; tier?: number; free?: boolean };
    solar?: { key: string; lines?: Map<string, string>; tier?: number; free?: boolean };
  } = {};
  /** Whether each radial fan found a free lay at rest; else it has the fewest crossings (L-23). */
  private readonly _radialFree: { consumer?: boolean; solar?: boolean } = {};
  /**
   * Field lines (L-23), per fan: the lay decided at rest from this geometry
   * (to half a pixel), the lay it glides from and since when, and the lines
   * of the decision.
   */
  private _fieldState: {
    consumer?: FieldState;
    solar?: FieldState;
  } = {};
  /** What the last field decision found, per fan - for the checks (webkit-check). */
  private readonly _fieldFound: {
    consumer?: FieldLay & { share: number; crossings: number; hits: number };
    solar?: FieldLay & { share: number; crossings: number; hits: number };
  } = {};
  /** Rows are moving in the draw under way. */
  private _fanMoving = false;
  /**
   * The arc each block of rows stands on (LZ-17): where it glides from and
   * to, and since when. Cleared whenever the next arc should simply be there.
   */
  private readonly _arcs = new Map<"main" | "side", { from: Arc; to: Arc; start: number }>();
  /** The shift last written to each row, so a draw writes only what changed. */
  private _arcWritten = new WeakMap<HTMLElement, string>();
  /** Some row carries a shift - only then is there anything to take back. */
  private _arcAny = false;
  /** Whether the arc was last placed below the drawing - a switch jumps. */
  private _arcStacked?: boolean;
  /** The card's width when the arc was last measured from scratch. */
  private _arcWidth?: number;
  /** The history lines' data (LZ-18), fetched while a switch is on. */
  // Not readonly: a preview card takes over the old one's lines (EM-14).
  private _lines = new HistoryLines();
  private _linesTimer?: ReturnType<typeof setInterval>;
  /** Shapes drawn from the data at hand, by row; anew when data or step change. */
  private readonly _lineShapes = new Map<string, ReturnType<HistoryRender["shape"]>>();
  private _lineStamp = "";
  private _lineConfig?: Config;
  /** Each entity's line once per drawing - the rest needs the consumers' too. */
  private readonly _lineMemo = new Map<string, (number | null)[] | undefined>();
  /** The consumers the rest's line takes off, kept per fetch (DF-18). */
  private _restShown?: string[];
  private _restVersion = -1;
  /** Where the automatic place put the line, and what that was decided on. */
  private _autoPlace: "inline" | "below" = "below";
  private _autoKey = "";
  private _autoConfig?: Config;
  private _technique: DotTechnique = "static";
  private _motionQuery?: MediaQueryList;
  private _visible = true;
  /** True while the list wraps below the cross - the lanes only run there. */
  private _stacked = false;
  /** The content width the path zoom was last measured for (AN-7). */
  private _zoomedFor?: number;
  /** The body's width when the lists last went below (AN-3 hysteresis). */
  private _stackedWidth = 0;
  /**
   * False until a measurement has left the layout alone. The first one can move
   * the list from beside the cross to below it, which is a jump of most of the
   * card - gliding through it is a lurch, not a transition (REQ P-6).
   */
  private _settled = false;
  /** Filter lifted by the toggle above the list (REQ L-12). Kept per browser
   *  like the view mode, unless view.remember is off. */
  private _showAll = false;
  /** Scale of the PV ring (PV-5, PV-6). */
  private _pvScale: PvScale = "share";
  /** Plot width over VIEW_W - the ring inside the house node is sized by it. */
  private _scale = 1;
  /** The plot's width over the viewBox's, as last measured - unrounded, unlike _scale. */
  private _plotScale = 1;
  /** Inside of a circle in the plot's user units, as measured (K-16). */
  private _holeR = NODE_R;
  /** Whether the nodes' fill lets the lines show through (K-16), as read. */
  private _seeThrough = false;
  /** Latched grid outage; undefined until a real status has been seen (REQ NS-3). */
  private _outage: OutageState;
  /** The one history lookup that gives the latch its starting point (REQ NS-6). */
  private _outagePrefilled = false;
  /** Energy chip: the period shown, null = the power view (REQ EM-2). */
  private _energyPeriod: EnergyPeriod | null = null;
  /** Set by a tap on the chip; the editor preview loads only then (EM-14). */
  private _energyChosen = false;
  /** The background work of the day cache (EM-20, EM-21). */
  private _cacheTimer?: ReturnType<typeof setInterval>;
  /** The start of the background fill, on time rather than on the next check (EM-20). */
  private _startTimer?: ReturnType<typeof setTimeout>;
  /** What the page's cache knows this card by (EM-20). */
  private _cacheKey?: string;
  /** The preview's wait for typing to rest (EM-14). */
  private _restTimer?: ReturnType<typeof setTimeout>;
  /** When this card was first seen with a long period on offer. */
  private _cacheSeen = 0;
  private _cacheBusy = false;
  private _cacheFailures = 0;
  private _cacheRetryAt = 0;
  /** Fetched periods, kept while the entities stay the same. */
  private _energyViews = new Map<EnergyPeriod, EnergyView>();
  /** What the views were fetched for; a change empties them. */
  private _energyKey = "";
  /** When the figures' configuration last changed - typing in the editor (EM-14). */
  private _energyKeyAt = 0;
  /** Last request per period and the start it was for - one at a time, then every 5 min. */
  private _energyAsked = new Map<EnergyPeriod, { at: number; start: number; open: boolean }>();
  /** A period tapped to but not fetched yet; the card shows it once it is (EM-16).
   *  null = back to kW, undefined = nothing pending. */
  private _energyPending: EnergyPeriod | null | undefined;
  /** The main sensors the statistics check ran for, and its answer (QB-8);
   *  undefined = still waiting. */
  private _statsKey = "";
  private _statsOk: boolean | undefined;
  /** The first positive answer has brought back a remembered period (QB-4). */
  private _statsRemembered = false;
  /** After a failed check: when to ask again (QB-8). */
  private _statsRetryAt = 0;
  /** The card stands in Home Assistant's card editor (EM-14), read while connected. */
  private _inEditor = false;
  /** Figures handed over for other options: shown until the typing rests (EM-14). */
  private _energyStale = false;
  private _energyRestUntil = 0;
  private _energyRestTimer?: ReturnType<typeof setTimeout>;

  /**
   * The period the card draws: none for the example (E-5), and none in the
   * editor preview until the chip is tapped there (EM-14).
   */
  private get _period(): EnergyPeriod | null {
    if (!this._energyPeriod || this._example) return null;
    // Without power on offer there is nothing else to show, preview or not (QB-2).
    const power = this._config?.view.power !== false;
    // Year and 365 days load in the preview only on a tap, never by themselves (EM-14).
    if (
      (this as unknown as { preview?: boolean }).preview &&
      !this._energyChosen &&
      (power || isLong(this._energyPeriod))
    ) {
      return null;
    }
    return this._energyPeriod;
  }

  /**
   * What the quick button power/energy offers right now, null = power
   * (QB-2): the default periods only once the statistics are there (QB-8).
   */
  private _energyOffer(config: Config): (EnergyPeriod | null)[] {
    const view = config.view;
    const periods = view.energyDefault && this._statsOk !== true ? [] : view.energyPeriods;
    return [...(view.power ? [null] : []), ...periods];
  }

  /** The default periods still wait for the statistics check (QB-8). */
  private _statsWaiting(config: Config): boolean {
    return config.view.energyDefault && this._statsOk === undefined && !this._example;
  }

  /**
   * The start value, or - on opening - a remembered one while it is offered
   * and the button is one to switch (QB-4). A start value changed in the
   * editor shows at once (Markus 21.10.2026). Never writes: a value is only
   * stored on a tap.
   */
  private _startEnergy(config: Config, remembered: boolean): void {
    const offer = this._energyOffer(config);
    const start = config.view.defaultEnergy === "power" ? null : config.view.defaultEnergy;
    let pick = offer.includes(start) ? start : (offer[0] ?? null);
    if (remembered && config.view.remember && offer.length > 1) {
      const stored = load(this._memKey(ENERGY_KEY));
      const remembered = offer.find((p) => (p ?? "kw") === stored);
      if (remembered !== undefined) pick = remembered;
    }
    this._energyPeriod = pick;
  }

  /** Set until the first render has read what was remembered (V-12). */
  private _rememberPending = false;

  /** Where the preview's look is handed over: one slot per memory id (EM-14). */
  private _lookKey(): string | undefined {
    return this._config?.memoryId;
  }

  /** A preview card leaving: its look for the one that replaces it (EM-14). */
  private _leavePreviewLook(): void {
    const config = this._config;
    const key = this._lookKey();
    // Only from the card editor, and only a card that has drawn: a card moved
    // on a dashboard being edited leaves nothing for the editor to find.
    if (!config || !key || !isPreview(this) || !this._inEditor || this._rememberPending) return;
    const asked = new Map([...this._energyAsked].filter(([, a]) => !a.open));
    PREVIEW_LOOKS.set(key, {
      at: Date.now(),
      defaultMode: config.view.defaultMode,
      defaultScope: config.list.defaultScope,
      defaultPvScale: config.view.defaultPvScale,
      defaultEnergy: config.view.defaultEnergy,
      mode: this._mode,
      showAll: this._showAll,
      pvScale: this._pvScale,
      energyPeriod: this._energyPeriod,
      energyChosen: this._energyChosen,
      energyPending: this._energyPending,
      energyStale: this._energyStale,
      energyKey: this._energyKey,
      energyKeyAt: this._energyKeyAt,
      energyViews: new Map(this._energyViews),
      energyAsked: asked,
      statsKey: this._statsKey,
      statsOk: this._statsOk,
      statsRemembered: this._statsRemembered,
      statsRetryAt: this._statsRetryAt,
      lines: this._lines,
      buffer: this._buffer,
      avgLongMinutes: config.view.avgLongMinutes,
    });
  }

  /**
   * A new preview card takes the look of the one it replaces, if that left
   * just now (EM-14): every button whose start value stayed and whose value
   * is still offered, the energy figures for the same entities, the history
   * lines and the averages. True when it did - then nothing is read from the
   * dashboard's memory.
   */
  private _takePreviewLook(): boolean {
    const config = this._config;
    this._inEditor = inCardEditor(this);
    if (!config || !isPreview(this) || !this._inEditor) return false;
    const key = this._lookKey();
    const look = key ? PREVIEW_LOOKS.get(key) : undefined;
    if (!key || !look) return false;
    PREVIEW_LOOKS.delete(key);
    if (Date.now() - look.at > PREVIEW_HANDOVER_MS) return false;
    const view = config.view;
    if (look.defaultMode === view.defaultMode && view.modes.includes(look.mode)) {
      this._mode = look.mode;
    }
    const scope = look.showAll ? "full" : "filtered";
    if (look.defaultScope === config.list.defaultScope && config.list.scope.includes(scope)) {
      this._showAll = look.showAll;
    }
    if (look.defaultPvScale === view.defaultPvScale && view.pvScales.includes(look.pvScale)) {
      this._pvScale = look.pvScale;
    }
    this._lines = look.lines;
    if (look.buffer && look.avgLongMinutes === view.avgLongMinutes) this._buffer = look.buffer;
    // The statistics answer for the same sensors holds. A handover is no
    // opening: a later answer never brings in a remembered period.
    this._statsRemembered = true;
    if (look.statsKey === mainEntities(config).join(",") && look.statsOk !== undefined) {
      this._statsKey = look.statsKey;
      this._statsOk = look.statsOk;
      this._statsRetryAt = look.statsRetryAt;
    }
    const offer = this._energyOffer(config);
    const period =
      look.defaultEnergy === view.defaultEnergy && offer.includes(look.energyPeriod)
        ? look.energyPeriod
        : undefined;
    // Shown only as tapped: power after a tap back keeps nothing to show (EM-14).
    if (period) {
      this._energyPeriod = period;
      this._energyChosen = look.energyChosen;
    }
    if (look.energyKey === this._energyKey && !look.energyStale) {
      // The same entities and splitting: the same figures (EM-4) - and no
      // rest to wait for: nothing was typed that changes them (EM-14).
      this._energyKeyAt = look.energyKeyAt;
      this._energyViews = new Map(look.energyViews);
      this._energyAsked = new Map(look.energyAsked);
      // A tapped period still on its way when the old card left: asked anew.
      if (period !== undefined && look.energyPending && offer.includes(look.energyPending)) {
        this._energyPending = look.energyPending;
        this._ensureEnergy(look.energyPending, true);
      }
    } else if (period) {
      // Typed anew: the figures shown stay up until the input rests, then
      // the period is asked for once (EM-14, EM-16) - not on every keystroke.
      const shown = look.energyViews.get(period);
      if (shown) this._energyViews.set(period, shown);
      this._energyStale = true;
      this._energyRestUntil = Date.now() + PREVIEW_REST_MS;
      this._energyRestTimer = setTimeout(() => {
        this._energyRestTimer = undefined;
        if (this.isConnected && this._period) this._ensureEnergy(this._period, true);
      }, PREVIEW_REST_MS);
    }
    if (this._hass) this._tickModel = this._modelForMode(this._hass, config);
    return true;
  }

  /** The remembered value of each button that switches, on opening (QB-4). */
  private _applyRemembered(): void {
    const config = this._config;
    if (!config?.view.remember) return;
    if (config.view.modes.length > 1) {
      const stored = config.view.modes.find((m) => m === load(this._memKey(MODE_KEY)));
      if (stored) this._mode = stored;
    }
    if (config.list.scope.length > 1) {
      const stored = load(this._memKey(SHOW_ALL_KEY));
      if (stored === "1") this._showAll = config.list.scope.includes("full");
      if (stored === "0") this._showAll = !config.list.scope.includes("filtered");
    }
    if (config.view.pvScales.length > 1) {
      const stored = config.view.pvScales.find((s) => s === load(this._memKey(PV_SCALE_KEY)));
      if (stored) this._pvScale = stored;
    }
    this._startEnergy(config, true);
    if (this._hass) this._tickModel = this._modelForMode(this._hass, config);
  }

  /**
   * Where a remembered value lives (REQ V-12). Without a memory_id: shared
   * by the browser, as before. With one: the view, the id and - for the
   * later of two cards with the same id in this view, never the first - a
   * suffix. The editor preview reads the card it previews and is no twin.
   */
  private _memKey(name: string): string {
    const id = this._config?.memoryId;
    if (!id) return `enerlens-${name}`;
    const view = location.pathname.replace(/^\/+|\/+$/g, "");
    let rank = 0;
    if (!isPreview(this)) {
      rank = this._rankInDashboard(id) ?? this._rankOnPage(id);
    }
    return `enerlens:${view}:${id}${rank > 0 ? `#${rank + 1}` : ""}:${name}`;
  }

  /**
   * Cards before this one with the same id in its view, counted in the
   * dashboard's configuration - the same on every device and whatever loads
   * first; on screen a masonry column can put a copy before its original.
   * Undefined where the configuration is not to be found (V-12).
   */
  private _rankInDashboard(id: string): number | undefined {
    let own: unknown;
    let dashboard: { views?: unknown } | undefined;
    for (const node of composedChain(this).reverse()) {
      const el = node as { localName?: string; config?: unknown; lovelace?: { config?: unknown } };
      if (own === undefined && el.localName === "hui-card" && el.config) own = el.config;
      if (!dashboard && isObject(el.lovelace?.config)) dashboard = el.lovelace.config;
    }
    if (own === undefined || !dashboard || !Array.isArray(dashboard.views)) return undefined;
    for (const view of dashboard.views) {
      const cards = dashboardCards(view);
      const at = cards.indexOf(own as Record<string, unknown>);
      if (at === -1) continue;
      return cards.slice(0, at).filter((c) => memoryIdOf(c.memory_id) === id).length;
    }
    return undefined;
  }

  /** The fallback: twins on the page in the order of the document. */
  private _rankOnPage(id: string): number {
    const twins = [...LIVE]
      .filter((c) => c.isConnected && !isPreview(c) && c._config?.memoryId === id)
      .sort(composedOrder);
    return Math.max(0, twins.indexOf(this));
  }

  /** Asks once per set of main sensors whether the default periods can work (QB-8). */
  private _checkStatistics(): void {
    const config = this._config;
    const hass = this._realHass;
    if (!config?.view.energyDefault || !hass || this._example) return;
    const key = mainEntities(config).join(",");
    const retry = this._statsRetryAt > 0 && Date.now() >= this._statsRetryAt;
    if (key === this._statsKey && !retry) return;
    this._statsKey = key;
    this._statsRetryAt = 0;
    // A retry keeps power on show rather than an empty room.
    if (!retry) this._statsOk = undefined;
    hasStatistics(hass, config).then((ok) => {
      if (this._statsKey !== key) return;
      // Home Assistant restarting is no answer: power for now, another try
      // in half a minute, like a failed period (EM-4).
      if (ok === undefined) this._statsRetryAt = Date.now() + ENERGY_RETRY_MS;
      this._statsOk = ok ?? false;
      if (ok === false) console.warn(localize("energy.no_statistics", hass));
      // A remembered period counts on opening only - the first answer, not
      // one after the sensors were changed in the editor (QB-4).
      if (ok && this._config) {
        this._startEnergy(this._config, !this._statsRemembered);
        this._statsRemembered = true;
      }
      this.requestUpdate();
    });
  }

  /** The configuration as drawn: in a period with kWh and W x 1 h (EM-7, EM-8). */
  private _shownConfig(): Config {
    const config = this._config as Config;
    const period = this._period;
    return period ? energyConfig(config, this._energyViews.get(period)) : config;
  }

  /** Energy per connection over the period, or the live split (REQ EM-8). */
  private _flowsOf(model: Model): Flows {
    const period = this._period;
    if (!period) return computeFlows(model, this._config?.flow.batteryTask);
    return this._energyViews.get(period)?.flowsW ?? {};
  }

  /**
   * The chip steps on from what is shown, or from a period still on its way.
   * A period that is not there yet is fetched first and shown when it is
   * complete: the card keeps its picture until then, and chip, figures, list
   * and fan change together - rows glide, come and go as with the filter
   * button, instead of an empty list filling up (EM-16, 20.10.2026).
   */
  private _cycleEnergy(): void {
    if (!this._config) return;
    const order = this._energyOffer(this._config);
    // From what is shown: the preview shows kW even with a period remembered.
    const from = this._energyPending !== undefined ? this._energyPending : this._period;
    this._selectEnergy(order[(order.indexOf(from) + 1) % order.length]);
  }

  /** Power or a period, picked directly (expanded, QB-10) or as the next one. */
  private _selectEnergy(next: EnergyPeriod | null): void {
    const hass = this._hass;
    if (!this._config) return;
    const ready = next === null || (hass !== undefined && this._fresh(next, hass, Date.now()));
    if (ready) {
      this._energyPending = undefined;
      this._showEnergy(next);
      return;
    }
    this._energyPending = next;
    // The chip shows the tap at once; the figures follow when they are there.
    this.requestUpdate();
    this._ensureEnergy(next, true);
  }

  private _showEnergy(period: EnergyPeriod | null): void {
    this._energyPeriod = period;
    // Only now: in the preview a remembered period would otherwise show up,
    // empty, while the tapped one is still loading (EM-14, EM-16).
    this._energyChosen = true;
    // A tap in the editor preview is a look, not a choice for the dashboard.
    const preview = (this as unknown as { preview?: boolean }).preview;
    if (this._config?.view.remember && !preview) store(this._memKey(ENERGY_KEY), period ?? "kw");
    if (this._hass && this._config) this._tickModel = this._modelForMode(this._hass, this._config);
    this.requestUpdate();
  }

  /**
   * What the detail window needs from the card (DF-3): the configuration,
   * the period it shows (null = the power view) and the periods it offers.
   */
  detailState(): {
    config: Config;
    period: EnergyPeriod | null;
    periods: EnergyPeriod[];
    shown: string[];
  } | null {
    if (!this._config) return null;
    return {
      config: this._config,
      // The consumers the list shows now: the rest is the house without them (DF-18).
      shown: [...(this._lastEntries?.keys() ?? [])].filter((key) => key !== REST_KEY),
      // A period tapped to but still loading is the one the card is going to.
      period: this._energyPending !== undefined ? this._energyPending : this._period,
      periods: this._energyOffer(this._config).filter((p): p is EnergyPeriod => p !== null),
    };
  }

  /** The range the detail window picked last on this card (DF-4), if remembered. */
  detailRange(): string | null {
    if (!this._config?.view.remember || isPreview(this)) return null;
    return load(this._memKey(DETAIL_RANGE_KEY));
  }

  /**
   * Fills the day cache in the background once a card offering Year or 365
   * days has shown for ten seconds, then computes one day again every five
   * minutes - not in the editor preview, not on a hidden page (EM-20, EM-21).
   */
  private _maintainCache(): void {
    const hass = this._hass;
    const config = this._config;
    if (!hass || !config || this._example || isPreview(this)) return;
    if (!config.view.energyPeriods.some(isLong)) return;
    const now = Date.now();
    // Known to the page from the start - the fill of the first card takes
    // the consumers of all along (EM-20).
    const setup = cacheSetup(hass, config, false);
    const key = register(setup, now);
    if (this._cacheKey !== undefined && this._cacheKey !== key) unregister(this._cacheKey);
    this._cacheKey = key;
    if (typeof document !== "undefined" && document.hidden) return;
    if (this._cacheSeen === 0) this._cacheSeen = now;
    if (now - this._cacheSeen < CACHE_TIMES.startMs || now < this._cacheRetryAt) return;
    if (this._cacheBusy) return;
    this._cacheBusy = true;
    // Gone, hidden or replaced: the fill stops and goes on at a later check.
    const away = () =>
      this._config !== config ||
      !this.isConnected ||
      (typeof document !== "undefined" && document.hidden);
    const run = async () => {
      // One month per turn in the queue, the pause outside it: a tap on Year
      // waits for one month at most, never for the whole fill (EM-20). The
      // time it runs, not the time it was queued. A bounded number of turns
      // per run - the next check goes on.
      let turns = 0;
      while (
        await enqueue(() => prepare(setup, Date.now(), undefined, false, undefined, false, 1))
      ) {
        if (away() || ++turns >= MAX_FILL_TURNS) return;
        await new Promise((r) => setTimeout(r, CACHE_TIMES.pauseMs));
      }
      if (away()) return;
      await enqueue(() => refreshOne(setup, Date.now()));
    };
    run()
      .then(() => {
        this._cacheFailures = 0;
      })
      .catch((error) => {
        // Half a minute from the failure, then twice as long each time, at
        // most ten minutes.
        console.warn(error);
        this._cacheFailures++;
        this._cacheRetryAt =
          Date.now() +
          Math.min(CACHE_TIMES.retryMs * 2 ** (this._cacheFailures - 1), CACHE_TIMES.retryMaxMs);
      })
      .finally(() => {
        this._cacheBusy = false;
      });
  }

  /**
   * The development cards' button that clears the energy cache: with
   * `debug.cache_reset` and Year or 365 days on offer; never in the preview
   * or the example, never before the first hass (QB-16).
   */
  private _cacheResetButton(config: Config): { busy: boolean; onClick: () => void } | undefined {
    if (!this._hass || this._example || isPreview(this)) return undefined;
    if (!config.debug.cacheReset || !config.view.energyPeriods.some(isLong)) return undefined;
    return { busy: cacheClearing(), onClick: () => this._clearCache() };
  }

  /** Clears the cache once for the page; every card is locked meanwhile (QB-16). */
  private _clearCache(): void {
    if (cacheClearing()) return;
    const done = clearCache();
    for (const card of LIVE) card.requestUpdate();
    done
      .catch((error) => console.warn(error))
      .finally(() => {
        const now = Date.now();
        for (const card of LIVE) card._afterCacheCleared(now);
      });
  }

  /**
   * After the cache was cleared: a long period shown is fetched anew like a
   * tap - its figures stay until then (EM-16) - and the background fill starts
   * at once, without its ten seconds or a pending retry (QB-16).
   */
  private _afterCacheCleared(now: number): void {
    this._cacheSeen = now - CACHE_TIMES.startMs;
    this._cacheRetryAt = 0;
    this._cacheFailures = 0;
    if (this._period && isLong(this._period)) this._ensureEnergy(this._period, true);
    this._maintainCache();
    this.requestUpdate();
  }

  /** Remembers a range picked in the detail window (DF-4, like V-11). */
  keepDetailRange(range: string): void {
    if (this._config?.view.remember && !isPreview(this)) {
      store(this._memKey(DETAIL_RANGE_KEY), range);
    }
  }

  /**
   * A period's figures for the detail window - the card's own while they are
   * current, so window and node show the same (DF-3); otherwise fetched once
   * and kept for the card as well. Never switches what the card shows.
   */
  async detailEnergy(period: EnergyPeriod): Promise<EnergyView> {
    const hass = this._hass;
    const config = this._config;
    if (!hass || !config) throw new Error("EnerLens: no configuration");
    const now = Date.now();
    const view = this._energyViews.get(period);
    if (
      view?.detail &&
      !view.detail.earlyPending &&
      !this._energyStale &&
      this._fresh(period, hass, now) &&
      (view.final || now - view.fetchedAt < ENERGY_REFRESH_MS)
    ) {
      return view;
    }
    const key = this._energyKey;
    // The window shows each sensor from its own start: those days now (DF-3).
    const fresh = await fetchEnergy(hass, config, period, now, undefined, {
      preview: isPreview(this),
      early: true,
      // A configuration replaced meanwhile (typing in the editor): not filled any more.
      stale: () => this._staleFetch(key),
    });
    if (key === this._energyKey) {
      this._energyViews.set(period, fresh);
      if (this._period === period && this._hass && this._config) {
        this._tickModel = this._modelForMode(this._hass, this._config);
        this.requestUpdate();
      }
    }
    return fresh;
  }

  /**
   * Whether a long fetch started for `key` is not needed any more: the
   * configuration was replaced, or - the editor preview - the card left the
   * page, as the editor drops its preview at every keystroke (EM-14).
   */
  private _staleFetch(key: string): boolean {
    return key !== this._energyKey || (isPreview(this) && !this.isConnected);
  }

  /** A fetched view of the period that is running now. */
  private _fresh(period: EnergyPeriod, hass: HomeAssistant, now: number): boolean {
    const view = this._energyViews.get(period);
    return (
      view !== undefined &&
      view.start ===
        periodKey(period, periodStart(period, now, timeZoneOf(hass), firstWeekday(hass)))
    );
  }

  /**
   * Asks for a period when it has none yet, when the last answer is five
   * minutes old (EM-4), or when a new day, week or month began - the old
   * figures stay up until the new ones are there. After a render, like the
   * averaging history, so the editor preview - flagged only after the first
   * hass - never asks by itself.
   */
  private _ensureEnergy(wanted?: EnergyPeriod, tapped = false): void {
    const period = wanted ?? this._period;
    const hass = this._hass;
    const config = this._config;
    if (!period || !hass || !config) return;
    const now = Date.now();
    const start = periodKey(period, periodStart(period, now, timeZoneOf(hass), firstWeekday(hass)));
    // Figures handed over in the editor wait for the typing to rest (EM-14).
    if (!tapped && now < this._energyRestUntil) return;
    const asked = this._energyAsked.get(period);
    // A tap asks again after a failed try at once - only not twice at a time.
    if (asked?.open) return;
    // A closed period written past its end changes no more (EM-17) - unless
    // it was handed over from a configuration typed meanwhile (EM-14).
    const shown = this._energyViews.get(period);
    if (shown?.final && shown.start === start && !this._energyStale) return;
    if (!tapped && asked && asked.start === start && now - asked.at < ENERGY_REFRESH_MS) return;
    // The preview waits until typing rests for two seconds before it fills
    // a year anew (EM-14).
    if (isLong(period) && isPreview(this) && now - this._energyKeyAt < PREVIEW_REST_MS) {
      // One timer at a time, gone with the card.
      if (this._restTimer === undefined) {
        this._restTimer = setTimeout(() => {
          this._restTimer = undefined;
          // What is wanted when it rests, not what was tapped first.
          const next = this._energyPending === undefined ? wanted : this._energyPending;
          if (this.isConnected && next) this._ensureEnergy(next, tapped);
        }, PREVIEW_REST_MS);
      }
      return;
    }
    const ask = { at: now, start, open: true };
    this._energyAsked.set(period, ask);
    const key = this._energyKey;
    fetchEnergy(hass, config, period, now, undefined, {
      preview: isPreview(this),
      stale: () => this._staleFetch(key),
    })
      .then((view) => {
        ask.open = false;
        // A configuration with other entities came meanwhile: its own fetch follows.
        if (key !== this._energyKey) return;
        this._energyViews.set(period, view);
        this._energyStale = false;
        if (this._energyPending === period) {
          this._energyPending = undefined;
          this._showEnergy(period);
          return;
        }
        if (this._hass && this._config && this._period === period) {
          this._tickModel = this._modelForMode(this._hass, this._config);
        }
        this.requestUpdate();
      })
      .catch((error) => {
        // The picture stays as it was. A slow or restarting Home Assistant
        // gets another try in half a minute rather than in five.
        console.warn(error);
        ask.open = false;
        // An answer for an older configuration says nothing about a newer tap.
        if (key !== this._energyKey) return;
        if (this._energyAsked.get(period) === ask)
          ask.at = now - ENERGY_REFRESH_MS + ENERGY_RETRY_MS;
        if (this._energyPending === period) {
          this._energyPending = undefined;
          this.requestUpdate();
        }
      });
  }

  /** The chip as the header draws it; undefined without periods (EM-2). */
  private _energyChip(hass: HomeAssistant, config: Config): EnergyChip | undefined {
    if (this._example) return undefined;
    const waiting = this._statsWaiting(config);
    // While waiting the room is that of the button to come (QB-8).
    const order = waiting
      ? [...(config.view.power ? [null] : []), ...config.view.energyPeriods]
      : this._energyOffer(config);
    // The tap shows at once, even while the period's figures are on their way.
    const period = this._energyPending !== undefined ? this._energyPending : this._period;
    if (order.length < 2 && period === null && !waiting) return undefined;
    const view = period ? this._energyViews.get(period) : undefined;
    const next = order[(order.indexOf(period) + 1) % order.length];
    const unit = config.power.unit;
    const active = energyChipLabel(period, view, hass, unit);
    const late = period !== null && view?.lateStart === true;
    return {
      labels: order.map((p) => energyChipLabel(p, undefined, hass, unit)),
      active,
      ariaLabel: localize("energy.chip", hass, {
        mode: active,
        next: energyChipLabel(next, undefined, hass, unit),
      }),
      inPeriod: period !== null,
      late,
      waiting,
      title: late && view ? lateNote(view, period, config, hass) : "",
      onCycle: () => this._cycleEnergy(),
      // Expanded: the date of a late start only in the tooltip, so no value
      // grows when it is picked (QB-14, EM-2).
      options: order.map((p) => {
        const v = p ? this._energyViews.get(p) : undefined;
        const lateHere = p !== null && v?.lateStart === true;
        return {
          label: energyChipLabel(p, undefined, hass, unit),
          late: lateHere,
          title: lateHere && v ? lateNote(v, p, config, hass) : "",
        };
      }),
      selected: order.indexOf(period),
      onSelect: (index: number) => this._selectEnergy(order[index]),
    };
  }

  /** Drawn node diameter in CSS px; mirrors --el-node-size in styles.ts. */
  private get _nodePx(): number {
    return Math.max(70, 112 * this._scale + 11);
  }

  /** The arrangement as drawn now (AN-1): the battery decides the triangle's height. */
  private _geometry() {
    const config = this._config as Config;
    return geometryFor(config.layout, config.flow.lines, (this._model?.battery ?? null) !== null);
  }

  /** One tap, the next scale of the PV ring (PV-6); remembered like the rest (V-12). */
  private _cyclePvScale(): void {
    const scales = this._config?.view.pvScales ?? [];
    if (scales.length < 2) return;
    this._setPvScale(scales[(scales.indexOf(this._pvScale) + 1) % scales.length]);
  }

  /** A scale of the PV ring, picked directly or as the next one (PV-6, QB-10). */
  private _setPvScale(scale: PvScale): void {
    this._pvScale = scale;
    if (this._config?.view.remember && !isPreview(this)) {
      store(this._memKey(PV_SCALE_KEY), this._pvScale);
    }
  }

  /** The PV scale chip as the header draws it; undefined when fixed or absent (PV-6). */
  private _pvScaleChip(hass: HomeAssistant, config: Config): ScaleChip | undefined {
    const scales = config.view.pvScales;
    if (scales.length < 2) return undefined;
    const label = (scale: PvScale) => localize(`pv_scale.${scale}`, hass);
    const next = scales[(scales.indexOf(this._pvScale) + 1) % scales.length];
    const titleKey =
      this._pvScale === "peak" && this._period
        ? "pv_scale.peak_period_title"
        : `pv_scale.${this._pvScale}_title`;
    return {
      labels: scales.map(label),
      active: label(this._pvScale),
      ariaLabel: localize("pv_scale.chip", hass, { mode: label(this._pvScale), next: label(next) }),
      title: localize(titleKey, hass),
      onCycle: () => this._cyclePvScale(),
      // Expanded, each scale says what it shows (PV-6, QB-10).
      titles: scales.map((scale) =>
        localize(
          scale === "peak" && this._period
            ? "pv_scale.peak_period_title"
            : `pv_scale.${scale}_title`,
          hass,
        ),
      ),
      selected: scales.indexOf(this._pvScale),
      onSelect: (index: number) => this._setPvScale(scales[index]),
    };
  }

  private _toggleShowAll(): void {
    this._showAll = !this._showAll;
    if (this._config?.view.remember && !isPreview(this)) {
      store(this._memKey(SHOW_ALL_KEY), this._showAll ? "1" : "0");
    }
    // Re-select at once rather than on the next tick; the FLIP in updated()
    // glides the rows that move.
    if (this._hass && this._config) this._tickModel = this._modelForMode(this._hass, this._config);
  }
  private readonly _onVisibility = () => {
    this._syncPlayState();
    if (document.visibilityState === "hidden") this._pause(Date.now());
    else {
      this._resume();
      // Back: the history lines catch up at once if due (LZ-18).
      this._ensureLines();
    }
  };

  /** When the card stopped seeing readings: page hidden, connection lost,
   *  taken out of the page, or a tick that came far too late (REQ V-7). */
  private _pausedAt?: number;
  /** When the last tick ran - a device asleep says nothing, its timers just stop. */
  private _lastTick?: number;

  private _pause(at: number): void {
    this._pausedAt ??= at;
  }

  /**
   * Back from a pause: one that outlasted update_interval_s is a gap. The
   * buffer holds no value across it, and counts as not prefilled, so the
   * check after the next render fetches the history again - at once in an
   * average view, otherwise when one is chosen (REQ V-7, issue #18).
   */
  private _resume(): void {
    const since = this._pausedAt;
    if (since === undefined || !this.isConnected || document.visibilityState === "hidden") return;
    if (this._realHass?.connected === false) return;
    this._pausedAt = undefined;
    const now = Date.now();
    // The tick that was due during the pause comes late now - it must not
    // count the same pause a second time.
    this._lastTick = now;
    if (!this._config || now - since <= this._config.updateIntervalS * 1000) return;
    this._buffer?.markGap(since, now);
    this._historyFor = undefined;
    if (this._hass) this._tickModel = this._modelForMode(this._hass, this._config);
    this.requestUpdate();
  }
  private readonly _onMotionChange = () => this.requestUpdate();
  /** The fill of a circle changed after drawing - card-mod arriving late, a
   *  theme - and the browser says so; nothing in hass would (REQ K-16, T-3). */
  private readonly _onTransitionEnd = (ev: Event) => {
    const { propertyName, target } = ev as TransitionEvent;
    if (propertyName !== "outline-color" || !(target instanceof HTMLElement)) return;
    const plot = target.classList.contains("node") ? target.closest(".plot") : null;
    if (plot) this._measureHoles(plot as HTMLElement);
  };
  /** How much the browser stretches motion paths (issue #7, render/path-zoom.ts). */
  private _pathZoom = 1;
  private readonly _onWindowResize = () => {
    this._measurePathZoom();
    // A new zoom moves text by fractions of a pixel without resizing the
    // card: the rows' arc and lines follow on the next frame, not on the next
    // tick (LZ-17 "G" measures the whole list's middle).
    if (this._zoomFrame !== undefined) return;
    this._zoomFrame = requestAnimationFrame(() => {
      this._zoomFrame = undefined;
      if (this.isConnected) this._updateFan();
    });
  };
  private _zoomFrame?: number;

  set hass(real: HomeAssistant) {
    this._realHass = real;
    if (real.connected === false) this._pause(Date.now());
    else this._resume();
    const wasExample = this._example;
    const hass = this._withExample(real);
    const previous = this._hass;
    this._hass = hass;
    if (!this._config) return;
    this._checkStatistics();
    // Only rebuild and draw when something the card shows changed (REQ T-3).
    if (previous && wasExample === this._example && !this._shownChanged(previous, hass)) return;
    if (this._config.gridStatus) {
      this._outage = readStatus(hass, this._config.gridStatus, this._outage);
    }
    this._observeCharge(hass);
    // Invented readings are no last values of real sources (E-5).
    if (!this._example) this._solarMemory.observe(hass, this._config.solarSources);
    this._model = buildModel(
      hass,
      this._config,
      this._chargeOf,
      this._solarMemory.values,
      this._heldOf,
    );
    this._tickModel ??= this._model;
    // Invented readings never go into the averages: they would outlive the
    // example as a "measured" mean (E-5).
    if (!this._example) this._recordSamples(hass);
    // A new model asks for a render by itself; a theme, a language or a
    // reconnect changes none, so the request is made here for all of them.
    this.requestUpdate("hass", previous);
  }
  /** Whether the card shows invented readings, marked as such (REQ E-5). */
  private _example = false;
  /** A tap on an example node would open a dialog for an entity that does not exist. */
  private _onMoreInfo = (ev: Event): void => {
    if (this._example) ev.stopPropagation();
  };

  /**
   * Grid or battery with two sensors: Home Assistant's dialog manager opens
   * the detail window (REQ DF-2). In the editor's preview it would cover the
   * editor - there the entity of the running direction opens, as before.
   */
  /**
   * The ring's tooltip (R-8): written straight into its element, so a pointer moving over the
   * ring never costs a render. Empty text hides it. Kept inside the card and clear of its edge.
   */
  private _showRingTip(text: string, ev: PointerEvent): void {
    const tip = this.shadowRoot?.querySelector<HTMLElement>(".ring-tip");
    const card = this.shadowRoot?.querySelector<HTMLElement>("ha-card");
    if (!tip || !card) return;
    if (!text) {
      tip.hidden = true;
      return;
    }
    tip.textContent = text;
    tip.hidden = false;
    const box = card.getBoundingClientRect();
    const left = Math.min(ev.clientX - box.left + 12, box.width - tip.offsetWidth - 4);
    tip.style.left = `${Math.max(4, left)}px`;
    tip.style.top = `${Math.max(4, ev.clientY - box.top - tip.offsetHeight - 10)}px`;
  }

  private _onDetail = (ev: Event): void => {
    ev.stopPropagation();
    if (this._example) return;
    const request = (ev as CustomEvent<DetailRequest>).detail;
    const origin = ev.composedPath()[0] as HTMLElement | undefined;
    if (isPreview(this)) {
      if (request.entity) openMoreInfo(origin ?? this, request.entity);
      return;
    }
    this.dispatchEvent(
      new CustomEvent("show-dialog", {
        bubbles: true,
        composed: true,
        detail: {
          dialogTag: DETAIL_NAME,
          // The element comes with the bundle (G-4): nothing to load.
          dialogImport: () => Promise.resolve(),
          dialogParams: {
            card: this,
            node: request.node,
            origin,
            entity: request.entity,
            focus: request.focus,
          },
        },
      }),
    );
  };

  /** The hass Home Assistant handed over, before any example was put in. */
  private _realHass?: HomeAssistant;

  /**
   * A new card starts with placeholder sensors (E-5). Where none of the
   * configured entities exists and they are only those placeholders, the card
   * reads invented values instead and says so in a banner - in the card
   * picker, which sets no preview flag, in the editor and on a dashboard
   * alike. Any real configuration, even one whose sensors are missing, keeps
   * its own readings: measured values are never made up.
   */
  private _withExample(hass: HomeAssistant): HomeAssistant {
    // Every entity the configuration names counts - extra values and charge
    // sensors too - and one Home Assistant knows of, even without a state yet
    // (a restart), is real.
    const ids = [...this._entityIds, ...this._extraIds, ...this._chargeIds];
    const placeholders: string[] = Object.values(STUB_ENTITIES);
    this._example =
      this._entityIds.length > 0 &&
      ids.every((id) => placeholders.includes(id)) &&
      !ids.some((id) => hass?.states?.[id] || hass?.entities?.[id]);
    if (!this._example) return hass;
    return { ...hass, states: { ...hass.states, ...EXAMPLE_STATES } };
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  /**
   * Whether anything the card shows differs between two hass objects (REQ
   * T-3): the state of any entity it reads, and what Home Assistant writes
   * them with - language, number format, its formatter, a display precision -
   * plus the theme and the connection. The list follows what HA's own cards
   * compare (has-changed.ts), less what this card never reads. What render
   * reads directly and is missed here waits for the next tick at most; what
   * only this setter derives - the outage latch, the charge memory, the
   * samples - waits for the next change that passes, so its inputs belong here.
   */
  private _shownChanged(a: HomeAssistant, b: HomeAssistant): boolean {
    const ids = [...this._entityIds, ...this._chargeIds, ...this._extraIds];
    if (ids.some((id) => a.states[id] !== b.states[id])) return true;
    // An extra field is written the way Home Assistant writes it. HA rebuilds
    // its formatter after a new precision, number format or translation - only
    // then is the new text there to show (REQ Z-5, Z-9).
    if (
      a.language !== b.language ||
      a.locale !== b.locale ||
      a.formatEntityState !== b.formatEntityState ||
      a.themes !== b.themes ||
      a.connected !== b.connected
    ) {
      return true;
    }
    if (a.entities === b.entities) return false;
    return ids.some(
      (id) => a.entities?.[id]?.display_precision !== b.entities?.[id]?.display_precision,
    );
  }

  /** Remembers plugged state and the last state of charge (REQ L-15). */
  private _observeCharge(hass: HomeAssistant): void {
    if (!this._config || this._chargeIds.length === 0) return;
    this._charge.observe(hass, this._config.consumers);
    this._holds.observe(hass, this._config.consumers);
  }

  /**
   * The entities the history lines need (LZ-18): every configured consumer,
   * not only the rows shown, so a new row has its line at once; for the rest
   * the house and the PV fed in past it (DF-18, PV-3); the PV sources.
   */
  private _lineIds(): string[] {
    const config = this._config;
    if (!config) return [];
    const { consumers, solar } = config.list.history;
    const ids = new Set<string>();
    if (consumers && config.list.enabled) {
      for (const c of config.consumers) ids.add(c.entity);
      const house = config.sources.house;
      if (house.kind === "single") ids.add(house.entity);
      for (const s of config.solarSources) if (s.excluded) ids.add(s.entity);
    }
    // The PV rows' sources: the list, or the one entity (PV-11).
    if (solar && config.list.solar) {
      for (const s of rowSources(config)) ids.add(s.entity);
    }
    return [...ids];
  }

  /**
   * Fetches the history lines when due (LZ-18): in a preview once only
   * (issue #17), not for the example (E-5), not in a period, not while
   * nobody looks (P-8). One fetch at a time; a new answer draws again.
   */
  private _ensureLines(): void {
    const config = this._config;
    const hass = this._realHass ?? this._hass;
    if (!config || !hass || this._example || this._period) return;
    if (!this._visible || document.hidden) return;
    // Only sensors HA knows as power: a half-typed entity in the editor asks nothing.
    const ids = this._lineIds().filter((id) => wattsFactor(hass, id) !== undefined);
    if (ids.length === 0) return;
    const now = Date.now();
    const hours = config.list.history.hours;
    // In a preview - the editor's dialog, a dashboard being edited - once
    // per set of entities and hours, never again: a picture of how it looks,
    // without asking on every keystroke (issue #17, Markus 19.11.2026).
    if (isPreview(this) ? this._lines.has(ids, hours) : !this._lines.due(now, ids, hours)) return;
    const before = this._lines.version;
    void this._lines.refresh(hass, ids, hours, now).then(() => {
      if (this._lines.version !== before) this.requestUpdate();
    });
  }

  /** What the list needs to draw the history lines, or undefined (LZ-18). */
  private _historyRender(breakdown: Breakdown, config: Config): HistoryRender | undefined {
    const history = config.list.history;
    if (!history.consumers && !history.solar) return undefined;
    const hass = this._hass;
    const now = Date.now();
    // Drawn anew with new data, every half minute for the running step, and
    // after an edit (a threshold, a unit).
    const stamp = `${this._lines.version}|${Math.floor(now / 30_000)}`;
    if (stamp !== this._lineStamp || config !== this._lineConfig) {
      this._lineStamp = stamp;
      this._lineConfig = config;
      this._lineShapes.clear();
      this._lineMemo.clear();
    }
    // The rest takes off the consumers shown (DF-18) - as they were when the
    // data came, so it does not jump as rows come and go between fetches.
    if (this._restVersion !== this._lines.version || this._restShown === undefined) {
      this._restVersion = this._lines.version;
      this._restShown = breakdown.entries
        .filter((e) => !e.isRest && e.entity)
        .map((e) => e.entity as string);
    }
    const shown = this._restShown;
    const lineOf = (id: string, invert = false) => {
      const key = `${id}|${invert}`;
      if (!this._lineMemo.has(key))
        this._lineMemo.set(key, hass ? this._lines.line(hass, id, now, invert) : undefined);
      return this._lineMemo.get(key);
    };
    // The example's values have no history (E-5).
    const example = this._example;
    const tip = (max: number) =>
      localize("list.history_tip", hass, {
        hours: String(history.hours),
        max: hass ? formatPower(max, hass, config.power) : String(Math.round(max)),
      });
    return {
      place: history.place === "auto" ? this._autoPlace : history.place,
      consumers: history.consumers && config.list.enabled,
      solar: history.solar,
      shape: (entry, solar) => {
        if (example || !hass) return undefined;
        const key = `${solar ? "s" : "c"}|${entry.key}`;
        if (this._lineShapes.has(key)) return this._lineShapes.get(key);
        let line: (number | null)[] | undefined;
        if (solar) {
          const source = rowSources(config).find((s) => s.key === entry.key);
          const own = source && lineOf(source.entity, source.invert);
          line = own && zeroGaps(own);
        } else if (entry.isRest) {
          const house = config.sources.house;
          const houseLine =
            house.kind === "single" ? lineOf(house.entity, house.invert) : undefined;
          line =
            houseLine &&
            restLine(
              houseLine,
              shown.map((id) => lineOf(id) ?? []),
              config.solarSources
                .filter((s) => s.excluded)
                .map((s) => lineOf(s.entity, s.invert) ?? []),
            );
        } else if (entry.entity) {
          line = lineOf(entry.entity);
        }
        const shape = line ? shapeLine(line, entry.threshold) : undefined;
        const drawn =
          shape && shape.segments.length > 0 ? { shape, tip: tip(shape.max) } : undefined;
        this._lineShapes.set(key, drawn);
        return drawn;
      },
    };
  }

  /**
   * The automatic place of the history line (LZ-18), decided for the whole
   * card on the layout at hand, never by drawing the other place to try:
   * next to the power where the list can take the line's 52 px without a
   * name shortened and the fan lines keep 40 px, else below the row; back
   * next to the power only with 20 px to spare. Anew only when the width,
   * the configuration or the layout changed - not as rows come and go.
   */
  private _placeHistory(): void {
    const config = this._config;
    if (!config || config.list.history.place !== "auto") return;
    const { consumers, solar } = config.list.history;
    if (!consumers && !solar) return;
    // Not the energy mode: its wider figures must not move the line (LZ-18).
    const key = `${this.offsetWidth}|${this._stacked}|${config.layout}`;
    if (key === this._autoKey && this._autoConfig === config) return;
    const root = this.renderRoot;
    // Nothing to measure yet (no row drawn): decided later, not stuck now.
    if (!root.querySelector(".rows .row, .pv-rows .row")) return;
    this._autoKey = key;
    this._autoConfig = config;
    const NEED = 46 + 6;
    const was = this._autoPlace;
    const cut = [...root.querySelectorAll<HTMLElement>(".row .name")].some(
      (n) => n.scrollWidth > n.clientWidth + 1,
    );
    let fits: boolean;
    if (this._stacked) {
      // Below the drawing the runway gives way, down to its 56 px.
      const body = root.querySelector(".body") as HTMLElement | null;
      const b = body?.getBoundingClientRect();
      const scale =
        body && b && body.offsetWidth > 0 && b.width > 0 ? b.width / body.offsetWidth : 1;
      const lane = (root.querySelector(".row .lane")?.getBoundingClientRect().width ?? 0) / scale;
      fits = was === "inline" ? !cut : !cut && lane - NEED >= 56 + 20;
    } else {
      // The list grows into its free column; the fan lines give the room.
      const { room, free } = this._fanRoom();
      fits = was === "inline" ? !cut && room >= 40 : !cut && free >= NEED + 20 && room - NEED >= 60;
    }
    const place = fits ? "inline" : "below";
    if (place !== was) {
      this._autoPlace = place;
      this.requestUpdate();
    }
  }

  /**
   * Beside the drawing (LZ-17 F, without the arc), in the card's own pixels:
   * the room of the narrowest fan, and the free column the list can still
   * grow into. Nothing to measure counts as no room.
   */
  private _fanRoom(): { room: number; free: number } {
    const root = this.renderRoot;
    const body = root.querySelector(".body") as HTMLElement | null;
    const b = body?.getBoundingClientRect();
    const scale = body && b && body.offsetWidth > 0 && b.width > 0 ? b.width / body.offsetWidth : 1;
    let room = Number.POSITIVE_INFINITY;
    let free = Number.POSITIVE_INFINITY;
    for (const [blockSel, nodeSel] of [
      [".rows", ".node.house"],
      [".pv-rows", ".node.solar"],
    ] as const) {
      const el = root.querySelector(blockSel) as HTMLElement | null;
      const block = el?.getBoundingClientRect();
      const node = root.querySelector(nodeSel)?.getBoundingClientRect();
      const list = el?.parentElement?.getBoundingClientRect();
      if (!el || !block || !node || !list || !block.width) continue;
      const left = el.parentElement?.classList.contains("pv-side");
      room = Math.min(room, (left ? node.left - block.right : block.left - node.right) / scale);
      free = Math.min(free, (list.width - block.width) / scale);
    }
    return room === Number.POSITIVE_INFINITY ? { room: 0, free: 0 } : { room, free };
  }

  /**
   * The two recorder lookups besides the averaging history: the last real
   * grid status, so an outage that began before the card opened is shown
   * (REQ NS-6), and the last value of a state of charge that has none right
   * now - a car asleep since before the card opened (REQ L-15).
   *
   * After a render, like _ensureHistory and for the same reason: Home
   * Assistant sets `preview` only after the first hass, and the editor
   * preview, rebuilt on every keystroke, must not ask at all (issue #17).
   */
  private _ensureLookups(): void {
    const hass = this._hass;
    if (!hass || !this._config) return;
    // Example values have nothing to look up (E-5).
    if (this._example || (this as unknown as { preview?: boolean }).preview) return;
    if (this._config.gridStatus && !this._outagePrefilled) {
      this._outagePrefilled = true;
      void this._prefillOutage();
    }
    // A PV source already gone when the card opened: was it night, or a
    // fault? The recorder knows its last value (REQ PV-2).
    const gone = this._solarMemory.missing(hass, this._config.solarSources);
    if (gone.length > 0) {
      this._solarMemory
        .prefill(hass, this._config.solarSources, gone)
        .catch(() => undefined)
        .finally(() => {
          if (this._hass && this._config) {
            this._model = buildModel(
              this._hass,
              this._config,
              this._chargeOf,
              this._solarMemory.values,
              this._heldOf,
            );
            this._tickModel = this._modelForMode(this._hass, this._config);
          }
          this.requestUpdate();
        });
    }
    if (this._chargeIds.length === 0) return;
    const missing = this._charge.missing(hass, this._config.consumers);
    if (missing.length === 0) return;
    this._charge
      .prefill(hass, missing)
      .catch(() => undefined)
      .finally(() => {
        if (this._hass && this._config) {
          this._model = buildModel(
            this._hass,
            this._config,
            this._chargeOf,
            this._solarMemory.values,
            this._heldOf,
          );
          this._tickModel = this._modelForMode(this._hass, this._config);
        }
        this.requestUpdate();
      });
  }

  /**
   * The GUI editor calls this on every keystroke and every drag of the colour
   * wheel, so it resets only what the new configuration actually changed.
   * Rebuilding the averaging buffer or jumping back to the start view would
   * move every value at once, the list would reorder, and all of it would glide
   * - a lurch on the preview for a change that was only about a colour.
   */
  setConfig(config: RawConfig): void {
    const previous = this._config;
    // Structural problems throw so HA shows its error card; runtime problems
    // never do - they are rendered inside the card (REQ E-1).
    this._config = normalizeConfig(config, this._hass);
    this._rawConfig = config;
    // After an edit the arc is simply there, it does not glide (LZ-17), and
    // the fans are judged anew.
    this._arcs.clear();
    this._radialOk.consumer = undefined;
    this._radialOk.solar = undefined;
    this._radialMemo = {};
    this._fieldState = {};
    this._entityIds = collectEntityIds(this._config);
    this._chargeIds = collectChargeIds(this._config);
    this._extraIds = collectExtraIds(this._config);
    // An edit can end the example (or start it) before the next state update.
    if (this._realHass) this._hass = this._withExample(this._realHass);

    const view = this._config.view;
    if (!previous || previous.view.avgLongMinutes !== view.avgLongMinutes) {
      this._buffer = new AveragingBuffer(view.avgLongMinutes * 60_000);
    }

    // What was remembered is read on the first render, once the card stands
    // on the page: only then does it know whether a twin stands before it (V-12).
    if (!previous) this._rememberPending = true;
    // The view the user is on is theirs until the configured start view itself
    // changes or the view is no longer offered - not something an unrelated
    // edit takes away from them. On opening a remembered view wins while
    // offered; a start value changed in the editor shows at once (QB-4).
    if (
      !previous ||
      previous.view.defaultMode !== view.defaultMode ||
      !view.modes.includes(this._mode)
    ) {
      this._mode = view.defaultMode;
    }
    // The scale follows the same rule as the other buttons (QB-4).
    if (
      !previous ||
      previous.view.defaultPvScale !== view.defaultPvScale ||
      !view.pvScales.includes(this._pvScale)
    ) {
      this._pvScale = view.defaultPvScale;
    }
    const list = this._config.list;
    const scope = this._showAll ? "full" : "filtered";
    if (
      !previous ||
      previous.list.defaultScope !== list.defaultScope ||
      !list.scope.includes(scope)
    ) {
      this._showAll = list.defaultScope === "full";
    }

    // Fetched periods hold for the same entities only (EM-4).
    const key = energyKey(this._config);
    if (key !== this._energyKey) {
      this._energyKey = key;
      this._energyKeyAt = Date.now();
      this._energyViews.clear();
      this._energyAsked.clear();
      this._energyPending = undefined;
    }
    if (mainEntities(this._config).join(",") !== this._statsKey || !view.energyDefault) {
      this._statsKey = "";
      this._statsOk = undefined;
      this._statsRetryAt = 0;
    }
    // A value no longer offered goes to the start value (QB-4), and one
    // still loading is not shown when it arrives.
    const offer = this._energyOffer(this._config);
    if (
      !previous ||
      previous.view.defaultEnergy !== view.defaultEnergy ||
      !offer.includes(this._energyPeriod)
    ) {
      this._startEnergy(this._config, false);
    }
    if (this._energyPending !== undefined && !offer.includes(this._energyPending)) {
      this._energyPending = undefined;
    }
    this._checkStatistics();
    // A new buffer or view wants its history, fetched after the next render.
    // Setting the model above already asks for that render where hass is
    // there; this only makes sure of it.
    this.requestUpdate();

    // A latched outage is history, not configuration; only a different status
    // entity makes what we latched meaningless.
    if (!previous || !sameStatus(previous.gridStatus, this._config.gridStatus)) {
      this._outage = undefined;
      this._outagePrefilled = false;
    }

    if (this._hass) {
      this._observeCharge(this._hass);
      this._model = buildModel(
        this._hass,
        this._config,
        this._chargeOf,
        this._solarMemory.values,
        this._heldOf,
      );
      this._tickModel = this._model;
    }
    if (!previous || previous.updateIntervalS !== this._config.updateIntervalS) {
      this._restartTick();
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    // Read here: on leaving, the way up to the dialog is gone already (EM-14).
    this._inEditor = inCardEditor(this);
    // The history lines look for news every half minute; a fetch only when due (LZ-18).
    this._linesTimer ??= setInterval(() => this._ensureLines(), 30_000);
    // The day cache behind Year and 365 days fills and refreshes in the background (EM-20, EM-21).
    this._cacheTimer ??= setInterval(() => this._maintainCache(), 15_000);
    // Ten seconds after it appeared, not up to a check later (EM-20).
    if (this._cacheSeen === 0) this._cacheSeen = Date.now();
    this._startTimer ??= setTimeout(() => {
      this._startTimer = undefined;
      this._maintainCache();
    }, CACHE_TIMES.startMs + 100);
    // Registered with the page at once, the fill waits (EM-20).
    this._maintainCache();
    LIVE.add(this);
    // Text keeps a minimum size in CSS pixels while the drawing scales, so the
    // card stays legible on a phone (REQ K-12).
    this._resizeObserver = new ResizeObserver(() => {
      // A new width brings its arc at once (LZ-17); a card growing taller
      // for a new row keeps the arc gliding.
      if (this.offsetWidth !== this._arcWidth) this._arcs.clear();
      this._arcWidth = this.offsetWidth;
      this._measure();
      // The rows may have moved without a render - a late font, a column
      // that got its width. Cheap: the fan writes only what changed; an arc
      // set gliding here is followed to its end (LZ-17).
      this._updateFan();
      // A new layout may come with a new zoom (issue #7, render/path-zoom.ts).
      this._measurePathZoom();
    });
    this._resizeObserver.observe(this);
    // Zooming the page resizes the window in CSS pixels even where the card
    // keeps its width, so this is where a new zoom shows up (issue #7).
    window.addEventListener("resize", this._onWindowResize);

    this._technique = detectTechnique();

    // Animations cost nothing while nobody is looking (REQ P-8).
    this._intersectionObserver = new IntersectionObserver((entries) => {
      this._visible = entries.some((e) => e.isIntersecting);
      this._syncPlayState();
      // Back in view: the lines to where the rows are now, and along with any
      // glide still under way.
      if (this._visible && this._config) this._updateFan();
      if (this._visible) this._ensureLines();
    });
    this._intersectionObserver.observe(this);
    this._pickUpLiveDesigns();
    document.addEventListener("visibilitychange", this._onVisibility);
    this.renderRoot.addEventListener("transitionend", this._onTransitionEnd);
    this._resume();

    // The system setting can change while the card is open (REQ P-7).
    this._motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    this._motionQuery?.addEventListener?.("change", this._onMotionChange);
    this._restartTick();
  }

  /**
   * Values and order in the list change together, on a fixed beat - otherwise
   * every sensor update would reshuffle the rows independently (REQ T-2, L-7).
   */
  private _restartTick(): void {
    if (this._tickTimer) clearInterval(this._tickTimer);
    const seconds = this._config?.updateIntervalS ?? 5;
    this._lastTick = Date.now();
    this._tickTimer = setInterval(() => {
      // A tick more than twice late means the timers stood still - a device
      // asleep without a visibility event. The gap began at the last tick.
      const now = Date.now();
      const last = this._lastTick ?? now;
      this._lastTick = now;
      if (now - last > 2 * seconds * 1000) {
        this._pause(last);
        this._resume();
      }
      if (!this._hass || !this._config) return;
      // In an average mode the window keeps moving even when no sensor changed,
      // so the tick recomputes rather than reusing the last model (REQ T-1).
      this._tickModel = this._modelForMode(this._hass, this._config);
      this._updateSince();
      this.requestUpdate();
    }, seconds * 1000);
  }

  /**
   * Dots only where they move: switched off, or in a browser that cannot move
   * them along a path, a dot standing still says nothing (P-7, 03.10.2026).
   */
  private get _dotsMove(): boolean {
    return this._animationsWanted && this._technique === "waapi";
  }

  private get _animationsWanted(): boolean {
    const mode = this._config?.flow.animation ?? "auto";
    if (mode === "off") return false;
    if (mode === "on") return true;
    return !this._motionQuery?.matches;
  }

  /**
   * Every reading goes into the buffer, whatever the current mode - switching
   * to an average then has history to work with rather than starting empty.
   */
  private _recordSamples(hass: HomeAssistant): void {
    if (!this._config || !this._buffer) return;
    const now = Date.now();
    for (const id of this._entityIds) {
      const state = hass.states[id];
      if (!state) continue;
      this._buffer.push(id, Date.parse(state.last_changed) || now, readPowerW(hass, id));
    }
    this._buffer.prune(now);
  }

  /** Model for the active mode: raw readings, or window means (REQ V-4). */
  private _modelForMode(hass: HomeAssistant, config: Config): Model {
    // A period hands the model its means over the period; the whole pipeline
    // - balance, list, ring - then works as it does for the averages (EM-4).
    const period = this._period;
    if (period) {
      const view = this._energyViews.get(period);
      return buildModelFrom(
        hass,
        config,
        (id) => view?.meanW(id) ?? null,
        this._chargeOf,
        // What the PV sources read last, live, says nothing about a period:
        // a source without a figure is not "off for the night" - while the
        // period loads the PV shows no 0 kWh (EM-16).
        undefined,
        this._heldOf,
      );
    }
    // The example has no history to average; it shows its invented now.
    if (this._mode === "current" || !this._buffer || this._example) {
      return buildModel(hass, config, this._chargeOf, this._solarMemory.values, this._heldOf);
    }
    const minutes =
      this._mode === "avg_short" ? config.view.avgShortMinutes : config.view.avgLongMinutes;
    const windowMs = minutes * 60_000;
    const now = Date.now();
    const buffer = this._buffer;
    // The state of charge is never averaged, so buildModelFrom reads it live.
    return buildModelFrom(
      hass,
      config,
      (entityId) => buffer.mean(entityId, windowMs, now),
      this._chargeOf,
      undefined,
      this._heldOf,
    );
  }

  /**
   * Fetches the recent history into the averaging buffer once it is wanted
   * (REQ V-6): an average view is on and this buffer has not been filled yet.
   * Called after every render rather than from setConfig or the hass setter -
   * Home Assistant calls setConfig before it hands over hass and sets
   * `preview` only after the first hass, so a fetch started there either went
   * nowhere (issue #16) or would run in the editor preview. `force` is a tap
   * on a chip: it fetches again, which also mends a gap (until V-7 does).
   */
  private _ensureHistory(force = false): void {
    const buffer = this._buffer;
    if (!buffer || this._mode === "current" || !this._hass || !this._config) return;
    if (!force && this._historyFor === buffer) return;
    // Example values are never averaged (E-5); the preview fetches nothing.
    if (this._example || (this as unknown as { preview?: boolean }).preview) return;
    this._historyFor = buffer;
    void this._prefill(buffer);
  }

  private async _prefill(buffer: AveragingBuffer): Promise<void> {
    const hass = this._hass;
    const config = this._config;
    if (!hass || !config) return;
    const asked = Date.now();
    try {
      const history = await fetchHistory(hass, this._entityIds, config.view.avgLongMinutes);
      // A new window length brought a new buffer meanwhile: this answer is
      // for the old one and has its own fetch coming.
      if (buffer !== this._buffer) return;
      for (const [entityId, samples] of Object.entries(history)) {
        const unit = hass.states[entityId]?.attributes.unit_of_measurement;
        for (const sample of samples as Sample[]) {
          buffer.push(entityId, sample.t, this._toWatts(sample.v, unit));
        }
      }
      // The history describes every pause that was over when it was asked for,
      // for the entities it answered for (REQ V-7); the rest stays a gap.
      buffer.healGaps(
        asked,
        Object.entries(history)
          .filter(([, samples]) => samples.length > 0)
          .map(([entityId]) => entityId),
      );
      // List order, ring and dots follow the full mean now, not at the next
      // tick up to update_interval_s later (V-8).
      if (this._hass && this._config) {
        this._tickModel = this._modelForMode(this._hass, this._config);
      }
      this._updateSince();
    } catch {
      // Recorder slow or unavailable: carry on with live buffering and label
      // the mode with "since hh:mm" until the window fills (REQ V-6). No retry
      // on its own - a tap on a chip asks again.
      this._updateSince();
    } finally {
      this.requestUpdate();
    }
  }

  /**
   * The latch has no history of its own when the card is loaded, so the last
   * real state from the recorder gives it one. Without this, a card opened
   * during an outage that already went unavailable would show a normal grid
   * (REQ NS-6).
   */
  private async _prefillOutage(): Promise<void> {
    const spec = this._config?.gridStatus;
    if (!this._hass || !spec) return;
    try {
      const state = await fetchLastKnownStatus(this._hass, spec.entity);
      // A live state that arrived meanwhile wins - it is newer than the query.
      // An answer for a status entity the config has since replaced is dropped.
      if (this._outage === undefined && sameStatus(this._config?.gridStatus, spec)) {
        this._outage = applyStatus(undefined, state, spec, statusOptions(this._hass, spec.entity));
      }
    } catch {
      // Recorder slow or unavailable: the latch stays unknown and the card
      // draws a normal grid rather than claiming an outage it cannot prove.
    } finally {
      this.requestUpdate();
    }
  }

  /** History returns raw sensor numbers; the model normalises live values. */
  private _toWatts(value: number | null, unit: string | undefined): number | null {
    if (value === null) return null;
    const factor = unit === "kW" ? 1000 : unit === "MW" ? 1e6 : unit === "mW" ? 1e-3 : 1;
    return value * factor;
  }

  private _updateSince(): void {
    if (!this._buffer || this._mode === "current") {
      this._since = undefined;
      return;
    }
    const status = this._buffer.status(Date.now());
    this._since =
      status.complete || !status.since
        ? undefined
        : new Date(status.since).toLocaleTimeString(this._hass?.locale.language ?? "de", {
            hour: "2-digit",
            minute: "2-digit",
          });
  }

  private _setMode(mode: ViewMode): void {
    if (mode === this._mode) return;
    this._mode = mode;
    // A tap in the editor preview is a look, not a choice (as in _showEnergy).
    if (this._config?.view.remember && !isPreview(this)) store(this._memKey(MODE_KEY), mode);
    this._ensureHistory(true);
    this._updateSince();
    // A switch takes effect at once rather than waiting for the next tick (V-8).
    if (this._hass && this._config) this._tickModel = this._modelForMode(this._hass, this._config);
    this.requestUpdate();
  }

  /**
   * The drawing's width in the card's own CSS pixels (K-12, K-16): the
   * circles are sized from it in CSS pixels, the lines end at a fixed radius
   * of the viewBox. Measured on screen, a scaled ancestor - a dialog opening,
   * card-mod - shrank the circles but not the lines, and a gap opened between
   * them. The screen box only where there is no layout (tests).
   */
  private _plotWidth(plot: HTMLElement | null): number {
    if (!plot) return 0;
    const own = Number.parseFloat(getComputedStyle(plot).width);
    return Number.isFinite(own) && own > 0 ? own : plot.getBoundingClientRect().width;
  }

  /**
   * Line widths, dot sizes and font sizes are meant in the card's CSS pixels
   * and are divided by this scale to survive resizing. It has to come from
   * the drawing itself: with the list beside the cross the SVG is only about
   * half the card's width, and measuring the card would leave lines and dots
   * too thin. Returns true when the measurement moved the layout, so the
   * caller knows the picture is not settled yet.
   */
  private _measure(): boolean {
    const plot = this.renderRoot?.querySelector(".plot") as HTMLElement | null;
    const width = this._plotWidth(plot);
    if (width > 0) {
      const scale = width / VIEW_W;
      this._plotScale = scale;
      this.style.setProperty("--el-scale", String(scale));
      this._dots?.setScale(scale);
      // Only a real change re-renders; sub-pixel noise from the observer does not.
      if (Math.abs(scale - this._scale) > 0.005) this._scale = scale;
      this._measureHoles(plot as HTMLElement);
    }
    return this._checkStacked();
  }

  /**
   * How far the inside of a circle reaches in the plot's user units, for the
   * cut-out under the nodes (REQ K-16). Measured on a drawn node rather than
   * taken from its size formula: both sizes come from the computed style, in
   * layout pixels, which the SVG's user units follow. A scaled element above
   * the card shrinks the boxes on screen, not these. Read after --el-scale is
   * set, so the node already has the size that scale gives it.
   */
  private _measureHoles(plot: HTMLElement): void {
    const node = plot.querySelector(".node") as HTMLElement | null;
    if (!node) return;
    const style = getComputedStyle(node);
    // Only a fill that lets the lines show through gets the cut-out; behind
    // an opaque one the card draws as it did before K-16, without the cost of
    // clipping the moving dots. Read on every measurement, so a theme change
    // or card-mod arriving late is picked up with the next update.
    const through = seeThrough(style.backgroundColor);
    if (through !== this._seeThrough) this._seeThrough = through;
    if (!through) return;
    const plotPx = Number.parseFloat(getComputedStyle(plot).width);
    const insidePx =
      Number.parseFloat(style.width) / 2 - Number.parseFloat(style.borderTopWidth || "0");
    const r = (insidePx * VIEW_W) / plotPx;
    if (!(r > 0) || !Number.isFinite(r) || Math.abs(r - this._holeR) < 0.005) return;
    this._holeR = r;
    // Straight onto the path: a measurement does not re-render. The next
    // render writes the same value from _holeR.
    plot.querySelector("path.holes")?.setAttribute("d", holesPathOf(this._geometry(), r));
  }

  /**
   * Measures the WebKit bug that puts the dots beside their lines when the page
   * is zoomed (issue #7; the why and how are in render/path-zoom.ts). Looks
   * like it does nothing wherever the bug does not strike: outside WebKit it
   * does not measure, and in a WebKit without the bug the factor is 1. Called
   * on a new layout and on every window resize, not on every render: the
   * probe costs a layout of its own.
   */
  private _measurePathZoom(): void {
    if (this._technique !== "waapi" || !mayStretchPaths()) return;
    const svg = this.renderRoot?.querySelector(".plot svg") as SVGSVGElement | null;
    const zoom = svg ? measurePathZoom(svg) : undefined;
    if (zoom === undefined || Math.abs(zoom - this._pathZoom) < 0.002) return;
    this._pathZoom = zoom;
    this._dots?.setPathZoom(zoom);
    this._fan?.setPathZoom(zoom);
    this._solarFan?.setPathZoom(zoom);
    // The fan sets its paths when it draws; the cross dots took theirs above.
    this._drawFan();
  }

  /**
   * Whether the list wrapped below the cross. Measured rather than derived from
   * a width threshold: the flex bases live in the stylesheet, and a number
   * duplicated here would silently drift apart from them.
   */
  private _checkStacked(): boolean {
    const cross = this.renderRoot?.querySelector(".cross") as HTMLElement | null;
    const list = this.renderRoot?.querySelector(".list:not(.pv-side)") as HTMLElement | null;
    const body = this.renderRoot?.querySelector(".body") as HTMLElement | null;
    if (!cross || !body) return false;
    let stacked: boolean;
    if (this._splitsLists()) {
      // Not laid out yet (or hidden): nothing to measure.
      if (body.clientWidth === 0) return false;
      if (this._stacked) {
        // Both lists below (forced, so they cannot climb back on their own)
        // until the card is wider than where they last did not fit: a figure
        // growing from "999 W" to "1,00 kW" cannot tip it (AN-3).
        stacked = body.clientWidth <= this._stackedWidth;
      } else {
        // Three in a row, or one of them wrapped: a wrapped item starts at
        // the left again.
        const side = this.renderRoot.querySelector(".pv-side") as HTMLElement | null;
        stacked =
          (side !== null && cross.offsetLeft <= side.offsetLeft) ||
          (list !== null && list.offsetLeft <= cross.offsetLeft);
      }
    } else {
      if (!list) return false;
      stacked = list.offsetTop >= cross.offsetTop + cross.offsetHeight / 2;
    }
    if (stacked === this._stacked) return false;
    if (stacked) this._stackedWidth = body.clientWidth;
    this._stacked = stacked;
    this.requestUpdate();
    return true;
  }

  /** Square, solar left with PV rows (AN-3): one list on each side of the drawing. */
  private _splitsLists(): boolean {
    return this._config?.layout === "square_left" && this._lastSolar.size > 0;
  }

  /**
   * One line from the house node to each row, with dots on it (REQ P-1 style).
   *
   * Beside the cross the lines start at the right edge of the house node.
   * Stacked below it they start at the left edge of the rows, halfway down the
   * block - a fan from the house node would have to cross every row above its
   * target, but the rows still deserve lines that converge on one point rather
   * than parallel bars (REQ L-13). The list is HTML and the cross is SVG, so
   * there is no shared coordinate system: both are measured and the fan is
   * drawn in CSS pixels on its own overlay.
   */
  private _updateFan(): void {
    // Asked before drawing: the render that starts a glide already moves.
    const gliding = this._rows.gliding(this.renderRoot.querySelector(".body"));
    this._fanMoving =
      this._fanFollow !== undefined || gliding || this._arcGliding() || this._fieldGliding();
    this._drawFan();
    // Rows glide for GLIDE_MS after a reorder. The lines follow them frame by
    // frame - measured mid-transform, getBoundingClientRect reports where a
    // row is drawn, not where it will land - but only while one is under way:
    // most renders move no row, and the loop used to run after each of them.
    if (!this._visible || typeof requestAnimationFrame !== "function") return;
    // A field fan's new lay may have begun to glide in that draw (L-23).
    if (!gliding && !this._arcGliding() && !this._fieldGliding()) return;
    // A glide that starts while the loop runs gets its full time too.
    this._fanFollowUntil = performance.now() + FAN_FOLLOW_MAX_MS;
    // A loop already running is left be; it asks the rows itself.
    if (this._fanFollow !== undefined) return;
    const step = () => {
      // Cleared first, so a draw that throws cannot block every later loop.
      this._fanFollow = undefined;
      // Asked before drawing, so the frame after the last glide ended still
      // draws - the rows in their places, a new row at full opacity.
      // The arc's own glide is bounded in time; it may outlast the rows'.
      const more =
        this._visible &&
        ((performance.now() < this._fanFollowUntil &&
          this._rows.gliding(this.renderRoot.querySelector(".body"))) ||
          this._arcGliding() ||
          this._fieldGliding());
      this._fanMoving = more;
      this._drawFan();
      // A field fan may have decided a new lay in this last frame: its glide
      // is followed to the end too (review 11.12.2026).
      if (more || this._fieldGliding()) this._fanFollow = requestAnimationFrame(step);
    };
    this._fanFollow = requestAnimationFrame(step);
  }

  private _drawFan(): void {
    if (!this._config) return;
    // The blocks first: the fans are measured from where the rows stand.
    this._placeLists();
    // The line's place first: it changes the list's width, the arc after it.
    this._placeHistory();
    this._placeArc();
    this._drawConsumerFan();
    this._drawSolarFan();
    // Moving is said for one draw at a time, by the loop that knows.
    this._fanMoving = false;
  }

  /** An arc on its way from one shape to the next (LZ-17). */
  private _arcGliding(): boolean {
    const now = performance.now();
    for (const arc of this._arcs.values()) if (now - arc.start < GLIDE_MS) return true;
    return false;
  }

  /**
   * The arched list (LZ-17 "G"): all rows of a list - PV rows and consumers -
   * stand on one arc around the middle of the list; each row moves in by how
   * far it stands from that middle, the row nearest it stays out. Measured on
   * the layout without the arc, in
   * the card's own pixels whatever scales it from outside (issue #7), every
   * draw - so a row gliding up or down takes its place on the arc as it goes.
   * The arc itself glides when it changes; the first one, one after an edit,
   * a resize or with motion off is simply there.
   */
  private _placeArc(): void {
    const root = this.renderRoot;
    const on =
      this._config?.list.arc === true &&
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("translate", "1px 0px");
    // Beside the drawing or below it: a switch starts every fan afresh.
    const nowStacked = !!root.querySelector(".body")?.classList.contains("stacked");
    if (this._arcStacked !== nowStacked) {
      this._radialOk.consumer = undefined;
      this._radialOk.solar = undefined;
      this._radialMemo = {};
      this._fieldState = {};
    }
    if (!on) {
      this._arcStacked = nowStacked;
      this._arcs.clear();
      if (!this._arcAny) return;
      for (const row of root.querySelectorAll<HTMLElement>(".rows .row, .pv-rows .row")) {
        if (row.style.translate) row.style.translate = "";
      }
      this._arcWritten = new WeakMap();
      this._arcAny = false;
      return;
    }
    const body = root.querySelector(".body") as HTMLElement | null;
    if (!body) return;
    const b = body.getBoundingClientRect();
    // Screen pixels per pixel of the card: 1 unless something scales it.
    const scale = body.offsetWidth > 0 && b.width > 0 ? b.width / body.offsetWidth : 1;
    const x = (v: number) => (v - b.left) / scale;
    const y = (v: number) => (v - b.top) / scale;
    // Beside the drawing or below it, as drawn - not as just decided: a draw
    // between the decision and the render would measure the old layout and
    // glide from it (review 26.11.2026). A switch between the two jumps.
    const stacked = body.classList.contains("stacked");
    if (this._arcStacked !== stacked) {
      this._arcs.clear();
      this._radialOk.consumer = undefined;
      this._radialOk.solar = undefined;
      this._radialMemo = {};
      this._fieldState = {};
    }
    this._arcStacked = stacked;
    const snap = !this._animationsWanted || !this._visible;
    const now = performance.now();
    const nodes = [...root.querySelectorAll<HTMLElement>(".node")];
    // First every block is measured, then each list gets one arc over all
    // its rows (LZ-17 "G", Markus 21./22./26.11.2026): PV rows and consumers
    // of one list together; the mirrored PV list on the left its own.
    type Measured = {
      group: "main" | "side";
      side: 1 | -1;
      rows: HTMLElement[];
      ys: number[];
      live: boolean[];
      atRest: number[];
      free: number;
    };
    const measured: Measured[] = [];
    for (const [kind, blockSel, nodeSel] of [
      ["consumer", ".rows", ".node.house"],
      ["solar", ".pv-rows", ".node.solar"],
    ] as const) {
      const block = root.querySelector(blockSel) as HTMLElement | null;
      const node = root.querySelector(nodeSel) as HTMLElement | null;
      const rows = [...(block?.querySelectorAll<HTMLElement>(".row") ?? [])];
      if (!block || !node || rows.length === 0) continue;
      const side: 1 | -1 = !stacked && block.parentElement?.classList.contains("pv-side") ? -1 : 1;
      const boxes = rows.map((row) => row.getBoundingClientRect());
      const ys = boxes.map((r) => y(r.top + r.height / 2));
      const live = boxes.map((r) => r.height > 0);
      // Where each row stands without its glide (L-8): the arc's shape comes
      // from these, so it does not change frame by frame while rows move;
      // each row's own shift comes from where it is drawn.
      const rest = rows.map((row, i) => {
        const moved = getComputedStyle(row).transform;
        if (!moved || moved === "none") return ys[i];
        try {
          return ys[i] - new DOMMatrixReadOnly(moved).m42;
        } catch {
          return ys[i];
        }
      });
      const atRest = rest.filter((_, i) => live[i]);
      if (atRest.length === 0) continue;
      const blockBox = block.getBoundingClientRect();
      const group = side === -1 ? "side" : "main";
      if (stacked) {
        // Below the drawing the rows move in across the runway towards the
        // point their lines gather at (L-13); the room is the runway.
        const reach = Math.min(
          ...rows.map((row, i) => {
            if (!live[i]) return Number.POSITIVE_INFINITY;
            const marks = [row.querySelector(".swatch"), row.querySelector(".charge-ring")]
              .filter((el): el is Element => el !== null)
              .map((el) => el.getBoundingClientRect().left);
            return (marks.length ? Math.min(...marks) : boxes[i].left) - boxes[i].left;
          }),
        );
        measured.push({ group, side: 1, rows, ys, live, atRest, free: reach / scale });
        continue;
      }
      const n = node.getBoundingClientRect();
      // The rows' own edge, without the arc: the block does not move
      // sideways; a frame's line or a charge ring may reach past the row.
      const reach = Math.max(
        0,
        ...rows.map((row, i) => {
          const parts = [row.querySelector(".frame:not(.plain)"), row.querySelector(".charge-ring")]
            .filter((el): el is Element => el !== null)
            .map((el) => el.getBoundingClientRect());
          const r = boxes[i];
          return side === 1
            ? Math.max(0, ...parts.map((p) => r.left - p.left))
            : Math.max(0, ...parts.map((p) => p.right - r.right));
        }),
      );
      const rowsEdge =
        side === 1 ? x(blockBox.left) - reach / scale : x(blockBox.right) + reach / scale;
      // The node's edge - and that of any other node beside the rows, by
      // its clearance, so no row moves into it (the house beside the PV rows).
      const half = (i: number) => boxes[i].height / 2 / scale;
      const shown = rest.map((v, i) => [v, i] as const).filter(([, i]) => live[i]);
      const top = Math.min(...shown.map(([v, i]) => v - half(i)));
      const bottom = Math.max(...shown.map(([v, i]) => v + half(i)));
      const edges = [side === 1 ? x(n.right) : x(n.left)];
      const beside = (o: DOMRect, clear: number) =>
        y(o.bottom) + clear >= top && y(o.top) - clear <= bottom;
      // PV rows keep clear of the neighbour node on their side (the house
      // in the cross): by its radius and 14 px.
      if (kind === "solar") {
        for (const other of nodes) {
          if (other === node) continue;
          const o = other.getBoundingClientRect();
          if (!beside(o, 14)) continue;
          edges.push(side === 1 ? x(o.right) + 14 : x(o.left) - 14);
        }
      }
      // No row moves over a node's label, wider than its circle (Z-3).
      for (const label of root.querySelectorAll<HTMLElement>(".node .label")) {
        const o = label.getBoundingClientRect();
        if (!o.width || !beside(o, 4)) continue;
        edges.push(side === 1 ? x(o.right) + 8 : x(o.left) - 8);
      }
      const nodeEdge = side === 1 ? Math.max(...edges) : Math.min(...edges);
      measured.push({ group, side, rows, ys, live, atRest, free: side * (rowsEdge - nodeEdge) });
    }
    const minRadius = 160 * growth(this._plotScale);
    for (const group of ["main", "side"] as const) {
      const blocks = measured.filter((m) => m.group === group);
      if (blocks.length === 0) {
        this._arcs.delete(group);
        continue;
      }
      const target = listArc(
        blocks.map((m) => ({ rows: m.atRest, free: m.free })),
        minRadius,
      );
      const arc = this._glideArc(group, target, snap, now);
      for (const m of blocks) this._shiftRows(m.rows, m.ys, m.live, arc, m.side);
    }
  }

  /**
   * Takes a list's arc towards `target` - at once, or gliding from where it
   * stands, middle included (LZ-17, L-8) - and returns where it stands now.
   */
  private _glideArc(group: "main" | "side", target: Arc, snap: boolean, now: number): Arc {
    const was = this._arcs.get(group);
    if (!was || snap) {
      this._arcs.set(group, { from: target, to: target, start: now - GLIDE_MS });
      return target;
    }
    const t = (now - was.start) / GLIDE_MS;
    const arc = arcEase(was.from, was.to, t);
    // Two straight lists are the same, wherever their middle (review 26.11.2026).
    if (target.M <= 0 && was.to.M <= 0) {
      this._arcs.set(group, { from: target, to: target, start: now - GLIDE_MS });
      return target;
    }
    const moved = (a?: number, b?: number) => Math.abs((a ?? 0) - (b ?? 0)) > 0.5;
    if (
      moved(target.M, was.to.M) ||
      moved(target.R, was.to.R) ||
      moved(target.cy, was.to.cy) ||
      moved(target.lift, was.to.lift)
    ) {
      this._arcs.set(group, { from: arc, to: target, start: now });
    } else if (t >= 1) {
      // A change too small to glide is taken as it is, so the arc does not
      // stay off the middle by up to half a pixel for good.
      this._arcs.set(group, { from: target, to: target, start: was.start });
      return target;
    }
    return arc;
  }

  /** Moves each row of a block onto its list's arc. */
  private _shiftRows(
    rows: HTMLElement[],
    ys: number[],
    live: boolean[],
    arc: Arc,
    side: 1 | -1,
  ): void {
    rows.forEach((row, i) => {
      const shift = live[i] ? listShift(ys[i], arc) : 0;
      const value = shift > 0.05 ? `${(-side * shift).toFixed(1)}px 0px` : "";
      // A render may have rewritten the row's style and taken the shift with it.
      if (this._arcWritten.get(row) === value && (value === "" || row.style.translate !== ""))
        return;
      row.style.translate = value;
      this._arcWritten.set(row, value);
      if (value) this._arcAny = true;
    });
  }

  /**
   * Beside the drawing, the PV rows level with the PV node and the consumers
   * with the house - as far as they fit; together taller than the drawing
   * they stand as the layout put them, with the drawing in their middle
   * (L-17). Moved by transform, not margin: layout stays as it was, so the
   * stacked check cannot swing on it.
   */
  private _placeLists(): void {
    const pv = this.renderRoot?.querySelector(".pv-rows") as HTMLElement | null;
    const rows = this.renderRoot?.querySelector(".rows") as HTMLElement | null;
    const blocks = [pv, rows].filter((b): b is HTMLElement => b !== null);
    const body = this.renderRoot?.querySelector(".body") as HTMLElement | null;
    const cross = this.renderRoot?.querySelector(".cross") as HTMLElement | null;
    const solar = this.renderRoot?.querySelector(".node.solar") as HTMLElement | null;
    const house = this.renderRoot?.querySelector(".node.house") as HTMLElement | null;
    if (this._stacked || !pv || !body || !cross || !solar || !house) {
      for (const b of blocks) b.style.transform = "";
      return;
    }
    const apart = pv.parentElement?.classList.contains("pv-side") ?? false;
    const origin = body.getBoundingClientRect().top;
    const shift = (el: HTMLElement) => {
      const m = /translateY\((-?[\d.]+)px\)/.exec(el.style.transform);
      return m ? Number(m[1]) : 0;
    };
    const centre = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 - origin;
    };
    const block = (el: HTMLElement | null, node: HTMLElement) => {
      if (!el) return { top: 0, height: 0, node: centre(node) };
      const r = el.getBoundingClientRect();
      return { top: r.top - origin - shift(el), height: r.height, node: centre(node) };
    };
    const c = cross.getBoundingClientRect();
    const drawing = { top: c.top - origin, bottom: c.bottom - origin };
    const set = (el: HTMLElement | null, by: number) => {
      if (!el) return;
      const t = by ? `translateY(${by}px)` : "";
      if (el.style.transform !== t) el.style.transform = t;
    };
    if (apart) {
      // One list on each side (AN-3): each one alone with its node.
      set(pv, placeBlock(drawing, block(pv, solar)));
      if (rows) set(rows, placeBlock(drawing, block(rows, house)));
      return;
    }
    const moves = placeBlocks({
      drawing,
      pv: block(pv, solar),
      consumers: block(rows, house),
      // The margin under the PV rows (styles.ts): they part no closer. Two
      // framed blocks keep 8 px between their frames, as two rows do (LZ-8).
      gap:
        pv.classList.contains("framed-block") && rows?.classList.contains("framed-block") ? 11 : 10,
    });
    set(pv, moves.pv);
    set(rows, moves.consumers);
  }

  /** A fan's rows as the layer draws them (P-9, L-13, L-15). */
  private _fanRows(
    rows: HTMLElement[],
    entries: Map<string, { w: number; color: string; threshold: number }>,
    origin: DOMRect,
    side: 1 | -1 = 1,
  ) {
    return rows
      .map((row) => {
        const key = row.dataset.key;
        const entry = key ? entries.get(key) : undefined;
        if (!entry) return null;
        /*
         * Two questions, two answers (REQ P-9, changed 20.09.2026).
         *
         * The colour says whether anything flows here, and for a row that is
         * the same question as whether it earned its place in the list - a
         * consumer listed with 15 W and a grey line beside it contradicted
         * itself. Only a row that the filter had to be lifted for is drawn
         * grey, and then flow.inactive_lines decides how: hidden means no
         * line at all (L-13).
         *
         * The dots ask something else - is there enough for movement to be
         * worth watching - and that is still flow.min_w. A coloured line
         * without dots therefore reads "yes, but little", which is true.
         */
        const params = dotParams(entry.w, this._shownConfig());
        // One test for line and ring segment alike, so the two cannot drift.
        const quiet = !carries(entry, this._shownConfig());
        const mode = this._config?.flow.inactiveLines ?? "show";
        if (quiet && mode === "hide") return null;
        // Stacked, the line ends at the colour mark, not at the row's edge -
        // the runway column lies in between.
        // A framed row: the line ends at its frame, on the side towards the
        // drawing (LZ-8). A row without frame in a framed list ends at its
        // mark - its edge lies 6 px before it there (LZ-16); a list without
        // any frame keeps the row's edge.
        const frame = row.querySelector(".frame:not(.plain)") as HTMLElement | null;
        const atMark = this._stacked || row.closest(".list.framed") !== null;
        const target =
          frame ?? (atMark ? ((row.querySelector(".swatch") as HTMLElement | null) ?? row) : row);
        const box = target.getBoundingClientRect();
        const rowBox = row.getBoundingClientRect();
        // A state-of-charge ring reaches beyond the mark; the line stops at
        // the ring instead of running into it (REQ L-15).
        const ring = row.querySelector(".charge-ring");
        const left = ring ? Math.min(box.left, ring.getBoundingClientRect().left) : box.left;
        return {
          key: key as string,
          x: (side === 1 ? left : box.right) - origin.left,
          y: rowBox.top + rowBox.height / 2 - origin.top,
          color: entry.color,
          // No dots without motion, as on the cross (P-7).
          count: this._dotsMove ? (params?.count ?? 0) : 0,
          durationS: params?.durationS ?? 1,
          inactive: quiet && mode !== "hide" ? mode : undefined,
          // A row still fading in brings its line along, not ahead of it.
          fade: rowOpacity(row),
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }

  /** A layer for an overlay, set up like the cross (P-10, P-13, issue #7). */
  private _layer(existing: FanLayer | undefined, svg: SVGSVGElement): FanLayer {
    const layer = existing ?? new FanLayer(svg);
    if (!existing) layer.setPathZoom(this._pathZoom);
    const config = this._config as Config;
    layer.setDesign(flowDesign(config.flow.design), groundIsDark(this, config.appearance));
    layer.setDotColor(config.flow.dotColor);
    // The base size of the connection dots and the colour mark, grown with
    // the card like the cross (K-12). The fans are drawn in screen pixels:
    // under a scaled ancestor their lines and dots shrink with it, as the
    // cross's do (K-16, 14.11.2026).
    const ratio = this._screenRatio();
    const sizes = sizeFactors(this._plotScale, config.flow);
    layer.setDotRadius(5);
    layer.setDotScale(sizes.dot * ratio);
    const fanK = (sizes.line * ratio).toFixed(4);
    if (this.style.getPropertyValue("--el-fan-k") !== fanK)
      this.style.setProperty("--el-fan-k", fanK);
    return layer;
  }

  /** Screen pixels per CSS pixel of the card: below 1 under a scaled ancestor. */
  private _screenRatio(): number {
    const body = this.renderRoot?.querySelector(".body") as HTMLElement | null;
    const width = body?.getBoundingClientRect().width ?? 0;
    return body && body.offsetWidth > 0 && width > 0 ? width / body.offsetWidth : 1;
  }

  /**
   * Where a fan leaves its node beside the drawing (L-16): on the circle,
   * towards the middle of its rows, and the circle's inside for the cut-out
   * (K-16) - measured on screen, the border at the same scale as the box.
   */
  private _exit(
    node: HTMLElement,
    rows: { x: number; y: number }[],
    origin: DOMRect,
    side: 1 | -1,
  ) {
    const box = node.getBoundingClientRect();
    const centre = {
      x: box.left + box.width / 2 - origin.left,
      y: box.top + box.height / 2 - origin.top,
    };
    const rowX =
      rows.length > 0
        ? side === 1
          ? Math.min(...rows.map((r) => r.x))
          : Math.max(...rows.map((r) => r.x))
        : undefined;
    const dir = exitDirection(
      centre,
      rows.map((r) => r.y),
      side,
      rowX,
    );
    const radius = box.width / 2;
    const start = { x: centre.x + dir.x * radius, y: centre.y + dir.y * radius };
    const border = Number.parseFloat(getComputedStyle(node).borderTopWidth) || 0;
    const scale = box.width / (node.offsetWidth || box.width);
    const hole = this._seeThrough
      ? { x: centre.x, y: centre.y, r: radius - border * scale }
      : undefined;
    // The straight piece out of the circle grows with the lines (K-12).
    const lead =
      10 * sizeFactors(this._plotScale, (this._config as Config).flow).line * this._screenRatio();
    return { centre, dir, start, hole, lead, radius };
  }

  /**
   * What radial lines keep clear of (L-16): every node but the fan's own, by
   * its radius and 14 px, and every node's label.
   */
  private _keepClear(own: HTMLElement, origin: DOMRect): { obstacles: Obstacle[]; boxes: Box[] } {
    const nodes = [...this.renderRoot.querySelectorAll<HTMLElement>(".node")];
    const obstacles = nodes
      .filter((node) => node !== own)
      .map((node) => {
        const b = node.getBoundingClientRect();
        return {
          x: b.left + b.width / 2 - origin.left,
          y: b.top + b.height / 2 - origin.top,
          r: b.width / 2 + 14,
        };
      });
    return { obstacles, boxes: this._labelBoxes(origin) };
  }

  /** Every node's label, which no line may cross (L-16). */
  private _labelBoxes(origin: DOMRect): Box[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>(".node .label")]
      .map((label) => label.getBoundingClientRect())
      .filter((b) => b.width > 0 && b.height > 0)
      .map((b) => ({
        left: b.left - origin.left,
        top: b.top - origin.top,
        right: b.right - origin.left,
        bottom: b.bottom - origin.top,
      }));
  }

  /**
   * Below the drawing, radial lines leave the house (or PV) symbol at the
   * point where they gather (L-13, L-16) - each on its own radius, towards
   * its row. Undefined: the lines run from the point as before.
   */
  private _stackedRadial(
    kind: "consumer" | "solar",
    block: HTMLElement,
    rows: { key: string; x: number; y: number }[],
    origin: DOMRect,
  ): Map<string, string> | undefined {
    const icon = block.querySelector(":scope > .origin-icon") as HTMLElement | null;
    const b = icon?.getBoundingClientRect();
    if (!b || !b.width) return this._radialLines(kind, undefined);
    return this._radialLines(kind, {
      centre: { x: b.left + b.width / 2 - origin.left, y: b.top + b.height / 2 - origin.top },
      radius: b.width / 2 + 3,
      side: 1,
      rows,
      obstacles: [],
      lead: 4,
    });
  }

  /**
   * A fan's radial lines (L-16), or undefined to draw it as before. Decided
   * at rest; while rows glide a fan found clear stays radial and one that was
   * not stays as before, so no line flips between the two mid-move.
   */
  private _radialLines(
    kind: "consumer" | "solar",
    fan: RadialFan | undefined,
  ): Map<string, string> | undefined {
    // On by default; flow.radial: false draws field lines instead (L-23).
    if (this._config?.flow.radial !== true || !fan) {
      this._radialOk[kind] = false;
      return undefined;
    }
    const before = this._radialOk[kind];
    if (this._fanMoving && before !== undefined) {
      // The step found at rest, so no line changes its look mid-move.
      return before
        ? radialFanTier({ ...fan, force: true, tier: this._radialTier[kind] })?.lines
        : undefined;
    }
    const key = this._fanKey(fan);
    const memo = this._radialMemo[kind];
    if (memo && memo.key === key && this._radialOk[kind] === (memo.lines !== undefined)) {
      return memo.lines;
    }
    // Radial whatever the room: with no free step the one with the fewest
    // crossings (L-23, 10.12.2026) - one common point would be tighter still.
    const found = radialFanTier(fan);
    this._radialOk[kind] = found !== undefined;
    this._radialTier[kind] = found?.tier;
    this._radialFree[kind] = found?.free;
    this._radialMemo[kind] = { key, lines: found?.lines, tier: found?.tier, free: found?.free };
    return found?.lines;
  }

  /** What a fan's lay is decided from, to half a pixel - for the memos. */
  private _fanKey(fan: RadialFan | FieldFan): string {
    const r = (v: number) => Math.round(v * 2) / 2;
    return JSON.stringify([
      r(fan.centre.x),
      r(fan.centre.y),
      r(fan.radius),
      fan.side,
      r(fan.lead ?? 10),
      fan.rows.map((row) => [row.key, r(row.x), r(row.y)]),
      fan.obstacles.map((o) => [r(o.x), r(o.y), r(o.r)]),
      (fan.boxes ?? []).map((b) => [r(b.left), r(b.top), r(b.right), r(b.bottom)]),
      (fan.others ?? []).join("|"),
    ]);
  }

  /**
   * Field lines (L-23): one point while there is room, the exits apart the
   * tighter it gets, the whole fan bending later or spreading further where
   * something is in the way. Decided at rest; a new decision glides from the
   * lay drawn to the new one in GLIDE_MS (Markus 10.12.2026), and while rows
   * glide the lay stands as decided.
   */
  private _fieldLines(kind: "consumer" | "solar", fan: FieldFan): Map<string, string> {
    const now = performance.now();
    const state = this._fieldState[kind];
    if (this._fanMoving && state) return fieldFan({ ...fan, lay: fieldEase(state, now) }).lines;
    const key = this._fanKey(fan);
    if (state && state.key === key) {
      if (now - state.start >= GLIDE_MS) return state.lines;
      return fieldFan({ ...fan, lay: fieldEase(state, now) }).lines;
    }
    const found = fieldFan(fan);
    // What glides is the lay as drawn - share, common direction, bend - so
    // rows coming or going move no exit at once (review 11.12.2026).
    const to: DrawnLay = { share: found.share, a0: found.a0, late: found.lay.late };
    const same = state !== undefined && sameLay(state.to, to);
    const snap = !state || !this._animationsWanted || !this._visible;
    const from = !state || snap ? to : same ? state.from : fieldEase(state, now);
    const start = !state || snap ? now - GLIDE_MS : same ? state.start : now;
    const next: FieldState = { key, from: drawn(from), to, start, lines: found.lines };
    this._fieldState[kind] = next;
    this._fieldFound[kind] = {
      share: found.share,
      ...found.lay,
      crossings: found.crossings,
      hits: found.hits,
    };
    if (now - start >= GLIDE_MS) return found.lines;
    return fieldFan({ ...fan, lay: fieldEase(next, now) }).lines;
  }

  /** A field fan on its way from one lay to the next (L-23). */
  private _fieldGliding(): boolean {
    const now = performance.now();
    return [this._fieldState.consumer, this._fieldState.solar].some(
      (state) => state !== undefined && now - state.start < GLIDE_MS,
    );
  }

  /**
   * One line from the house node to each row, with dots on it (REQ P-1 style).
   *
   * Beside the cross the lines leave the house towards their rows (L-16).
   * Stacked below it they start at the left edge of the rows, halfway down the
   * block - a fan from the house node would have to cross every row above its
   * target, but the rows still deserve lines that converge on one point rather
   * than parallel bars (REQ L-13). The list is HTML and the cross is SVG, so
   * there is no shared coordinate system: both are measured and the fan is
   * drawn in CSS pixels on its own overlay.
   */
  private _drawConsumerFan(): void {
    const svg = this.renderRoot?.querySelector("svg.fan:not(.pv-fan)") as SVGSVGElement | null;
    if (!svg || !this._config) return;
    this._fan = this._layer(this._fan, svg);
    const body = this.renderRoot.querySelector(".body") as HTMLElement | null;
    const house = this.renderRoot.querySelector(".node.house") as HTMLElement | null;
    const block = this.renderRoot.querySelector(".rows") as HTMLElement | null;
    const rows = [...this.renderRoot.querySelectorAll<HTMLElement>(".rows .row")];
    if (!body || !house || !block || rows.length === 0) {
      this._fan.destroy();
      return;
    }
    const origin = body.getBoundingClientRect();
    const fanRows = this._fanRows(rows, this._lastEntries, origin);
    const size = { width: origin.width, height: origin.height };
    if (this._stacked) {
      const b = block.getBoundingClientRect();
      const radial = this._stackedRadial("consumer", block, fanRows, origin);
      this._fan.route = radial
        ? (o, r) => radial.get((r as { key?: string }).key ?? "") ?? fanPath(o, { x: 1, y: 0 }, r)
        : undefined;
      this._fan.update(
        fanRows,
        { x: b.left - origin.left, y: b.top + b.height / 2 - origin.top },
        size,
        this._animationsWanted,
      );
      return;
    }
    const exit = this._exit(house, fanRows, origin, 1);
    const fan = {
      centre: exit.centre,
      radius: exit.radius,
      side: 1 as const,
      rows: fanRows,
      ...this._keepClear(house, origin),
      lead: exit.lead,
    };
    // Radial lines by default (L-16); with flow.radial: false field lines (L-23).
    const lines = this._radialLines("consumer", fan) ?? this._fieldLines("consumer", fan);
    this._fan.route = (o, r) =>
      lines.get((r as { key?: string }).key ?? "") ?? fanPath(o, exit.dir, r, exit.lead);
    this._fan.update(fanRows, exit.start, size, this._animationsWanted, exit.hole);
  }

  /**
   * The PV fan (PV-7): from each PV row into the PV node, dots running in.
   * Beside the drawing radial lines (L-16) or field lines (L-23), like the
   * consumers' and giving way to them. Stacked, they gather at the left of
   * the PV block, where the PV icon stands (L-13).
   */
  private _drawSolarFan(): void {
    const svg = this.renderRoot?.querySelector("svg.pv-fan") as SVGSVGElement | null;
    if (!svg || !this._config) return;
    this._solarFan = this._layer(this._solarFan, svg);
    this._solarFan.reverse = true;
    const body = this.renderRoot.querySelector(".body") as HTMLElement | null;
    const solar = this.renderRoot.querySelector(".node.solar") as HTMLElement | null;
    const house = this.renderRoot.querySelector(".node.house") as HTMLElement | null;
    const block = this.renderRoot.querySelector(".pv-rows") as HTMLElement | null;
    const rows = [...this.renderRoot.querySelectorAll<HTMLElement>(".pv-rows .row")];
    if (!body || !solar || !house || !block || rows.length === 0) {
      this._solarFan.destroy();
      return;
    }
    const origin = body.getBoundingClientRect();
    const apart = block.parentElement?.classList.contains("pv-side") ?? false;
    const fanRows = this._fanRows(rows, this._lastSolar, origin, apart ? -1 : 1);
    const size = { width: origin.width, height: origin.height };
    if (this._stacked) {
      const b = block.getBoundingClientRect();
      const radial = this._stackedRadial("solar", block, fanRows, origin);
      this._solarFan.route = radial
        ? (o, r) => radial.get((r as { key?: string }).key ?? "") ?? fanPath(o, { x: 1, y: 0 }, r)
        : undefined;
      this._solarFan.update(
        fanRows,
        { x: b.left - origin.left, y: b.top + b.height / 2 - origin.top },
        size,
        this._animationsWanted,
      );
      return;
    }
    // Left of the drawing in square, solar left (AN-3), else right of it.
    const side: 1 | -1 = block.parentElement?.classList.contains("pv-side") ? -1 : 1;
    const exit = this._exit(solar, fanRows, origin, side);
    // Clear of every other node by the line, its dots and some air (the
    // house beside the cross, the grid in square, solar left) ...
    const obstacles = [...this.renderRoot.querySelectorAll<HTMLElement>(".node:not(.solar)")].map(
      (node) => {
        const b = node.getBoundingClientRect();
        return {
          x: b.left + b.width / 2 - origin.left,
          y: b.top + b.height / 2 - origin.top,
          r: b.width / 2 + 14,
        };
      },
    );
    // ... and out of the strip right of the house, below its middle, where
    // the consumers' lines start.
    const h = house.getBoundingClientRect();
    const houseY = h.top + h.height / 2 - origin.top;
    const fanEdge = h.right - origin.left + 16;
    const noGo = side === 1 ? (x: number, y: number) => x < fanEdge && y > houseY - 6 : undefined;
    const fan = {
      centre: exit.centre,
      radius: exit.radius,
      side,
      rows: fanRows,
      obstacles,
      boxes: this._labelBoxes(origin),
      noGo,
      lead: exit.lead,
    };
    // The consumers' lines are drawn first; the PV fan gives way (L-16,
    // L-23). Radial or field lines alike, no trunk any more (L-23).
    // Against the consumers' decided lines, not a glide's passing ones
    // (review 11.12.2026).
    const decided =
      this._config.flow.radial !== true ? this._fieldState.consumer?.lines : undefined;
    const others = decided ? [...decided.values()] : (this._fan?.drawnPaths() ?? []);
    const lines =
      this._radialLines("solar", { ...fan, others }) ??
      this._fieldLines("solar", { ...fan, others });
    this._solarFan.route = (o, r) =>
      lines.get((r as { key?: string }).key ?? "") ?? fanPath(o, exit.dir, r, exit.lead);
    this._solarFan.update(fanRows, exit.start, size, this._animationsWanted, exit.hole);
  }

  /**
   * Only does anything in a local build: there a design saved in the tool shows
   * up after a reload without rebuilding the card (P-10). Once per card - the
   * result is cached in the module, but asking again would render again.
   *
   * Called when the card is connected, not when it becomes visible: an
   * IntersectionObserver may not report before the first paint, and the design
   * is needed for that paint.
   */
  private _pickUpLiveDesigns(): void {
    if (this._designsPickedUp) return;
    this._designsPickedUp = true;
    void loadLiveDesigns().then(() => this.requestUpdate());
  }

  /**
   * Says once when a configured design is not in this build. Falling back to
   * the plain dots is deliberate (P-10), but silently drawing something other
   * than what the configuration asks for is worth a word in the console.
   */
  private _warnUnknownDesign(found: boolean): void {
    const id = this._config?.flow.design;
    if (found || !id || id === "none" || this._warnedDesign === id) return;
    this._warnedDesign = id;
    console.warn(`${CARD_LABEL}: flow design "${id}" is not in this build - drawing plain dots.`);
  }

  private _syncPlayState(): void {
    const documentHidden = typeof document !== "undefined" && document.hidden;
    if (this._visible && !documentHidden) {
      this._dots?.resume();
      this._fan?.resume();
      this._solarFan?.resume();
    } else {
      this._dots?.pause();
      this._fan?.pause();
      this._solarFan?.pause();
      // Nobody is looking: the ring goes to its values now, not after its
      // glide - there may be no render to stop it until it is seen again (P-8).
      this._ring.stop();
      this._solarRing.stop();
    }
  }

  /**
   * The dot layer lives outside Lit's template: letting the template own those
   * elements would recreate them on every render and restart each animation,
   * which is what REQ P-6 forbids.
   */
  protected willUpdate(): void {
    if (this._rememberPending && this.isConnected) {
      this._rememberPending = false;
      if (!this._takePreviewLook()) this._applyRemembered();
    }
    // Measured against .body, not .rows: beside the cross the list is centred
    // vertically, so a changed row count shifts the whole block - a movement
    // the rows must glide through too.
    this._rows.capture(this.renderRoot?.querySelector(".body") ?? null);
  }

  protected updated(): void {
    this._ensureHistory();
    this._ensureLookups();
    this._ensureLines();
    this._ensureEnergy();
    this._rows.play(
      this.renderRoot.querySelector(".body"),
      this._animationsWanted && this._settled,
    );
    // Ahead of the early returns below: every render has to be compared with
    // the one before, or a reorder is judged against an older order.
    // Off-screen or in a hidden tab the ring goes straight to its values (P-8).
    // `jump` asks for a ring that never moves, whatever else does (R-4).
    const ringMoves =
      this._animationsWanted &&
      this._config?.ring.animation !== "jump" &&
      this._visible &&
      !(typeof document !== "undefined" && document.hidden);
    const nodeOf = (key: string) => this.renderRoot.querySelector(`.node.${key}`);
    this._ring.update(nodeOf("house") ?? this.renderRoot, ringMoves, this._nodePx);
    const solarNode = nodeOf("solar");
    if (solarNode) this._solarRing.update(solarNode, ringMoves, this._nodePx);
    if (!this._hass || !this._config) return;
    const group = this.renderRoot.querySelector("g.dots") as SVGGElement | null;
    if (!group) return;
    const plot = this.renderRoot.querySelector(".plot") as HTMLElement | null;
    const width = this._plotWidth(plot);
    const design = flowDesign(this._config.flow.design);
    this._warnUnknownDesign(design !== undefined);
    const dark = groundIsDark(this, this._config.appearance);
    // A forced ground is an attribute, so the stylesheet can hang the colour
    // overrides off it. On "auto" it comes off again and the theme rules.
    if (this._config.appearance === "auto") this.removeAttribute("data-appearance");
    else this.setAttribute("data-appearance", this._config.appearance);

    if (width > 0) this._plotScale = width / VIEW_W;
    // Dots and lines grow with the card, damped (K-12, sizing.ts). The lines
    // take theirs through the stylesheet; a factor on the CSS variable keeps
    // the calc() in styles.ts free of any root or power WebKit might mishandle.
    const sizes = sizeFactors(this._plotScale, this._config.flow);
    this.style.setProperty("--el-line-k", sizes.line.toFixed(4));

    if (!this._dots) {
      this._dots = new DotLayer(group, this._technique);
      if (width > 0) this._dots.setScale(width / VIEW_W);
      // The first measure, now that the SVG exists; later ones come with
      // resizes (issue #7).
      this._dots.setPathZoom(this._pathZoom);
      this._measurePathZoom();
      this._zoomedFor = this._config.content?.maxWidth;
    } else if (this._config.content?.maxWidth !== this._zoomedFor) {
      // A new content width resizes the drawing without resizing the card,
      // so no observer reports it (AN-7, issue #7).
      this._zoomedFor = this._config.content?.maxWidth;
      this._measurePathZoom();
    }
    // Handed over on every render: the same object does nothing, but a
    // reloaded design file returns a new one under the same id, and that has
    // to reach the screen.
    this._dots.setDesign(design, dark);
    this._dots.setDotScale(sizes.dot);

    const ticked =
      this._tickModel ??
      this._model ??
      buildModel(this._hass, this._config, this._chargeOf, this._solarMemory.values, this._heldOf);
    // Still, a dot says nothing - its speed is the message, and the line's
    // colour already tells whether anything flows.
    const plans = this._dotsMove ? planDots(this._flowsOf(ticked), this._shownConfig()) : [];
    this._dots.setPaths(this._geometry().paths);
    this._dots.update(plans, this._config, this._animationsWanted);

    // The dots need a quieter line to stand out against; the design says how
    // quiet. Set here rather than in the template, which knows no ground.
    const ground = dark ? design?.dark : design?.light;
    if (ground) this.style.setProperty("--el-link-opacity", String(ground.line / 100));
    else this.style.removeProperty("--el-link-opacity");

    // Measured before the fan is drawn: a new scale moves the nodes the lines
    // start from, and no frame loop comes after to pick that up.
    const moved = this._measure();
    this._updateFan();
    this._syncPlayState();
    // Rows only glide once a measurement has left the layout where it was: the
    // move that settles it is not one the eye should have to follow.
    if (!moved) this._settled = true;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._leavePreviewLook();
    if (this._energyRestTimer !== undefined) clearTimeout(this._energyRestTimer);
    this._energyRestTimer = undefined;
    if (this._linesTimer !== undefined) clearInterval(this._linesTimer);
    this._linesTimer = undefined;
    if (this._cacheTimer !== undefined) clearInterval(this._cacheTimer);
    this._cacheTimer = undefined;
    if (this._startTimer !== undefined) clearTimeout(this._startTimer);
    this._startTimer = undefined;
    if (this._cacheKey !== undefined) unregister(this._cacheKey);
    this._cacheKey = undefined;
    if (this._restTimer !== undefined) clearTimeout(this._restTimer);
    this._restTimer = undefined;
    // A detail window of this card closes with it (DF-2) - unless the card
    // only moved: a masonry view takes cards out and puts them back when its
    // columns change, e.g. when a phone is turned.
    setTimeout(() => {
      if (!this.isConnected) window.dispatchEvent(new CustomEvent(CARD_GONE, { detail: this }));
    }, CARD_GONE_MS);
    LIVE.delete(this);
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
    this._intersectionObserver?.disconnect();
    this._intersectionObserver = undefined;
    document.removeEventListener("visibilitychange", this._onVisibility);
    this.renderRoot.removeEventListener("transitionend", this._onTransitionEnd);
    this._pause(Date.now());
    window.removeEventListener("resize", this._onWindowResize);
    if (this._zoomFrame !== undefined) cancelAnimationFrame(this._zoomFrame);
    this._zoomFrame = undefined;
    this._motionQuery?.removeEventListener?.("change", this._onMotionChange);
    this._motionQuery = undefined;
    this._dots?.destroy();
    this._dots = undefined;
    if (this._fanFollow) cancelAnimationFrame(this._fanFollow);
    this._fanFollow = undefined;
    this._fan?.destroy();
    this._fan = undefined;
    this._solarFan?.destroy();
    this._solarFan = undefined;
    this._ring.stop();
    this._solarRing.stop();
    if (this._tickTimer) clearInterval(this._tickTimer);
    this._tickTimer = undefined;
  }

  getCardSize(): number {
    return 7;
  }

  getGridOptions(): Record<string, unknown> {
    return { columns: 12, min_columns: 12, rows: "auto" };
  }

  static async getConfigElement(): Promise<HTMLElement> {
    await import("./editor");
    return document.createElement(EDITOR_NAME);
  }

  static getStubConfig(): Record<string, unknown> {
    return {
      // Each new card remembers for itself (REQ V-12).
      memory_id: newMemoryId(),
      entities: { ...STUB_ENTITIES },
      // Among the consumers' icons a lone dot looks out of place. Set here
      // rather than as the card's default, so existing cards keep their dot
      // and deleting the icon brings it back (E-5).
      icons: { rest: "mdi:cloud-question" },
    };
  }

  render(): TemplateResult | typeof nothing {
    if (!this._hass || !this._config) return nothing;
    const model = this._modelForMode(this._hass, this._config);
    const ticked = this._tickModel ?? model;
    const shown = this._shownConfig();
    // Selection and order come from the tick, the figures from the live model
    // (REQ L-7): values may move every second, rows only on the beat.
    const breakdown = refreshBreakdownValues(
      buildBreakdown(ticked, shown, this._showAll),
      model,
      shown,
    );
    // Lines carry the colour of the flow on them, dimmed by CSS (REQ P-5).
    const plans = planDots(this._flowsOf(ticked), shown);
    const active = new Map(
      plans.map((p) => [p.connection, this._config?.colors[p.colorKey] ?? ""]),
    );
    // Grid -> battery and battery -> grid share one line (#27): with both
    // running it wears the colour of the larger flow.
    const charging = plans.find((p) => p.connection === "grid_battery");
    const exporting = plans.find((p) => p.connection === "battery_grid");
    if (charging && exporting && exporting.w > charging.w) {
      active.set("grid_battery", active.get("battery_grid") ?? "");
    }
    this._lastEntries = new Map(
      breakdown.entries.map((e) => [e.key, { w: e.w, color: e.color, threshold: e.threshold }]),
    );
    // The PV rows (PV-7): selection and order from the tick, figures live (L-7).
    const solarRows = shown.list.solar
      ? refreshSolarRows(buildSolarRows(ticked, shown, this._showAll), model)
      : [];
    this._lastSolar = new Map(
      solarRows.map((e) => [e.key, { w: e.w, color: e.color, threshold: e.threshold }]),
    );
    // Square, solar left: the PV rows left of the drawing, as long as it fits (AN-3).
    const solarApart = this._splitsLists() && !this._stacked;
    // The history lines, where switched on (LZ-18).
    const history = this._historyRender(breakdown, shown);
    // The PV ring: its order from the tick like the rows, its figures live (L-7).
    const solarRing =
      shown.view.pvScales.length > 0
        ? {
            segments: solarSegments(
              model,
              shown,
              this._pvScale,
              buildSolarRows(ticked, shown, true).map((row) => row.key),
            ),
            layout: this._pvScale,
          }
        : undefined;
    // A consumer with a state of charge opens the window (DF-15).
    const openEntry = (entity: string, ev: Event, detail?: DetailNode) =>
      detail
        ? openDetail(ev.currentTarget as EventTarget, { node: detail, entity: entity || undefined })
        : openMoreInfo(ev.currentTarget as EventTarget, entity);

    // The ring says what a segment is, in the figure the row shows (R-8), and a
    // tap opens what a tap on the row opens - the same window (DF-15).
    const ringHass = this._hass;
    const ringConfig = this._config;
    const ringTools = (solar: boolean): RingTools => {
      const hass = ringHass;
      const config = ringConfig;
      const tools: RingTools = {
        label: (segment) => {
          // The rest row has no configured name by default: the interface language's "Other" (L-5).
          const name = segment.name || (segment.isRest ? localize("list.rest", hass) : "");
          return name && segment.w !== undefined
            ? `${name}: ${formatPower(segment.w, hass, config.power)} (${formatPercent(segment.share * 100, hass)})`
            : "";
        },
        hover: (segment, ev) => this._showRingTip(segment ? tools.label(segment) : "", ev),
        selectable: (segment) =>
          segment.isRest
            ? config.sources.house.kind === "single"
            : segment.entity !== undefined && segment.entity !== "",
        select: (segment, ev) => {
          ev.stopPropagation();
          const detail: DetailNode = segment.isRest
            ? "rest"
            : solar
              ? `source:${segment.key}`
              : `consumer:${segment.key}`;
          openEntry(segment.entity ?? "", ev, detail);
        },
      };
      return tools;
    };

    // Header, drawing, fans and lists as one block: limited, it keeps them
    // together and every width rule measures it rather than the card (AN-7).
    const content = this._config.content;
    return html`
      <ha-card
        translate="no"
        @hass-more-info=${this._onMoreInfo}
        @enerlens-detail=${this._onDetail}
      >
        <div class="ring-tip" role="tooltip" hidden></div>
        <div
          class="content align-${content?.align ?? "center"}"
          style=${content ? `max-width: ${content.maxWidth}px` : ""}
        >
          ${renderHeader(
            this._config,
            this._hass,
            this._rawConfig?.title,
            this._mode,
            this._since,
            (mode) => this._setMode(mode),
            this._showAll,
            () => this._toggleShowAll(),
            this._energyChip(this._hass, this._config),
            this._pvScaleChip(this._hass, this._config),
            this._cacheResetButton(this._config),
          )}
          ${this._outage === true ? renderOutageBanner(this._hass) : nothing}
          ${this._example ? renderExampleBanner(this._hass) : nothing}
          <div
            class="body layout-${this._config.layout.replace("_", "-")} ${this._stacked ? "stacked" : ""} ${
              this._config.list.alwaysBelow || (this._stacked && this._splitsLists())
                ? "force-below"
                : ""
            } ${solarApart ? "split" : ""} ${this._config.list.enabled || solarRows.length > 0 ? "" : "no-list"}"
            style=${labelRoom(this._config, model.battery !== null)}
          >
            <svg class="fan" aria-hidden="true"></svg>
            <svg class="fan pv-fan" aria-hidden="true"></svg>
            ${solarApart ? renderSolarSide(breakdown, shown, this._hass, openEntry, solarRows, history) : nothing}
            ${renderCross(
              model,
              shown,
              this._hass,
              active,
              this._config.ring.enabled ? breakdown.segments : [],
              this._nodePx,
              this._outage === true,
              this._animationsWanted,
              this._holeR,
              this._seeThrough,
              solarRing,
              { house: ringTools(false), solar: ringTools(true) },
            )}
            ${renderList(breakdown, shown, this._hass, openEntry, this._stacked, solarRows, solarApart, history)}
          </div>
        </div>
      </ha-card>
    `;
  }
}

if (!customElements.get(CARD_NAME)) {
  customElements.define(CARD_NAME, EnerLensCard);
}

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview: boolean;
  documentationURL: string;
}
const w = window as unknown as { customCards?: CustomCardEntry[] };
w.customCards = w.customCards || [];
if (!w.customCards.some((c) => c.type === CARD_NAME)) {
  w.customCards.push({
    type: CARD_NAME,
    name: CARD_LABEL,
    description: "Energy flow with a consumer breakdown - PV, battery, heat pump and grid.",
    preview: true,
    documentationURL: REPO_URL,
  });
}

console.info(
  `%c ${CARD_NAME.toUpperCase()} %c ${CARD_VERSION} · ${BUILD_ID} `,
  "color:#fff;background:#03a9f4;font-weight:700",
  "color:#03a9f4;background:#fff;font-weight:700",
);

export { ConfigError, type Config };

/** A field fan as drawn (L-23): how far apart, from which common direction, how late it bends. */
interface DrawnLay {
  share: number;
  a0: number;
  late: number;
}

/** A field fan's lay (L-23): decided from `key`, gliding `from` → `to` since `start`. */
interface FieldState {
  key: string;
  from: DrawnLay;
  to: DrawnLay;
  start: number;
  lines: Map<string, string>;
}

/** Where a field fan's lay stands at `now`, with the curve of the rows' glide (L-8). */
function fieldEase(state: FieldState, now: number): FieldLay {
  const t = (now - state.start) / GLIDE_MS;
  const g = t >= 1 ? 1 : glideCurve(Math.max(0, t));
  const at = (a: number, b: number) => a + (b - a) * g;
  return {
    k: 0,
    share: at(state.from.share, state.to.share),
    a0: at(state.from.a0, state.to.a0),
    late: at(state.from.late, state.to.late),
  };
}

function drawn(lay: FieldLay | DrawnLay): DrawnLay {
  return { share: lay.share ?? 0, a0: lay.a0 ?? 0, late: lay.late };
}

function sameLay(a: DrawnLay, b: DrawnLay): boolean {
  return (
    Math.abs(a.share - b.share) < 1e-6 &&
    Math.abs(a.a0 - b.a0) < 1e-6 &&
    Math.abs(a.late - b.late) < 1e-6
  );
}
