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

test('radarRingPoints returns one point per axis at the full radius', () => {
  const ring = CHARTS.radarRingPoints(1);
  assert.equal(ring.length, 8);
  assert.deepEqual(ring[0], { x: 60, y: 14 });
});

test('radarRingPoints scales the ring toward the centre', () => {
  const ring = CHARTS.radarRingPoints(0.5);
  assert.deepEqual(ring[0], { x: 60, y: 37 });
});

test('radarRingPoints at full scale matches a maximum-sadness radarPoints shape', () => {
  // Every axis at its saddest: 10 for normal axes, 0 for the two inverted ones.
  const saddest = {
    lachrymosity: 10, rurality: 10, substance: 10, athleticism: 10,
    maternal: 10, verbal: 0, chronological: 0, hydrological: 10,
  };
  assert.deepEqual(CHARTS.radarPoints(saddest), CHARTS.radarRingPoints(1));
});
