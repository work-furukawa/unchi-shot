import test from 'node:test';
import assert from 'node:assert/strict';
import { createEffects, applyEvents, updateEffects } from '../src/effects.js';

const kill = { type: 'kill', x: 0, y: -100, foeType: 1, points: 1 };
const damage = { type: 'damage', x: 0, y: -40, livesLeft: 2 };

test('破片300、擬音6を超えない', () => {
  const fx = createEffects({ rng: Math.random, reducedMotion: false });
  applyEvents(fx, Array(100).fill(kill));
  assert.ok(fx.bits.length <= 300); assert.ok(fx.words.length <= 6);
});
test('撃破と被弾の擬音', () => {
  const fx = createEffects({ rng: () => 0, reducedMotion: false });
  applyEvents(fx, [kill, damage]);
  assert.deepEqual(fx.words.map(w => w.text), ['ブリッ!', 'ベチャッ!']);
  assert.ok(fx.shake > 0);
});
test('動きを減らす設定では揺れない', () => {
  const fx = createEffects({ rng: () => 0, reducedMotion: true });
  applyEvents(fx, [damage]); assert.equal(fx.shake, 0);
});
test('演出は1.5秒で消える', () => {
  const fx = createEffects({ rng: Math.random, reducedMotion: false });
  applyEvents(fx, [kill, damage]);
  for (let i = 0; i < 90; i++) updateEffects(fx, 1 / 60);
  assert.equal(fx.bits.length + fx.words.length, 0); assert.equal(fx.shake, 0);
});
test('命中した敵だけが短く光る', () => {
  const fx = createEffects({ rng: () => 0, reducedMotion: false });
  applyEvents(fx, [{ type: 'hit', id: 7, x: 0, y: 0, foeType: 2, hpLeft: 1 }]);
  assert.deepEqual([...fx.flash.keys()], [7]);
  for (let i = 0; i < 10; i++) updateEffects(fx, 1 / 60);
  assert.equal(fx.flash.size, 0);
});
