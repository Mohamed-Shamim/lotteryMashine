/**
 * Deterministic PRNG using Mulberry32 algorithm.
 */
export class SeededRandom {
  constructor(seed = 123456789) {
    this.seed = seed;
    this.state = seed;
  }

  /**
   * Generates a float between [0, 1) deterministically.
   * @returns {number}
   */
  next() {
    let t = this.state += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Generates an integer between [min, max] inclusive.
   * @param {number} min 
   * @param {number} max 
   * @returns {number}
   */
  nextInt(min, max) {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Generates a random seed string or number.
   * @returns {number}
   */
  static generateSeed() {
    return Math.floor(Math.random() * 100000000);
  }

  /**
   * Creates a standardized draw session config.
   * @param {number|string} [customSeed]
   * @returns {{ drawId: string, timestamp: number, seed: number }}
   */
  static createSession(customSeed) {
    const seed = typeof customSeed === "number" ? customSeed : SeededRandom.generateSeed();
    const timestamp = Date.now();
    const drawId = `draw-${timestamp}-${Math.floor(Math.random() * 1000)}`;

    return {
      drawId,
      timestamp,
      seed,
    };
  }
}
