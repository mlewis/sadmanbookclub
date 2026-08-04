(function () {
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
})();
