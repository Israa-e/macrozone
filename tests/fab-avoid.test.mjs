import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './helpers.mjs';

const m = await load('utils/fabAvoid');
const fab = { x: 330, y: 760, width: 56, height: 56 };
const mascotUnder = { x: 300, y: 740, width: 104, height: 104 };
const mascotAbove = { x: 300, y: 500, width: 104, height: 104 };

test('rectsOverlap: overlapping, touching, separate and empty boxes', () => {
  assert.equal(m.rectsOverlap(fab, mascotUnder), true);
  assert.equal(m.rectsOverlap(fab, mascotAbove), false);
  assert.equal(m.rectsOverlap(fab, { x: 330, y: 704, width: 56, height: 56 }), false); // just touching
  assert.equal(m.rectsOverlap(fab, { x: 330, y: 704, width: 56, height: 56 }, 4), true); // within the padding
  assert.equal(m.rectsOverlap(fab, { x: 0, y: 0, width: 0, height: 0 }), false); // not measured yet
});

test('the + button is covered only while it sits on a registered mascot, and recovers when it moves away', () => {
  m.resetFabAvoid();
  let changes = 0;
  const off = m.subscribeFabCovered(() => changes++);
  assert.equal(m.isFabCovered(), false);
  m.setFabRect(fab);
  m.setAvoidZone('promo', mascotAbove);
  assert.equal(m.isFabCovered(), false);
  m.setAvoidZone('promo', mascotUnder); // scrolled under the button
  assert.equal(m.isFabCovered(), true);
  m.setAvoidZone('promo', mascotUnder); // same state again: no extra notification
  assert.equal(changes, 1);
  m.setAvoidZone('promo', mascotAbove); // scrolled past
  assert.equal(m.isFabCovered(), false);
  m.setAvoidZone('promo', mascotUnder);
  m.setAvoidZone('promo', null); // screen blurred or unmounted
  assert.equal(m.isFabCovered(), false);
  m.setAvoidZone('promo', mascotUnder);
  m.setFabRect(null); // button not shown on this tab
  assert.equal(m.isFabCovered(), false);
  off();
  m.resetFabAvoid();
});

test('a second screen with the same kind of card cannot hide the button on this one', () => {
  m.resetFabAvoid();
  m.setFabRect(fab);
  m.setAvoidZone('home-promo', mascotAbove);
  m.setAvoidZone('add-meal-promo', mascotUnder);
  assert.equal(m.isFabCovered(), true); // any zone under the button counts...
  m.setAvoidZone('add-meal-promo', null); // ...which is why a blurred screen must remove its zone (ScanPromo does)
  assert.equal(m.isFabCovered(), false);
  m.resetFabAvoid();
});
