// The farmer: he never stops walking, and the gap between him and the
// turkey is the run's real health bar. Stumbles close the gap, corn opens
// it, and time slowly opens it — until the gap hits zero and he grabs the
// turkey. Pure state, no drawing, no input.

import { RUN } from './config.js';

export function createFarmer() {
  return {
    gap: RUN.farmerStartGap,
    walkTime: 0,
    close: false, // true while the gap is under a turkey-length: the danger zone
    spottedAt: -10, // time of the last SPOTTED warning, so it is not spammed

    get caught() {
      return this.gap <= RUN.farmerCatchGap;
    },

    update(dt, now) {
      this.walkTime += dt;
      this.gap += RUN.gapDriftPerSec * dt;
      this.close = this.gap < 150;
      if (this.close && now - this.spottedAt > 2.5) {
        this.spottedAt = now;
        return 'spotted';
      }
      return null;
    },

    onStumble() {
      this.gap -= RUN.stumbleClosesGap;
      if (this.gap < 0) this.gap = 0;
    },

    onCorn() {
      this.gap += RUN.cornOpensGap;
      if (this.gap > 420) this.gap = 420;
    },
  };
}
