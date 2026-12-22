# うんちシュート Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** タップ/クリックでスッポンを撃ち、八方から迫るうんちを倒して自己ベストを狙う、PC・スマホ両対応のWebゲームを作る。

**Architecture:** DOMに触れない「ルール」が状態を1/60秒ずつ進め、出来事（イベント）を返す。描画・演出・音はその状態と出来事だけを受け取る。`main.js` が画面切り替え、入力、保存、ループをつなぐ。

**Tech Stack:** HTML、CSS、JavaScript（ES modules）、Canvas 2D、Web Audio API、Node標準テスト（`node --test`）

**Spec:** `docs/superpowers/specs/2026-12-22-unchi-shot-design.md`

## Global Constraints

- 実行時も開発時も外部依存なし、ビルドなし。画像・音声・Webフォントは使わない。
- 参照はすべて相対パス（GitHub Pagesにそのまま置けること）。
- 論理座標: 短辺が常に400。**原点は砲台の中心**、x右、y下。描画倍率（devicePixelRatio）は最大2。
- 対象: 最近のChrome、Safari、Edge、Firefox、iOS Safari、Android Chrome。
- 表示は日本語、難易度名は英字。タイトルは「うんちシュート」。
- 見た目の基準は `docs/superpowers/specs/assets/2026-12-22-visual-style-mockup.html` の `comic`。寸法は300幅の見本なので400/300倍する。速さは設計書の数値を優先する。
- ゲームの数値は `src/config.js` だけに置く。
- コミットは作業ブランチ `feat/game` に行い、末尾に `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` を付ける。

## Review Focus

1. 難易度ボタンを押した直後のSpace/Enter: 隠れたボタンにフォーカスが残り、プレイ中に再スタートしてはならない（Task 7）
2. プレイ中の画面回転: 敵の位置が飛ばず、回転後もタップした方向へ撃てる（Task 1、2）
3. スマホ横持ち（844×390）: タイトルの5難易度と結果画面のボタンがすべて届く（Task 7）
4. 壊れた保存値（`"abc"`、`-5`、`1.5`、`Infinity`、`null`）: 0として扱い、起動できる（Task 4）
5. 右クリック、一時停止ボタンのタップ: 弾が出ない（Task 6、7）

## ファイル構成

| ファイル | 責務 |
|---|---|
| `index.html`, `style.css` | 画面の骨組みと、HTMLで重ねるボタン・文字 |
| `src/config.js` | すべてのゲーム数値 |
| `src/view.js` | 画面サイズと論理座標の変換 |
| `src/rules.js` | ゲームのルール |
| `src/loop.js` | 固定時間刻みの計算 |
| `src/storage.js` | 最高得点と音設定 |
| `src/effects.js` | 破片、擬音、揺れの状態 |
| `src/sprites.js` | うんち、砲台、弾、背景の絵 |
| `src/renderer.js` | 1コマの描画 |
| `src/audio.js` | 効果音の生成 |
| `src/input.js` | ポインター入力 |
| `src/main.js` | 画面切り替えと全体の接続 |
| `tools/simulate.js` | 模擬プレイ |
| `tools/stress.html` | 描画負荷の計測 |
| `tests/*.test.js` | 自動テスト |

---

### Task 1: 土台、設定、座標変換

**Files:** Create: `package.json`, `.gitignore`, `src/config.js`, `src/view.js`, `src/loop.js` / Test: `tests/view.test.js`, `tests/loop.test.js`

**Interfaces:**
- Produces（config）:
  - `FOES: {1,2,3 → {points, radius, speedMul}}`（キーは種類＝初期HP。1小、2中、3大）
  - `DIFFICULTIES: Array<{id, label, speed0, speedGrow, rate0, rateGrow, targetSec}>`（easy, normal, hard, super, hellの順。値は設計書5節の表）
  - `TURRET_R=37, BULLET_R=12, BULLET_SPEED=900, LIVES=3, DEAD_ZONE=10, MAX_FOES=60, FIRST_SPAWN=0.5, SPAWN_JITTER=0.2, STEP=1/60, MAX_FRAME=0.1`
  - `MIX_START=[70,25,5], MIX_END=[40,35,25], MIX_SECONDS=90`
