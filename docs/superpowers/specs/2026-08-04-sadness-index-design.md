# Sad Man Book Club — The Sadness Index

**Design spec** · 2026-08-04

## Premise

A static site that treats a book club's taste as peer-reviewed methodology. Every book read is scored against a fixed eight-axis rubric, assigned a composite **Sad Man Quotient (SMQ)**, and given a separate ruling on whether it actually adhered to the club's stated premise — men being sad, and what they do about it.

The humor is structural, not written-in. The format carries it; the copy stays completely straight.

### The voice rule

**The committee never winks.** Third person, institutional register. No exclamation marks, no self-aware asides, no acknowledgement that any of this is a joke. The site does not know it is funny. Every laugh comes from total sincerity applied to men crying in the woods.

This rule governs every string on the site. When in doubt, write it drier.

---

## 1. The rubric

Eight axes, scored 0–10 by the committee. Rubric version is displayed on the site and carries a revision history.

| # | Axis | Measures | Weight |
|---|------|----------|--------|
| 1 | Lachrymosity | Documented on-page crying | 0.18 |
| 2 | Rurality | Distance from the nearest functioning institution | 0.10 |
| 3 | Substance Intake | Self-explanatory | 0.12 |
| 4 | Doomed Athleticism | Physical striving in service of nothing | 0.12 |
| 5 | Maternal Situation | Severity thereof | 0.14 |
| 6 | Verbal Output † | Whether he talks to anyone | 0.16 |
| 7 | Chronological Coherence † | Time as a stable construct | 0.10 |
| 8 | Hydrological Presence | Rivers, fjords, drowning | 0.08 |

† **Inverted axis.** A low score indicates greater sadness.

Published note in the methodology section, verbatim:

> Axes 6 and 7 are inverted. A score of 2 on Verbal Output indicates profound sadness. The committee is aware this is confusing. It has been raised at meetings.

### SMQ calculation

```
effective(axis) = inverted ? (10 - score) : score
SMQ = round( Σ (weight × effective(axis)) × 10 )
```

Weights sum to 1.00, so SMQ lands on 0–100. The formula and the weight table are both published on the site — a real index would publish them, so this one does.

### Rubric revision history

Displayed as a short list in the methodology section. Seed entries:

- `v1.4` — Axis "Beard" retired after failing to discriminate between subjects.
- `v1.3` — Hydrological Presence weight reduced from 0.12 to 0.08 following committee dispute.
- `v1.2` — Verbal Output inverted. Prior scores restated.
- `v1.0` — Rubric adopted.

### Premise Adherence

Scored separately and **never folded into SMQ**, because a book can be devastating and still not be about a sad man. Three rulings:

- `ADHERENT`
- `PARTIAL`
- `PREMISE VIOLATION`

Homepage tally: **4 volumes reviewed · 1 premise violation · confidence in the premise: declining.**

---

## 2. The data

Four reviewed volumes. *Stephen Florida* occupies the pending slot — the club has not finished it.

| Book | Lac | Rur | Sub | Ath | Mat | Ver † | Chr † | Hyd | SMQ | Ruling |
|------|-----|-----|-----|-----|-----|-------|-------|-----|-----|--------|
| The Sound and the Fury | 9 | 7 | 7 | 2 | 10 | 3 | 0 | 8 | **76** | ADHERENT |
| Morning and Evening | 6 | 9 | 2 | 1 | 3 | 2 | 1 | 9 | **57** | ADHERENT |
| Deliverance | 2 | 10 | 4 | 8 | 0 | 7 | 9 | 10 | **42** | PREMISE VIOLATION |
| Cherry | 6 | 1 | 10 | 3 | 4 | 8 | 6 | 0 | **40** | ADHERENT |
| Stephen Florida | — | — | — | — | — | — | — | — | **PENDING** | PENDING |

Field mean SMQ: **54**.

### Known methodological embarrassment

*Deliverance* (42) outranks *Cherry* (40) despite being the index's only premise violation. This is surfaced deliberately in the methodology section rather than corrected:

> The committee notes with discomfort that the index's only PREMISE VIOLATION outranks a compliant volume. Rubric revision has been tabled.

### Rulings (full copy)

**Deliverance** — `PREMISE VIOLATION`
> These men are not sad. They are frightened, which is a different thing. The sadness arrives later, off-page, and we are not shown it. Filed as adjacent.

**Morning and Evening** — `ADHERENT`
> Gold standard. Retained as the control sample against which subsequent volumes are calibrated.

**Cherry** — `ADHERENT`
> Compliant on every axis the committee considers load-bearing. Underperforms on SMQ owing to sustained verbal output, which the rubric penalises and the committee does not wish to discuss further.

**The Sound and the Fury** — `ADHERENT`
> Contains four sad men. The committee initially flagged this as exceeding scope before determining that no ceiling had ever been specified.

**Stephen Florida** — `PENDING`
> Scoring cannot commence until the committee finishes the book.

### Per-axis committee notes

Every book carries a one-line note per axis on its detail page — 32 notes total. These are the site's primary writing surface. *The Sound and the Fury* is the exemplar; the remaining 24 notes are written during implementation to this pattern:

