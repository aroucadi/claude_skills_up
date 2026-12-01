/**
 * Seeded Property-Based Test Input Generator (src/utils/seededGenerator.js)
 *
 * Implements Repair Cycle 2 Verifier Design Rules:
 *  1a. Controlled Input Invariance: Pass and fail test inputs share the exact same schema,
 *      ancillary fields, and randomized ID format, differing ONLY in the property under test.
 *  1b. Generates >= 200 held-out randomized inputs per verifier from a seeded PRNG
 *      (seeded from current time per run, or `--seed <int>` CLI override for reproducibility).
 */

export function resolveSeed(argv = process.argv.slice(2)) {
  const idx = argv.indexOf('--seed');
  if (idx !== -1 && argv[idx + 1] !== undefined) {
    const parsed = Number(argv[idx + 1]);
    if (Number.isFinite(parsed)) return parsed >>> 0;
  }
  return ((Date.now() & 0xffffffff) ^ ((process.pid & 0xffff) << 16)) >>> 0;
}

export function createSeededRng(seedInput) {
  let state = (Number(seedInput) || 1) >>> 0;
  if (state === 0) state = 0x6d2b79f5;

  function nextUint32() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  function nextFloat() {
    return nextUint32() / 4294967296;
  }

  function nextInt(min, max) {
    return min + (nextUint32() % (max - min + 1));
  }

  function pick(arr) {
    return arr[nextUint32() % arr.length];
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = nextUint32() % (i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function randomHex(len = 8) {
    let out = '';
    const chars = '0123456789abcdef';
    for (let i = 0; i < len; i++) {
      out += chars[nextUint32() & 15];
    }
    return out;
  }

  return {
    seed: state,
    nextUint32,
    nextFloat,
    nextInt,
    pick,
    shuffle,
    randomHex,
  };
}
