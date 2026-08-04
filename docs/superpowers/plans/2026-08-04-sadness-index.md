# The Sadness Index Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static site that scores the Sad Man Book Club's reading list against an eight-axis rubric, ranks it by a composite Sad Man Quotient, and rules on whether each book actually adhered to the club's premise.

**Architecture:** Plain HTML, CSS, and JavaScript with no build step and no dependencies. All book data lives in one authored file (`data/books.js`). Pure logic — scoring and chart geometry — lives in modules that run unmodified in both the browser and Node, so they are unit-tested with Node's built-in test runner. The render layer is thin DOM code, verified in a browser.

**Tech Stack:** HTML5, CSS (custom properties, oklch, grid), vanilla ES2020, hand-rolled inline SVG, `node --test` (built in, Node 26 confirmed present), self-hosted Archivo variable woff2, Netlify.

## Global Constraints

Every task's requirements implicitly include this section.

- **Voice rule — the committee never winks.** All user-facing copy is third-person institutional register. No exclamation marks, no self-aware asides, no acknowledgement that the site is a joke. Copy strings in this plan are final — use them verbatim.
- **No dependencies, no build step.** No `package.json`, no `node_modules`, no bundler, no transpiler. If a step seems to need a library, it does not.
- **The site must open correctly from `file://`.** This forbids ES modules (`<script type="module">`) and `fetch()` of local data. Use classic scripts only.
- **Module convention.** Every file in `js/` and `data/` that exposes anything ends with this exact tail, so the same file works as a browser global and a Node CommonJS module:
  ```js
  if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
  else globalThis.NAMESPACE = EXPORTS;
  ```
  Namespaces: `data/books.js` → `DATA`, `js/smq.js` → `SMQ`, `js/charts.js` → `CHARTS`, `js/dom.js` → `DOM`. `js/index.js` and `js/book.js` are browser-only IIFEs and export nothing.
- **Shared DOM helpers.** `el`, `setText` and `rulingModifier` are defined once in `js/dom.js` and destructured at the top of each page script (`const { el, setText, rulingModifier } = DOM;`). Never redefine them in `js/index.js` or `js/book.js`.
- **Immutability.** Never mutate `BOOKS` or any book object. Functions return new arrays and objects. Sorting is only ever applied to an array already produced by `.map()`.
- **The alarming red (`--alarm`) is reserved** for premise violations and SMQ figures. No other element may use it.
- **Two font families only:** Archivo (self-hosted, one variable woff2) for text, system monospace for every figure and axis label.
- **Motion:** `transform` and `opacity` only. Everything animated must be fully disabled under `prefers-reduced-motion: reduce`.
- **Budget:** under 80kb JS and 15kb CSS, uncompressed.
- **Accessibility:** every chart is `aria-hidden="true"` and has a real table or list as its accessible equivalent.
- **Rubric constant:** `RUBRIC_VERSION = 'v1.4'`.

---

## File Structure

| File | Responsibility |
|------|----------------|
| `data/books.js` | The only file edited to add a book. Titles, scores, rulings, per-axis notes. |
| `js/smq.js` | Axis definitions, weights, SMQ scoring, ranking, field mean, quadrant assignment. Pure, tested. |
| `js/charts.js` | Pure SVG geometry and SVG string builders for the scatter and radar charts. Tested. |
| `js/dom.js` | The three DOM helpers shared by both page scripts: `el`, `setText`, `rulingModifier`. |
| `js/index.js` | Renders the index page. Browser-only, no logic worth testing. |
| `js/book.js` | Renders the detail page from `?id=<slug>`. Browser-only. |
| `css/tokens.css` | Palette, type scale, spacing, motion tokens. Light and microfiche dark. |
| `css/styles.css` | All layout and component styling. |
| `index.html` | Masthead, pending slot, standings, scatter, radars, adherence, methodology. |
| `book.html` | Per-book detail shell. |
| `tests/*.test.js` | Node test-runner specs for the two pure modules and the data file. |

---

## Task 1: Repository, data file, and structural validation

**Files:**
- Create: `.gitignore`, `data/books.js`, `tests/data.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `DATA.BOOKS` — an array of book objects. Each has `slug` (string, kebab-case, unique), `title`, `author` (strings), `year` (number), `subject` (string), `ruling` (one of `'ADHERENT'`, `'PARTIAL'`, `'PREMISE VIOLATION'`, `'PENDING'`), `rulingText` (string), `scores` (object with all eight axis keys mapped to integers 0–10, or `null` when pending), and `notes` (object with all eight axis keys mapped to strings, or `null` when pending). The eight axis keys are exactly: `lachrymosity`, `rurality`, `substance`, `athleticism`, `maternal`, `verbal`, `chronological`, `hydrological`.

- [ ] **Step 1: Initialise the repository**

```bash
cd /Users/mike.lewis/personal/sadmanbookclub
git init
printf '.DS_Store\nnode_modules/\n' > .gitignore
git add .gitignore docs/
git commit -m "chore: initialise repository with design spec and plan"
```

- [ ] **Step 2: Write the failing data validation test**

Create `tests/data.test.js`:

```js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { BOOKS } = require('../data/books.js');

const AXIS_KEYS = [
  'lachrymosity', 'rurality', 'substance', 'athleticism',
  'maternal', 'verbal', 'chronological', 'hydrological',
];
const RULINGS = ['ADHERENT', 'PARTIAL', 'PREMISE VIOLATION', 'PENDING'];

test('every book has a unique kebab-case slug', () => {
  const slugs = BOOKS.map((book) => book.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'slugs must be unique');
  slugs.forEach((slug) => assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/));
});

test('every book has required bibliographic fields', () => {
  BOOKS.forEach((book) => {
    assert.equal(typeof book.title, 'string');
    assert.ok(book.title.length > 0, `${book.slug} needs a title`);
    assert.equal(typeof book.author, 'string');
    assert.equal(typeof book.year, 'number');
    assert.equal(typeof book.subject, 'string');
  });
});

test('every ruling is one of the four permitted values', () => {
  BOOKS.forEach((book) => {
    assert.ok(RULINGS.includes(book.ruling), `${book.slug} has ruling ${book.ruling}`);
    assert.equal(typeof book.rulingText, 'string');
    assert.ok(book.rulingText.length > 0, `${book.slug} needs ruling copy`);
  });
});

test('scored books carry all eight axes as integers 0-10', () => {
  BOOKS.filter((book) => book.scores !== null).forEach((book) => {
    AXIS_KEYS.forEach((key) => {
      const value = book.scores[key];
      assert.equal(typeof value, 'number', `${book.slug}.${key} must be a number`);
      assert.ok(Number.isInteger(value), `${book.slug}.${key} must be an integer`);
      assert.ok(value >= 0 && value <= 10, `${book.slug}.${key} out of range`);
    });
    assert.deepEqual(Object.keys(book.scores).sort(), [...AXIS_KEYS].sort());
  });
});

test('scored books carry a committee note for every axis', () => {
  BOOKS.filter((book) => book.scores !== null).forEach((book) => {
    AXIS_KEYS.forEach((key) => {
      assert.equal(typeof book.notes[key], 'string', `${book.slug}.${key} needs a note`);
      assert.ok(book.notes[key].length > 0, `${book.slug}.${key} note is empty`);
    });
  });
});

test('pending books have null scores and null notes', () => {
  BOOKS.filter((book) => book.ruling === 'PENDING').forEach((book) => {
    assert.equal(book.scores, null);
    assert.equal(book.notes, null);
  });
});

