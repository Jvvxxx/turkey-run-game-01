// Everything the player sees, drawn with the canvas 2D API: the turkey,
// the farmer, the farmyard, the barn, the kitchen, the HUD and every menu
// screen. All art is code — no image files, no fonts to load.

import { GROUND_Y, RUN, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTurkey(ctx, turkey, time) {
  const bob = turkey.grounded && !turkey.sliding ? Math.sin(turkey.runTime * 14) * 2 : 0;
  const flash = turkey.stumbleFlash > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(turkey.x, turkey.y + bob);
  if (flash) ctx.globalAlpha = 0.35;
  const w = turkey.w;
  const h = turkey.sliding ? 30 : turkey.h;
  // Tail feathers, fanned behind.
  const tailColors = ['#c96f2e', '#e8a13a', '#8a5a2b', '#d94f30', '#e8a13a'];
  for (let i = 0; i < 5; i++) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(10, h * 0.45);
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.55, w * 0.42, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5d3717';
  ctx.beginPath();
  ctx.ellipse(w * 0.45, h * 0.58, 14, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head and neck.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(w - 12, 2, 10, 18);
  ctx.fillStyle = '#a06838';
  ctx.beginPath();
  ctx.arc(w - 4, 4, 10, 0, Math.PI * 2);
  ctx.fill();
  // Beak, wattle and eye.
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(w + 4, 2);
  ctx.lineTo(w + 16, 6);
  ctx.lineTo(w + 4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.beginPath();
  ctx.arc(w + 2, 12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(w - 1, 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Legs, mid-stride when running.
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 4;
  const stride = turkey.grounded && !turkey.sliding ? Math.sin(turkey.runTime * 14) * 8 : 0;
  ctx.beginPath();
  ctx.moveTo(w * 0.4, h - 2);
  ctx.lineTo(w * 0.4 + stride, h + 8);
  ctx.moveTo(w * 0.62, h - 2);
  ctx.lineTo(w * 0.62 - stride, h + 8);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, farmer, time) {
  // He runs in from the left edge; the gap in px maps to his screen x.
  const x = 180 - 54 - farmer.gap;
  if (x < -90) return;
  const bob = Math.abs(Math.sin(farmer.walkTime * 10)) * 3;
  ctx.save();
  ctx.translate(x, GROUND_Y - 96 - bob);
  // Legs.
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 7;
  const stride = Math.sin(farmer.walkTime * 10) * 10;
  ctx.beginPath();
  ctx.moveTo(28, 62);
  ctx.lineTo(28 + stride, 94);
  ctx.moveTo(44, 62);
  ctx.lineTo(44 - stride, 94);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = '#2f5d8a';
  ctx.fillRect(20, 48, 32, 48);
  ctx.fillStyle = '#c94f30';
  ctx.fillRect(18, 26, 36, 26);
  // Arms pumping.
  ctx.strokeStyle = '#c94f30';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(20, 32);
  ctx.lineTo(6, 44 - stride * 0.5);
  ctx.moveTo(52, 32);
  ctx.lineTo(66, 44 + stride * 0.5);
  ctx.stroke();
  // Head, beard and straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(36, 16, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2f2f2';
  ctx.beginPath();
  ctx.arc(36, 24, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(36, 6, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(24, -8, 24, 12);
  ctx.restore();
  // His shout, only while he is close.
  if (farmer.close) {
    ctx.save();
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#7a1f0e';
    ctx.lineWidth = 4;
    const text = 'Come back here!';
    const tx = x + 10;
    const ty = GROUND_Y - 130;
    ctx.strokeText(text, tx, ty);
    ctx.fillText(text, tx, ty);
    ctx.restore();
  }
}

function drawObstacle(ctx, entity, time) {
  const { x, y, w, h, kind } = entity;
  ctx.save();
  if (kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = '#a67c2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 14);
    ctx.lineTo(x + w - 6, y + 14);
    ctx.moveTo(x + 6, y + 30);
    ctx.lineTo(x + w - 6, y + 30);
    ctx.stroke();
  } else if (kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x, y, 6, h);
    ctx.fillRect(x + w - 6, y, 6, h);
    ctx.fillRect(x - 4, y + 10, w + 8, 8);
    ctx.fillRect(x - 4, y + 34, w + 8, 8);
  } else if (kind === 'branch') {
    // The branch hangs from a limb above, with a slide-sized gap below it.
    ctx.fillStyle = '#5d3717';
    ctx.fillRect(x + w / 2 - 4, y - 26, 8, 26);
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.fillStyle = '#c96f2e';
    ctx.beginPath();
    ctx.arc(x + 10, y + 8, 8, 0, Math.PI * 2);
    ctx.arc(x + w - 12, y + 6, 7, 0, Math.PI * 2);
    ctx.fill();
    // Drooping leaves mark the low gap.
    ctx.fillStyle = '#7da23c';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h - 2, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'knife') {
    // A falling knife: a dashed target ring marks where it will land.
    if (entity.state === 'falling') {
      ctx.strokeStyle = 'rgba(217,79,48,0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(x + w / 2, GROUND_Y - 4, w, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + w - 4, y);
    ctx.lineTo(x + w / 2 + 3, y + h - 18);
    ctx.lineTo(x + w / 2 - 3, y + h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(x + w / 2 - 4, y + h - 20, 8, 20);
  } else if (kind === 'oven') {
    ctx.fillStyle = '#4a4a52';
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = '#e07b39';
    roundRect(ctx, x + 8, y + 14, w - 16, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 31, 8 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7dde3';
    ctx.fillRect(x + 10, y + 56, w - 20, 6);
  }
  ctx.restore();
}

function drawPickup(ctx, entity, time) {
  const { x, y, kind } = entity;
  const bob = Math.sin(time * 5 + x * 0.05) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  if (kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(15, 17, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7da23c';
    ctx.beginPath();
    ctx.moveTo(5, 26);
    ctx.lineTo(15, 34);
    ctx.lineTo(25, 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9922e';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(15 + i * 5, 5);
      ctx.lineTo(15 + i * 5, 29);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.ellipse(15, 18, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3717';
    ctx.fillRect(13, 2, 4, 8);
  }
  ctx.restore();
}

function drawScenery(ctx, world, time) {
  const stage = world.stage;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, GROUND_Y);
  // Sun or moon.
  ctx.fillStyle = stage.name === 'The Kitchen' ? '#f2ead8' : '#fff3c4';
  ctx.beginPath();
  ctx.arc(VIEW.w - 110, 70, 34, 0, Math.PI * 2);
  ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const cloud of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 42 * cloud.s, 14 * cloud.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 26 * cloud.s, cloud.y + 4, 28 * cloud.s, 11 * cloud.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant barn in the farmyard and barn stages; a window in the kitchen.
  if (stage.name !== 'The Kitchen') {
    ctx.fillStyle = '#a34d1f';
    ctx.fillRect(620, 330, 150, 140);
    ctx.fillStyle = '#7a3410';
    ctx.beginPath();
    ctx.moveTo(610, 332);
    ctx.lineTo(695, 280);
    ctx.lineTo(780, 332);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(670, 380, 50, 90);
  } else {
    ctx.fillStyle = '#2a1a33';
    ctx.fillRect(60, 120, 130, 170);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(75, 135, 40, 50);
    ctx.fillRect(130, 135, 40, 50);
    ctx.fillRect(75, 200, 40, 50);
    ctx.fillRect(130, 200, 40, 50);
  }
  // Ground with scrolling dashes.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.w, VIEW.h - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.w, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = -world.groundOffset; x < VIEW.w; x += 48) {
    ctx.fillRect(x, GROUND_Y + 26, 26, 5);
  }
  // Pumpkins resting by the track.
  ctx.fillStyle = '#e07b39';
  for (const px of [300, 700]) {
    const sx = ((px - world.groundOffset * 0.5) % (VIEW.w + 80) + VIEW.w + 80) % (VIEW.w + 80) - 40;
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y + 52, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, world, lives, farmer) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  roundRect(ctx, 12, 10, 330, 76, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`Score ${Math.floor(world.score)}`, 24, 38);
  ctx.font = '16px sans-serif';
  ctx.fillText(`${Math.floor(world.distance)} ft  ·  ${world.stage.name}`, 24, 62);
  ctx.fillText(`${RUN.escapeDistance - Math.floor(world.distance)} ft to the woods`, 24, 80 - 2);
  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    const x = 368 + i * 30;
    const y = 30;
    ctx.fillStyle = i < lives ? '#e84a5f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 10, y - 2, x - 6, y - 12, x, y - 4);
    ctx.bezierCurveTo(x + 6, y - 12, x + 10, y - 2, x, y + 8);
    ctx.fill();
  }
  // Farmer distance: the bar drains as he closes in.
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  roundRect(ctx, VIEW.w - 262, 10, 250, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('FARMER', VIEW.w - 250, 26);
  const ratio = Math.max(0, Math.min(1, farmer.gap / 420));
  ctx.fillStyle = ratio > 0.35 ? '#7da23c' : '#d94f30';
  roundRect(ctx, VIEW.w - 250, 32, 226 * ratio, 8, 4);
  ctx.fill();
  if (farmer.close) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SPOTTED!', VIEW.w - 120, 26);
  }
  ctx.restore();
}

function drawCenteredPanel(ctx, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,4,0.48)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e8';
  roundRect(ctx, VIEW.w / 2 - 300, 84, 600, 372, 18);
  ctx.fill();
  ctx.strokeStyle = accent || '#c96f2e';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#3a2410';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.w / 2, 152);
  ctx.font = '19px sans-serif';
  let y = 200;
  for (const line of lines) {
    ctx.fillText(line, VIEW.w / 2, y);
    y += 30;
  }
  ctx.restore();
}

export const render = {
  drawScenery,
  drawTurkey,
  drawFarmer,
  drawObstacle,
  drawPickup,
  drawHud,
  drawCenteredPanel,
};