- Produces（view）: `makeView(cssW, cssH) → {w, h, scale}`（w,hは論理サイズ、scaleは1論理単位あたりのCSSピクセル）、`toWorld(view, cssX, cssY) → {x, y}`
- Produces（loop）: `takeSteps(acc, dt) → {steps, acc}`

- [ ] **Step 1:** `feat/game` ブランチを作る。`package.json` は `{"name":"unchi-shot","private":true,"type":"module","scripts":{"test":"node --test"}}`、`.gitignore` は `.superpowers/`、`.playwright-mcp/`、`.DS_Store`。
- [ ] **Step 2: 失敗するテストを書く**

```js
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
test('takeSteps: 端数を持ち越す', () => {
  const r = takeSteps(0, 0.025);
  assert.equal(r.steps, 1);
  assert.ok(Math.abs(r.acc - (0.025 - 1 / 60)) < 1e-9);
});
test('takeSteps: 長い停止は0.1秒分だけ進む', () => {
  assert.equal(takeSteps(0, 30).steps, 6);
});
```

- [ ] **Step 3:** `npm test` → モジュールがなく FAIL
- [ ] **Step 4:** 3ファイルを実装する。`takeSteps` は `dt` を0〜`MAX_FRAME` に収めてから加算し、浮動小数点の誤差で6が5にならないよう `1e-9` の余裕を持たせる。
- [ ] **Step 5:** `npm test` → 全件 PASS
- [ ] **Step 6:** コミット `feat: 設定と座標変換を追加`

---

### Task 2: ルール

**Files:** Create: `src/rules.js` / Test: `tests/rules.test.js`

**Interfaces:**
- Consumes: Task 1の `config.js`
- Produces:
  - `createGame({difficultyId, view, rng}) → Game`
  - `Game = {difficulty, view, rng, t, lives, score, over, aim, foes, bullets, spawnIn, nextId}`
  - `Foe = {id, type, hp, x, y, bornAt}`、`Bullet = {x, y, angle}`（角度はラジアン、`aim` の初期値は `-Math.PI/2`）
  - `fire(game, x, y) → Event[]`、`step(game) → Event[]`（`STEP` 秒進める）、`resize(game, view) → void`
  - `foeRadius(foe) → number`（`FOES[foe.hp].radius`）、`baseSpeed(difficulty, t)`、`spawnRate(difficulty, t)`、`typeWeights(t) → [小,中,大]`
  - `Event` は次のいずれか: `{type:'shot', angle}`、`{type:'hit', id, x, y, foeType, hpLeft}`、`{type:'kill', x, y, foeType, points}`、`{type:'damage', x, y, livesLeft}`、`{type:'gameover', score}`

- [ ] **Step 1: 失敗するテストを書く。** 補助関数 `game(over = {})` は、easy、400×800、固定シードの乱数、`spawnIn: Infinity` で敵が湧かない状態を作り、`over` で上書きする。`foe(type, x, y)` は敵を作る。`run(g, seconds)` は `step` を繰り返し、出来事をまとめて返す。