test('committee copy contains no exclamation marks', () => {
  BOOKS.forEach((book) => {
    assert.ok(!book.rulingText.includes('!'), `${book.slug} ruling breaks the voice rule`);
    if (book.notes === null) return;
    Object.values(book.notes).forEach((note) => {
      assert.ok(!note.includes('!'), `${book.slug} note breaks the voice rule`);
    });
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `node --test`
Expected: FAIL — `Cannot find module '../data/books.js'`

- [ ] **Step 4: Write the data file**

Create `data/books.js`. This is the complete, final content — all copy is authored and must be used verbatim.

```js
const BOOKS = [
  {
    slug: 'the-sound-and-the-fury',
    title: 'The Sound and the Fury',
    author: 'William Faulkner',
    year: 1929,
    subject: 'The Compson brothers',
    ruling: 'ADHERENT',
    rulingText: 'Contains four sad men. The committee initially flagged this as exceeding scope before determining that no ceiling had ever been specified.',
    scores: {
      lachrymosity: 9, rurality: 7, substance: 7, athleticism: 2,
      maternal: 10, verbal: 3, chronological: 0, hydrological: 8,
    },
    notes: {
      lachrymosity: 'Benjy bellows for thirty pages. The committee counts this.',
      rurality: 'Yoknapatawpha County. Institutions exist but are not functioning.',
      substance: 'Sustained and generational. Mr Compson is a contributing factor.',
      athleticism: 'No sport is attempted. Quentin fights and loses, which does not qualify.',
      maternal: 'Caroline Compson. Maximum score. No further comment recorded.',
      verbal: 'One narrator has no language at all. Scored accordingly.',
      chronological: 'Zero. The committee could not establish a baseline.',
      hydrological: "The branch, and then the river. Quentin's section is the strongest evidence in the index.",
    },
  },
  {
    slug: 'morning-and-evening',
    title: 'Morning and Evening',
    author: 'Jon Fosse',
    year: 2000,
    subject: 'Johannes',
    ruling: 'ADHERENT',
    rulingText: 'Gold standard. Retained as the control sample against which subsequent volumes are calibrated.',
    scores: {
      lachrymosity: 6, rurality: 9, substance: 2, athleticism: 1,
      maternal: 3, verbal: 2, chronological: 1, hydrological: 9,
    },
    notes: {
      lachrymosity: 'Grief is continuous but rarely surfaces as weeping. The committee scored the ambient condition.',
      rurality: 'A fishing settlement on the west coast. The nearest institution is the sea.',
      substance: 'Coffee. One drink taken in company, which the committee found moving.',
      athleticism: 'He rows. This is transport, not striving.',
      maternal: 'Present at the opening, gone before the reader is oriented.',
      verbal: 'He speaks, but increasingly to people who cannot hear him.',
      chronological: 'The subject does not reliably know whether he is alive. Neither, at points, did the committee.',
      hydrological: 'The fjord is where he works and where he goes. Second only to Deliverance.',
    },
  },
  {
    slug: 'deliverance',
    title: 'Deliverance',
    author: 'James Dickey',
    year: 1970,
    subject: 'Ed Gentry',
    ruling: 'PREMISE VIOLATION',
    rulingText: 'These men are not sad. They are frightened, which is a different thing. The sadness arrives later, off-page, and we are not shown it. Filed as adjacent.',
    scores: {
      lachrymosity: 2, rurality: 10, substance: 4, athleticism: 8,
      maternal: 0, verbal: 7, chronological: 9, hydrological: 10,
    },
    notes: {
      lachrymosity: 'No man weeps. The committee waited.',
      rurality: 'The county is scheduled to be flooded. Maximum score awarded without discussion.',
      substance: 'Sustained but recreational. Declines sharply once the canoes are in the water.',
      athleticism: 'Archery, canoeing, and one unassisted night ascent of a gorge wall, all of it in service of getting home, which the committee concedes is not nothing.',
      maternal: 'No mother appears. No mother is mentioned. The committee has no data.',
      verbal: 'These men will not stop talking to each other. Lewis in particular.',
      chronological: 'Strictly sequential. One weekend, reported in order.',
      hydrological: 'The river is the antagonist. Reference standard for the axis.',
    },
  },
  {
    slug: 'cherry',
    title: 'Cherry',
    author: 'Nico Walker',
    year: 2018,
    subject: 'The unnamed narrator',
    ruling: 'ADHERENT',
    rulingText: 'Compliant on every axis the committee considers load-bearing. Underperforms on SMQ owing to sustained verbal output, which the rubric penalises and the committee does not wish to discuss further.',
    scores: {
      lachrymosity: 6, rurality: 1, substance: 10, athleticism: 3,
      maternal: 4, verbal: 8, chronological: 6, hydrological: 0,
    },
    notes: {
      lachrymosity: "Documented, though the subject would dispute the committee's count.",
      rurality: 'Cleveland. Institutions are abundant and uniformly unhelpful.',
      substance: 'Reference standard for the axis. The committee does not anticipate this score being surpassed.',
      athleticism: 'Basic training. Physical striving occurs but is externally imposed, which the rubric discounts.',
      maternal: 'A mother exists and is disappointed. Scored conservatively.',
      verbal: 'The subject narrates continuously and explains himself at length. The rubric penalises this heavily.',
      chronological: 'Sectioned and non-linear, but the committee could reconstruct the order.',
      hydrological: 'No water of consequence. The committee found this absence conspicuous.',
    },
  },
  {
    slug: 'stephen-florida',
    title: 'Stephen Florida',
    author: 'Gabe Habash',
    year: 2017,
    subject: 'Stephen Florida',
    ruling: 'PENDING',
    rulingText: 'Scoring cannot commence until the committee finishes the book.',
    scores: null,
    notes: null,
  },
];

const EXPORTS = { BOOKS };
if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
else globalThis.DATA = EXPORTS;
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `node --test`
Expected: PASS — 7 tests passing, 0 failing.

- [ ] **Step 6: Commit**

```bash
git add data/books.js tests/data.test.js
git commit -m "feat: add book data with structural validation tests"
```

---

## Task 2: SMQ scoring engine

**Files:**
- Create: `js/smq.js`, `tests/smq.test.js`

**Interfaces:**
- Consumes: `DATA.BOOKS` shape from Task 1 (tests use local fixtures, not the real data, except where noted).
- Produces namespace `SMQ`:
  - `AXES` — array of 8 objects `{ key, label, measures, weight, inverted }` in canonical display order.
  - `RUBRIC_VERSION` — string `'v1.4'`.
  - `QUADRANTS` — array of 4 objects `{ key, label, note }`.
  - `REVISIONS` — array of `{ version, text }`.
  - `effectiveScore(axis, score)` → number. Returns `10 - score` for inverted axes, `score` otherwise.
  - `computeSMQ(scores)` → integer 0–100.
  - `isPending(book)` → boolean.
  - `withSMQ(books)` → new array of reviewed books, each a shallow copy with an added `smq` number.
  - `rankBooks(books)` → same, sorted by `smq` descending, ties broken by title ascending.
  - `fieldMean(books)` → integer, rounded mean SMQ of reviewed books, `0` when there are none.
  - `quadrantOf(scores)` → one of `'dry-verbose'`, `'cries-talks'`, `'dry-silent'`, `'cries-silent'`.

- [ ] **Step 1: Write the failing test**

Create `tests/smq.test.js`:

```js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const SMQ = require('../js/smq.js');
const { BOOKS } = require('../data/books.js');

const flat = (value) => ({
  lachrymosity: value, rurality: value, substance: value, athleticism: value,
  maternal: value, verbal: value, chronological: value, hydrological: value,
});

test('there are exactly eight axes and the weights sum to one', () => {
  assert.equal(SMQ.AXES.length, 8);
  const sum = SMQ.AXES.reduce((total, axis) => total + axis.weight, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, `weights sum to ${sum}, expected 1`);
});

test('exactly two axes are inverted', () => {
  const inverted = SMQ.AXES.filter((axis) => axis.inverted).map((axis) => axis.key);
  assert.deepEqual(inverted, ['verbal', 'chronological']);
});

test('effectiveScore flips inverted axes and leaves the rest alone', () => {
  const verbal = SMQ.AXES.find((axis) => axis.key === 'verbal');
  const rurality = SMQ.AXES.find((axis) => axis.key === 'rurality');
  assert.equal(SMQ.effectiveScore(verbal, 2), 8);
  assert.equal(SMQ.effectiveScore(rurality, 2), 2);
});

test('a book scoring zero on every axis returns the inverted-axis floor', () => {
  // Zero on the two inverted axes is maximum sadness, worth 0.16 + 0.10 of the total.
  assert.equal(SMQ.computeSMQ(flat(0)), 26);
});

test('a book scoring ten on every axis returns the non-inverted ceiling', () => {
  assert.equal(SMQ.computeSMQ(flat(10)), 74);
});

test('computeSMQ reproduces the committee scores for the real index', () => {
  const byTitle = Object.fromEntries(
    BOOKS.filter((book) => book.scores !== null)
      .map((book) => [book.title, SMQ.computeSMQ(book.scores)]),
  );
  assert.deepEqual(byTitle, {
    'The Sound and the Fury': 76,
    'Morning and Evening': 57,
    Deliverance: 42,
    Cherry: 40,
  });
});

test('rankBooks orders by SMQ descending and excludes pending volumes', () => {
  const ranked = SMQ.rankBooks(BOOKS);
  assert.deepEqual(ranked.map((book) => book.title), [
    'The Sound and the Fury',
    'Morning and Evening',
    'Deliverance',
    'Cherry',
  ]);
  assert.ok(ranked.every((book) => book.scores !== null));
});

test('rankBooks does not mutate the input array', () => {
  const before = BOOKS.map((book) => book.title);
  SMQ.rankBooks(BOOKS);
  assert.deepEqual(BOOKS.map((book) => book.title), before);
});

test('fieldMean rounds the mean SMQ of reviewed volumes', () => {
  assert.equal(SMQ.fieldMean(BOOKS), 54);
});

test('fieldMean returns zero when nothing has been reviewed', () => {
  assert.equal(SMQ.fieldMean([{ slug: 'x', title: 'X', scores: null }]), 0);
});

test('quadrantOf splits at five on lachrymosity and verbal output', () => {
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 9, verbal: 3 }), 'cries-silent');
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 6, verbal: 8 }), 'cries-talks');
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 2, verbal: 7 }), 'dry-verbose');
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 1, verbal: 1 }), 'dry-silent');
});

