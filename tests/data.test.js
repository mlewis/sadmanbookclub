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