```js
for (const type of [1, 2, 3]) test(`種類${type}は${type}発で倒れ${type}点`, () => {
  const g = game({ foes: [foe(type, 0, -150)] });
  for (let i = 1; i <= type; i++) {
    assert.equal(g.score, 0);
    fire(g, 0, -100);
    run(g, 0.3);
  }
  assert.equal(g.foes.length, 0);
  assert.equal(g.score, type);
});
test('当たるたびに縮み、速度は元の種類のまま', () => {
  const g = game({ foes: [foe(3, 0, -300)] });
  fire(g, 0, -100); run(g, 0.4);
  assert.equal(foeRadius(g.foes[0]), 33);
  const y = g.foes[0].y; step(g);
  assert.ok(Math.abs(g.foes[0].y - y - baseSpeed(g.difficulty, g.t) * 0.8 / 60) < 1e-6);
});
test('重なった敵は手前の1体だけに当たる', () => {
  const g = game({ foes: [foe(1, 0, -200), foe(1, 0, -160)] });
  fire(g, 0, -100); run(g, 0.4);
  assert.deepEqual(g.foes.map(f => f.y < -170), [true]);
});
test('1ステップの移動の途中にいる敵をすり抜けない', () => {
  // 半径の合計35をかすめる位置。始点・終点だけの判定では外れる
  const g = game({ foes: [foe(1, 34.9, -157.5)], bullets: [{ x: 0, y: -150, angle: -Math.PI / 2 }] });
  assert.equal(step(g).filter(e => e.type === 'kill').length, 1);
});
test('連続5発は5発とも出る', () => {
  const g = game(); for (let i = 0; i < 5; i++) fire(g, 100, 0);
  assert.equal(g.bullets.length, 5);
});
test('中心付近のタップは直前の向き、最初は真上', () => {
  const g = game();
  assert.equal(fire(g, 3, 3)[0].angle, -Math.PI / 2);
  fire(g, 100, 0);
  assert.equal(fire(g, -3, 0)[0].angle, 0);
});
test('3回ぶつかると終了し、得点は入らない', () => {
  const g = game({ foes: [foe(1, 50, 0), foe(2, -60, 0), foe(3, 0, 70), foe(1, 0, -50)] });
  const ev = run(g, 1);
  assert.equal(g.lives, 0); assert.equal(g.over, true); assert.equal(g.score, 0);
  assert.equal(ev.filter(e => e.type === 'gameover').length, 1);
  assert.deepEqual(fire(g, 100, 0), []); assert.deepEqual(step(g), []);
});
test('同じステップなら命中が衝突より先', () => {
  const g = game({ foes: [foe(1, 0, -60.5)], bullets: [{ x: 0, y: -30, angle: -Math.PI / 2 }] });
  step(g);
  assert.equal(g.lives, 3); assert.equal(g.score, 1);
});
test('速度と出現数は時間とともに増える', () => {
  for (const d of DIFFICULTIES) {
    assert.ok(baseSpeed(d, 60) > baseSpeed(d, 0)); assert.ok(spawnRate(d, 60) > spawnRate(d, 0));
  }
});
test('難しいほど速く、多い', () => {
  for (const t of [0, 60, 120]) for (let i = 1; i < DIFFICULTIES.length; i++) {
    assert.ok(baseSpeed(DIFFICULTIES[i], t) > baseSpeed(DIFFICULTIES[i - 1], t));
    assert.ok(spawnRate(DIFFICULTIES[i], t) > spawnRate(DIFFICULTIES[i - 1], t));
  }
});
test('種類の割合', () => {
  assert.deepEqual(typeWeights(0), [70, 25, 5]);
  assert.deepEqual(typeWeights(45), [55, 30, 15]);
  assert.deepEqual(typeWeights(500), [40, 35, 25]);
});
test('最初の敵は0.5秒後に画面のすぐ外へ出る', () => {
  const g = createGame({ difficultyId: 'easy', view: makeView(400, 800), rng: seeded(1) });
  run(g, 0.45); assert.equal(g.foes.length, 0);
  run(g, 0.1); assert.equal(g.foes.length, 1);
  const f = g.foes[0], r = foeRadius(f);
  assert.ok(Math.abs(f.x) > 200 + r - 6 || Math.abs(f.y) > 400 + r - 6);
});
test('同時60体を超えない', () => {
  const g = game({ spawnIn: 0, foes: Array.from({ length: 60 }, () => foe(1, 0, -5000)) });
  run(g, 1); assert.equal(g.foes.length, 60);
});
test('画面を回転しても敵の相対位置は変わらない', () => {
  const g = game({ foes: [foe(1, 0, -350)] });
  resize(g, makeView(800, 400));
  assert.deepEqual([g.foes[0].x, g.foes[0].y], [0, -350]);
  assert.equal(g.view.w, 800);
});
```

- [ ] **Step 2:** `npm test` → `rules.js` がなく FAIL
- [ ] **Step 3: `src/rules.js` を実装する。** `step` の順序は、時刻 → 出現 → 敵の移動 → 弾の線分判定 → 砲台との衝突（中心距離 ≤ 敵半径+37）→ 画面外の弾の削除。
  - 弾は、移動線分に最初に入る敵を選ぶ（線分上の進入位置が最小。同じなら弾の始点に近い敵）。
  - 出現方向は0〜2πの一様乱数。距離は、その方向の画面端に敵の半径を足した位置 `min((w/2+r)/|cos|, (h/2+r)/|sin|)`。
  - 次の出現までは `1/spawnRate × (1±0.2)`。60体のときは空くまで待つ。
