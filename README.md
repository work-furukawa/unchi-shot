# うんちシュート

八方から迫るうんちを、中央の砲台からスッポンで撃ちまくる暇つぶしWebゲームです。1回1〜3分で遊べます。

### ▶ [今すぐ遊ぶ](https://work-furukawa.github.io/unchi-shot/)

https://work-furukawa.github.io/unchi-shot/

| <img src="img/icon-pc.svg" width="72" alt=""> | <img src="img/icon-phone.svg" width="72" alt=""> |
|:---:|:---:|
| PC | スマホ |

インストールも登録も不要で、ブラウザで開くだけで遊べます。

## 遊び方

- 画面をタップ／クリックすると、その方向へ1発飛びます。連打した分だけ撃てます。
- 小は1発で1点、中は2発で2点、大は3発で3点です。
- 砲台に3回ぶつかるとゲームオーバーです。
- 「設定」で背景（集中線、宇宙、草原、トイレ）と砲台（スッポン砲、UFO、戦車、トイレットペーパー）を選べます。変わるのは見た目だけです。
- 難易度は EASY、NORMAL、HARD、SUPER、HELL の5段階です。
- 最高得点は難易度ごとに、遊んだブラウザの中へ保存されます。
- 右上のボタンかEscキーで一時停止します。

## 開発

ライブラリもビルドも不要です。ES modulesを使うため、ファイルを直接開かず簡易サーバーを使います。

```sh
python3 -m http.server 8000   # http://localhost:8000 を開く
npm test                      # 自動テスト（Node.js 24で確認）
node tools/simulate.js        # 模擬プレイで難易度ごとの平均時間を測る
```

- 難易度や大きさなどの数値: `src/config.js`
- 背景と砲台の絵: `src/backgrounds.js`、`src/turrets.js`
- 描画の重さの計測: `http://localhost:8000/tools/stress.html`
- 設計書: `docs/superpowers/specs/2026-12-22-unchi-shot-design.md`
