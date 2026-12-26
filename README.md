<h1><img src="docs/assets/brand/logo-lupe.svg" alt="" width="40" height="40"> EnerLens Card</h1>

A **highly configurable** energy flow card for Home Assistant. Solar, grid,
house and battery in five arrangements — plus, optionally, a breakdown of what
the house figure and the PV shares are actually made of.

**Full documentation and many live demos: <https://wawersich.github.io/enerlens-card/en/index.html>**

*[Deutsche Fassung dieser Seite](README.de.md)*

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/card-en-dark.svg">
  <img src="docs/images/card-en-light.svg" alt="EnerLens Card" width="690">
</picture>

## What it does differently

- **Five arrangements:** a cross, two squares turned by 45° or two triangles,
  with curved or straight lines.
- **Several PV sources:** roof, west, balcony — each with its own share of the
  ring and, on request, a row of its own; no sum helper needed.
- **Consumers as a breakdown:** list and ring show what makes up the house
  value; the remainder holds everything not measured individually.
- **Moving averages:** 2 and 15 minutes, configurable, calm the picture
  without falsifying the numbers.
- **Energy instead of power:** today, yesterday, 24 h, week, month, year, 365 days and more —
  from the statistics of the power sensors, no energy sensors needed.
- **Both directions at a glance:** a tap on grid or battery shows import and
  export, or discharge and charge, in one chart - for the battery with its
  state of charge below.
- **Quick buttons in the header:** smoothing, power/energy, PV scale and list
  scope with one tap — stepping on or expanded, in three styles.
- **Motion to taste:** dots in seven designs, their number, size and speed
  adjustable; the ring overtakes, cross-fades or jumps.
- **Extra values at the consumers:** a ring, two bars and a fill per row —
  the car's charge at the wallbox, the heat pump's hot water, a printer's
  progress. Rows can be pinned to the top or bottom, kept in the list and
  highlighted; the remainder too
  ([more](https://wawersich.github.io/enerlens-card/en/consumers.html)).
- **More in the list:** values as text below a consumer — today's kWh, a
  temperature, a status —, a small history line of the last hours and a frame
  in the row's colour, for consumers and PV rows separately. The list can stand
  on an arc, the lines leave their circle radially
  ([more](https://wawersich.github.io/enerlens-card/en/consumers.html)).
- **Extra values at the nodes:** today's yield, self-sufficiency, energy left
  in the battery and anything else an entity provides.
- **Grid outage:** a red banner and a crossed-out grid node instead of "0 W".
- **All in the editor:** almost every setting is a click, with the card live
  beside it — colours included.

You can try all of this on the
[website](https://wawersich.github.io/enerlens-card/en/index.html): the cards
there are not pictures but the real card with invented values.

## Installation

### Marketplace (HACS)

Since Home Assistant 2026.11, HACS is called *Marketplace* (*Settings →
Marketplace*); on older versions the same steps apply in HACS.

1. In the Marketplace, search for *EnerLens*, install, reload the browser
2. The Marketplace registers the resource
   `/local/community/enerlens-card/enerlens-card.js` for you (HACS before
   2026.11: `/hacsfiles/enerlens-card/enerlens-card.js`); if the card does not
   appear, check *Settings → Dashboards → Resources*

### Manually

1. Download `enerlens-card.js` from the latest release
2. Copy it to `config/www/`
3. Add it under *Settings → Dashboards → Resources* as
   `/local/enerlens-card.js`, type *JavaScript module*

## Getting started

In the dashboard, *Add card* → *EnerLens*. The editor takes it from there; no
YAML needed. If you prefer it anyway:

```yaml
type: custom:enerlens-card
entities:
  solar: sensor.pv_power
  grid: sensor.grid_power
  house: sensor.house_power
```

## Documentation

The full guide — setup, every feature and every option — is on the
[website](https://wawersich.github.io/enerlens-card/en/index.html).

## Related projects

- [Heat Pump Lens Card](https://github.com/jsiegele/heatpump-lens-card) by
  jsiegele: a heat pump as a live flow diagram, in the style of EnerLens. An
  independent project; please report questions and problems there.

## Licence

MIT