- [ ] **Step 4:** `npm test` → 全件 PASS
- [ ] **Step 5:** コミット `feat: ゲームのルールを追加`

---

### Task 3: 模擬プレイと難易度調整

**Files:** Create: `tools/simulate.js`, `tests/balance.test.js` / Modify: `src/config.js`、設計書5節の表

**Interfaces:**
- Consumes: Task 1、2
- Produces: `simulate({difficultyId, shotsPerSec, seed, view}) → 生存秒数`、`averageSeconds(difficultyId, shotsPerSec, runs) → number`。直接実行すると、毎秒3.5発と6発の平均を難易度別に表示する

模擬プレイヤー: 敵が画面に入って0.3秒後から狙える。砲台に最も早く着く敵を狙い、すでにHP分の弾を向けた敵は、弾が消えるまで後回しにする。狙いの誤差は、敵の位置で標準偏差8の正規分布。シードは0から99、画面は400×866と711×400を交互に使う。600秒で打ち切る。

- [ ] **Step 1: 失敗するテストを書く**

```js
test('平均時間が目標の±15%で、難しいほど短い', () => {
  const avg = DIFFICULTIES.map(d => averageSeconds(d.id, 3.5, 100));
  DIFFICULTIES.forEach((d, i) => assert.ok(Math.abs(avg[i] - d.targetSec) <= d.targetSec * 0.15, `${d.id}: ${avg[i]}`));
  for (let i = 1; i < avg.length; i++) assert.ok(avg[i] < avg[i - 1]);
});
```

- [ ] **Step 2:** `npm test` → `simulate.js` がなく FAIL
- [ ] **Step 3:** 模擬プレイを実装し、`node tools/simulate.js` で現状の値を見る。
- [ ] **Step 4:** テストが通るまで `DIFFICULTIES` の出現数を先に、足りなければ速度を調整する。Task 2の「難しいほど速く、多い」は維持する。テストの目標値や模擬プレイヤーは変えない。
- [ ] **Step 5:** `npm test` → 全件 PASS。設計書の表を最終値に直し、毎秒6発の結果も5節に記録する。
- [ ] **Step 6:** コミット `feat: 模擬プレイで難易度を調整`

---

### Task 4: 保存

**Files:** Create: `src/storage.js` / Test: `tests/storage.test.js`

**Interfaces:**
- Produces: `createStore(backend) → {getBest(id): number, submit(id, score): boolean, getSound(): boolean, setSound(on): void}`。`backend` は `localStorage` 互換または `null`。`submit` は新記録なら保存して `true`。キーは `unchi-shot:best:<id>` と `unchi-shot:sound`（`"on"`/`"off"`）

- [ ] **Step 1: 失敗するテストを書く。** `fake(init)` はMapを使った偽の保存先。

