// Seeded randomness for Ashen Sigil. Every run is fully determined by its seed:
// the same seed always builds the same tower map, the same enemy intents and the
// same card rewards, so a run can be shared or retried exactly (?seed=12345).

/** Hash any string/number seed into a 32-bit integer (xmur3-style). */
export function hashSeed(seed) {
  let h = 1779033703 ^ String(seed).length;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** A small fast PRNG (mulberry32) with the helpers the game needs. */
export class SeededRandom {
  constructor(seed) {
    this.state = hashSeed(seed) || 1;
  }
  nextFloat() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Integer in [min, max], both ends included. */
  nextInt(min, max) {
    return min + Math.floor(this.nextFloat() * (max - min + 1));
  }
  chance(probability) {
    return this.nextFloat() < probability;
  }
  pick(list) {
    return list[Math.floor(this.nextFloat() * list.length)];
  }
  /** Weighted pick from [[value, weight], ...]. */
  pickWeighted(pairs) {
    const total = pairs.reduce((sum, [, w]) => sum + w, 0);
    let roll = this.nextFloat() * total;
    for (const [value, weight] of pairs) {
      roll -= weight;
      if (roll <= 0) return value;
    }
    return pairs[pairs.length - 1][0];
  }
  shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.nextFloat() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  /** Draw `count` distinct items from a list. */
  sample(list, count) {
    return this.shuffle(list).slice(0, Math.min(count, list.length));
  }
}

/** Read the run seed from the URL (?seed=...), or invent one. */
export function seedFromUrl() {
  const params = new URLSearchParams(location.search);
  const given = params.get('seed');
  if (given !== null && given !== '') return given;
  return String(Math.floor(Math.random() * 900000) + 100000);
}
