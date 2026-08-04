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

test('withSMQ copies rather than annotating the original book objects', () => {
  SMQ.rankBooks(BOOKS);
  assert.ok(BOOKS.every((book) => !('smq' in book)), 'smq leaked onto a source book object');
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

test('a score of exactly five is assigned downward on both axes', () => {
  // The published methodology states ties are assigned downward. This is the
  // boundary the strict > comparison in quadrantOf actually implements.
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 5, verbal: 5 }), 'dry-silent');
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 6, verbal: 5 }), 'cries-silent');
  assert.equal(SMQ.quadrantOf({ ...flat(0), lachrymosity: 5, verbal: 6 }), 'dry-verbose');
});

test('the Dry, Silent quadrant is still unoccupied', () => {
  const occupied = BOOKS
    .filter((book) => book.scores !== null)
    .map((book) => SMQ.quadrantOf(book.scores));
  assert.ok(!occupied.includes('dry-silent'), 'the committee is no longer alert');
});
