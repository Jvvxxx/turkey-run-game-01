// The world scrolling past the turkey: obstacles, corn, pumpkins, stages
// and the score. Spawning is seeded, collisions are plain rectangles, and
// nothing here touches the canvas or the keyboard.

import { GROUND_Y, OBSTACLES, PHYSICS, RUN, STAGES, VIEW } from './config.js';
import { makeRng, pickWeighted } from './random.js';

export function stageFor(distanceFeet) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distanceFeet >= candidate.from) stage = candidate;
  }
  return stage;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    distance: 0, // feet
    score: 0,
    speed: PHYSICS.runSpeedStart,
    entities: [], // {kind, x, y, w, h, passed, vy, state}
    spawnIn: 420, // px until the next spawn
    groundOffset: 0,
    clouds: Array.from({ length: 5 }, (_, i) => ({
      x: rng() * VIEW.w,
      y: 30 + rng() * 90,
      s: 0.6 + rng() * 0.9,
      v: 12 + rng() * 18,
    })),

    get stage() {
      return stageFor(this.distance);
    },

    spawnNext() {
      const kind = pickWeighted(this.rng, this.stage.spawn);
      const x = VIEW.w + 40;
      if (kind === 'corn' || kind === 'pumpkin') {
        const high = this.rng() < 0.35;
        this.entities.push({
          kind,
          x,
          y: high ? GROUND_Y - 150 : GROUND_Y - 46,
          w: 30,
          h: 34,
          passed: false,
        });
        return;
      }
      const spec = OBSTACLES[kind];
      if (kind === 'knife') {
        // A knife falls from the sky onto a marked spot: the turkey must
        // not be standing under it when it lands.
        const targetX = x + this.rng() * 120;
        this.entities.push({
          kind,
          x: targetX,
          y: -80,
          w: spec.w,
          h: spec.h,
          vy: 0,
          state: 'falling',
          passed: false,
        });
        return;
      }
      // A low branch hangs above the ground with a gap underneath: a
      // running turkey hits it, a sliding turkey passes under it.
      const y = kind === 'branch' ? GROUND_Y - spec.h - 38 : GROUND_Y - spec.h;
      this.entities.push({
        kind,
        x,
        y,
        w: spec.w,
        h: spec.h,
        passed: false,
      });
    },

    // One fixed step. Returns events the game loop turns into sound and
    // score: {type:'corn'|'pumpkin'|'stumble', entity}.
    update(dt, turkey) {
      const events = [];
      this.speed = Math.min(
        PHYSICS.runSpeedMax,
        PHYSICS.runSpeedStart + this.distance * PHYSICS.speedPerFoot,
      );
      const dx = this.speed * dt;
      this.distance += (dx / 50) * 3; // px to feet: the woods sit ~2 min away
      this.score += dx * 0.02 * RUN.footScore;
      this.groundOffset = (this.groundOffset + dx) % 48;
      for (const cloud of this.clouds) {
        cloud.x -= cloud.v * dt;
        if (cloud.x < -90) {
          cloud.x = VIEW.w + 40;
          cloud.y = 30 + this.rng() * 90;
        }
      }

      this.spawnIn -= dx;
      if (this.spawnIn <= 0) {
        this.spawnNext();
        // The gap shrinks as the run speeds up, never below one jump's
        // worth of room: two obstacles closer than that cannot both be
        // jumped, however well the player times it.
        const base = 340 + this.rng() * 260;
        this.spawnIn = Math.max(300, base - this.speed * 0.28);
      }

      const box = turkey.hitbox();
      for (const entity of this.entities) {
        if (entity.kind === 'knife') {
          if (entity.state === 'falling') {
            entity.vy += 2600 * dt;
            entity.y += entity.vy * dt;
            if (entity.y + entity.h >= GROUND_Y) {
              entity.y = GROUND_Y - entity.h;
              entity.state = 'stuck';
              entity.stuckLeft = 0.9;
            }
          } else {
            entity.stuckLeft -= dt;
          }
        }
        // Every entity rides the scrolling world at the same speed, knife
        // included: a stuck knife that crept at half speed arrived later
        // than any jump timed on the run speed, and could not be cleared.
        entity.x -= dx;

        if (entity.passed || entity.x + entity.w < -80) continue;
        const overlap =
          box.x < entity.x + entity.w &&
          box.x + box.w > entity.x &&
          box.y < entity.y + entity.h &&
          box.y + box.h > entity.y;
        if (!overlap) continue;
        if (entity.kind === 'corn' || entity.kind === 'pumpkin') {
          entity.passed = true;
          events.push({ type: entity.kind, entity });
        } else if (turkey.invulnLeft <= 0) {
          entity.passed = true;
          events.push({ type: 'stumble', entity });
        }
      }
      this.entities = this.entities.filter((e) => e.x + e.w > -90);
      return events;
    },
  };
}
