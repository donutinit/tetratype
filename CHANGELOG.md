# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] — 2026-12-27

### Changed

- **Built with Node and npm instead of Bun.** Tests run on Vitest, the bundle is built by
  esbuild, and every dependency is pinned to an exact version with install scripts disabled.
  Contributors need Node.js 22.18 or newer; `npm ci && npm run check` replaces the Bun commands.

### Added

- **Accents are timed as the two presses they are.** A dead key is captured as a keystroke
  of its own, so `consultó` yields `t´` and `´o` instead of one `tó` that hid the accent
  inside the letter. The layout decides which characters split, and because the accent key
  is a key like any other the new n-grams get the usual finger, roll and stretch analysis.
- **Time accents separately** setting, on by default, to go back to charging both presses
  to the accented character.

### Fixed

- A dead key routed through composition no longer loses the character when more than 150 ms
  separates the accent from the letter: the press that produces it is now the one timed.
- The dashboard no longer rewrites the whole profile over and over while it is open. Every
  save triggered a refresh, and every refresh triggered a save.
- Updating from 0.1 no longer stops capture and leaves the popup blank: a profile saved by an
  older version gets its missing fields when it is loaded, not only when it is imported.
- Typing data that arrives while the background page is waking up is no longer dropped, and
  one failed save no longer blocks every save after it.
- A mistake fixed with `Ctrl`+`Backspace`, or by holding `Backspace`, counts as corrected
  instead of left standing. One that a deletion never reached no longer counts as corrected.
- A mistake settled after its keystroke had already been saved is no longer forgotten.
- Retyping a letter after a correction no longer counts as a double letter in the miss rate.
- Leaving a mistake behind no longer discards the last good letter of the word.
- Deleting an accented letter drops its accent press too.
- Changing the sample window keeps the newest durations instead of an arbitrary mix.
- An imported profile with a malformed day no longer breaks the dashboard.

[0.3.0]: https://github.com/donutinit/tetratype/releases/tag/v0.3.0

## [0.2.1] — 2026-09-06

### Added

- Releases now carry an installable `tetratype-<version>.xpi` alongside the zip, built
  automatically by CI. `bun run build:xpi` does the same locally.
- Optional Mozilla signing for self-distribution, on the `unlisted` channel, gated on the
  `AMO_API_KEY` and `AMO_API_SECRET` repository secrets. Without them the release is
  unchanged.

### Changed

- `build:zip` is now `build:xpi`, and artefacts are named with the manifest version.

[0.2.1]: https://github.com/donutinit/tetratype/releases/tag/v0.2.1

## [0.2.0] — 2026-09-05

Mistakes, hands, and time.

### Added

- **Keyboard layout modelling.** Every transition is classified as same-finger, scissor,
  inward or outward roll, alternating, redirect, double tap or dead key, from the layout you
  select — QWERTY (Spanish, the default), QWERTY (US), Colemak or Dvorak. Shown per n-gram
  and per internal jump.
- **Mistake tracking.** Reads the character the test is waiting for during `beforeinput`,
  so a typo is named rather than merely counted: an `expected → typed` confusion table with
  counts, physical relation, and how the mistake was resolved.
- **Recovery cost.** Milliseconds from a slip to the right character landing, counted only
  once the cursor has actually rewound over the mistake. Mistakes typed straight past are
  counted separately as left standing.
- **Error rate per character and per transition**, joined onto the n-gram table as a miss
  rate, plus a most-error-prone highlight panel.
- **Speed against accuracy curve**, naming the fastest interval band where accuracy holds.
- **Within-session curve** for warm-up and fatigue, with sessions split after five idle
  minutes.
- **Daily history** of WPM and accuracy over the last 180 days.
- **Per-n-gram trend**, from a fast and a slow exponentially weighted mean.
- **Context penalty**: how much more a pair costs inside longer n-grams than on its own.
- **Analysis export**: one Markdown file with every table and curve, built to hand to a
  language model. The README carries a prompt written against it.
- Settings for keyboard layout and for turning mistake tracking off.

### Changed

- A detected mistake now breaks the run immediately instead of a keystroke later, so the
  clean prefix is kept and the wrong keystroke never enters a timing.
- The CSV export gained `shape`, `same_finger`, `row_jump`, `dead_keys`, `miss_rate`,
  `miss_attempts`, `trend_ms` and `context_ms`.
- Store schema is version 2. Version 1 profiles import unchanged; the new fields start empty.

[0.2.0]: https://github.com/donutinit/tetratype/releases/tag/v0.2.0

## [0.1.0] — 2026-09-05

First release.

### Added

- Keystroke capture on `monkeytype.com`, scoped to the typing input only.
- Bigram, trigram and tetragram latency tracking, with internal transition breakdowns for
  trigrams and tetragrams.
- Per-n-gram statistics: sample count, median, mean, p90, best, worst, ms per transition,
  coefficient of variation, and an impact score derived from your own baseline speed.
- Implied and ceiling WPM derived from measured bigram timings.
- Sequence breaking on spaces, corrections, detected errors, long pauses, focus loss, key
  repeat and non-typed input, so no n-gram spans an interruption.
- Unicode handling for Spanish and beyond: NFC normalization, grapheme-boundary splitting,
  dead keys and IME composition.
- Dashboard with filtering, sorting, expandable transition views and live updates.
- Toolbar popup with capture state and headline numbers.
- Pause and resume capture, reset, JSON export and import (merge or replace), CSV export.
- Bounded storage: constant-space moments per n-gram plus a recency window for quantiles,
  with pruning past a configurable cap.
- Clock resolution probe that warns when anti-fingerprinting rounding makes timings
  meaningless, with the `about:config` fix.

[0.1.0]: https://github.com/donutinit/tetratype/releases/tag/v0.1.0