```js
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
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** 実装する。`localStorage` は参照しただけで例外になる環境があるため、取得は `main.js` 側で `try` に入れ、失敗時は `null` を渡す。
- [ ] **Step 4:** `npm test` → 全件 PASS
- [ ] **Step 5:** コミット `feat: 最高得点と音設定の保存を追加`

---

### Task 5: 絵と演出

**Files:** Create: `src/effects.js`, `src/sprites.js`, `src/renderer.js`, `tools/stress.html` / Test: `tests/effects.test.js`

**Interfaces:**
- Consumes: Task 1、2の `Game`、`Event`、`foeRadius`
- Produces:
  - `createEffects({rng, reducedMotion}) → fx`（`fx.bits`, `fx.words`, `fx.shake`（秒）, `fx.kick`, `fx.flash: Map<敵のid, 残り秒>`）、`applyEvents(fx, events, game) → void`、`updateEffects(fx, dt) → void`
  - `createRenderer(canvas) → {resize(cssW, cssH): View, draw(game, fx, timeSec, {reducedMotion}): void}`
  - `drawPoop(ctx, x, y, r, hp, time, flash) → void`（タイトル画面でも使う）

- [ ] **Step 1: 失敗するテストを書く。** `kill` は `{type:'kill', x:0, y:-100, foeType:1, points:1}`、`damage` は `{type:'damage', x:0, y:-40, livesLeft:2}`、`g` は敵のいない `Game`。

```js
test('破片300、擬音6を超えない', () => {
  const fx = createEffects({ rng: Math.random, reducedMotion: false });
  applyEvents(fx, Array(100).fill(kill), g);
  assert.ok(fx.bits.length <= 300); assert.ok(fx.words.length <= 6);
});
test('撃破と被弾の擬音', () => {
  const fx = createEffects({ rng: () => 0, reducedMotion: false });
  applyEvents(fx, [kill, damage], g);
  assert.deepEqual(fx.words.map(w => w.text), ['ブリッ!', 'ベチャッ!']);
  assert.ok(fx.shake > 0);
});
test('動きを減らす設定では揺れない', () => {
  const fx = createEffects({ rng: () => 0, reducedMotion: true });
  applyEvents(fx, [damage], g); assert.equal(fx.shake, 0);
});
test('演出は1.5秒で消える', () => {
  const fx = createEffects({ rng: Math.random, reducedMotion: false });
  applyEvents(fx, [kill, damage], g);
  for (let i = 0; i < 90; i++) updateEffects(fx, 1 / 60);
  assert.equal(fx.bits.length + fx.words.length, 0); assert.equal(fx.shake, 0);
});
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** `effects.js` を実装する。上限を超えたら古いものから捨てる。破片は撃破22、命中6、寿命0.7秒。擬音は `ブリッ!`、`ドバッ!`、`スポーン!`、`ブボッ!`、`プリリッ!` から選び、0.8秒。揺れは0.25秒。
- [ ] **Step 4:** `npm test` → 全件 PASS
- [ ] **Step 5:** `sprites.js` と `renderer.js` を、見本の `poop`、`backdrop`、`cannon`、`shot` のcomic部分から移植する。描く順は背景、破片、弾、砲台、うんち、擬音。擬音は画面内に収める。背景は回転する集中線を画面の対角線まで伸ばし、網点は画面サイズが変わったときだけ別のCanvasに描いて使い回す。得点とライフはHTML側（Task 7）。
- [ ] **Step 6:** `tools/stress.html` を作る。敵60体、破片300個、擬音6個を1280×800で300コマ描き、`draw` と `updateEffects` の平均ミリ秒を画面と `document.title` に出す。
- [ ] **Step 7:** `python3 -m http.server 8000` を起動し、ブラウザで `/tools/stress.html` を開く → 平均8ミリ秒以内。画像を撮り、見本のCと見比べる。
- [ ] **Step 8:** コミット `feat: マンガ風の絵と演出を追加`

---

### Task 6: 入力と音

**Files:** Create: `src/input.js`, `src/audio.js` / Test: `tests/input.test.js`, `tests/audio.test.js`

**Interfaces:**
- Produces:
  - `attachInput(target, onTap: (cssX, cssY) => void) → detach()`
  - `createAudio(AudioContextClass | undefined) → {unlock(), setEnabled(on), play(name)}`。`name` は `shot | hit | kill | damage | gameover | record`

- [ ] **Step 1: 失敗するテストを書く。** `EventTarget` に、`pointerType`、`button`、`clientX`、`clientY` を付けた `Event` を送る。`down({...})` は既定値 `{pointerType:'touch', button:0, clientX:10, clientY:20}` の `pointerdown`。

```js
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
test('音声に対応しない環境でも例外を出さない', () => {
  const a = createAudio(undefined);
  a.unlock(); a.setEnabled(true); for (const n of ['shot', 'hit', 'kill', 'damage', 'gameover', 'record']) a.play(n);
});
```

- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** `input.js` を実装する。押した瞬間（`pointerdown`）に反応し、`click` は待たない。
- [ ] **Step 4:** `audio.js` を実装する。`AudioContext` は最初の `unlock()` で作り、以後の `unlock()` では停止中なら再開する。全体の後段に `DynamicsCompressorNode` を置き、同時発音は12まで（超えたら新しい音を捨てる）。
  - 発射: 短い「ポン」。正弦波 500→180Hz、0.08秒、小さめ
  - 命中: 「ペチ」。帯域を絞ったノイズ、0.05秒
  - 撃破: 「ブリッ」。のこぎり波 90〜140Hzを25〜35Hzで震わせ、低域フィルターを通す、0.22秒。音程は毎回±20%
  - 被弾: 「ベチャ」。低域ノイズと下降音、0.35秒。音程は毎回±20%
  - ゲームオーバー: 撃破音を引き延ばして下降、0.9秒
  - 新記録: 明るい上昇4音の後に撃破音
