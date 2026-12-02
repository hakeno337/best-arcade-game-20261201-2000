// Seeded RNG (mulberry32) so staged screenshots and the self-test are
// deterministic: same seed, same reef, same frame.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) {
      return min + (max - min) * next();
    },
    int(min, max) {
      return Math.floor(min + (max - min + 1) * next());
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // Weighted pick over {key: weight} — used by the wave spawn table.
    weighted(table) {
      let total = 0;
      for (const k in table) total += table[k];
      let roll = next() * total;
      for (const k in table) {
        roll -= table[k];
        if (roll <= 0) return k;
      }
      return Object.keys(table)[0];
    },
  };
}
