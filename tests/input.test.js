import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { attachInput } from '../src/input.js';

let target;
let taps;
let detach;
beforeEach(() => {
  target = new EventTarget();
  taps = [];
  detach = attachInput(target, (x, y) => taps.push([x, y]));
});
const down = (props = {}) => Object.assign(
  new Event('pointerdown', { cancelable: true }),
  { pointerType: 'touch', button: 0, clientX: 10, clientY: 20 },
  props,
);

test('指ごとの pointerdown が1発ずつ', () => {
  target.dispatchEvent(down({ pointerId: 1 })); target.dispatchEvent(down({ pointerId: 2, clientX: 30 }));
  assert.deepEqual(taps, [[10, 20], [30, 20]]);
});
test('右クリックと中クリックは撃たない', () => {
  for (const button of [1, 2]) target.dispatchEvent(down({ pointerType: 'mouse', button }));
  assert.deepEqual(taps, []);
});
test('長押しメニューを出さない', () => {
  const e = new Event('contextmenu', { cancelable: true });
  target.dispatchEvent(e); assert.equal(e.defaultPrevented, true);
});
test('detach の後は反応しない', () => {
  detach(); target.dispatchEvent(down()); assert.deepEqual(taps, []);
});