- [ ] **Step 5:** `npm test` → 全件 PASS
- [ ] **Step 6:** コミット `feat: 入力と効果音を追加`

---

### Task 7: 画面と全体の接続

**Files:** Create: `index.html`, `style.css`, `src/main.js` / Modify: `README.md`

**Interfaces:**
- Consumes: Task 1〜6のすべて
- Produces: `document.body.dataset.screen` が `title | playing | paused | result`。確認に使うID: `#stage`（canvas）、`#score`、`#lives`、`#pause`、`#resume`、`#quit`、`#retry`、`#to-title`、`#result-score`、`#result-best`、`#new-record`。難易度ボタンは `[data-difficulty]`、音ボタンは `[data-sound]`

画面の動き（設計書7節）:

| きっかけ | 動作 |
|---|---|
| 難易度ボタン | 音を有効化、フォーカスを外す、新しいゲームで `playing` |
| `#pause`、Esc、`visibilitychange`（非表示）、`blur` | `playing` のときだけ `paused` |
| `#resume`、一時停止中のEsc | `playing`。時計を取り直し、停止時間を進めない |
| `#quit` | `title`。記録しない |
| `gameover` | `store.submit`、`result`。ボタンは0.8秒 `disabled` |
| `#retry` / `#to-title` | 同じ難易度で `playing` / `title` |

- [ ] **Step 1:** `index.html` を作る。`lang="ja"`、`viewport-fit=cover` のviewport、相対パスで `style.css` と `src/main.js`。隠れた画面は `hidden` 属性で外し、キーボードのフォーカスも入らないようにする。得点とライフは `pointer-events: none` にし、その上のタップでも撃てるようにする。
- [ ] **Step 2:** `style.css` を作る。Cの色（黄 `#ffd400`、赤 `#ff3b30`、青 `#19b5fe`、墨 `#1b1410`）と太い線。`env(safe-area-inset-*)` を使い、ボタンは高さ44px以上。`#stage` は `touch-action: none`、全体は `user-select: none`、`-webkit-touch-callout: none`、`overscroll-behavior: none`。高さ480px以下では難易度を2列に並べ、入りきらない画面はスクロール可能にする。
- [ ] **Step 3:** `src/main.js` を作る。1コマの順は `takeSteps` → `step` を必要回数 → 出来事を演出・音・画面へ渡す → `updateEffects` → `draw`。タップ時は `fire` をその場で呼ぶ。被弾時に `navigator.vibrate?.(80)`。背景はタイトルでも動かす。`resize` ではレンダラーと進行中のゲームの両方を更新する。
- [ ] **Step 4:** `README.md` に、遊び方、起動方法（`python3 -m http.server 8000` → `http://localhost:8000`）、`npm test`、`node tools/simulate.js` を書く。
- [ ] **Step 5: ブラウザで確認する。** 1280×800、390×844、844×390のそれぞれで画像を撮り、コンソールのエラーが0件であること。
  - タイトルの5難易度、結果画面の2ボタンがすべて画面内にあるか、スクロールで届く
  - 難易度を押した直後にSpaceとEnterを押しても、`#score` と経過が戻らず `playing` のまま
  - 敵を撃つと得点が増える。`#pause` を押しても弾が出ず `paused` になる
  - 一時停止を5秒続けて再開しても、敵の位置が飛ばない
  - プレイ中に390×844から844×390へ変えても続き、タップした方向へ弾が飛ぶ
  - 放置で3回ぶつかると `result`。直後のボタンは無効で、0.8秒後に有効
  - 新記録の表示と、再読み込み後の「ベスト」が正しい。やめた場合は記録されない
  - 音をオフにして再読み込みしてもオフのまま
  - 動きを減らす設定で、集中線の回転と揺れが止まる
- [ ] **Step 6:** `npm test` → 全件 PASS。コミット `feat: 画面をつないで遊べるようにする`

---

### 完了後

依頼者にPCとスマホ実機で試遊してもらい、難易度、音、手触りの感想を受けて `src/config.js` と `src/audio.js` を調整する。PR作成とインターネットへの公開は、依頼を受けてから行う。
