const bestKey = id => `unchi-shot:best:${id}`;
const SOUND_KEY = 'unchi-shot:sound';

// 最高得点と音の設定。backend は localStorage 互換、または null。
// 保存に失敗しても、ページを閉じるまでは memory の値で遊べる。
export function createStore(backend) {
  const memory = new Map();

  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      return backend?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  function write(key, value) {
    memory.set(key, value);
    try {
      backend?.setItem(key, value);
    } catch {
      // 容量不足やプライベートブラウズなど。memory に残るので続行できる
    }
  }

  const getBest = id => {
    const text = read(bestKey(id));
    const best = /^\d+$/.test(text ?? '') ? Number(text) : 0;
    return Number.isSafeInteger(best) ? best : 0;
  };

  return {
    getBest,
    submit(id, score) {
      if (score <= getBest(id)) return false;
      write(bestKey(id), String(score));
      return true;
    },
    getSound: () => read(SOUND_KEY) !== 'off',
    setSound: on => write(SOUND_KEY, on ? 'on' : 'off'),
  };
}