test('the Dry, Silent quadrant is still unoccupied', () => {
  const occupied = BOOKS
    .filter((book) => book.scores !== null)
    .map((book) => SMQ.quadrantOf(book.scores));
  assert.ok(!occupied.includes('dry-silent'), 'the committee is no longer alert');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/smq.test.js`
Expected: FAIL — `Cannot find module '../js/smq.js'`

- [ ] **Step 3: Write the implementation**

Create `js/smq.js`:

```js
const AXES = [
  { key: 'lachrymosity', label: 'Lachrymosity', measures: 'Documented on-page crying', weight: 0.18, inverted: false },
  { key: 'rurality', label: 'Rurality', measures: 'Distance from the nearest functioning institution', weight: 0.10, inverted: false },
  { key: 'substance', label: 'Substance Intake', measures: 'Self-explanatory', weight: 0.12, inverted: false },
  { key: 'athleticism', label: 'Doomed Athleticism', measures: 'Physical striving in service of nothing', weight: 0.12, inverted: false },
  { key: 'maternal', label: 'Maternal Situation', measures: 'Severity thereof', weight: 0.14, inverted: false },
  { key: 'verbal', label: 'Verbal Output', measures: 'Whether he talks to anyone', weight: 0.16, inverted: true },
  { key: 'chronological', label: 'Chronological Coherence', measures: 'Time as a stable construct', weight: 0.10, inverted: true },
  { key: 'hydrological', label: 'Hydrological Presence', measures: 'Rivers, fjords, drowning', weight: 0.08, inverted: false },
];

const RUBRIC_VERSION = 'v1.4';

const QUADRANT_THRESHOLD = 5;

const QUADRANTS = [
  { key: 'dry-verbose', label: 'Dry, Verbose', note: '' },
  { key: 'cries-talks', label: 'Cries, Talks About It', note: '' },
  { key: 'dry-silent', label: 'Dry, Silent', note: 'No volume has yet occupied this quadrant. The committee remains alert.' },
  { key: 'cries-silent', label: 'Cries, Says Nothing', note: 'Target population.' },
];

const REVISIONS = [
  { version: 'v1.4', text: 'Axis "Beard" retired after failing to discriminate between subjects.' },
  { version: 'v1.3', text: 'Hydrological Presence weight reduced from 0.12 to 0.08 following committee dispute.' },
  { version: 'v1.2', text: 'Verbal Output inverted. Prior scores restated.' },
  { version: 'v1.0', text: 'Rubric adopted.' },
];

function effectiveScore(axis, score) {
  return axis.inverted ? 10 - score : score;
}

function computeSMQ(scores) {
  const total = AXES.reduce(
    (sum, axis) => sum + axis.weight * effectiveScore(axis, scores[axis.key]),
    0,
  );
  return Math.round(total * 10);
}

function isPending(book) {
  return book.scores === null;
}

function withSMQ(books) {
  return books
    .filter((book) => !isPending(book))
    .map((book) => Object.assign({}, book, { smq: computeSMQ(book.scores) }));
}

function rankBooks(books) {
  return withSMQ(books).sort((a, b) => b.smq - a.smq || a.title.localeCompare(b.title));
}

function fieldMean(books) {
  const scored = withSMQ(books);
  if (scored.length === 0) return 0;
  return Math.round(scored.reduce((sum, book) => sum + book.smq, 0) / scored.length);
}

function quadrantOf(scores) {
  const cries = scores.lachrymosity > QUADRANT_THRESHOLD;
  const talks = scores.verbal > QUADRANT_THRESHOLD;
  if (cries && talks) return 'cries-talks';
  if (cries) return 'cries-silent';
  if (talks) return 'dry-verbose';
  return 'dry-silent';
}

const EXPORTS = {
  AXES, RUBRIC_VERSION, QUADRANTS, QUADRANT_THRESHOLD, REVISIONS,
  effectiveScore, computeSMQ, isPending, withSMQ, rankBooks, fieldMean, quadrantOf,
};
if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
else globalThis.SMQ = EXPORTS;
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test`
Expected: PASS — 19 tests passing, 0 failing.

- [ ] **Step 5: Commit**

```bash
git add js/smq.js tests/smq.test.js
git commit -m "feat: add SMQ scoring engine with rubric weights and quadrant assignment"
```

---

## Task 3: Design tokens, font, and page shell

**Files:**
- Create: `css/tokens.css`, `css/styles.css`, `index.html`, `js/dom.js`, `js/index.js`, `fonts/archivo-latin-wght-normal.woff2`

**Interfaces:**
- Consumes: `DATA.BOOKS`, `SMQ.AXES`, `SMQ.RUBRIC_VERSION`, `SMQ.rankBooks`, `SMQ.fieldMean`, `SMQ.isPending`.
- Produces namespace `DOM`, used by Tasks 4, 6, 7, 8 and 9:
  - `el(tag, className, textContent)` → element. `className` and `textContent` are both optional; pass `null` for `className` to skip it.
  - `setText(id, value)` → void. Sets `textContent` on `#id`, no-op when absent.
  - `rulingModifier(ruling)` → lower-kebab string, e.g. `'PREMISE VIOLATION'` → `'premise-violation'`.
- Produces: `index.html` with these mount point IDs, relied on by Tasks 4, 6, 7 and 8: `meta-volumes`, `meta-violations`, `meta-rubric`, `meta-mean`, `pending`. Produces the CSS custom properties listed below, relied on by every later task.

- [ ] **Step 1: Download the font**

```bash
mkdir -p fonts
curl -sSL -o fonts/archivo-latin-wght-normal.woff2 \
  "https://cdn.jsdelivr.net/npm/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2"
ls -l fonts/archivo-latin-wght-normal.woff2
```

Expected: a file of roughly 34,928 bytes. If the download fails or is under 10,000 bytes, delete it and proceed anyway — the font stack falls back to `'Helvetica Neue', Arial, sans-serif` and the site remains correct, only less distinctive.

- [ ] **Step 2: Write the design tokens**

Create `css/tokens.css`:

```css
:root {
  color-scheme: light dark;

  --paper: oklch(97% 0.008 85);
  --paper-sunk: oklch(93.5% 0.010 85);
  --ink: oklch(22% 0.012 60);
  --ink-muted: oklch(50% 0.012 60);
  --rule: oklch(83% 0.010 75);
  --rule-strong: oklch(62% 0.012 75);
  --slate: oklch(60% 0.020 250);
  --alarm: oklch(52% 0.20 27);

  --font-display: 'Archivo', 'Helvetica Neue', Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --text-xs: 0.6875rem;
  --text-sm: 0.8125rem;
  --text-base: 1rem;
  --text-lg: clamp(1.0625rem, 1rem + 0.4vw, 1.25rem);
  --text-xl: clamp(1.375rem, 1.1rem + 1.2vw, 2rem);
  --text-masthead: clamp(2.75rem, 1rem + 8vw, 6.5rem);

  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;
  --space-section: clamp(3rem, 2rem + 4vw, 6rem);

  --page-max: 78rem;
  --measure: 60ch;

  --duration: 600ms;
  --duration-fast: 160ms;
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
}

@media (prefers-color-scheme: dark) {
  :root {
    --paper: oklch(17% 0.012 250);
    --paper-sunk: oklch(21% 0.014 250);
    --ink: oklch(91% 0.014 240);
    --ink-muted: oklch(68% 0.014 240);
    --rule: oklch(33% 0.014 250);
    --rule-strong: oklch(52% 0.016 250);
    --slate: oklch(60% 0.030 240);
    --alarm: oklch(70% 0.19 27);
  }
}
```

- [ ] **Step 3: Write the base stylesheet**

Create `css/styles.css`:

```css
@font-face {
  font-family: 'Archivo';
  src: url('../fonts/archivo-latin-wght-normal.woff2') format('woff2-variations');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}

*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  padding: 0 var(--space-6);
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

body > * { max-width: var(--page-max); margin-inline: auto; }

a { color: inherit; text-underline-offset: 0.2em; text-decoration-thickness: 1px; }
a:focus-visible, :focus-visible {
  outline: 2px solid var(--alarm);
  outline-offset: 3px;
}

.num, .mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }

.visually-hidden {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip-path: inset(50%); white-space: nowrap;
}

/* Masthead */

.masthead { padding: var(--space-12) 0 var(--space-8); border-bottom: 2px solid var(--ink); }

.masthead__club {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.masthead__title {
  margin: var(--space-4) 0 0;
  font-size: var(--text-masthead);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 0.9;
  text-transform: uppercase;
}

.masthead__standfirst {
  max-width: var(--measure);
  margin: var(--space-6) 0 0;
  font-size: var(--text-lg);
  color: var(--ink-muted);
}

.masthead__meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: var(--space-6);
  margin: var(--space-8) 0 0;
  padding-top: var(--space-6);
  border-top: 1px solid var(--rule);
}

.masthead__meta dt {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.masthead__meta dd {
  margin: var(--space-2) 0 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xl);
}

/* Sections */

.section { padding: var(--space-section) 0 0; }

.section__heading {
  margin: 0 0 var(--space-6);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--rule-strong);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: 400;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

/* Chips */

.chip {
  display: inline-block;
  padding: 0.15em 0.5em;
  border: 1px solid currentColor;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}

.chip--premise-violation { color: var(--alarm); }
.chip--pending, .chip--partial { color: var(--ink-muted); }

/* Pending record */

.record--pending { border: 1px solid var(--rule-strong); padding: var(--space-6); }
.record__title { margin: 0; font-size: var(--text-xl); letter-spacing: -0.02em; }
.record__byline, .record__ruling { margin: var(--space-2) 0 0; color: var(--ink-muted); }
.record__ruling { max-width: var(--measure); }
.record--pending .chip { margin-top: var(--space-4); }

.axis-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
  gap: var(--space-4);
  margin: var(--space-6) 0;
  padding-top: var(--space-4);
  border-top: 1px solid var(--rule);
}

.axis-strip dt {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-muted);
}

.axis-strip dd {
  margin: var(--space-1) 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-lg);
  color: var(--ink-muted);
}

/* Colophon */

.colophon {
  margin-top: var(--space-section);
  padding: var(--space-6) 0 var(--space-12);
  border-top: 1px solid var(--rule);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--ink-muted);
}
```

- [ ] **Step 4: Write the page shell**

Create `index.html`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Sadness Index — Sad Man Book Club</title>
<meta name="description" content="An index of male sadness in contemporary and canonical fiction, scored against a fixed rubric by the committee.">
<link rel="preload" href="fonts/archivo-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/styles.css">
</head>
<body>
<header class="masthead">
  <p class="masthead__club">Sad Man Book Club</p>
  <h1 class="masthead__title">The Sadness Index</h1>
  <p class="masthead__standfirst">An index of male sadness in contemporary and canonical fiction, scored against a fixed rubric by the committee.</p>
  <dl class="masthead__meta">
    <div><dt>Volumes reviewed</dt><dd class="num" id="meta-volumes">—</dd></div>
    <div><dt>Premise violations</dt><dd class="num" id="meta-violations">—</dd></div>
    <div><dt>Field mean SMQ</dt><dd class="num" id="meta-mean">—</dd></div>
    <div><dt>Rubric</dt><dd class="num" id="meta-rubric">—</dd></div>
  </dl>
</header>

<main>
  <section class="section" aria-labelledby="pending-heading">
    <h2 class="section__heading" id="pending-heading">Currently Under Review</h2>
    <div id="pending"></div>
  </section>
</main>

<footer class="colophon">
  <p>Sad Man Book Club. Scores assigned by the committee. Rulings are final.</p>
</footer>

<script src="data/books.js"></script>
<script src="js/smq.js"></script>
<script src="js/dom.js"></script>
<script src="js/index.js"></script>
</body>
</html>
```

- [ ] **Step 5: Write the shared DOM helpers**

Create `js/dom.js`:

```js
function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = String(value);
}

function rulingModifier(ruling) {
  return ruling.toLowerCase().replace(/\s+/g, '-');
}

const EXPORTS = { el, setText, rulingModifier };
if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
else globalThis.DOM = EXPORTS;
```

- [ ] **Step 6: Write the index renderer**

Create `js/index.js`:

```js
(function () {
  const { el, setText, rulingModifier } = DOM;

  const books = DATA.BOOKS;
  const ranked = SMQ.rankBooks(books);
  const pending = books.filter(SMQ.isPending);

  function renderMeta() {
    setText('meta-volumes', ranked.length);
    setText('meta-violations', ranked.filter((b) => b.ruling === 'PREMISE VIOLATION').length);
    setText('meta-mean', SMQ.fieldMean(books));
    setText('meta-rubric', SMQ.RUBRIC_VERSION);
  }

  function renderPending() {
    const mount = document.getElementById('pending');
    if (!mount) return;

    mount.replaceChildren(...pending.map((book) => {
      const article = el('article', 'record record--pending');

      article.append(el('h3', 'record__title', book.title));
      article.append(el('p', 'record__byline', `${book.author} · ${book.year}`));
      article.append(el('p', `chip chip--${rulingModifier(book.ruling)}`, book.ruling));

      const axes = el('dl', 'axis-strip');
      SMQ.AXES.forEach((axis) => {
        const group = document.createElement('div');
        group.append(el('dt', null, axis.label), el('dd', null, '—'));
        axes.append(group);
      });
      article.append(axes);

      article.append(el('p', 'record__ruling', book.rulingText));
      return article;
    }));
  }

  renderMeta();
  renderPending();
})();
```

- [ ] **Step 7: Verify in a browser**

Run: `open index.html`
Expected: the masthead reads **THE SADNESS INDEX** in heavy uppercase Archivo. The meta row shows `4`, `1`, `54`, `v1.4`. Below it, *Stephen Florida* appears as a bordered record with a `PENDING` chip, eight axis labels each showing an em-dash, and the line "Scoring cannot commence until the committee finishes the book." No console errors.

- [ ] **Step 8: Commit**

```bash
git add index.html css/ js/dom.js js/index.js fonts/
git commit -m "feat: add design tokens, page shell, and Currently Under Review slot"
```

---

## Task 4: The Standings table

**Files:**
- Modify: `index.html` (insert a section after the `pending` section), `css/styles.css` (append), `js/index.js` (add `renderStandings`, call it)

**Interfaces:**
- Consumes: `SMQ.rankBooks`, and the `el` / `rulingModifier` helpers already destructured from `DOM` at the top of `js/index.js` in Task 3 — they are in scope, do not redefine or re-import them.
- Produces: `tbody#standings-body`, and the class names `.standings`, `.bar`, `.bar__fill`. Task 10 relies on `.bar__fill` for the reveal animation. This table is the accessible equivalent for the charts in Tasks 6 and 7.

- [ ] **Step 1: Add the section markup**

In `index.html`, insert immediately after the closing `</section>` of the Currently Under Review section:

```html
  <section class="section" aria-labelledby="standings-heading">
    <h2 class="section__heading" id="standings-heading">The Standings</h2>
    <div class="scroll-x">
      <table class="standings">
        <caption class="visually-hidden">Volumes reviewed, ranked by Sad Man Quotient, with premise adherence ruling.</caption>
        <thead>
          <tr>
            <th scope="col" class="num">#</th>
            <th scope="col">Volume</th>
            <th scope="col" class="num">SMQ</th>
            <th scope="col"><span class="visually-hidden">Relative score</span></th>
            <th scope="col">Ruling</th>
          </tr>
        </thead>
        <tbody id="standings-body"></tbody>
      </table>
    </div>
  </section>
```

- [ ] **Step 2: Add the styles**

Append to `css/styles.css`:

```css
.scroll-x { overflow-x: auto; }

.standings { width: 100%; border-collapse: collapse; text-align: left; }

.standings th, .standings td {
  padding: var(--space-3) var(--space-4) var(--space-3) 0;
  border-bottom: 1px solid var(--rule);
  vertical-align: baseline;
}

.standings thead th {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-muted);
  border-bottom-color: var(--rule-strong);
}

.standings tbody th { font-weight: 400; }

.standings__link {
  display: block;
  font-size: var(--text-lg);
  letter-spacing: -0.015em;
  text-decoration-color: var(--rule-strong);
}

/* Hover deliberately does NOT use --alarm: red means premise violation or SMQ, nothing else. */
.standings tbody tr:hover .standings__link { text-decoration-color: var(--ink); }

.standings__author {
  display: block;
  margin-top: var(--space-1);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--ink-muted);
}

.standings .smq { color: var(--alarm); font-size: var(--text-lg); }

.bar { min-width: 6rem; height: 0.5rem; background: var(--paper-sunk); }

.bar__fill {
  width: var(--fill);
  height: 100%;
  background: var(--ink);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--duration) var(--ease-out-expo);
}

.is-revealed .bar__fill { transform: scaleX(1); }
```

- [ ] **Step 3: Add the renderer**

In `js/index.js`, add this function above the `renderMeta` call block:

```js
  function renderStandings() {
    const body = document.getElementById('standings-body');
    if (!body) return;

    body.replaceChildren(...ranked.map((book, index) => {
      const row = document.createElement('tr');

      row.append(el('td', 'num', String(index + 1)));

      const title = document.createElement('th');
      title.scope = 'row';
      const link = el('a', 'standings__link', book.title);
      link.href = `book.html?id=${encodeURIComponent(book.slug)}`;
      title.append(link, el('span', 'standings__author', `${book.author} · ${book.year}`));
      row.append(title);

      row.append(el('td', 'num smq', String(book.smq)));

      const barCell = document.createElement('td');
      const track = el('div', 'bar');
      const fill = el('div', 'bar__fill');
      fill.style.setProperty('--fill', `${book.smq}%`);
      track.append(fill);
      barCell.append(track);
      row.append(barCell);

      const rulingCell = document.createElement('td');
      rulingCell.append(el('span', `chip chip--${rulingModifier(book.ruling)}`, book.ruling));
      row.append(rulingCell);

      return row;
    }));
  }
```

Then change the call block at the bottom of the file from:

```js
  renderMeta();
  renderPending();
```

to:

```js
  renderMeta();
  renderPending();
  renderStandings();
```

- [ ] **Step 4: Verify in a browser**

Run: `open index.html`
Expected: four rows in SMQ order — The Sound and the Fury 76, Morning and Evening 57, Deliverance 42, Cherry 40. SMQ figures are red and monospaced. *Deliverance* carries a red `PREMISE VIOLATION` chip; the other three carry `ADHERENT`. Bars are collapsed to zero width at this stage — the reveal animation is wired in Task 10. Titles link to `book.html?id=<slug>`, which 404s until Task 9.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css js/index.js
git commit -m "feat: add ranked standings table with SMQ bars and ruling chips"
```

---

## Task 5: Chart geometry module

**Files:**
- Create: `js/charts.js`, `tests/charts.test.js`

**Interfaces:**
- Consumes: `SMQ.AXES` and `SMQ.effectiveScore` from Task 2, resolved via `require('./smq.js')` in Node and `globalThis.SMQ` in the browser.
- Produces namespace `CHARTS`:
  - `SCATTER` — `{ size: 480, padding: 48, min: 0, max: 10 }`.
  - `RADAR` — `{ size: 120, cx: 60, cy: 60, radius: 46 }`.
  - `scatterCoords(scores, opts)` → `{ x, y }`, both rounded to 2dp. `x` maps `lachrymosity`, `y` maps `verbal` with the axis inverted for screen coordinates (10 at the top).
  - `radarPoints(scores, opts)` → array of 8 `{ x, y }` in `SMQ.AXES` order, using **effective** scores so the plotted shape always means sadness.
  - `polygonPoints(points)` → SVG `points` attribute string, e.g. `"60,14 92.53,27.47"`.
  - `escapeHTML(value)` → string safe for interpolation into SVG markup.

- [ ] **Step 1: Write the failing test**

Create `tests/charts.test.js`:

```js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const CHARTS = require('../js/charts.js');

const flat = (value) => ({
  lachrymosity: value, rurality: value, substance: value, athleticism: value,
  maternal: value, verbal: value, chronological: value, hydrological: value,
});

test('scatterCoords maps the origin to the bottom-left of the plot area', () => {
  // size 480, padding 48 → inner 384. Lachrymosity 0 is left; Verbal 0 is bottom.
  assert.deepEqual(CHARTS.scatterCoords({ lachrymosity: 0, verbal: 0 }), { x: 48, y: 432 });
});

test('scatterCoords maps the maximum to the top-right of the plot area', () => {
  assert.deepEqual(CHARTS.scatterCoords({ lachrymosity: 10, verbal: 10 }), { x: 432, y: 48 });
});

test('scatterCoords maps the midpoint to the centre', () => {
  assert.deepEqual(CHARTS.scatterCoords({ lachrymosity: 5, verbal: 5 }), { x: 240, y: 240 });
});

test('scatterCoords honours custom dimensions', () => {
  const opts = { size: 200, padding: 0, min: 0, max: 10 };
  assert.deepEqual(CHARTS.scatterCoords({ lachrymosity: 10, verbal: 0 }, opts), { x: 200, y: 200 });
});

test('radarPoints returns one point per axis', () => {
  assert.equal(CHARTS.radarPoints(flat(5)).length, 8);
});

test('radarPoints places the first axis due north at full effective score', () => {
  // Lachrymosity is axis 0 and is not inverted, so 10 puts it at the top of the radius.
  const points = CHARTS.radarPoints({ ...flat(0), lachrymosity: 10 });
  assert.deepEqual(points[0], { x: 60, y: 14 });
});

test('radarPoints collapses a zero effective score to the centre', () => {
  const points = CHARTS.radarPoints({ ...flat(0), lachrymosity: 0 });
  assert.deepEqual(points[0], { x: 60, y: 60 });
});

test('radarPoints uses effective scores so inverted axes plot as sadness', () => {
  // Verbal Output is inverted and is axis index 5. A score of 0 is maximum sadness,
  // so it must plot at the full radius, not at the centre.
  const silent = CHARTS.radarPoints({ ...flat(0), verbal: 0 })[5];
  const talkative = CHARTS.radarPoints({ ...flat(0), verbal: 10 })[5];
  const distance = (p) => Math.hypot(p.x - 60, p.y - 60);
  assert.ok(Math.abs(distance(silent) - 46) < 0.05, 'silence should reach the outer ring');
  assert.ok(distance(talkative) < 0.05, 'talking should collapse to the centre');
});

test('polygonPoints formats an SVG points attribute', () => {
  assert.equal(
    CHARTS.polygonPoints([{ x: 60, y: 14 }, { x: 92.53, y: 27.47 }]),
    '60,14 92.53,27.47',
  );
});

test('escapeHTML neutralises markup characters', () => {
  assert.equal(CHARTS.escapeHTML('<script>&"\''), '&lt;script&gt;&amp;&quot;&#39;');
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test tests/charts.test.js`
Expected: FAIL — `Cannot find module '../js/charts.js'`

- [ ] **Step 3: Write the implementation**

Create `js/charts.js`:

```js
const SMQ_LIB = (typeof module === 'object' && module.exports)
  ? require('./smq.js')
  : globalThis.SMQ;

const SCATTER = { size: 480, padding: 48, min: 0, max: 10 };
const RADAR = { size: 120, cx: 60, cy: 60, radius: 46 };

function round2(value) {
  return Math.round(value * 100) / 100;
}

function scatterCoords(scores, opts) {
  const o = Object.assign({}, SCATTER, opts);
  const inner = o.size - o.padding * 2;
  const span = o.max - o.min;
  const x = o.padding + ((scores.lachrymosity - o.min) / span) * inner;
  const y = o.padding + inner - ((scores.verbal - o.min) / span) * inner;
  return { x: round2(x), y: round2(y) };
}

function radarPoints(scores, opts) {
  const o = Object.assign({}, RADAR, opts);
  const count = SMQ_LIB.AXES.length;
  return SMQ_LIB.AXES.map((axis, index) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const radius = (SMQ_LIB.effectiveScore(axis, scores[axis.key]) / 10) * o.radius;
    return {
      x: round2(o.cx + Math.cos(angle) * radius),
      y: round2(o.cy + Math.sin(angle) * radius),
    };
  });
}

function polygonPoints(points) {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

const EXPORTS = { SCATTER, RADAR, scatterCoords, radarPoints, polygonPoints, escapeHTML };
if (typeof module === 'object' && module.exports) module.exports = EXPORTS;
else globalThis.CHARTS = EXPORTS;
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test`
Expected: PASS — 29 tests passing, 0 failing.

- [ ] **Step 5: Commit**

```bash
git add js/charts.js tests/charts.test.js
git commit -m "feat: add scatter and radar chart geometry with unit tests"
```

---

## Task 6: The Field scatter plot

**Files:**
- Modify: `index.html` (add section and the `charts.js` script tag), `css/styles.css` (append), `js/index.js` (add `renderScatter`, call it)

**Interfaces:**
- Consumes: `CHARTS.scatterCoords`, `CHARTS.SCATTER`, `CHARTS.escapeHTML`, `SMQ.QUADRANTS`, `SMQ.quadrantOf`.
- Produces: `div#scatter`, class names `.chart`, `.chart__point`.

- [ ] **Step 1: Load the charts module**

In `index.html`, change:

```html
<script src="js/smq.js"></script>
<script src="js/index.js"></script>
```

to:

```html
<script src="js/smq.js"></script>
<script src="js/charts.js"></script>
<script src="js/index.js"></script>
```

- [ ] **Step 2: Add the section markup**

In `index.html`, insert immediately after the closing `</section>` of The Standings section:

```html
  <section class="section section--bleed" aria-labelledby="field-heading">
    <h2 class="section__heading" id="field-heading">The Field</h2>
    <div class="field">
      <div class="scroll-x"><div id="scatter"></div></div>
      <aside class="rail">
        <p>Lachrymosity plotted against Verbal Output. The rubric holds that the sad man cries and does not discuss it, which places the target population in the lower right.</p>
        <p>Axes are split at 5. Volumes falling exactly on a threshold are assigned upward, a convention adopted after the committee could not agree on a tie-break.</p>
      </aside>
    </div>
  </section>
```

- [ ] **Step 3: Add the styles**

Append to `css/styles.css`:

```css
.field {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
  gap: var(--space-12);
  align-items: start;
}

.rail {
  font-size: var(--text-sm);
  color: var(--ink-muted);
  border-top: 1px solid var(--rule);
  padding-top: var(--space-3);
}

.rail p { margin: 0 0 var(--space-4); }

.chart { display: block; width: 100%; max-width: 30rem; height: auto; overflow: visible; }

.chart__grid { stroke: var(--rule); stroke-width: 1; }
.chart__axis { stroke: var(--rule-strong); stroke-width: 1; stroke-dasharray: 3 3; }

.chart__quadrant {
  fill: var(--ink-muted);
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.chart__quadrant--empty { fill: var(--rule-strong); }

.chart__axis-label {
  fill: var(--ink-muted);
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.chart__point circle { fill: var(--ink); }
.chart__point text {
  fill: var(--ink);
  font-family: var(--font-mono);
  font-size: 10px;
}

.chart__point {
  opacity: 0;
  transition: opacity var(--duration) var(--ease-out-expo);
  transition-delay: calc(var(--i) * 90ms);
}

.is-revealed .chart__point { opacity: 1; }

@media (max-width: 60rem) {
  .field { grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
}
```

- [ ] **Step 4: Add the renderer**

In `js/index.js`, add this function above the call block:

```js
  function renderScatter() {
    const mount = document.getElementById('scatter');
    if (!mount) return;

    const o = CHARTS.SCATTER;
    const inner = o.size - o.padding * 2;
    const mid = o.padding + inner / 2;
    const end = o.padding + inner;

    let grid = '';
    for (let value = 0; value <= 10; value += 2) {
      const position = o.padding + (value / 10) * inner;
      grid += `<line class="chart__grid" x1="${position}" y1="${o.padding}" x2="${position}" y2="${end}"/>`;
      grid += `<line class="chart__grid" x1="${o.padding}" y1="${position}" x2="${end}" y2="${position}"/>`;
    }

    const crosshair =
      `<line class="chart__axis" x1="${mid}" y1="${o.padding}" x2="${mid}" y2="${end}"/>` +
      `<line class="chart__axis" x1="${o.padding}" y1="${mid}" x2="${end}" y2="${mid}"/>`;

    const occupied = new Set(ranked.map((book) => SMQ.quadrantOf(book.scores)));
    const anchors = {
      'dry-verbose': { x: o.padding + 8, y: o.padding + 18, anchor: 'start' },
      'cries-talks': { x: end - 8, y: o.padding + 18, anchor: 'end' },
      'dry-silent': { x: o.padding + 8, y: end - 10, anchor: 'start' },
      'cries-silent': { x: end - 8, y: end - 10, anchor: 'end' },
    };

    const quadrants = SMQ.QUADRANTS.map((quadrant) => {
      const at = anchors[quadrant.key];
      const empty = occupied.has(quadrant.key) ? '' : ' chart__quadrant--empty';
      return `<text class="chart__quadrant${empty}" x="${at.x}" y="${at.y}" text-anchor="${at.anchor}">${CHARTS.escapeHTML(quadrant.label)}</text>`;
    }).join('');

    const points = ranked.map((book, index) => {
      const { x, y } = CHARTS.scatterCoords(book.scores);
      const flip = x > mid;
      const labelX = flip ? x - 10 : x + 10;
      const anchor = flip ? 'end' : 'start';
      return `<g class="chart__point" style="--i:${index}">` +
        `<circle cx="${x}" cy="${y}" r="4.5"/>` +
        `<text x="${labelX}" y="${y + 3.5}" text-anchor="${anchor}">${CHARTS.escapeHTML(book.title)}</text>` +
        '</g>';
    }).join('');

    const labels =
      `<text class="chart__axis-label" x="${end}" y="${o.size - 12}" text-anchor="end">Lachrymosity →</text>` +
      `<text class="chart__axis-label" x="12" y="${o.padding}" transform="rotate(-90 12 ${o.padding})" text-anchor="end">Verbal Output →</text>`;

    mount.innerHTML =
      `<svg class="chart" viewBox="0 0 ${o.size} ${o.size}" role="img" aria-hidden="true" focusable="false">` +
      grid + crosshair + quadrants + labels + points +
      '</svg>';

    const emptyQuadrants = SMQ.QUADRANTS.filter((q) => !occupied.has(q.key) && q.note);
    if (emptyQuadrants.length > 0) {
      const rail = mount.closest('.field').querySelector('.rail');
      emptyQuadrants.forEach((quadrant) => {
        rail.append(el('p', 'rail__alert', `${quadrant.label}. ${quadrant.note}`));
      });
    }
  }
```

Add `renderScatter();` to the call block, after `renderStandings();`.

Append to `css/styles.css`:

```css
.rail__alert { color: var(--ink); border-left: 2px solid var(--rule-strong); padding-left: var(--space-3); }
```

- [ ] **Step 5: Verify in a browser**

Run: `open index.html`
Expected: a square scatter with a dashed crosshair at 5,5. *Deliverance* sits upper-left, *Cherry* upper-right, *Morning and Evening* and *The Sound and the Fury* lower-right. The lower-left quadrant label **Dry, Silent** is greyed out, and the right-hand rail gains the line "Dry, Silent. No volume has yet occupied this quadrant. The committee remains alert." Points are invisible until Task 10 wires the reveal — to confirm placement now, temporarily add `class="is-revealed"` to `<body>` and remove it afterwards.

- [ ] **Step 6: Commit**

```bash
git add index.html css/styles.css js/index.js
git commit -m "feat: add Lachrymosity by Verbal Output scatter with quadrant labelling"
```

---

## Task 7: Axis profile radars

**Files:**
- Modify: `index.html` (add section), `css/styles.css` (append), `js/index.js` (add `renderRadars`, call it)

**Interfaces:**
- Consumes: `CHARTS.radarPoints`, `CHARTS.polygonPoints`, `CHARTS.RADAR`, `SMQ.AXES`.
- Produces: `div#radars`, class names `.radars`, `.radar`.

- [ ] **Step 1: Add the section markup**

In `index.html`, insert immediately after the closing `</section>` of The Field section:

```html
  <section class="section" aria-labelledby="profiles-heading">
    <h2 class="section__heading" id="profiles-heading">Axis Profiles</h2>
    <p class="section__note">Each volume plotted across all eight axes, with inverted axes shown at their effective value. A larger shape indicates a sadder volume. Full figures are given in The Standings and on each volume's record.</p>
    <div class="radars" id="radars"></div>
  </section>
```

- [ ] **Step 2: Add the styles**

Append to `css/styles.css`:

```css
.section__note {
  max-width: var(--measure);
  margin: 0 0 var(--space-8);
  font-size: var(--text-sm);
  color: var(--ink-muted);
}

.radars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: var(--space-8);
}

.radar { display: block; text-decoration: none; }

.radar svg { display: block; width: 100%; height: auto; max-width: 11rem; }

.radar__web { fill: none; stroke: var(--rule); stroke-width: 1; }
.radar__spoke { stroke: var(--rule); stroke-width: 1; }

.radar__shape {
  fill: var(--ink);
  fill-opacity: 0.14;
  stroke: var(--ink);
  stroke-width: 1.5;
  stroke-linejoin: round;
}

/* Hover deliberately does NOT use --alarm: red means premise violation or SMQ, nothing else. */
.radar:hover .radar__shape, .radar:focus-visible .radar__shape {
  fill: var(--ink);
  fill-opacity: 0.3;
  stroke: var(--ink);
  stroke-width: 2.5;
}

.radar__caption { margin: var(--space-3) 0 0; }
.radar__name { display: block; letter-spacing: -0.015em; }

.radar__smq {
  display: block;
  margin-top: var(--space-1);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--text-xs);
  color: var(--ink-muted);
}
```

- [ ] **Step 3: Add the renderer**

In `js/index.js`, add this function above the call block:

```js
  function renderRadars() {
    const mount = document.getElementById('radars');
    if (!mount) return;

    const o = CHARTS.RADAR;
    const count = SMQ.AXES.length;

    const web = [1, 0.66, 0.33].map((scale) => {
      const ring = SMQ.AXES.map((axis, index) => {
        const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
        const radius = o.radius * scale;
        const x = Math.round((o.cx + Math.cos(angle) * radius) * 100) / 100;
        const y = Math.round((o.cy + Math.sin(angle) * radius) * 100) / 100;
        return `${x},${y}`;
      }).join(' ');
      return `<polygon class="radar__web" points="${ring}"/>`;
    }).join('');

    const spokes = SMQ.AXES.map((axis, index) => {
      const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
      const x = Math.round((o.cx + Math.cos(angle) * o.radius) * 100) / 100;
      const y = Math.round((o.cy + Math.sin(angle) * o.radius) * 100) / 100;
      return `<line class="radar__spoke" x1="${o.cx}" y1="${o.cy}" x2="${x}" y2="${y}"/>`;
    }).join('');

    mount.replaceChildren(...ranked.map((book) => {
      const link = el('a', 'radar');
      link.href = `book.html?id=${encodeURIComponent(book.slug)}`;

      const shape = CHARTS.polygonPoints(CHARTS.radarPoints(book.scores));
      const figure = document.createElement('div');
      figure.innerHTML =
        `<svg viewBox="0 0 ${o.size} ${o.size}" role="img" aria-hidden="true" focusable="false">` +
        web + spokes + `<polygon class="radar__shape" points="${shape}"/>` +
        '</svg>';
      link.append(figure.firstChild);

      const caption = el('p', 'radar__caption');
      caption.append(
        el('span', 'radar__name', book.title),
        el('span', 'radar__smq', `SMQ ${book.smq}`),
      );
      link.append(caption);
      return link;
    }));
  }
```

Add `renderRadars();` to the call block, after `renderScatter();`.

- [ ] **Step 4: Verify in a browser**

Run: `open index.html`
Expected: four radar charts in a row, in standings order. *The Sound and the Fury* has the largest shape, *Cherry* the smallest and most lopsided. Each is a link; hovering turns its shape red. Captions read the title and `SMQ 76` etc.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css js/index.js
git commit -m "feat: add small-multiple axis profile radars"
```

---

## Task 8: Premise Adherence and Methodology

**Files:**
- Modify: `index.html` (add two sections), `css/styles.css` (append), `js/index.js` (add `renderAdherence` and `renderMethodology`, call them)

**Interfaces:**
- Consumes: `SMQ.AXES`, `SMQ.REVISIONS`, `SMQ.RUBRIC_VERSION`, `SMQ.fieldMean`.
- Produces: `div#adherence`, `tbody#weights-body`, `ol#revisions`.

- [ ] **Step 1: Add the section markup**

In `index.html`, insert immediately after the closing `</section>` of Axis Profiles:

```html
  <section class="section" aria-labelledby="adherence-heading">
    <h2 class="section__heading" id="adherence-heading">Premise Adherence</h2>
    <p class="tally" id="tally"></p>
    <dl class="rulings" id="adherence"></dl>
  </section>

  <section class="section" aria-labelledby="methodology-heading">
    <h2 class="section__heading" id="methodology-heading">Methodology</h2>
    <div class="field">
      <div>
        <p class="section__note">The Sad Man Quotient is the weighted sum of the eight axes, each scored 0 to 10 by the committee, expressed on a scale of 0 to 100. Weights are fixed for the current rubric and are published below.</p>
        <div class="scroll-x">
          <table class="standings">
            <caption class="visually-hidden">Rubric axes and their weights.</caption>
            <thead>
              <tr>
                <th scope="col" class="num">#</th>
                <th scope="col">Axis</th>
                <th scope="col">Measures</th>
                <th scope="col" class="num">Weight</th>
              </tr>
            </thead>
            <tbody id="weights-body"></tbody>
          </table>
        </div>
        <h3 class="subheading">Revision history</h3>
        <ol class="revisions" id="revisions"></ol>
      </div>
      <aside class="rail">
        <p><strong>On inverted axes.</strong> Axes 6 and 7 are inverted. A score of 2 on Verbal Output indicates profound sadness. The committee is aware this is confusing. It has been raised at meetings.</p>
        <p class="rail__alert">The committee notes with discomfort that the index's only PREMISE VIOLATION outranks a compliant volume. Rubric revision has been tabled.</p>
      </aside>
    </div>
  </section>
```

- [ ] **Step 2: Add the styles**

Append to `css/styles.css`:

```css
.tally {
  margin: 0 0 var(--space-8);
  font-family: var(--font-mono);
  font-size: var(--text-lg);
  font-variant-numeric: tabular-nums;
}

.tally b { color: var(--alarm); font-weight: 400; }

.rulings { margin: 0; display: grid; gap: var(--space-6); }

.rulings > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--rule);
}

.rulings dt { font-size: var(--text-lg); letter-spacing: -0.015em; }
.rulings dt .chip { display: block; width: max-content; margin-top: var(--space-2); }
.rulings dd { margin: 0; max-width: var(--measure); color: var(--ink-muted); }

.subheading {
  margin: var(--space-8) 0 var(--space-4);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 400;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.revisions { margin: 0; padding: 0; list-style: none; }

.revisions li {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  gap: var(--space-4);
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--rule);
  font-size: var(--text-sm);
}

.revisions b { font-family: var(--font-mono); font-weight: 400; color: var(--ink-muted); }

@media (max-width: 40rem) {
  .rulings > div { grid-template-columns: minmax(0, 1fr); gap: var(--space-3); }
}
```

- [ ] **Step 3: Add the renderers**

In `js/index.js`, add these functions above the call block:

```js
  function renderAdherence() {
    const tally = document.getElementById('tally');
    if (tally) {
      const violations = ranked.filter((b) => b.ruling === 'PREMISE VIOLATION').length;
      tally.replaceChildren(
        document.createTextNode(`${ranked.length} volumes reviewed · `),
        el('b', null, `${violations} premise violation${violations === 1 ? '' : 's'}`),
        document.createTextNode(' · confidence in the premise: declining'),
      );
    }

    const mount = document.getElementById('adherence');
    if (!mount) return;

    mount.replaceChildren(...ranked.map((book) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      term.append(
        document.createTextNode(book.title),
        el('span', `chip chip--${rulingModifier(book.ruling)}`, book.ruling),
      );
      group.append(term, el('dd', null, book.rulingText));
      return group;
    }));
  }

  function renderMethodology() {
    const weights = document.getElementById('weights-body');
    if (weights) {
      weights.replaceChildren(...SMQ.AXES.map((axis, index) => {
        const row = document.createElement('tr');
        row.append(el('td', 'num', String(index + 1)));

        const name = document.createElement('th');
        name.scope = 'row';
        name.append(document.createTextNode(axis.label));
        if (axis.inverted) name.append(el('span', 'standings__author', 'Inverted'));
        row.append(name);

        row.append(el('td', null, axis.measures));
        row.append(el('td', 'num', axis.weight.toFixed(2)));
        return row;
      }));
    }

    const revisions = document.getElementById('revisions');
    if (!revisions) return;

    revisions.replaceChildren(...SMQ.REVISIONS.map((revision) => {
      const item = document.createElement('li');
      item.append(el('b', null, revision.version), el('span', null, revision.text));
      return item;
    }));
  }
```

Add `renderAdherence();` and `renderMethodology();` to the call block, after `renderRadars();`.

- [ ] **Step 4: Verify in a browser**

Run: `open index.html`
Expected: the tally reads "4 volumes reviewed · **1 premise violation** · confidence in the premise: declining", with the middle clause in red. Four ruling entries follow with their chips. The methodology table lists all eight axes with weights `0.18` through `0.08`, Verbal Output and Chronological Coherence marked "Inverted". The right-hand rail shows the inverted-axis note and, boxed, the confession about *Deliverance*. Four revision entries, `v1.4` first.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css js/index.js
git commit -m "feat: add premise adherence tally and published methodology"
```

---

## Task 9: Per-volume record page

**Files:**
- Create: `book.html`, `js/book.js`
- Modify: `css/styles.css` (append)

**Interfaces:**
- Consumes: `DATA.BOOKS`, `SMQ.AXES`, `SMQ.rankBooks`, `SMQ.effectiveScore`, `SMQ.fieldMean`, `CHARTS.radarPoints`, `CHARTS.polygonPoints`, and `DOM.el` / `DOM.setText` / `DOM.rulingModifier` from Task 3 (destructured at the top of the IIFE — do not redefine them).
- Produces: `book.html?id=<slug>`, linked from the standings table (Task 4) and the radars (Task 7).

- [ ] **Step 1: Write the page shell**

Create `book.html`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Record — The Sadness Index</title>
<link rel="preload" href="fonts/archivo-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/styles.css">
</head>
<body>
<header class="filing">
  <p class="masthead__club"><a href="index.html">Sad Man Book Club — The Sadness Index</a></p>
  <h1 class="masthead__title" id="record-title">—</h1>
  <p class="record__byline" id="record-byline"></p>
  <dl class="masthead__meta">
    <div><dt>SMQ</dt><dd class="num smq" id="record-smq">—</dd></div>
    <div><dt>Field mean</dt><dd class="num" id="record-mean">—</dd></div>
    <div><dt>Subject</dt><dd class="record__subject" id="record-subject">—</dd></div>
    <div><dt>Ruling</dt><dd id="record-ruling">—</dd></div>
  </dl>
</header>

<main>
  <section class="section" aria-labelledby="assessment-heading">
    <h2 class="section__heading" id="assessment-heading">Assessment</h2>
    <div class="field">
      <div class="scroll-x">
        <table class="standings axis-table">
          <caption class="visually-hidden">Axis scores and committee notes for this volume.</caption>
          <thead>
            <tr>
              <th scope="col">Axis</th>
              <th scope="col" class="num">Score</th>
              <th scope="col"><span class="visually-hidden">Relative score</span></th>
              <th scope="col">Committee note</th>
            </tr>
          </thead>
          <tbody id="axis-body"></tbody>
        </table>
      </div>
      <aside class="rail">
        <div id="record-radar"></div>
        <p id="record-ruling-text"></p>
      </aside>
    </div>
  </section>

  <nav class="record-nav" aria-label="Adjacent records">
    <a id="nav-prev" hidden></a>
    <a id="nav-next" hidden></a>
  </nav>
</main>

<footer class="colophon">
  <p><a href="index.html">Return to the index.</a> Scores assigned by the committee. Rulings are final.</p>
</footer>

<script src="data/books.js"></script>
<script src="js/smq.js"></script>
<script src="js/charts.js"></script>
<script src="js/dom.js"></script>
<script src="js/book.js"></script>
</body>
</html>
```

- [ ] **Step 2: Add the styles**

Append to `css/styles.css`:

```css
.filing { padding: var(--space-12) 0 var(--space-8); border-bottom: 2px solid var(--ink); }
.filing .masthead__title { font-size: var(--text-xl); text-transform: none; letter-spacing: -0.025em; }
.record__subject { font-size: var(--text-base); }

.axis-table td, .axis-table th { font-size: var(--text-sm); }
.axis-table .bar { min-width: 4rem; }
.axis-table .note { color: var(--ink-muted); max-width: 34ch; }
.axis-table .inverted { color: var(--ink-muted); font-family: var(--font-mono); font-size: var(--text-xs); }

.record-nav {
  display: flex;
  justify-content: space-between;
  gap: var(--space-6);
  margin-top: var(--space-section);
  padding-top: var(--space-4);
  border-top: 1px solid var(--rule);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}

.not-found { max-width: var(--measure); padding: var(--space-12) 0; }
```

- [ ] **Step 3: Write the renderer**

Create `js/book.js`:

```js
(function () {
  const { el, setText, rulingModifier } = DOM;

  const ranked = SMQ.rankBooks(DATA.BOOKS);
  const slug = new URLSearchParams(window.location.search).get('id');
  const index = ranked.findIndex((candidate) => candidate.slug === slug);
  const book = index === -1 ? null : ranked[index];

  if (book === null) {
    document.title = 'Record not found — The Sadness Index';
    setText('record-title', 'Record not found');
    const main = document.querySelector('main');
    main.replaceChildren(el('p', 'not-found',
      'No such volume appears in the index. It may not have been read, or it may have been read and struck from the record.'));
    return;
  }

  document.title = `${book.title} — The Sadness Index`;
  setText('record-title', book.title);
  setText('record-byline', `${book.author} · ${book.year}`);
  setText('record-smq', book.smq);
  setText('record-mean', SMQ.fieldMean(DATA.BOOKS));
  setText('record-subject', book.subject);
  setText('record-ruling-text', book.rulingText);

  const rulingCell = document.getElementById('record-ruling');
  rulingCell.replaceChildren(el('span', `chip chip--${rulingModifier(book.ruling)}`, book.ruling));

  document.getElementById('axis-body').replaceChildren(...SMQ.AXES.map((axis) => {
    const row = document.createElement('tr');

    const name = document.createElement('th');
    name.scope = 'row';
    name.append(document.createTextNode(axis.label));
    if (axis.inverted) name.append(el('span', 'inverted', ' Inverted'));
    row.append(name);

    row.append(el('td', 'num', String(book.scores[axis.key])));

    const barCell = document.createElement('td');
    const track = el('div', 'bar');
    const fill = el('div', 'bar__fill');
    fill.style.setProperty('--fill', `${SMQ.effectiveScore(axis, book.scores[axis.key]) * 10}%`);
    track.append(fill);
    barCell.append(track);
    row.append(barCell);

    row.append(el('td', 'note', book.notes[axis.key]));
    return row;
  }));

  const radarMount = document.getElementById('record-radar');
  const o = CHARTS.RADAR;
  const shape = CHARTS.polygonPoints(CHARTS.radarPoints(book.scores));
  radarMount.innerHTML =
    `<svg class="radar-figure" viewBox="0 0 ${o.size} ${o.size}" role="img" aria-hidden="true" focusable="false">` +
    `<circle cx="${o.cx}" cy="${o.cy}" r="${o.radius}" class="radar__web"/>` +
    `<polygon class="radar__shape" points="${shape}"/>` +
    '</svg>';

  function wireNav(id, target, prefix) {
    const link = document.getElementById(id);
    if (!target) return;
    link.href = `book.html?id=${encodeURIComponent(target.slug)}`;
    link.textContent = `${prefix} ${target.title}`;
    link.hidden = false;
  }

  wireNav('nav-prev', ranked[index - 1], 'Ranked above:');
  wireNav('nav-next', ranked[index + 1], 'Ranked below:');

  // The record page has no scroll-driven reveal, so its bars are revealed on load.
  // Without this they inherit .bar__fill's resting scaleX(0) and never appear.
  document.querySelectorAll('.section').forEach((section) => section.classList.add('is-revealed'));
})();
```

Append to `css/styles.css`:

```css
.radar-figure { display: block; width: 100%; max-width: 9rem; height: auto; margin-bottom: var(--space-4); }
```

- [ ] **Step 4: Verify in a browser**

Run: `open "book.html?id=cherry"`
Expected: title *Cherry*, byline "Nico Walker · 2018", SMQ `40` in red beside a field mean of `54`, an `ADHERENT` chip. Eight axis rows with scores 6, 1, 10, 3, 4, 8, 6, 0 and their committee notes; Verbal Output and Chronological Coherence marked "Inverted". Bars reflect *effective* scores, so Verbal Output 8 renders a short bar. A radar and the ruling copy sit in the rail. Nav shows "Ranked above: Deliverance" and no "ranked below" link, since Cherry is last.

- [ ] **Step 5: Verify the not-found path**

Run: `open "book.html?id=infinite-jest"`
Expected: heading "Record not found" and the line "No such volume appears in the index. It may not have been read, or it may have been read and struck from the record." No console errors.

- [ ] **Step 6: Commit**

```bash
git add book.html js/book.js css/styles.css
git commit -m "feat: add per-volume record page with axis breakdown and committee notes"
```

---

## Task 10: Motion, responsive, accessibility, and deploy

**Files:**
- Create: `netlify.toml`, `README.md`
- Modify: `css/styles.css` (append), `js/index.js` (add `wireReveal`, call it)

**Interfaces:**
- Consumes: `.bar__fill` (Task 4) and `.chart__point` (Task 6), both of which start at rest and animate only once `.is-revealed` is applied to their section.
- Produces: nothing consumed by later tasks. This is the final task.

- [ ] **Step 1: Add the reveal wiring**

In `js/index.js`, add this function above the call block:

```js
  function wireReveal() {
    const targets = document.querySelectorAll('.section');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((target) => target.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    targets.forEach((target) => observer.observe(target));
  }
```

Add `wireReveal();` as the last line of the call block.

- [ ] **Step 2: Add the motion and responsive rules**

Append to `css/styles.css`:

```css
/* The Field is the page's dominant figure: let its chart outgrow the default .chart cap.
   Bounded by 100% so it can never cause horizontal page overflow. */
.section--bleed .chart { max-width: min(38rem, 100%); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
    scroll-behavior: auto !important;
  }
  .bar__fill { transform: scaleX(1); }
  .chart__point { opacity: 1; }
}

@media (max-width: 40rem) {
  body { padding: 0 var(--space-4); }
  .masthead, .filing { padding-top: var(--space-8); }
  .standings th, .standings td { padding-right: var(--space-3); }
  .axis-table .note { max-width: none; }
  .record-nav { flex-direction: column; }
}
```

- [ ] **Step 3: Verify responsive behaviour and accessibility**

Run: `open index.html`, then in the browser's device toolbar step through widths 320, 375, 768, 1024 and 1440.
Expected at every width: no horizontal scrollbar on `<body>`. The standings and methodology tables scroll inside their own `.scroll-x` containers when narrow. Below 60rem the scatter rail drops beneath the chart. Below 40rem the ruling list becomes single-column.

Then verify:
- Tab through the page. Focus rings are red and clearly visible on every standings link, radar link, and nav link.
- Enable "Reduce motion" in macOS System Settings → Accessibility → Display, reload, and confirm bars and scatter points appear immediately with no animation.
- Switch the system appearance to Dark and confirm the microfiche palette applies: near-black blue-cast paper, pale ink, and a lighter red that still reads as an alert.

- [ ] **Step 4: Run the full test suite**

Run: `node --test`
Expected: PASS — 29 tests passing, 0 failing.

- [ ] **Step 5: Add the deploy configuration**

Create `netlify.toml`:

```toml
[build]
  publish = "."
  command = ""

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "DENY"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Content-Security-Policy = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"

[[headers]]
  for = "/fonts/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

Note: `publish = "."` serves the whole repository, so `docs/` and `tests/` will be publicly readable. That is acceptable for this site — the spec and plan are not sensitive.

- [ ] **Step 6: Write the README**

Create `README.md`:

```markdown
# Sad Man Book Club — The Sadness Index

A static site that scores the club's reading list against an eight-axis rubric,
ranks it by a composite Sad Man Quotient, and rules on whether each book actually
adhered to the premise.

## Adding a book

Edit `data/books.js` and add one object to `BOOKS`. Every reviewed book needs:

- `slug` — unique, kebab-case, used in the record page URL
- `title`, `author`, `year`, `subject`
- `scores` — all eight axis keys, integers 0–10
- `notes` — all eight axis keys, one committee line each
- `ruling` — `ADHERENT`, `PARTIAL`, `PREMISE VIOLATION` or `PENDING`
- `rulingText` — the ruling in the committee's words

A book still being read sets `scores: null`, `notes: null` and `ruling: 'PENDING'`.
It appears under Currently Under Review and is excluded from all rankings and means.

Everything else — ranking, the field mean, quadrant placement, charts — recomputes.

Copy follows one rule: **the committee never winks.** Third person, institutional,
no exclamation marks. The test suite enforces the exclamation marks; the rest is on you.

## Running

Open `index.html` in a browser. There is no build step and no dependencies.

## Tests

    node --test

Covers the scoring engine, chart geometry, and the structural integrity of `data/books.js`.

## Deploying

Push to the repository connected to Netlify, or drag the folder onto
<https://app.netlify.com/drop>. `netlify.toml` sets the publish directory and
security headers. No build command.
```

- [ ] **Step 7: Commit**

```bash
git add netlify.toml README.md css/styles.css js/index.js
git commit -m "feat: add reveal animation, responsive rules, deploy config, and README"
```

- [ ] **Step 8: Deploy**

This step requires a Netlify account and is performed by the user, not the agent. Either connect the repository at <https://app.netlify.com> for automatic deploys on push, or drag the project folder onto <https://app.netlify.com/drop> for a one-off deploy.

After deploying, confirm on the live URL: the font loads, the scatter renders, `book.html?id=deliverance` deep-links correctly, and the browser console is clean.

---

## Verification Summary

| Spec requirement | Covered by |
|---|---|
| Eight-axis rubric with published weights | Task 2, Task 8 |
| SMQ formula, 0–100, weights sum to 1 | Task 2 |
| Inverted axes 6 and 7 with published note | Task 2, Task 8 |
| Rubric version and revision history | Task 2, Task 8 |
| Premise Adherence separate from SMQ | Task 1, Task 8 |
| Scores 76 / 57 / 42 / 40, field mean 54 | Task 2 |
| *Deliverance* outranking *Cherry*, confessed | Task 8 |
| Masthead and volume counts | Task 3 |
| Currently Under Review with em-dash axes | Task 3 |
| Standings table with bars and chips | Task 4 |
| Scatter with four labelled quadrants | Task 6 |
| Empty *Dry, Silent* quadrant annotation | Task 6 |
| Radar small multiples | Task 7 |
| Methodology with weights and marginalia | Task 8 |
| Per-book detail pages with 32 committee notes | Task 1, Task 9 |
| Query-param routing, deep-linkable | Task 9 |
| Swiss editorial styling, Archivo, mono figures | Task 3 |
| Alarming red reserved for violations and SMQ | Task 3, Task 4 |
| Microfiche dark mode | Task 3, Task 10 |
| Transform/opacity motion, reduced-motion off | Task 10 |
| Charts `aria-hidden` with table equivalents | Tasks 4, 6, 7, 9 |
| Responsive 320–1440, no overflow | Task 10 |
| Under 80kb JS / 15kb CSS | Task 10 (no dependencies at any point) |
| Netlify deploy | Task 10 |
