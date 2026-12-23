// Daily seed: same date -> same run for everyone. Pure; caller supplies the date.
export function dailySeed(y, m, d) {
  let h = 2166136261;
  for (const v of [y, m, d]) { h ^= v; h = Math.imul(h, 16777619) >>> 0; h ^= h >>> 13; }
  return (h % 99999) + 1;
}
export function dailyKey(y, m, d) { return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
