import test from 'node:test';
import assert from 'node:assert/strict';
import { BACKGROUNDS } from '../src/backgrounds.js';
import { TURRETS } from '../src/turrets.js';

// 描画命令を受け流し、save と restore の釣り合いと描画回数だけを数える
function fakeContext() {
  const count = { depth: 0, painted: 0 };
  const ctx = new Proxy({}, {
    get(_, name) {
      if (name === 'save') return () => { count.depth++; };
      if (name === 'restore') return () => { count.depth--; };
      if (name === 'createLinearGradient') return () => ({ addColorStop() {} });
      return () => { if (/^(fill|stroke)/.test(name)) count.painted++; };
    },
    set: () => true,
  });
  return { ctx, count };
}

test('背景と砲台の一覧。先頭が初期の見た目', () => {
  assert.deepEqual(Object.entries(BACKGROUNDS).map(([id, b]) => [id, b.name]),
    [['comic', '集中線'], ['space', '宇宙'], ['meadow', '草原'], ['toilet', 'トイレ']]);
  assert.deepEqual(Object.entries(TURRETS).map(([id, t]) => [id, t.name]),
    [['classic', 'スッポン砲'], ['ufo', 'UFO'], ['tank', '戦車'], ['paper', 'トイレットペーパー']]);
});
for (const [id, bg] of Object.entries(BACKGROUNDS)) test(`背景 ${id} が描け、描画状態を元に戻す`, () => {
  const { ctx, count } = fakeContext();
  bg.under?.(ctx, 400, 866, 1); bg.still(ctx, 400, 866); bg.over?.(ctx, 400, 866, 1);
  assert.equal(count.depth, 0); assert.ok(count.painted > 0);
});
for (const [id, turret] of Object.entries(TURRETS)) test(`砲台 ${id} と弾が描け、描画状態を元に戻す`, () => {
  const { ctx, count } = fakeContext();
  turret.draw(ctx, 1, 5, 1); turret.shot(ctx, 1, 1);
  assert.equal(count.depth, 0); assert.ok(count.painted > 0);
});
