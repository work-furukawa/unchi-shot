import test from 'node:test';
import assert from 'node:assert/strict';
import { makeView, toWorld } from '../src/view.js';

test('短辺が400になる', () => {
  assert.deepEqual(makeView(400, 800), { w: 400, h: 800, scale: 1 });
  assert.deepEqual(makeView(1600, 800), { w: 800, h: 400, scale: 2 });
});
test('画面中央が原点', () => {
  assert.deepEqual(toWorld(makeView(1600, 800), 800, 400), { x: 0, y: 0 });
  assert.deepEqual(toWorld(makeView(1600, 800), 1000, 400), { x: 100, y: 0 });
});
test('回転後も中央から見た方向が正しい', () => {
  assert.deepEqual(toWorld(makeView(800, 400), 400, 300), { x: 0, y: 100 });
});
