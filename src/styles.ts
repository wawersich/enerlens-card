import { css } from "lit";

/**
 * The SVG scales with the card, the nodes on top of it do not: their sizes are
 * CSS pixels, clamped so text stays legible on a phone (REQ K-12, ENT-20).
 * `--el-scale` is set from the measured width so lines and dots can follow the
 * drawing while text does not.
 */
export const styles = css`
  :host {
    /* One size for all four nodes (REQ K-14): 2 × NODE_R viewBox units at the
       measured scale, plus 11 px so the ring inside the house keeps its stroke
       at small sizes; never below 70 px, where the figure stops being legible. */
    --el-node-size: max(70px, calc(112px * var(--el-scale, 1) + 11px));
    --el-value-size: clamp(12px, calc(13px * var(--el-scale, 1)), 15px);
    /* 12 px matches power-flow-card-plus, whose labels this sits next to on
       many dashboards. Fixed rather than scaled: the original does not scale
       either, and text below a circle has no reason to shrink with it. */
    --el-label-size: 12px;
    --el-list-size: 12px;
    --el-line: var(--divider-color, rgba(127, 127, 127, 0.3));
    /* The free rest of the PV ring under "% kWp" (PV-5): fainter than a line. */
    --el-pv-free: rgba(127, 127, 127, 0.22);
    /* Grid outage (REQ NS-4, NS-5). A theme that defines --error-color wins;
       only the fallback differs per scheme, because the default dark red
       disappears on a dark ground. */
    --el-error: var(--error-color, #db4437);
    /* Energy figures with gaps filled in (REQ EM-11): a muted grey-blue for a
       few, amber for many. Red stays the outage's. Not HA's --warning-color:
       as text on white it has too little contrast (ENT-18). */
    --el-warn1: #5a7896;
    --el-warn2: #b26a00;
    /*
     * The charge level fills the battery node with its colour at this opacity.
     * Alpha always blends towards the ground, and that does not behave the
     * same on both: on white the green comes out a pale tint that reads as
     * green at once, on near-black a murky olive that reads as "slightly less
     * black". Measured on the green of a full battery, 22 % over white gives a
     * colourfulness of 30, over the dark card only 28 - while the text on top
     * of it has contrast to spare. So the dark ground gets more of the colour.
     * Measured on the fill of a battery at 94 %, rgb(89,167,69): 22 % over the
     * dark card gives a colourfulness of 19 against 22 over white, and at 60 %
     * it is 57 - with the text on top at contrast 4.5, exactly the floor the
     * guidelines set. This is the end of the road: anything brighter buys
     * colour by making the figures on the fill harder to read, and would have
     * to come from lightening the fill colour itself instead.
     */
    --el-soc-alpha: 0.22;
    display: block;
  }

  @media (prefers-color-scheme: dark) {
    :host {
      --el-error: var(--error-color, #f2645a);
      --el-warn1: #93abc4;
      --el-warn2: #ffb300;
      --el-soc-alpha: 0.6;
    }
  }

  /**
   * A ground of the card's own (REQ P-12).
   *
   * Set on :host, so it reaches this card and nothing else - the dashboard
   * around it keeps the theme it has. What is overridden are the few Home
   * Assistant variables the card actually paints with; the flow colours are
   * left alone, because they name a source and have to stay recognisable on
   * either ground.
   *
   * The values are Home Assistant's own defaults for the two schemes, not a
   * palette of ours: a card that forces dark should look like a dark HA card.
   * A custom theme's idea of dark cannot be read from CSS, so this gives the
   * default one - which is the honest limit of forcing it.
   */
  :host([data-appearance="dark"]),
  :host([data-appearance="light"]) {
    background: var(--card-background-color);
    border-radius: var(--ha-card-border-radius, 12px);
    /* The card never set a colour of its own - it inherited the page's, which
       is the theme's. Forced onto the other ground that would be dark text on
       a dark card for everything that does not name a variable. */
    color: var(--primary-text-color);
  }

  :host([data-appearance="dark"]) {
    color-scheme: dark;
    --ha-card-background: #1d1e21;
    --card-background-color: #1d1e21;
    --secondary-background-color: #282a2e;
    --primary-text-color: #e3e3e3;
    --secondary-text-color: #9b9b9b;
    --ha-card-header-color: #e3e3e3;
    --divider-color: rgba(225, 225, 225, 0.12);
    --ha-card-border-color: rgba(225, 225, 225, 0.12);
    --el-error: var(--error-color, #f2645a);
    --el-warn1: #93abc4;
    --el-warn2: #ffb300;
    --el-soc-alpha: 0.6;
  }

  :host([data-appearance="light"]) {
    color-scheme: light;
    --ha-card-background: #ffffff;
    --card-background-color: #ffffff;
    --secondary-background-color: #f2f4f7;
    --primary-text-color: #212121;
    --secondary-text-color: #727272;
    --ha-card-header-color: #212121;
    --divider-color: rgba(0, 0, 0, 0.12);
    --ha-card-border-color: rgba(0, 0, 0, 0.12);
    --el-error: var(--error-color, #db4437);
    --el-warn1: #5a7896;
    --el-warn2: #b26a00;
    --el-soc-alpha: 0.22;
  }

  /* Only rendered while the grid is gone, so it costs no height otherwise. */
  .outage-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    /* The header has no bottom padding and the body only 4 px of top padding,
       so without a top margin the strip touches the mode chips. */
    margin: 10px 16px 6px;
    padding: 6px 10px;
    border-radius: 9px;
    background: var(--el-error);
    /* HA's on-primary colour: white in both schemes, and it stays readable on
       the lightened dark-mode red, which white on its own would not. */
    color: var(--text-primary-color, #fff);
    font-size: 13px;
    font-weight: 600;
  }

  /* Same strip as the outage one, in neutral colours: a note, not an alarm. */
  .example-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 10px 16px 6px;
    padding: 6px 10px;
    border-radius: 9px;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.15));
    color: var(--primary-text-color);
    font-size: 13px;
  }

  .example-banner ha-icon,
  .outage-banner ha-icon {
    --mdc-icon-size: 18px;
    display: flex;
  }

  ha-card {
    /* Labels sit outside the drawing, so nothing may be clipped. */
    overflow: visible;
  }

  /* Header, drawing, fans and lists as one block (REQ AN-7). Without a width
     it spans the card; with one (an inline max-width) it stands in the
     middle, or to one side. The card's ground stays the full width. */
  .content {
    margin-inline: auto;
  }

  .content.align-left {
    margin-inline: 0 auto;
  }

  .content.align-right {
    margin-inline: auto 0;
  }

  /* Overlay for the fan: spans the whole card body so it can reach from the
     house node into the list. Never takes clicks - the rows underneath do. */
  svg.fan {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: visible;
  }

  .fan-line {
    /* 2 px at full node size, like the connections (K-12, sizing.ts); the
       fan's own factor holds a scaled ancestor too, see _layer(). */
    stroke-width: calc(2px * var(--el-fan-k, var(--el-line-k, 1)));
    /* --el-fade: a row still fading in brings its line along. */
    opacity: calc(0.45 * var(--el-fade, 1));
    fill: none;
  }

  /* A row with nothing flowing keeps its line in the neutral shade of the
     inactive connections; "dim" fades it further (L-13, P-9). */
  .fan-line.inactive-show,
  .fan-line.inactive-dim {
    stroke: var(--el-line);
  }

  .fan-line.inactive-dim {
    opacity: calc(0.2 * var(--el-fade, 1));
  }

  /* Title left, mode chips right. Below about 400 px the chips drop onto their
     own line rather than squeezing the title (REQ V-2). */
  .header {
    /* Above the body that follows: the tap areas of the last row of quick
       buttons reach a few pixels below the header (QB-14). */
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    padding: 12px 16px 0;
  }

  .title {
    font-size: 20px;
    font-weight: 400;
    letter-spacing: -0.012em;
    color: var(--ha-card-header-color, var(--primary-text-color));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Mode chips and the list filter share one row at the right of the header.
     Too many for one row - expanded quick buttons (QB-11) - they wrap, a whole
     quick button at a time, and stay on the right. */
  .controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
    flex: 0 1 auto;
    min-width: 0;
    margin-left: auto;
  }

  /* --- Expanded quick buttons (REQ QB-9, QB-10, QB-14) ------------------- */

  /* A quick button never breaks apart - unless it alone is wider than the
     card (QB-14, B). */
  .quick-group {
    display: inline-flex;
    flex-wrap: wrap;
    flex: none;
    max-width: 100%;
    align-items: stretch;
  }

  .quick-option {
    position: relative;
    font: inherit;
    font-size: 12px;
    line-height: 1;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    background: none;
    border: none;
    color: var(--secondary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: 18px;
  }

  /* The tap area of a segment is 36 px whatever is drawn (I-3, QB-14): the
     bar's own border is no target, so the segment reaches past it. */
  .controls:not(.qs-single) .quick-option::after {
    content: "";
    position: absolute;
    inset: -1px 0;
  }

  /* Inside, so a segment's rounding cannot cut it off (QB-14). */
  .quick-option:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -3px;
  }

  /* Segment buttons: one bar per quick button, the chosen value filled.
     36 px tall, the segments touch (QB-9, QB-14). */
  .controls:not(.qs-single) .quick-group {
    border: 1px solid var(--primary-color);
    border-radius: 18px;
  }
  .controls:not(.qs-single) .quick-option {
    min-height: 34px;
    padding: 0 11px;
  }
  .controls:not(.qs-single) .quick-option + .quick-option {
    border-left: 1px solid var(--primary-color);
  }
  .controls:not(.qs-single) .quick-option:first-child {
    border-radius: 17px 0 0 17px;
  }
  .controls:not(.qs-single) .quick-option:last-child {
    border-radius: 0 17px 17px 0;
  }
  .controls:not(.qs-single) .quick-option.selected {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }

  /* Compact: 28 px, the same type; the tap area stays 36 px (I-3, QB-14):
     every target reaches 4 px beyond what is drawn, rows 10 px apart. */
  .controls.qs-segment-compact {
    row-gap: 10px;
  }
  .controls.qs-segment-compact .quick-option {
    min-height: 26px;
    padding: 0 8px;
  }
  .controls.qs-segment-compact .quick-option:first-child {
    border-radius: 13px 0 0 13px;
  }
  .controls.qs-segment-compact .quick-option:last-child {
    border-radius: 0 13px 13px 0;
  }
  .controls.qs-segment-compact .mode-chip {
    min-height: 28px;
    padding: 0 10px;
  }
  .controls.qs-segment-compact .filter-toggle {
    width: 28px;
    height: 28px;
  }
  .controls.qs-segment-compact .quick-option::after,
  .controls.qs-segment-compact .mode-chip::after,
  .controls.qs-segment-compact .filter-toggle::after {
    content: "";
    position: absolute;
    /* From the padding box: 26 px inside the border, 36 px with this. */
    inset: -5px 0;
  }
  .controls.qs-segment-compact .mode-chip,
  .controls.qs-segment-compact .filter-toggle {
    position: relative;
  }

  /* Single buttons: each value round on its own, a thin frame around the
     quick button (QB-9). */
  .controls.qs-single .quick-group {
    gap: 4px;
    padding: 3px;
    border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
    border-radius: 22px;
  }
  .controls.qs-single .quick-option {
    min-height: 36px;
    min-width: 36px;
    padding: 0 12px;
    border-radius: 18px;
    border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
  }
  .controls.qs-single .quick-option.selected {
    border-color: var(--primary-color);
    color: var(--primary-color);
  }

  /* A period shown: the energy quick button in the theme's accent colour,
     folded the chip, unfolded the chosen period - "Watt" and the frame stay
     blue (QB-15, Markus 01.11.2026: "wir nehmen 1b"). A late start keeps its
     amber. */
  .controls.energy-accent .energy-chip:not(.pv-scale-chip):not(.late),
  .controls.energy-accent
    .quick-group[data-quick="energy_periods"]
    .quick-option.selected:not(.late) {
    background: var(--accent-color, #ff9800);
    /* A single button - the folded chip, a value in the single style - keeps
       the blue edge of its neighbours rather than turning orange all over
       (QB-15, Markus 01.11.2026: "die Einzelbutton sollen einen bekommen").
       In a segment see below. */
    border-color: var(--primary-color);
    /* Dark, not the theme's white: white on orange reads at 2.2:1, dark at
       about 9:1 (review; Markus 01.11.2026: "dunkel ist besser"). */
    color: rgba(0, 0, 0, 0.87);
  }
  /* A late start among them: amber framed, not filled - filled it looked
     just like the accent (review, EM-9). */
  /* In a segment the group draws the frame: the chosen value's separator to
     its left neighbour stays orange, as it was (QB-15, Markus' pick on dev2). */
  .controls.energy-accent:not(.qs-single)
    .quick-group[data-quick="energy_periods"]
    .quick-option.selected:not(.late) {
    border-color: var(--accent-color, #ff9800);
  }

  .controls.energy-accent:not(.qs-single)
    .quick-group[data-quick="energy_periods"]
    .quick-option.late.selected {
    background: none;
    color: var(--el-warn2);
    box-shadow: inset 0 0 0 2px var(--el-warn2);
  }

  /* Counted from a late start: amber, the date only in the tooltip (EM-9, QB-14). */
  .quick-option.late {
    color: var(--el-warn2);
  }
  .controls:not(.qs-single) .quick-option.late.selected {
    background: var(--el-warn2);
    color: var(--text-primary-color, #fff);
  }
  .controls.qs-single .quick-option.late {
    color: var(--el-warn2);
  }
  .controls.qs-single .quick-option.late.selected {
    border-color: var(--el-warn2);
  }

  /* The smoothing in an energy period: all grey, the remembered value
     filled light grey, nothing to tap (QB-5, QB-14, A). */
  .controls .quick-group.off,
  .controls .quick-group.off .quick-option + .quick-option {
    border-color: var(--divider-color, rgba(127, 127, 127, 0.3));
  }
  .quick-group.off .quick-option {
    color: var(--disabled-text-color, var(--secondary-text-color));
    cursor: default;
  }
  .quick-group.off .quick-option.selected {
    background: var(--divider-color, rgba(127, 127, 127, 0.3));
    border-color: var(--divider-color, rgba(127, 127, 127, 0.3));
    color: var(--secondary-text-color);
  }

  /* A round chip: same height and border as the mode chip beside it. */
  .filter-toggle {
    font: inherit;
    width: 36px;
    height: 36px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.3));
    background: none;
    color: var(--secondary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: 18px;
  }

  .filter-toggle.on {
    border-color: var(--primary-color);
    color: var(--primary-color);
  }

  .filter-toggle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  /* The cache button while it clears, for the whole page (QB-16). */
  .cache-reset:disabled {
    opacity: 0.5;
    cursor: default;
  }

  /* One chip for the view mode (REQ V-2, issue #20). All labels share one
     grid cell, so the chip keeps the width of the longest one. */
  .mode-chip {
    font: inherit;
    font-size: 12px;
    line-height: 1;
    /* 36 px so the chip stays reachable on a phone (REQ I-3). */
    min-height: 36px;
    padding: 0 12px;
    border-radius: 999px;
    /* Blue in every mode, "Jetzt" included (Markus, 19.10.2026): the chip
       always shows a chosen view, the label says which. */
    border: 1px solid var(--primary-color);
    background: none;
    color: var(--primary-color);
    cursor: pointer;
    font-variant-numeric: tabular-nums;
    display: inline-grid;
    align-items: center;
    justify-items: center;
  }

  .mode-label {
    grid-area: 1 / 1;
    visibility: hidden;
    white-space: nowrap;
  }

  .mode-label.active {
    visibility: visible;
  }

  /* Energy mode (REQ EM-5, EM-6, EM-11). An inside field keeps its room
     unseen, so switching to a period never moves anything. */
  .node.extras-hidden .extra-inside {
    visibility: hidden;
  }

  /* Two figures and an arrow each take the width one figure had: a month's
     "↓ 228,8 kWh" touched the rim of a phone-sized node at full size. */
  .node .value.figure {
    display: flex;
    align-items: center;
    gap: 0.2em;
    font-size: calc(var(--el-value-size) * 0.85);
    white-space: nowrap;
  }

  .node .value.figure .arrow {
    width: 1.2em;
    height: 0.8em;
    flex: none;
    align-self: center;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .node .value.figure .arrow.diagonal {
    width: 1em;
    height: 1em;
    margin-block: -0.1em;
  }

  .node .value.figure .arrow.vertical {
    width: 0.8em;
    height: 1.2em;
    /* Taller than the line: let it hang over rather than push the line apart. */
    margin-block: -0.2em;
  }

  .node .value.warn1,
  .row-value.warn1,
  .row.rest .row-value.warn1 {
    color: var(--el-warn1);
  }

  .node .value.warn2,
  .row-value.warn2,
  .row.rest .row-value.warn2 {
    color: var(--el-warn2);
  }

  /* Counted from a late start (REQ EM-9): amber, like a figure with gaps. */
  .energy-chip.late,
  .mode-note.late {
    border-color: var(--el-warn2);
    color: var(--el-warn2);
  }

  /* Averages have no meaning for a period's energy (EM-2). */
  /* Room for the quick button while the statistics are checked (QB-8). */
  .energy-chip.waiting {
    visibility: hidden;
  }
  .mode-chip[aria-disabled="true"] {
    border-color: var(--divider-color, rgba(127, 127, 127, 0.3));
    color: var(--disabled-text-color, var(--secondary-text-color));
    opacity: 0.6;
    cursor: default;
  }

  .mode-chip:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  /* Shown when the selector is hidden but a mean is active (REQ V-3). */
  .mode-note {
    font-size: 12px;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }


  .body {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 20px;
    padding: 4px 16px 16px;
  }

  /* Beside the cross the battery label is the lowest thing on the card, and it
     hangs 15 px below the cross box - the 16 px of padding left one pixel of
     air, so the text sat on the card's edge. Stacked, the list is last and
     needs no extra room. */
  .body:not(.stacked) {
    padding-bottom: 26px;
  }

  /* Flex bases decide when the list wraps below the cross. Home Assistant caps
     a section column at roughly 500 px, leaving ~460 px of content - so the two
     bases plus the gap have to stay under that, or the list never sits beside
     the cross in a sections view (REQ L-1). */
  .body.stacked .cross {
    max-width: 400px;
  }

  /* Without a list the cross is the card. Left at its "beside the list" size
     it sat small and pushed against the left edge, which reads as a mistake -
     so it gets the same room and the same middle it has with the list below
     it (REQ L-1). */
  .body.no-list {
    justify-content: center;
  }
  .body.no-list .cross {
    max-width: 400px;
  }

  .cross {
    /* The cross comes first: it takes free width until its cap, only then does
       the list widen. Beside the list the cap is 320 px but never more than
       52 % of the card, so the list keeps enough of the other half for the fan
       lines to run a straight stretch (L-13). It never goes below 225 px - if
       that does not fit next to the list, the list wraps below, and the cross
       alone in its row may grow to the full 400 px again. */
    flex: 99 0 225px;
    min-width: 225px;
    max-width: min(320px, 52%);
    /* Room for the labels, which reach beyond the drawing, and for the large
       nodes, which overhang the viewBox by a few units. Above PV and below the
       battery it follows the configured label lines (REQ Z-8, cross.ts). */
    padding: var(--el-pad-top, 26px) 8px var(--el-pad-bottom, 28px);
  }

  /* Positioning context for the nodes: exactly the area the SVG covers. */
  .plot {
    position: relative;
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  /* Segments animate their length and position, so a consumer's slice grows or
     shrinks into place rather than snapping (REQ R-4). */
  /* The ring stands in for the border and is centred on it: its box reaches
     the 2 px border plus half the 11 px stroke beyond the padding edge, so the
     stroke's middle lies on the contour (K-14). Above the node's background,
     and since R-8 above the tap buttons, too (see z-index below). */
  .node .ring {
    position: absolute;
    left: -7.5px;
    top: -7.5px;
    /* Explicit size, not derived from the insets: an SVG is a replaced element,
       and WebKit gives an absolutely positioned one its intrinsic 300 x 150
       instead of stretching it between left and right - the ring then sat off
       to the lower right and too large on iOS while Chromium looked fine. */
    width: calc(100% + 15px);
    height: calc(100% + 15px);
    /* Above the .hit buttons (R-8): they cover the node and would take every tap
       on a segment. The box lets pointers through (pointer-events: none), the
       segments take them back on their stroke alone, so the rest of the node
       still goes to the buttons. Icon and figure sit inside the contour and
       do not meet the stroke, so nothing is painted over. */
    z-index: 3;
    pointer-events: none;
    overflow: visible;
  }

  .ring-seg {
    fill: none;
    /* The ring box lets pointers through (.node .ring); a segment takes them
       back on its stroke alone, so the hover and the tap land on the arc and
       not on the node behind it (R-8). */
    pointer-events: stroke;
    /* stroke-width is set per render in viewBox units (ringGeometry). */
    stroke-linecap: butt;
    /* Not animated in CSS: RingAnimator moves the segments, all from one progress,
       so their gaps cannot drift apart (R-4). */
  }

  .ring-seg.selectable {
    cursor: pointer;
  }
  .ring-seg.selectable:hover,
  .ring-seg.named:hover {
    stroke-opacity: 0.8;
  }

  /* The ring's tooltip (R-8): shown at once, hidden again when the pointer leaves the segment. */
  ha-card {
    position: relative;
  }
  .ring-tip {
    position: absolute;
    z-index: 10;
    pointer-events: none;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 0.8rem;
    line-height: 1.3;
    white-space: nowrap;
    background: var(--primary-text-color, #212121);
    color: var(--card-background-color, #fff);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  }
  .ring-tip[hidden] {
    display: none;
  }

  /* ring.animation: fade - a place takes on its new consumer's colour over the
     ring's glide (RING_GLIDE_MS), ease-out like the spring that moves it. Only
     the colour: geometry stays with RingAnimator. The class is only there while
     the card moves (P-7), so it may outrank the reduced-motion rule below -
     flow.animation: on means the ring moves under reduced motion too. */
  .ring.fade .ring-seg {
    transition: stroke 1.5s ease-out !important;
  }

  .link {
    fill: none;
    stroke: var(--el-line);
    /* 3 px at full node size, grown with the card and the configured
       line_width - --el-line-k comes from sizing.ts (K-12). */
    stroke-width: calc(3px * var(--el-line-k, 1) / var(--el-scale, 1));
    stroke-linecap: round;
  }

  /* Dimmed so the dots stand out - but not so far that the hue disappears.
     At 0.55 the colour washed out to grey on a dark background, where the line
     blends into the card instead of the page. */
  /* Connections without flow, per flow.inactive_lines (REQ P-9). "hide" never
     reaches the stylesheet - those paths are not rendered at all. */
  .link.inactive-dim {
    opacity: 0.25;
  }

  .link.active {
    /* A design may dim the line so its spur has something to stand out
       against; without one this is the 0.8 of P-5. */
    opacity: var(--el-link-opacity, 0.8);
  }

  /* No CSS radius here: dots.ts sets the r attribute from the measured scale.
     The CSS geometry property with calc() is unreliable in WebKit and would
     leave the dots tiny or invisible on iOS (REQ K-12). */

  /* One node: icon, value, label - a fixed-size box centred on its coordinate. */
  .node {
    position: absolute;
    transform: translate(-50%, -50%);
    width: var(--el-node-size);
    height: var(--el-node-size);
    border-radius: 50%;
    background: var(--ha-card-background, var(--card-background-color, #fff));
    border: 2px solid var(--el-line);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    /* Not for the eye: when card-mod or a theme changes the fill after the
       card has drawn, the end of this transition tells the card to measure
       whether the lines now show through (REQ K-16). On an outline that is
       never drawn, following the fill - a transition on the fill itself would
       let the measurement read the old colour while it runs. */
    outline: 0 none;
    outline-color: var(--ha-card-background, var(--card-background-color, #fff));
    transition: outline-color 1ms;
  }

  /* Fill level rises from the bottom with the state of charge (REQ K-5).
     The clip is what makes it read as a filled circle: without it the
     rectangle juts out past the rim and looks like a plinth. The node itself
     cannot clip, because the label sits outside it. */
  .node .fill-clip {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    overflow: hidden;
    pointer-events: none;
  }

  .node .fill {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    opacity: var(--el-soc-alpha, 0.22);
    transition: height 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  }

  /* Two tap targets on the battery: charge above, power below. Rectangles that
     reach past the circle, because the visible shape is too small for 44 px on
     a phone (REQ I-2, I-3, ENT-5). */
  .hit {
    position: absolute;
    /* Above icon and figure, which sit at z-index 1 to clear the ring. Without
       this a tap in the middle of a node landed on the figure, not the button
       - the node "mostly" did not open its history. */
    z-index: 2;
    left: 50%;
    transform: translateX(-50%);
    width: max(44px, 100%);
    min-height: 44px;
    background: none;
    border: 0;
    padding: 0;
    margin: 0;
    cursor: pointer;
    border-radius: 8px;
  }

  .hit.upper {
    bottom: 50%;
    top: -22px;
  }

  .hit.lower {
    top: 50%;
    bottom: -22px;
  }

  .hit:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .node > ha-icon,
  .node > .value {
    position: relative;
    z-index: 1;
  }

  .node ha-icon {
    --mdc-icon-size: calc(var(--el-node-size) * 0.3);
    display: flex;
    color: var(--el-line);
  }

  .node .value {
    font-size: var(--el-value-size);
    font-weight: 500;
    line-height: 1.1;
    /* Numbers stay in the theme text colour - the state colours would not reach
       the required contrast as text (REQ C-5, ENT-18). */
    color: var(--primary-text-color);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .node .value.unavailable {
    color: var(--secondary-text-color);
  }

  /* Grid outage: dashed contour, and figure plus label in the error colour.
     The exception to C-5 (figures stay in the text colour) is deliberate -
     here the colour is the message, not decoration (REQ NS-4). */
  .node.outage {
    border-style: dashed;
  }

  .node.outage .value,
  .node.outage .label {
    color: var(--el-error);
  }

  /* A big X over the symbol. Explicit width/height on the SVG, because WebKit
     gives an absolutely positioned one an intrinsic 300 × 150 otherwise - the
     same trap the consumer ring fell into. 116 % lets the arms overhang the
     glyph slightly while staying clear of the figure below. */
  .node .icon-cross {
    position: relative;
    display: flex;
    z-index: 1;
  }

  .node .icon-cross svg {
    position: absolute;
    left: -8%;
    top: -8%;
    width: 116%;
    height: 116%;
    overflow: visible;
    fill: none;
    stroke: var(--el-error);
    stroke-width: 2.6;
    stroke-linecap: round;
  }

  /* Label sits outside the circle: above for solar, below for the others. */
  /* Two lines instead of one long one, and never wider than about one and a
     half circles - otherwise the text reaches into the neighbouring node. */
  .label {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: var(--el-label-size);
    line-height: 1.25;
    /* Primary text, like the figures - grey labels looked like a second font
       next to the state word. */
    color: var(--primary-text-color);
    text-align: center;
    /* Wide enough for the longest state word ("Einspeisung"). Words are never
       broken apart - a hyphen-less split reads as gibberish. Long consumer
       names are cut with an ellipsis instead. */
    max-width: min(150px, calc(var(--el-node-size) * 2));
    overflow-wrap: normal;
  }

  .label-state {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .label-name {
    white-space: nowrap;
  }

  /* 10 px clears the house ring, which reaches 5.5 px beyond the contour; the
     same distance everywhere keeps the labels of one row aligned. */
  /* Outside: the upper row's labels above, all others below (AN-5). */
  .node.label-above .label {
    bottom: calc(100% + 10px);
  }

  .node:not(.label-above) .label {
    top: calc(100% + 10px);
  }

  /* Triangles: the middle node's label lies on the lines below it - on a ground of the
     card's own colour, so it stays readable, transparent card or not (AN-5). */
  .node.label-ground .label {
    background: var(--ha-card-background, var(--card-background-color, #fff));
    border-radius: 4px;
    padding: 0 4px;
    z-index: 2;
  }

  /* The triangle is tall - 1.4 times its width: never wider than 320 px, below
     the list too, or it takes a phone's whole screen (24.10.2026). */
  .body.layout-triangle .cross,
  .body.layout-triangle.stacked .cross,
  .body.layout-triangle.no-list .cross,
  .body.layout-triangle-battery .cross,
  .body.layout-triangle-battery.stacked .cross,
  .body.layout-triangle-battery.no-list .cross {
    max-width: min(320px, 100%);
  }

  .label .derived {
    opacity: 0.7;
  }

  /* Extra values (REQ Z-2, Z-3). Colour, size and weight come inline per field;
     figures line up like the node values. */
  .extra {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .node > .extra-inside {
    position: relative;
    z-index: 1;
    line-height: 1.1;
  }

  /* The prefix gives way first, the value only when it is too long on its own -
     a timestamp or a text sensor can be any length (REQ Z-3). A target of its
     own, at least 24 px either way (REQ Z-7, I-3). */
  .extra-label {
    display: flex;
    align-items: center;
    justify-content: center;
    max-width: 100%;
    min-width: 24px;
    min-height: 24px;
    padding: 0;
    margin: 0;
    border: 0;
    background: none;
    font-family: inherit;
    line-height: 1.25;
    cursor: pointer;
    border-radius: 6px;
  }

  .extra-label:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 1px;
  }

  /* Under grid and house a label must not run into the battery circle, past the
     card's edge or into the fan lines beside the house (REQ Z-3, Z-8). The room
     on either side of the node's centre: s px per viewBox unit, the nodes 58
     units from the plot's edge and 142 from the battery's centre. A label
     wider than the narrower side leans towards the wider one instead of being
     cut - centred while it fits, never past either limit. */
  .node.grid .label {
    --el-room-l: calc(58px * var(--el-scale, 1) + 16px);
    --el-room-r: calc(142px * var(--el-scale, 1) - var(--el-node-size) / 2 - 8px);
  }

  .node.house .label {
    --el-room-l: calc(142px * var(--el-scale, 1) - var(--el-node-size) / 2 - 8px);
    --el-room-r: calc(58px * var(--el-scale, 1) + 8px);
  }

  /* Without a battery there is no circle below the middle: the two labels may
     reach to the middle between grid and house, with 8 px between them. */
  .cross.no-battery .node.grid .label {
    --el-room-r: calc(142px * var(--el-scale, 1) - 4px);
  }

  .cross.no-battery .node.house .label {
    --el-room-l: calc(142px * var(--el-scale, 1) - 4px);
  }

  .node.grid .label,
  .node.house .label {
    max-width: min(150px, calc(var(--el-node-size) * 2), calc(var(--el-room-l) + var(--el-room-r)));
    transform: translateX(
      min(max(-50%, calc(-1 * var(--el-room-l))), calc(var(--el-room-r) - 100%))
    );
  }

  .extra-prefix {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-inline-end: 0.3em;
  }

  /* The prefix shrinks to nothing, its gap does not: leave the value room for it. */
  .extra-prefix + .extra-value {
    max-width: calc(100% - 0.3em);
  }

  .extra-value {
    flex: 0 0 auto;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Beside the house node on a wide card, underneath it on a narrow one.
     The flex basis is the switch: below roughly 500 px of content the list
     wraps to its own line (REQ L-1). */
  .list {
    flex: 1 1 150px;
    min-width: 145px;
    align-self: center;
    /*
     * The mark grows with the room a row has (REQ L-9, L-15). A short list
     * spaces its rows 40 px apart and an 18 px icon looked lost in that; a
     * long one is down to 28 px and has none to spare. Tied to the pitch it
     * follows by itself, and the bounds keep both ends honest: never smaller
     * than the 18 px it always was - a long list must not get worse - and
     * never so large that it outgrows the row it sits in. At 40 px pitch this
     * gives 24 px, at 34 px about 20 px, at 28 px the old 18 px.
     */
    --el-swatch: clamp(18px, calc(var(--el-row-h, 34px) * 0.6), 26px);
  }

  /* Level with the house when the room above and below the cross differs (REQ L-1, Z-8). */
  .body:not(.stacked) .list {
    margin-top: var(--el-list-mt, 0px);
    margin-bottom: var(--el-list-mb, 0px);
  }


  /* Beside the cross the rows are only as wide as the longest name and the
     widest figure need, and sit at the list's right edge - everything between
     the house and the rows is line, which is what makes the movement readable
     (L-13). The list itself takes what the cross leaves over (grow 1 against
     99), so on a narrow card the cross keeps its size and the names get the
     ellipsis. Wrapped below the cross the list keeps its flex basis, so a wider
     card can bring it back up. No cap on its share: up to 01.11.2026 it was
     held to 55 % of the body, which on cards above about 820 px (cross 320 px
     plus its padding and the gap: the cap bit at 0.45 x body > 356 px) left an empty
     strip at the right, the rows out of line with the quick buttons (L-13,
     issue #33). Who wants it tighter limits the content (AN-7). */
  .list:not(.stacked) {
    flex: 1 1 145px;
  }

  /* Beside the drawing the blocks share one column, as wide as the widest
     row of both and pushed to the right: PV rows and consumers then have
     their marks, names and values one below the other (PV-7). A grid, not a
     block per row width - and only the width: the blocks keep their heights
     and their gap, the vertical placement (L-17) is untouched. */
  .list:not(.stacked) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, max-content);
  }

  .list:not(.stacked) > * {
    grid-column: 2;
  }

  .list:not(.stacked) .rows,
  .list:not(.stacked) .pv-rows {
    min-width: 0;
  }

  /* No rules between rows: the swatches group the list well enough and
     separators only add height. Rows are 34 px, but the tap target below
     stretches past them to keep 44 px of reachable height (REQ I-3, L-9). */
  .row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    /* Set per list from the row count, see rowHeight() in render/list.ts. */
    min-height: var(--el-row-h, 34px);
    font-size: var(--el-list-size);
    font-variant-numeric: tabular-nums;
  }

  /* One slot of the same width whether it holds the dot or an icon, so lanes
     and names line up across rows that differ (seen on the reference
     dashboard). */
  .row .swatch {
    flex: none;
    width: var(--el-swatch);
    height: var(--el-swatch);
    display: flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: var(--el-swatch);
  }

  /* The plain colour mark of a row without an icon. A share of the slot, so it
     keeps its proportion to the icons it stands among. */
  .row .swatch.dot::after {
    content: "";
    width: calc(var(--el-swatch) * 0.56);
    height: calc(var(--el-swatch) * 0.56);
    border-radius: 50%;
    background: currentColor;
  }

  /* Extra values on the mark (REQ L-15, L-20): a thin ring around it, and/or
     the mark filling from below. Above the row's target so its tooltip shows;
     a tap on it opens the same window as the row. */
  .row.charge .swatch {
    position: relative;
    z-index: 1;
    cursor: pointer;
  }

  /* The fill of a plain mark: an outline, filled from below. */
  .swatch.dot.filled::after {
    box-sizing: border-box;
    border: 1.5px solid currentColor;
    background: linear-gradient(to top, currentColor var(--el-fill), transparent var(--el-fill));
  }

  /* The fill of an icon: a tank behind it (L-20, variant D chosen by Markus
     29.10.2026). The icon stays in full colour; a rounded field behind it
     fills from below - a faint copy of a thin icon was hard to read. */
  .swatch.icon.filled::before,
  .swatch.icon.filled::after {
    content: "";
    position: absolute;
    inset: -2px;
    border-radius: 4px;
    z-index: -1;
  }

  .swatch.icon.filled::before {
    background: var(--secondary-text-color);
    opacity: 0.12;
  }

  .swatch.icon.filled::after {
    background: currentColor;
    opacity: 0.3;
    clip-path: inset(calc(100% - var(--el-fill)) 0 0 0);
  }

  /* A stale value greys the fill, not the consumer's own mark. */
  .swatch.icon.filled.stale::after {
    background: var(--secondary-text-color);
  }

  .swatch.dot.filled.stale {
    color: var(--secondary-text-color) !important;
  }

  /* The icon keeps the size of every other row's icon; the ring is added
     around it, beyond the slot, so it keeps clear of the icon (Markus,
     04.10.2026). The row's height is not touched. */
  .charge-ring {
    position: absolute;
    inset: -4px;
    width: calc(100% + 8px);
    height: calc(100% + 8px);
    overflow: visible;
    pointer-events: none;
  }

  .charge-ring circle {
    fill: none;
    stroke: currentColor;
    stroke-width: 1;
  }

  .charge-ring .track {
    opacity: 0.22;
  }

  .charge-ring .fill {
    stroke-linecap: round;
  }

  .charge-ring.stale {
    color: var(--secondary-text-color) !important;
  }

  .row.stale .row-value.soc {
    color: var(--secondary-text-color) !important;
  }

  .row.stale .row-value.soc {
    font-weight: 400;
  }

  /* The bars of a row (REQ L-20): 2 px near its top and bottom edge, from the
     name to the value, the row's height untouched. The element itself is a
     12 px strip around the line, so a mouse finds its tooltip; a tap falls
     through to the row's window. Track faint, fill in the bar's colour. */
  .bar {
    position: absolute;
    z-index: 1;
    left: calc(var(--el-swatch) + 6px);
    right: 0;
    /* Wide enough to find with the mouse (Markus 29.10.2026); the middle of
       the row with name and value stays free. */
    height: 12px;
    cursor: pointer;
  }

  /* On the edge itself a line reads as part of the neighbouring row
     (headless look, 29.10.2026). */
  .bar.top {
    top: 0;
  }

  .bar.bottom {
    bottom: 0;
  }

  .bar::before,
  .bar::after {
    content: "";
    position: absolute;
    left: 0;
    height: 2px;
    border-radius: 1px;
    background: var(--bar-color);
  }

  .bar::before {
    right: 0;
    opacity: 0.22;
  }

  .bar::after {
    width: var(--bar-fill);
  }

  /* 12 px strips inside the row, the line 3 px from its edge. */
  .bar.top::before,
  .bar.top::after {
    top: 3px;
  }

  .bar.bottom::before,
  .bar.bottom::after {
    bottom: 3px;
  }

  .bar.stale::before,
  .bar.stale::after {
    background: var(--secondary-text-color);
  }

  /* The runway the fan lines cross in the stacked layout. It draws nothing:
     the lines and their dots live on the overlay, so they can converge on one
     point instead of running as a parallel bar per row (REQ L-13). Its only
     job is to hold the column open - wide enough for the bundle to spread. */
  .lane {
    flex: none;
    /* Fallback for browsers without subgrid; with subgrid the column takes
       whatever the mark, name and value leave over. */
    width: clamp(56px, 20%, 120px);
    height: 3px;
  }

  .row .name {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--primary-text-color);
  }

  /* Extra values as text (LZ-2): a row with values becomes a grid - mark,
     name, value - and gets one line per two values below name and value.
     The first line keeps the pitch of L-9; mark and fan line sit in the
     middle of the whole row. Rows without values keep the flex row above. */
  .row.with-values {
    display: grid;
    grid-template-columns: var(--el-swatch) minmax(0, 1fr) max-content;
    grid-template-rows: 15px;
    grid-auto-rows: auto;
    column-gap: 6px;
    /* The rows of the block sit tight; the padding gives the row its room,
       not a minimum height on top of it (review 08.11.2026). */
    row-gap: 0;
    min-height: 0;
    align-items: center;
    /* Name and values as one block, with the room above and below that a
       row without values has around its line (L-9). */
    --el-row-pad: calc((var(--el-row-h, 34px) - 15px) / 2);
    padding-block: var(--el-row-pad);
  }

  .row.with-values > .name,
  .row.with-values > .row-value {
    line-height: 15px;
  }

  .row.with-values > .swatch {
    grid-column: 1;
    grid-row: 1 / span var(--el-span);
    align-self: center;
  }

  .row.with-values > .name {
    grid-column: 2;
    grid-row: 1;
  }

  .row.with-values > .row-value {
    grid-column: 3;
    grid-row: 1;
    justify-self: end;
  }

  /* A line of values: the left one under the name, the right one flush right
     under the value. The left gives way first, the prefix before the figure
     (LZ-3). Above the row's target, so their tooltips show; a tap falls to
     the row's window. */
  .vline {
    grid-column: 2 / -1;
    grid-row: var(--el-vl);
    display: flex;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
    font-size: calc(var(--el-list-size) * 0.9);
    line-height: 1.3;
    /* A line of placeholders keeps its height (LZ-15). */
    min-height: 1.3em;
  }

  .row.with-values > .vline:nth-of-type(1) {
    margin-top: 2px;
  }

  .xv {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 0.3em;
    min-width: 0;
    white-space: nowrap;
  }

  .xv.tappable {
    cursor: pointer;
  }

  .xv.left {
    flex: 0 1 auto;
  }

  /* The right value keeps its width while the left one gives way; at most
     two thirds of the line, so the left one never vanishes (LZ-3). */
  .xv.right {
    flex: 0 0 auto;
    max-width: 65%;
    margin-left: auto;
  }

  /* Beside a placeholder the whole line is its own (LZ-15). */
  .xv.right:only-child {
    max-width: 100%;
  }

  .xv-prefix,
  .xv-value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .xv-prefix {
    flex: 0 1000 auto;
    color: var(--secondary-text-color);
  }

  .xv-value {
    flex: 0 1 auto;
    color: var(--primary-text-color);
  }

  /* A period that hides them keeps their room (LZ-5). */
  .row.values-hidden .vline {
    visibility: hidden;
  }

  /* A bar at the bottom gets 6 px of its own below the values; its tooltip
     strip stays in that room and never covers a value (LZ-4). */
  .row.with-values.bar-bottom {
    padding-bottom: calc(var(--el-row-pad) + 6px);
  }

  /* Centred in the whole row, where the fan line ends: half the bar's room
     down (LZ-2, review 08.11.2026). */
  .row.with-values.bar-bottom > .swatch {
    margin-bottom: -6px;
  }

  .row.with-values .bar.bottom::before,
  .row.with-values .bar.bottom::after {
    bottom: 3px;
  }

  /* The frame (LZ-8): each row of a framed block - consumers and the rest,
     or the PV rows - in a rounded frame of its colour, filled with the card's background - see-through on a
     see-through card (K-16). The row's own pitch (L-9, LZ-2) holds inside it;
     8 px between the rows. Drawn as an element of its own behind the row, so
     the fan line can end on it. */
  /* Framed, a row is tight on all four sides (Markus 09.11.2026): 6 px from
     the line to mark, name and value. A row without values is as high as its
     mark plus that room, never higher than the pitch of L-9; a row with
     values has 6 px above and below its block. */
  .list.framed .framed-block .row {
    isolation: isolate;
    padding-inline: var(--el-frame-pad);
    --el-frame-h: min(var(--el-row-h, 34px), calc(var(--el-swatch) + 2 * var(--el-frame-pad)));
    min-height: var(--el-frame-h);
    --el-frame-r: min(16px, calc(var(--el-frame-h) / 2));
  }

  .list.framed .framed-block .row.with-values {
    --el-row-pad: var(--el-frame-pad);
    min-height: 0;
    --el-frame-r: 16px;
  }

  /* A block without frame in a framed list keeps the framed block's indent,
     so marks, names and values stand one below the other (PV-7, LZ-8). */
  .list.framed:not(.stacked) .rows:not(.framed-block) .row,
  .list.framed:not(.stacked) .pv-rows:not(.framed-block) .row {
    padding-inline: var(--el-frame-pad);
  }

  /* Two framed blocks: 8 px between their frames as between two rows - the
     PV rows' 10 px margin and 1 px more (LZ-8; _placeLists keeps the same). */
  .list.framed .pv-rows.framed-block + .rows.framed-block {
    margin-top: 1px;
  }

  /* The room between the frame's line and mark or value: 6 px (Markus
     09.11.2026: 12 px left a lot of room, tighter on all sides). */
  .list.framed {
    --el-frame-pad: 6px;
  }

  /* 8 px between the frames, which lie 1.5 px outside their rows. */
  .list.framed .framed-block .row + .row {
    margin-top: 11px;
  }

  /* The line lies just outside the row, so the row's pitch (L-9, LZ-2) and
     its 12 px indent hold inside the frame (LZ-8). A drawn ring, not a
     border: a border of 1.5 px is cut to 1 px on a screen of 1 px per pixel. */
  .frame {
    position: absolute;
    inset: -1.5px;
    z-index: -1;
    border-radius: calc(var(--el-frame-r) + 1.5px);
    box-shadow: inset 0 0 0 1.5px var(--el-frame);
    background: var(--ha-card-background, var(--card-background-color, transparent));
    pointer-events: none;
  }

  /* The band tints the frame instead of reaching past it (L-19). */
  .list.framed .framed-block .row.band::before {
    display: none;
  }

  /* A banded row without frame in a framed list: the frame's shape, tinted,
     without its line (LZ-16). See-through, as the plain band is: its fan
     line runs on to the mark and must show under it (review 09.11.2026). */
  .list.framed .framed-block .row.band .frame.plain {
    box-shadow: none;
    background: color-mix(in srgb, var(--el-row-color) 14%, transparent);
  }

  .list.framed .framed-block .row.band .frame {
    background: color-mix(
      in srgb,
      var(--el-row-color) 14%,
      var(--ha-card-background, var(--card-background-color, transparent))
    );
  }

  /* The bars of an indented block, framed or not, stay between name and
     value (L-20, LZ-16). */
  .list.framed .framed-block .bar,
  .list.framed:not(.stacked) .rows:not(.framed-block) .bar,
  .list.framed:not(.stacked) .pv-rows:not(.framed-block) .bar {
    left: calc(var(--el-frame-pad) + var(--el-swatch) + 6px);
    right: var(--el-frame-pad);
  }

  /* A band in an indented block without frame reaches 6 px beyond mark and
     value, as in a list without frames (L-19) - the indent already gives the
     room. */
  .list.framed:not(.stacked) .rows:not(.framed-block) .row.band::before,
  .list.framed:not(.stacked) .pv-rows:not(.framed-block) .row.band::before {
    inset: 1px 0;
  }

  /* Neighbouring targets touch, never overlap (I-3). */
  .list.framed .framed-block .row-hit {
    inset: -5.5px 0;
  }

  /* The bars keep clear of the frame's line (review 08.11.2026). */
  .list.framed .framed-block .bar.top::before,
  .list.framed .framed-block .bar.top::after {
    top: 5px;
  }

  .list.framed .framed-block .bar.bottom::before,
  .list.framed .framed-block .bar.bottom::after {
    bottom: 5px;
  }

  .row.with-values.bar-bottom {
    --el-bar-pad: 6px;
  }

  /* The history line (LZ-18): the row's colour, a light area below, its own
     scale. Above the row's tap target like the bars, so it has a tooltip;
     a tap opens the row's window all the same. */
  .hline {
    position: relative;
    z-index: 1;
    display: inline-block;
    vertical-align: middle;
    cursor: pointer;
  }

  .hline.inert {
    pointer-events: none;
  }

  .hline svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .hline-line {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.3px;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .hline-area {
    fill: currentColor;
    opacity: 0.16;
    stroke: none;
  }

  /* Next to the power, in the value's cell: the columns stay as they are. */
  .hline.inline {
    width: 46px;
    height: 14px;
    margin-right: 6px;
  }

  /* Below the row: a strip of its own inside the row and its frame, 12 px
     more for the row (strip and air), above a bottom bar. */
  .row.hline-below {
    --el-hline-pad: 12px;
    padding-bottom: 12px;
  }

  .row.hline-below.hline-bar:not(.with-values) {
    --el-hline-pad: 18px;
    padding-bottom: 18px;
  }

  .row.with-values.hline-below {
    padding-bottom: calc(var(--el-row-pad) + 12px);
  }

  .row.with-values.bar-bottom.hline-below {
    padding-bottom: calc(var(--el-row-pad) + 18px);
  }

  .hline.below {
    position: absolute;
    display: block;
    left: 0;
    right: 0;
    bottom: 3px;
    height: 9px;
  }

  .row.hline-bar .hline.below {
    bottom: 9px;
  }

  .list.framed:not(.stacked) .rows .hline.below,
  .list.framed:not(.stacked) .pv-rows .hline.below {
    left: var(--el-frame-pad);
    right: var(--el-frame-pad);
  }

  /* Stacked below the cross the list has the whole card width. The rows become
     a grid with shared columns: runway | mark | name | value. The mark sits
     directly in front of the name so the two read as one label, and the runway
     takes everything that is left - on a phone three times what a fixed width
     would give it. Browsers without subgrid keep the flex rows. */
  @supports (grid-template-columns: subgrid) {
    /* The columns belong to the list, so the PV rows and the consumers share
       them (PV-7): the longest name of both decides. */
    .list.stacked {
      display: grid;
      /* The longest name decides: its column is as wide as it needs, the value
         column as wide as the widest figure, and the lane takes the rest. */
      grid-template-columns:
        minmax(56px, 1fr)
        var(--el-swatch)
        minmax(0, max-content)
        max-content;
      column-gap: 6px;
    }

    .list.stacked > * {
      grid-column: 1 / -1;
    }

    .list.stacked .rows,
    .list.stacked .pv-rows {
      display: grid;
      grid-template-columns: subgrid;
    }

    .list.stacked .row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      align-items: center;
    }

    /* The row starts with the runway the fan lines cross; the band (L-19)
       covers mark, name and value only - an absolutely placed child of a
       grid takes its grid area as its box. */
    .list.stacked .row.band::before {
      grid-column: 2 / -1;
      grid-row: 1;
    }

    /* Below the cross the bars run over name and value only (L-20). */
    .list.stacked .bar {
      grid-column: 3 / -1;
      grid-row: 1;
      left: 0;
    }

    .list.stacked .lane {
      width: auto;
    }

    /* From the mark to the end of the value, as the frame (LZ-18). */
    .list.stacked .hline.below {
      grid-column: 2 / -1;
    }

    /* Stacked with values (LZ-2): the row keeps the shared columns - lane,
       mark, name, value - and adds its value lines as rows of its own grid;
       the left value under the name, the right one in the value column. */
    .list.stacked .row.with-values {
      grid-template-columns: subgrid;
      grid-template-rows: 15px;
      grid-auto-rows: auto;
    }

    .list.stacked .row.with-values > .lane {
      grid-column: 1;
      grid-row: 1 / span var(--el-span);
    }

    .list.stacked .row.with-values > .swatch {
      grid-column: 2;
      grid-row: 1 / span var(--el-span);
    }

    .list.stacked .row.with-values > .name {
      grid-column: 3;
    }

    .list.stacked .row.with-values > .row-value {
      grid-column: 4;
    }

    /* A line of values spans name and value column: the left one under the
       name, the right one flush right with the power - it never widens the
       shared value column, and a long one is shortened (LZ-2, LZ-3). */
    .list.stacked .row.with-values > .vline {
      grid-column: 3 / -1;
      /* Takes the width the columns give it and adds none of its own. */
      contain: inline-size;
    }

    /* With values the free width goes two thirds to names and values, one
       third to the runway (at least its 56 px): a value line has room
       without pushing the list out of the card, and is shortened once there
       is none (LZ-3). Lists without values keep their columns exactly. */
    .list.stacked.has-values {
      grid-template-columns:
        minmax(56px, 1fr)
        var(--el-swatch)
        minmax(0, 2fr)
        max-content;
    }

    .list.stacked.has-values .row-value {
      white-space: nowrap;
    }

    /* Framed below the cross (LZ-8): the frame spans mark, name and value,
       12 px beyond them on either side - into the runway on the left, into
       room the list keeps free on the right - and the row's room above and
       below the block. Rows are 8 px apart. */
    .list.stacked.framed {
      padding-right: calc(var(--el-frame-pad) + 1.5px);
    }

    .list.stacked.framed .framed-block {
      row-gap: 11px;
    }

    .list.stacked.framed .framed-block .row {
      padding-inline: 0;
    }

    .list.stacked.framed .framed-block .row + .row {
      margin-top: 0;
    }

    /* The bars keep their columns, name to value (L-20). */
    .list.stacked.framed .framed-block .bar {
      left: 0;
      right: 0;
    }

    .list.stacked.framed .frame {
      grid-column: 2 / -1;
      grid-row: 1 / span var(--el-span, 1);
      inset: calc(var(--el-row-pad, 0px) * -1 - 1.5px) calc((var(--el-frame-pad) + 1.5px) * -1)
        calc((var(--el-row-pad, 0px) + var(--el-bar-pad, 0px) + var(--el-hline-pad, 0px)) * -1 - 1.5px)
        calc((var(--el-frame-pad) + 1.5px) * -1);
    }

    /* The target covers the pill's right end too, beyond the value column. */
    .list.stacked.framed .framed-block .row-hit {
      right: calc((var(--el-frame-pad) + 1.5px) * -1);
    }

    /* The value column is flush right, always (L-22, Markus 22.11.2026: "Zahl
       und W ... immer rechtsbündig"): power and right values alike, PV rows
       and consumers alike. A history line beside the power stands just in
       front of its figure; without this, a row without one began its figure
       where the others' lines begin. */
    .list.stacked .row-value {
      justify-self: end;
    }

    .list.stacked .row.with-values.band::before,
    .list.stacked .row.with-values .bar {
      grid-row: 1 / span var(--el-span);
    }

    /* The grid area ends at the block of name and values; band and bars
       reach into the row's room above and below it, as they do beside the
       cross (LZ-4). */
    .list.stacked .row.with-values.bar-bottom .bar.bottom {
      bottom: calc((var(--el-row-pad) + 6px) * -1);
    }

    .list.stacked .row.with-values .bar.top {
      top: calc(var(--el-row-pad) * -1);
    }

    .list.stacked .row.with-values.band::before {
      top: calc(1px - var(--el-row-pad));
      bottom: calc(1px - var(--el-row-pad));
    }

    .list.stacked .row.with-values.band.bar-bottom::before {
      bottom: calc(1px - var(--el-row-pad) - 6px);
    }


  }

  /* Stacked, the lines gather left of the block; the icon marks that point as
     the house they come from. Absolute, so it stays out of the row grid, and
     only in this layout - beside the cross the house node itself is the
     starting point. */
  .list.stacked .rows,
  .list.stacked .pv-rows {
    position: relative;
  }

  /* Square, solar left (AN-3): the PV rows on their own left of the drawing,
     mirrored - value, name, mark, the mark towards the drawing. Both lists grow
     alike, so the drawing stands in the middle and both fans are equally wide
     ("breiter aber symmetrischer Aufbau"). Too narrow for that, both lists go
     below (the card measures it, _checkStacked). */
  .body.split .cross {
    max-width: min(320px, 44%);
  }

  .list.pv-side {
    grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
  }

  .list.pv-side > * {
    grid-column: 1;
  }

  .list.pv-side .pv-rows {
    margin-bottom: 0;
  }

  .list.pv-side .row {
    flex-direction: row-reverse;
  }

  .list.pv-side .row .name {
    text-align: right;
  }

  /* The PV rows above the consumers, 10 px apart (PV-7, L-17). */
  .pv-rows {
    margin-bottom: 10px;
  }

  .list.stacked {
    /* The house at the gathering point is the same house as in the cross, so
       it carries the same icon size (K-14). It was a fixed 22 px, which held
       on a phone and shrank against the node as the card grew - on a wide card
       the two were visibly different houses. The 6 px is the gap the lines
       need between the icon and where they start. */
    --el-origin-size: calc(var(--el-node-size) * 0.3);
    padding-left: calc(var(--el-origin-size) + 6px);
    /* The node labels hang below the cross box - a two-line one ("Batterie /
       lädt") reached into the first row. Measured overhang was 14 px, so the
       8 px row gap of .body is not enough on its own. */
    margin-top: 12px;
  }

  .origin-icon {
    position: absolute;
    left: calc((var(--el-origin-size, 22px) + 6px) * -1);
    top: 50%;
    transform: translateY(-50%);
    --mdc-icon-size: var(--el-origin-size, 22px);
    display: flex;
    pointer-events: none;
  }

  /* Beside the cross there is no runway - the fan comes from the house node. */
  .list:not(.stacked) .lane {
    display: none;
  }

  /* "List always below" (REQ L-14): the wrap is forced instead of left to the
     width. The switch deliberately does not set the stacked flag - that flag
     is measured (_checkStacked in enerlens-card.ts), and a second source for
     it would drift apart from the flex bases above, exactly what the
     measurement exists to avoid. Giving the list a whole line is enough: the
     measurement then sees the wrapped layout, and everything that hangs off
     it - the .stacked class, the row grid, the fan lines - follows by itself.
     Needs the basis in both states, so the list does not climb back up once
     .stacked drops the rule above. */
  .body.force-below .list {
    flex-basis: 100%;
    max-width: none;
  }

  .row .row-value {
    font-weight: 500;
    color: var(--primary-text-color);
  }

  /* The rest entry is a computed figure, not a measurement - kept quieter. */
  .row.rest .name,
  .row.rest .row-value {
    color: var(--secondary-text-color);
  }

  /* Highlight (REQ L-19). The band reaches a little beyond the row on both
     sides, drawn behind it, so names and values keep their place and the
     fan line still ends on the mark. Bold weighs name and value. */
  .row.band::before {
    content: "";
    position: absolute;
    inset: 1px -6px;
    border-radius: 6px;
    background: var(--el-row-color);
    opacity: 0.14;
    pointer-events: none;
    z-index: -1;
  }

  .row.band {
    isolation: isolate;
  }

  /* Bold wins over the plain weight of a stale charge: grey says "not fresh",
     the weight says "highlighted", and the two do not exclude each other. */
  .row.bold .name,
  .row.bold .row-value,
  .row.bold.stale .row-value.soc {
    font-weight: 700;
  }

  /* Covers the row and reaches 5 px beyond it top and bottom, so a 34 px row
     still offers a 44 px target. Neighbouring targets touch rather than
     overlap, so a tap never hits the wrong row. */
  .row-hit {
    position: absolute;
    inset: -5px 0;
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
  }

  .row-hit:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
    border-radius: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    * {
      transition: none !important;
      animation: none !important;
    }
    /* 1 ms is no motion; without it a fill made see-through late would show
       the lines in the circles until the next beat (REQ K-16). */
    .node {
      transition: outline-color 1ms !important;
    }
  }
`;
