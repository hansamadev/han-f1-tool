/**
 * Seeded Pseudo-Random Number Generator (PRNG) using Mulberry32.
 * Ensures the Monte Carlo simulation is 100% reproducible given the same inputs.
 */
export class RandomGenerator {
  private state: number;

  constructor(seed: number) {
    this.state = seed;
  }

  // Returns float between 0 (inclusive) and 1 (exclusive)
  next(): number {
    this.state |= 0;
    this.state = this.state + 0x6D2B79F5 | 0;
    let t = Math.imul(this.state ^ this.state >>> 15, 1 | this.state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

/**
 * Standard Box-Muller transform for Gaussian Generation utilizing our Seeded PRNG.
 */
export function generateGaussianNoise(rng: RandomGenerator, mean: number = 0, stdev: number = 1, maxDeviations: number = 3): number {
  let u = 1 - rng.next(); // Converting [0,1) to (0,1]
  const v = rng.next();
  
  // Math.log(0) avoidance inside Box-Muller
  if (u <= 0.0000001) u = 0.0000001;
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  
  // Bound the z-score strictly
  const boundedZ = Math.max(-maxDeviations, Math.min(maxDeviations, z));
  return boundedZ * stdev + mean;
}
