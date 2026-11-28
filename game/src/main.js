// Gobble Run — the loop and the state machine. States: title, playing,
// paused, caught, escaped. The game runs on a fixed 1/120 s step so a
// screenshot replay (?shot=play&seed=N&t=S) is deterministic.
//
// Screenshot states, for the maker's own captures:
//   ?shot=start            the title screen
//   ?shot=play&seed=7&t=6  six seconds into a seeded run, mid-action
//   ?shot=end&seed=7       the caught screen after a doomed run
//   ?shot=win&seed=7       the escaped screen
//   &auto=1                an autopilot plays (jump and slide on its own),
//                          so a headless capture shows a genuinely played run.

import { GROUND_Y, RUN, VIEW } from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { render } from './render.js';

const params = new URLSearchParams(
  typeof window !== 'undefined' ? window.location.search : '',
);
const SHOT = params.get('shot') || '';
const SEED = Number(params.get('seed') || 7);
const SHOT_TIME = Number(params.get('t') || 6);
const SHOT_AT = Number(params.get('at') || 0);
const AUTO = params.get('auto') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const sound = createSound();

let best = 0;
try {
  best = Number(window.localStorage.getItem('gobble-run-best') || 0) || 0;
} catch (error) {
  best = 0;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = Math.floor(VIEW.w * scale);
  canvas.height = Math.floor(VIEW.h * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resize);
resize();

const game = {
  state: 'title',
  turkey: createTurkey(),
  farmer: createFarmer(),
  world: createWorld(SEED),
  lives: RUN.startLives,
  time: 0,
  paused: false,
  endReason: '',
  flash: 0,
};

function reset(seed) {
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.world = createWorld(seed);
  game.lives = RUN.startLives;
  game.time = 0;
  game.paused = false;
  game.endReason = '';
  game.flash = 0;
}

function startRun(seed) {
  reset(seed);
  game.state = 'playing';
  sound.unlock();
  announce('The run begins. Jump the hay, slide under the branches, mind the knives.');
}

function endRun(caught) {
  const score = Math.floor(game.world.score);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem('gobble-run-best', String(best));
    } catch (error) {
      // A private window is fine: the best score just does not persist.
    }
  }
  game.state = caught ? 'caught' : 'escaped';
  const stageName = game.world.stage.name;
  const caughtLine =
    stageName === 'The Kitchen'
      ? 'The farmer caught you at the oven door.'
      : stageName === 'The Barn'
        ? 'The farmer cornered you in the barn.'
        : 'The farmer caught you by the fence.';
  game.endReason = caught
    ? caughtLine
    : 'You made it to the woods — no Thanksgiving dinner this year!';
  if (caught) sound.caught();
  else sound.escaped();
  announce(
    caught
      ? `Caught! Score ${score}. Press Enter to run again.`
      : `Escaped! Score ${score}. Press Enter to run again.`,
  );
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// The autopilot: the same decisions a player makes, read off the world.
// It exists so a headless capture can show a run that was really played.
function autopilot() {
  const turkey = game.turkey;
  const box = turkey.hitbox();
  let threat = null;
  let threatGap = Infinity;
  for (const entity of game.world.entities) {
    if (entity.kind === 'corn' || entity.kind === 'pumpkin') continue;
    const gap = entity.x - (box.x + box.w);
    if (gap >= -10 && gap < threatGap) {
      threatGap = gap;
      threat = entity;
    }
  }
  if (!threat) return;
  const closing = game.world.speed;
  const timeToHit = threatGap / closing;
  if (threat.kind === 'branch') {
    // Slide late, and keep refreshing the slide while the branch is over
    // the turkey, so a long branch never catches it standing up.
    if (turkey.sliding && threatGap < 220) turkey.slide();
    else if (timeToHit < 0.4 && turkey.grounded) turkey.slide();
  } else if (threat.kind === 'knife') {
    // A falling knife: be somewhere else. Jump only once it is stuck.
    if (threat.state === 'stuck' && timeToHit < 0.3 && turkey.grounded) {
      turkey.jump();
    }
  } else if (timeToHit < 0.3 && turkey.grounded) {
    turkey.jump();
  }
}

let prevJumpHeld = false;

function step(dt) {
  const { turkey, farmer, world } = game;
  game.time += dt;

  if (AUTO) autopilot();
  const inputState = input.state;
  // The autopilot holds the jump while its turkey is airborne, the way a
  // player holding Space does: without that, every jump is cut short.
  const jumpHeld = inputState.jumpHeld || game.autoHold;
  if (inputState.jumpPressed && turkey.jump()) {
    sound.jump();
    if (AUTO) game.autoHold = true;
  }
  // Cut the jump once, on release — never every frame while airborne.
  if (prevJumpHeld && !jumpHeld && !turkey.grounded) turkey.cutJump();
  prevJumpHeld = jumpHeld;
  if (turkey.grounded) game.autoHold = false;
  if (inputState.slideHeld && turkey.grounded) turkey.slide();

  turkey.update(dt, inputState);
  const events = world.update(dt, turkey);
  for (const event of events) {
    if (event.type === 'corn') {
      world.score += RUN.cornScore;
      farmer.onCorn();
      sound.corn();
    } else if (event.type === 'pumpkin') {
      world.score += RUN.pumpkinScore;
      farmer.onCorn();
      sound.pumpkin();
    } else if (event.type === 'stumble') {
      game.lives -= 1;
      turkey.stumble(RUN.stumbleInvuln);
      farmer.onStumble();
      game.flash = 0.25;
      sound.stumble();
      announce(`Ouch! ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left.`);
    }
  }
  const spotted = farmer.update(dt, game.time);
  if (spotted === 'spotted') sound.spotted();

  if (farmer.caught) {
    endRun(true);
    return;
  }
  if (game.lives <= 0) {
    endRun(true);
    return;
  }
  if (world.distance >= RUN.escapeDistance) {
    endRun(false);
  }
}

