/** Subsequence match scored as the editor scores it: prefix, humps and separators count more, gaps and a late start less. */
export function fuzzy(pattern, word) {
  const swap = (k) => pattern.slice(0, k) + pattern[k + 1] + pattern[k] + pattern.slice(k + 2);
  let best = score(pattern, word);
  if (!best && pattern.length >= 3)
    for (let k = 1; k < Math.min(7, pattern.length - 1); k++) {
      const other = score(swap(k), word);
      if (other && (!best || other.n - 3 > best.n)) best = { n: other.n - 3, at: other.at };
    }
  return best;
}

function score(pattern, word) {
  const low = pattern.toLowerCase(),
    wordLow = word.toLowerCase(),
    memo = new Map();
  if (pattern.length > word.length) return null;
  const gap = (n) => /[-_. /\\'":$]/.test(wordLow[n] ?? "");
  const hump = (n) => n >= 0 && word[n] !== wordLow[n];
  const point = (p, w) =>
    w === p || (hump(w) && !hump(w - 1)) ? (pattern[p] === word[w] ? 7 : 5) : gap(w) || gap(w - 1) ? 5 : 1;
  const walk = (p, from) => {
    if (p === low.length) return { n: 0, at: [] };
    const key = p * 1000 + from;
    if (memo.has(key)) return memo.get(key);
    let best = null;
    for (let w = wordLow.indexOf(low[p], from); w >= 0; w = wordLow.indexOf(low[p], w + 1)) {
      const s = point(p, w);
      if (!p && s === 1) continue;
      const rest = walk(p + 1, w + 1);
      if (!rest) break;
      const skipped = w - from;
      const n = s + (s > 1 ? 1 : 0) + rest.n - (p ? (skipped ? 4 + skipped : 0) : Math.min(9, skipped * 3));
      if (!best || n > best.n) best = { n, at: [w, ...rest.at] };
    }
    memo.set(key, best);
    return best;
  };
  return walk(0, 0);
}
