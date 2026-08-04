const { test } = require('node:test');
const assert = require('node:assert/strict');
const DOM = require('../js/dom.js');

test('rulingModifier converts a ruling into its chip class suffix', () => {
  assert.equal(DOM.rulingModifier('ADHERENT'), 'adherent');
  assert.equal(DOM.rulingModifier('PENDING'), 'pending');
  assert.equal(DOM.rulingModifier('PARTIAL'), 'partial');
  // The class .chip--premise-violation in css/styles.css depends on this exact output.
  assert.equal(DOM.rulingModifier('PREMISE VIOLATION'), 'premise-violation');
});

test('dom exposes the helpers both page scripts destructure', () => {
  ['el', 'setText', 'rulingModifier', 'bar'].forEach((name) => {
    assert.equal(typeof DOM[name], 'function', `DOM.${name} is missing`);
  });
});
