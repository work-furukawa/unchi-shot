import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/storage.js';

function fake(init = {}) {
  const map = new Map(Object.entries(init));
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
}

test('最高得点を超えたときだけ新記録', () => {
  const s = createStore(fake());
  assert.equal(s.submit('easy', 0), false);
  assert.equal(s.submit('easy', 5), true);
  assert.equal(s.submit('easy', 5), false);
  assert.equal(s.submit('easy', 4), false);
  assert.equal(s.getBest('easy'), 5); assert.equal(s.getBest('hell'), 0);
});
for (const bad of ['abc', '-5', '1.5', 'Infinity', 'null', '']) test(`壊れた値 "${bad}" は0`, () => {
  assert.equal(createStore(fake({ 'unchi-shot:best:easy': bad })).getBest('easy'), 0);
});
test('保存先が例外を投げても、閉じるまで記録を持つ', () => {
  const boom = () => { throw new Error('denied'); };
  for (const b of [null, { getItem: boom, setItem: boom }]) {
    const s = createStore(b);
    assert.equal(s.submit('easy', 7), true); assert.equal(s.getBest('easy'), 7);
    s.setSound(false); assert.equal(s.getSound(), false);
  }
});
test('音は初期オンで、設定が残る', () => {
  const b = fake(); assert.equal(createStore(b).getSound(), true);
  createStore(b).setSound(false); assert.equal(createStore(b).getSound(), false);
});
test('別のタブが出した、より高い記録を上書きしない', () => {
  const shared = fake();
  const a = createStore(shared);
  const b = createStore(shared);
  a.submit('easy', 10);
  b.submit('easy', 100);
  assert.equal(a.submit('easy', 20), false);
  assert.equal(a.getBest('easy'), 100);
  assert.equal(createStore(shared).getBest('easy'), 100);
});