| Axis | Note |
|------|------|
| Lachrymosity | Benjy bellows for thirty pages. The committee counts this. |
| Rurality | Yoknapatawpha County. Institutions exist but are not functioning. |
| Substance Intake | Sustained and generational. Mr Compson is a contributing factor. |
| Doomed Athleticism | No sport is attempted. Quentin fights and loses, which does not qualify. |
| Maternal Situation | Caroline Compson. Maximum score. No further comment recorded. |
| Verbal Output | One narrator has no language at all. Scored accordingly. |
| Chronological Coherence | Zero. The committee could not establish a baseline. |
| Hydrological Presence | The branch, and then the river. Quentin's section is the strongest evidence in the index. |

---

## 3. Pages

### `index.html`

1. **Masthead** — title, standfirst, volume count, rubric version.
2. **Currently Under Review** — *Stephen Florida*, all eight axes rendered as em-dashes, ruling `PENDING`. Styled as an incomplete record, not a teaser.
3. **The Standings** — full table ranked by SMQ. Inline bars, ruling chips. This table is the accessible source of truth for every chart below it.
4. **The Field** — scatter plot, Lachrymosity (x) × Verbal Output (y), split at 5 into four labelled quadrants:
   - upper-left · *Dry, Verbose* — Deliverance
   - upper-right · *Cries, Talks About It* — Cherry
   - lower-right · *Cries, Says Nothing* — Morning and Evening, The Sound and the Fury
   - lower-left · *Dry, Silent* — empty, annotated: **No volume has yet occupied this quadrant. The committee remains alert.**

   The *Cries, Says Nothing* quadrant is annotated as the target population.
5. **Axis profiles** — small-multiple radar charts, one per reviewed book, in a row. Shape recognition at a glance.
6. **Premise Adherence** — the tally, the rulings in brief, the declining-confidence line.
7. **Methodology** — weight table, SMQ formula, inverted-axis note, the *Deliverance* embarrassment, revision history.

### `book.html?id=<slug>`

Per-book detail. Filing header, all eight axes broken out with bars and committee notes, the ruling longhand, SMQ plotted against the field mean, and prev/next navigation through the standings.

Query-param routing rather than generated pages keeps the no-build-step promise, and deep-links correctly on Netlify.

---

## 4. Stack

No build step, no dependencies, no `node_modules`. Charts are hand-rolled SVG.

```
index.html
book.html
data/books.js        ← the only file touched to add a book
css/tokens.css       ← palette, type scale, spacing, rubric weights as vars
css/styles.css
js/smq.js            ← scoring, ranking, field means
js/charts.js         ← scatter, bars, radar — SVG, no deps
js/index.js
js/book.js
fonts/               ← self-hosted woff2
```

**`data/books.js` holds `const BOOKS = [...]`, not JSON.** Identical to edit, but it loads via a plain `<script>` tag, so the site opens correctly straight off the filesystem. `fetch()` against a local JSON file fails under `file://`, which would be a papercut on every future book addition.

Adding a book: one object with eight integers, a ruling, ruling copy, and eight axis notes.

**Hosting:** Netlify. Drag-and-drop or git-linked; no configuration required for a site with no build step.

---

## 5. Visual direction

**Swiss editorial / government statistical annual.** Institutional, ruled, unamused. Explicitly not a card-grid template.

### Type

- **Display and body:** Archivo (variable, self-hosted woff2, latin subset). Grotesque, tight tracking on headlines, set with the flat authority of a statistical report rather than a literary journal.
- **All figures and axis labels:** system monospace stack with tabular figures — `ui-monospace, SFMono-Regular, Menlo, monospace`. Zero webfont cost.

Two families, one webfont file. `font-display: swap`, single preloaded weight.

### Colour

Defined as tokens in `css/tokens.css`, oklch throughout.

- **Paper** — warm off-white
- **Ink** — near-black, warm
- **Alarming red** — reserved *exclusively* for premise violations and SMQ figures. Nothing else may use it.
- **Slate** — chart grids, rules, marginalia

### Layout

- Asymmetric grid: wide left column for standings, narrow right rail carrying methodology notes as true marginalia.
- The scatter plot bleeds past the text column, deliberately.
- Hairline rules throughout. No rounded corners. No drop shadows — depth comes from layering charts over ruled paper.

### Motion

Bars and scatter points draw in once on reveal via `IntersectionObserver`. `transform` and `opacity` only. Fully disabled under `prefers-reduced-motion`.

### Themes

Light-first. Dark mode styled as **microfiche** — not an inverted light mode. Both themes deliberate, both contrast-checked including red-on-paper.

---

## 6. Verification

- Responsive at 320 / 375 / 768 / 1024 / 1440. Zero horizontal page overflow; wide charts scroll inside their own `overflow-x: auto` containers.
- The standings table is the accessible equivalent for every chart. Charts are `aria-hidden` with the table referenced as their data source.
- Keyboard navigation through book links, standings rows, and prev/next.
- Contrast verified in both themes.
- `prefers-reduced-motion` verified to eliminate all animation.
- Total payload within the microsite budget: < 80kb JS, < 15kb CSS.

---

## 7. Explicitly out of scope

- Member review blurbs or per-person scores. Scores are the committee's, singular.
- A nominations backlog with predicted scores.
- Any backend, form, database, or build pipeline.
- Comments, sharing, or analytics.
