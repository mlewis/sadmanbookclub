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
