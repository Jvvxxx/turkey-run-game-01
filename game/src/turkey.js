// The player: a turkey with a run cycle, a jump and a slide. Pure physics —
// no canvas, no input, no sound here — so the logic can be tested in Node.

import { GROUND_Y, PHYSICS } from './config.js';

export function createTurkey() {
  const body = { w: 54, h: 58 };
  return {
    x: 180,
    y: GROUND_Y - body.h,
    vy: 0,
    w: body.w,
    h: body.h,
    grounded: true,
    sliding: false,
    slideLeft: 0,
    invulnLeft: 0,
    runTime: 0,
    stumbleFlash: 0,

    get feetY() {
      return this.y + this.h;
    },
    get centerX() {
      return this.x + this.w / 2;
    },

    jump() {
      if (!this.grounded) return false;
      this.vy = PHYSICS.jumpVelocity;
      this.grounded = false;
      this.sliding = false;
      return true;
    },

    cutJump() {
      if (this.vy < 0) this.vy *= PHYSICS.jumpCut;
    },

    slide() {
      if (!this.grounded) return false;
      // Re-sliding while already sliding refreshes the timer, so holding
      // the slide key (or the autopilot) can stay low under a long branch.
      this.sliding = true;
      this.slideLeft = PHYSICS.slideTime;
      return true;
    },

    update(dt, input) {
      this.runTime += dt;
      if (this.invulnLeft > 0) this.invulnLeft -= dt;
      if (this.stumbleFlash > 0) this.stumbleFlash -= dt;

      if (this.sliding) {
        this.slideLeft -= dt;
        if (this.slideLeft <= 0) this.sliding = false;
      }

      if (!this.grounded) {
        this.vy += PHYSICS.gravity * dt;
        this.y += this.vy * dt;
        if (this.feetY >= GROUND_Y) {
          this.y = GROUND_Y - this.h;
          this.vy = 0;
          this.grounded = true;
        }
      }
    },

    // The hitbox shrinks while sliding: low branches pass over the turkey.
    hitbox() {
      if (this.sliding) {
        return { x: this.x + 4, y: this.y + 30, w: this.w - 6, h: this.h - 30 };
      }
      return { x: this.x + 6, y: this.y + 4, w: this.w - 12, h: this.h - 4 };
    },

    stumble(invulnSeconds) {
      this.invulnLeft = invulnSeconds;
      this.stumbleFlash = 0.5;
      this.sliding = false;
    },
  };
}