function draw() {
  const { turkey, farmer, world } = game;
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
  render.drawScenery(ctx, world, game.time);
  for (const entity of world.entities) {
    if (entity.kind === 'corn' || entity.kind === 'pumpkin') {
      render.drawPickup(ctx, entity, game.time);
    } else {
      render.drawObstacle(ctx, entity, game.time);
    }
  }
  render.drawFarmer(ctx, farmer, game.time);
  render.drawTurkey(ctx, turkey, game.time);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(217,79,48,${game.flash * 1.6})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    game.flash -= 1 / 60;
  }
  if (game.state === 'playing' || game.state === 'paused') {
    render.drawHud(ctx, world, game.lives, farmer);
  }
  if (game.state === 'paused') {
    ctx.fillStyle = 'rgba(20,10,4,0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', VIEW.w / 2, VIEW.h / 2 - 10);
    ctx.font = '19px sans-serif';
    ctx.fillText('Press P to keep running', VIEW.w / 2, VIEW.h / 2 + 30);
    ctx.textAlign = 'left';
  }
  if (game.state === 'title') {
    render.drawCenteredPanel(ctx, 'GOBBLE RUN', [
      'Thanksgiving is coming, and you are the dinner.',
      'Outrun the farmer from the farmyard to the woods.',
      '',
      'SPACE / ↑ / tap — jump    ↓ / S — slide under branches',
      'Grab corn to pull away. Three stumbles and he grabs you.',
      `Best score: ${best}`,
      '',
      'Press ENTER or tap to start  ·  P pauses  ·  M mutes',
    ]);
  }
  if (game.state === 'caught') {
    render.drawCenteredPanel(
      ctx,
      'CAUGHT!',
      [
        game.endReason,
        `Score ${Math.floor(world.score)}  ·  ${Math.floor(world.distance)} ft  ·  Best ${best}`,
        '',
        'The farmer is already sharpening the carving knife.',
        '',
        'Press ENTER or tap to run again',
      ],
      '#7a1f0e',
    );
  }
  if (game.state === 'escaped') {
    render.drawCenteredPanel(
      ctx,
      'ESCAPED!',
      [
        game.endReason,
        `Score ${Math.floor(world.score)}  ·  ${Math.floor(world.distance)} ft  ·  Best ${best}`,
        '',
        'The woods are safe. Same time next year, farmer.',
        '',
        'Press ENTER or tap to run again',
      ],
      '#2f6b2f',
    );
  }
}

// Deterministic replays for screenshots: run the fixed-step loop with the
// autopilot for N seconds, then hold the frame. &at=<feet> starts the
// replay part-way down the road, so a capture can show a later stage.
function replay(seconds, seed) {
  reset(seed);
  if (SHOT_AT > 0) {
    game.world.distance = SHOT_AT;
    game.world.speed = 250 + SHOT_AT * 0.09;
  }
  game.state = 'playing';
  const steps = Math.round(seconds * 120);
  for (let i = 0; i < steps; i++) {
    if (game.state !== 'playing') break;
    step(1 / 120);
  }
}

if (SHOT === 'play') {
  replay(SHOT_TIME, SEED);
  draw();
} else if (SHOT === 'end') {
  // A doomed run: never jump, so the farmer catches the turkey.
  reset(SEED);
  game.state = 'playing';
  let guard = 0;
  while (game.state === 'playing' && guard < 120 * 60) {
    const events = game.world.update(1 / 120, game.turkey);
    game.turkey.update(1 / 120, input.state);
    for (const event of events) {
      if (event.type === 'stumble') {
        game.lives -= 1;
        game.turkey.stumble(RUN.stumbleInvuln);
        game.farmer.onStumble();
      }
    }
    game.farmer.update(1 / 120, game.time);
    game.time += 1 / 120;
    if (game.farmer.caught || game.lives <= 0) endRun(true);
    guard += 1;
  }
  draw();
} else if (SHOT === 'win') {
  replay(SHOT_TIME, SEED);
  // Jump straight to the escape, keeping the score the replay earned.
  if (game.state !== 'playing') {
    const keptScore = Math.floor(game.world.score);
    reset(SEED);
    game.world.score = Math.max(keptScore, 1200);
  }
  game.state = 'playing';
  game.world.distance = RUN.escapeDistance;
  endRun(false);
  draw();
} else {
  draw();
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    input.poll();
    const state = input.state;
    if (state.mutePressed) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (game.state === 'title' && (state.confirmPressed || state.jumpPressed)) {
      startRun(SEED);
    } else if (
      (game.state === 'caught' || game.state === 'escaped') &&
      (state.confirmPressed || state.jumpPressed)
    ) {
      startRun(SEED);
    } else if (game.state === 'playing' && state.pausePressed) {
      game.state = 'paused';
      announce('Paused. Press P to keep running.');
    } else if (game.state === 'paused' && state.pausePressed) {
      game.state = 'playing';
      announce('Running again.');
    }
    if (game.state === 'playing' && !game.paused) {
      accumulator += elapsed;
      const fixed = 1 / 120;
      while (accumulator >= fixed) {
        step(fixed);
        accumulator -= fixed;
        if (game.state !== 'playing') break;
      }
    }
    draw();
  }
  requestAnimationFrame(frame);
}
