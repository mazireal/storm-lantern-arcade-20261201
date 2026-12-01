// A tiny seeded random generator so staged screenshots and replays are deterministic.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      return state / 4294967296;
    },
    range(low, high) {
      return low + this.next() * (high - low);
    },
    int(low, high) {
      return Math.floor(this.range(low, high + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    chance(probability) {
      return this.next() < probability;
    },
  };
}
