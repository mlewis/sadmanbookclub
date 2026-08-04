const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

// The order these are loaded by <script> tags in index.html and book.html.
const SCRIPTS = ['data/books.js', 'js/smq.js', 'js/charts.js', 'js/dom.js'];

function loadIntoSharedScope() {
  const context = vm.createContext({});
  SCRIPTS.forEach((file) => {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(source, context, { filename: file });
  });
  return context;
}

test('every module loads into one shared global scope, the way a browser loads them', () => {
  // Node's require() gives each file its own scope, so the rest of the suite cannot
  // catch a top-level identifier collision between two classic scripts. This can.
  assert.doesNotThrow(loadIntoSharedScope);
});

test('the browser globals are all published', () => {
  const context = loadIntoSharedScope();
  ['DATA', 'SMQ', 'CHARTS', 'DOM'].forEach((namespace) => {
    assert.equal(typeof context[namespace], 'object', `globalThis.${namespace} is missing in the browser`);
  });
});

test('the browser globals expose the members the pages call', () => {
  const context = loadIntoSharedScope();
  assert.equal(context.DATA.BOOKS.length, 5);
  assert.equal(context.SMQ.AXES.length, 8);
  assert.equal(context.SMQ.rankBooks(context.DATA.BOOKS).length, 4);
  assert.equal(typeof context.CHARTS.scatterCoords, 'function');
  assert.equal(typeof context.CHARTS.radarPoints, 'function');
  assert.equal(typeof context.DOM.el, 'function');
  assert.equal(typeof context.DOM.setText, 'function');
  assert.equal(typeof context.DOM.rulingModifier, 'function');
});

test('no module leaks an internal binding into the shared scope', () => {
  const context = loadIntoSharedScope();
  // Only the four namespaces should be added. Internals like EXPORTS, AXES, BOOKS
  // and round2 must stay private, or a future module could collide with them again.
  ['EXPORTS', 'BOOKS', 'AXES', 'round2', 'el', 'setText', 'rulingModifier'].forEach((leaked) => {
    assert.equal(context[leaked], undefined, `${leaked} leaked into the global scope`);
  });
});
