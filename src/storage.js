const bestKey = id => `unchi-shot:best:${id}`;
const SOUND_KEY = 'unchi-shot:sound';

function parseScore(text) {
  const score = /^\d+$/.test(text ?? '') ? Number(text) : 0;
  return Number.isSafeInteger(score) ? score : 0;
}

// 最高得点と音の設定。backend は localStorage 互換、または null。
// 保存に失敗しても、ページを閉じるまでは memory の値で遊べる。
export function createStore(backend) {
  const memory = new Map();

  function readSaved(key) {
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

  // 別のタブがより高い記録を出していることもあるので、両方を見て高いほうを使う
  const getBest = id => {
    const key = bestKey(id);
    return Math.max(parseScore(memory.get(key)), parseScore(readSaved(key)));
  };

  const choiceKey = kind => `unchi-shot:${kind}`;

  return {
    getBest,
    // 着せ替えの選択。ids にない値が保存されていたら先頭を使う
    getChoice(kind, ids) {
      const id = memory.get(choiceKey(kind)) ?? readSaved(choiceKey(kind));
      return ids.includes(id) ? id : ids[0];
    },
    setChoice: (kind, id) => write(choiceKey(kind), id),
    submit(id, score) {
      if (score <= getBest(id)) return false;
      write(bestKey(id), String(score));
      return true;
    },
    getSound: () => (memory.get(SOUND_KEY) ?? readSaved(SOUND_KEY)) !== 'off',
    setSound: on => write(SOUND_KEY, on ? 'on' : 'off'),
  };
}
