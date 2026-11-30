// Ember Clash — everything drawn: the sunset rooftop stage, the two fighters
// (original vector art, drawn fresh every frame), the HUD, hit sparks, and
// the title / intro / round-end / match-end screens. No image files are used.

import { GROUND_Y, MAX_HP, STAGE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, 660);
  // Sun, low and huge.
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,210,62,0.25)';
  ctx.beginPath();
  ctx.arc(640, 470, 165, 0, Math.PI * 2);
  ctx.fill();
  // Mountain ridges.
  ctx.fillStyle = STAGE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(180, 380); ctx.lineTo(360, 520); ctx.lineTo(560, 400);
  ctx.lineTo(760, 540); ctx.lineTo(980, 390); ctx.lineTo(1280, 540);
  ctx.lineTo(1280, 660); ctx.lineTo(0, 660);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(260, 470); ctx.lineTo(520, 580); ctx.lineTo(820, 460);
  ctx.lineTo(1080, 590); ctx.lineTo(1280, 500);
  ctx.lineTo(1280, 660); ctx.lineTo(0, 660);
  ctx.closePath(); ctx.fill();
  // Rooftop floor.
  ctx.fillStyle = STAGE.roof;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = STAGE.roofEdge;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 6);
  ctx.fillStyle = 'rgba(255,179,71,0.16)';
  ctx.fillRect(0, GROUND_Y + 6, VIEW_WIDTH, 3);
  // Paper lanterns on poles, swaying gently.
  for (let i = 0; i < 5; i += 1) {
    const x = 90 + i * 275;
    const sway = Math.sin(t * 0.9 + i * 1.7) * 4;
    ctx.strokeStyle = '#120c1c';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 92); ctx.stroke();
    ctx.save();
    ctx.translate(x + sway, 128);
    ctx.fillStyle = STAGE.lantern;
    rr(ctx, -26, -30, 52, 60, 16); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-26, -12, 52, 5);
    ctx.fillRect(-26, 10, 52, 5);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Drifting embers.
  ctx.fillStyle = 'rgba(255,179,71,0.7)';
  for (let i = 0; i < 14; i += 1) {
    const ex = (i * 173 + t * 12) % 1300 - 10;
    const ey = 120 + ((i * 97 + t * 22) % 420);
    ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawShadow(ctx, f) {
  const h = Math.max(0, GROUND_Y - f.y);
  const s = Math.max(0.35, 1 - h / 500);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * s})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 12, 52 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFox(ctx, f) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(f.stateFrame * 0.09) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.globalAlpha = 0.55;
  // Big tail, wagging.
  const wag = Math.sin(f.stateFrame * 0.12) * 6;
  ctx.fillStyle = d.body;
  ctx.beginPath();
  ctx.moveTo(-14, -66);
  ctx.quadraticCurveTo(-58, -58 + wag, -64, -26 + wag);
  ctx.quadraticCurveTo(-40, -12, -16, -30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.ellipse(-52, -30 + wag * 0.5, 12, 9, -0.5, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -64); ctx.lineTo(-12 + walkSwing, -4);
  ctx.moveTo(10, -64); ctx.lineTo(14 - walkSwing, -4);
  ctx.stroke();
  // Torso.
  ctx.fillStyle = d.body;
  rr(ctx, -24, -128, 48, 70, 18); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  rr(ctx, -14, -118, 28, 52, 12); ctx.fill();
  // Belt.
  ctx.fillStyle = d.belt;
  ctx.fillRect(-24, -72, 48, 9);
  ctx.fillStyle = d.accent;
  ctx.fillRect(-4, -72, 8, 9);
  // Arms depend on the pose.
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 10;
  if (f.state === 'attack' && f.attack === 'jab') {
    ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(62, -104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -108); ctx.lineTo(-26, -84); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'kick') {
    ctx.beginPath(); ctx.moveTo(12, -110); ctx.lineTo(30, -88); ctx.stroke();
    ctx.strokeStyle = d.dark;
    ctx.beginPath(); ctx.moveTo(6, -62); ctx.lineTo(72, -52); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'uppercut') {
    ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(26, -164); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -108); ctx.lineTo(-30, -86); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'sweep') {
    ctx.beginPath(); ctx.moveTo(12, -110); ctx.lineTo(34, -92); ctx.stroke();
    ctx.strokeStyle = d.dark;
    ctx.beginPath(); ctx.moveTo(6, -62); ctx.lineTo(66, -14); ctx.stroke();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    ctx.beginPath(); ctx.moveTo(12, -112); ctx.lineTo(34, -128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -110); ctx.lineTo(8, -128); ctx.stroke();
    ctx.strokeStyle = 'rgba(159,232,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(34, -108, 26, -1.2, 1.2); ctx.stroke();
  } else if (f.state === 'hitstun') {
    ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(-6, -132); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -108); ctx.lineTo(-34, -126); ctx.stroke();
  } else if (f.state === 'win') {
    ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(30, -168); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -108); ctx.lineTo(-32, -88); ctx.stroke();
  } else {
    const swing = f.state === 'walk' ? walkSwing * 0.6 : Math.sin(f.stateFrame * 0.07) * 3;
    ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(24 + swing, -82); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -108); ctx.lineTo(-24 - swing, -82); ctx.stroke();
  }
  // Head with pointed ears.
  ctx.fillStyle = d.body;
  ctx.beginPath();
  ctx.moveTo(-20, -138); ctx.lineTo(-26, -176); ctx.lineTo(-6, -152);
  ctx.moveTo(20, -138); ctx.lineTo(26, -176); ctx.lineTo(6, -152);
  ctx.fill();
  ctx.fillStyle = d.light;
  ctx.beginPath();
  ctx.moveTo(-19, -144); ctx.lineTo(-23, -166); ctx.lineTo(-9, -150);
  ctx.moveTo(19, -144); ctx.lineTo(23, -166); ctx.lineTo(9, -150);
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, -138, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath(); ctx.ellipse(4, -124, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Eye: fierce when attacking, squeezed shut when hurt.
  ctx.fillStyle = '#1d1426';
  if (f.state === 'hitstun' || f.state === 'ko') {
    ctx.fillRect(6, -146, 10, 3);
  } else {
    ctx.beginPath(); ctx.arc(10, -144, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#1d1426';
  ctx.beginPath(); ctx.arc(14, -126, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCrane(ctx, f) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(f.stateFrame * 0.08 + 1) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 9 : 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.globalAlpha = 0.55;
  // Long legs.
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -66); ctx.lineTo(-10 + walkSwing, -4);
  ctx.moveTo(8, -66); ctx.lineTo(12 - walkSwing, -4);
  ctx.stroke();
  // Folded wing on the back.
  ctx.fillStyle = d.light;
  ctx.beginPath();
  ctx.moveTo(-16, -118);
  ctx.quadraticCurveTo(-52, -100, -46, -58);
  ctx.quadraticCurveTo(-28, -66, -14, -78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.moveTo(-20, -104); ctx.lineTo(-44, -66); ctx.lineTo(-34, -92);
  ctx.closePath(); ctx.fill();
  // Tall torso.
  ctx.fillStyle = d.body;
  rr(ctx, -22, -136, 44, 74, 16); ctx.fill();
  ctx.fillStyle = d.dark;
  ctx.fillRect(-22, -76, 44, 8);
  ctx.fillStyle = d.accent;
  ctx.fillRect(-4, -76, 8, 8);
  // Long neck and head.
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(6, -132);
  ctx.quadraticCurveTo(16, -168, 26, -178);
  ctx.stroke();
  ctx.fillStyle = d.body;
  ctx.beginPath(); ctx.arc(28, -180, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = d.accent;
  ctx.beginPath(); ctx.arc(28, -190, 5, 0, Math.PI * 2); ctx.fill();
  // Beak.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(38, -182); ctx.lineTo(56, -177); ctx.lineTo(38, -173); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d1426';
  if (f.state === 'hitstun' || f.state === 'ko') ctx.fillRect(26, -184, 8, 2);
  else { ctx.beginPath(); ctx.arc(30, -183, 3, 0, Math.PI * 2); ctx.fill(); }
  // Arms (wings) depend on the pose.
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 9;
  if (f.state === 'attack' && f.attack === 'jab') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(60, -116); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -118); ctx.lineTo(-24, -92); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'kick') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(28, -98); ctx.stroke();
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(6, -64); ctx.lineTo(74, -56); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'uppercut') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(24, -176); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -118); ctx.lineTo(-28, -94); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'sweep') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(32, -100); ctx.stroke();
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(6, -64); ctx.lineTo(68, -16); ctx.stroke();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(32, -140); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -118); ctx.lineTo(8, -140); ctx.stroke();
    ctx.strokeStyle = 'rgba(159,232,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(32, -118, 26, -1.2, 1.2); ctx.stroke();
  } else if (f.state === 'hitstun') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(-4, -142); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -118); ctx.lineTo(-32, -136); ctx.stroke();
  } else if (f.state === 'win') {
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(26, -180); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -118); ctx.lineTo(-30, -96); ctx.stroke();
  } else {
    const swing = f.state === 'walk' ? walkSwing * 0.6 : Math.sin(f.stateFrame * 0.06) * 3;
    ctx.beginPath(); ctx.moveTo(12, -122); ctx.lineTo(22 + swing, -90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -118); ctx.lineTo(-22 - swing, -90); ctx.stroke();
  }
  ctx.restore();
}

function drawFighter(ctx, f) {
  drawShadow(ctx, f);
  ctx.save();
  if (f.state === 'ko') {
    // Lying flat on the rooftop.
    ctx.translate(f.x, GROUND_Y + 4);
    ctx.rotate(f.facing * 0.12);
    ctx.scale(1, 0.32);
    ctx.translate(-f.x, -GROUND_Y);
  }
  if (f.def.id === 'kiko') drawFox(ctx, f);
  else drawCrane(ctx, f);
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    const pulse = 1 + Math.sin(world.time * 18) * 0.12;
    const r = p.radius * pulse;
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r * 1.8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    // Motion trail.
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.arc(p.x - Math.sign(p.vx) * r * 1.4, p.y, r * 0.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, (1 - a) * 46 + 8, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'block') {
      ctx.strokeStyle = '#9fe8ff';
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - 14, p.y - 14); ctx.lineTo(p.x + 14, p.y + 14);
      ctx.moveTo(p.x + 14, p.y - 14); ctx.lineTo(p.x - 14, p.y + 14);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = p.color || '#ffd23e';
      ctx.globalAlpha = a;
      ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      ctx.globalAlpha = 1;
    }
  }
  for (const f of world.floaters) {
    const a = Math.max(0, f.life / f.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

function healthBar(ctx, x, y, w, f, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  const frac = Math.max(0, f.hp / MAX_HP);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) { grad.addColorStop(0, '#ffcf3e'); grad.addColorStop(1, '#ff5a3c'); }
  else { grad.addColorStop(0, '#ff5a3c'); grad.addColorStop(1, '#ffcf3e'); }
  const bw = w * frac;
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - bw, y, bw, 20, 4); ctx.fill(); }
  else { rr(ctx, x, y, bw, 20, 4); ctx.fill(); }
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc((flip ? x + w - 14 - i * 26 : x + 14 + i * 26), y + 36, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.wins ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function meterBar(ctx, x, y, w, f, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 16, 5); ctx.fill();
  const frac = f.meter / 100;
  const bw = w * frac;
  ctx.fillStyle = f.meter >= 100 ? '#ffd23e' : f.def.accent;
  if (flip) { rr(ctx, x + w - bw, y, bw, 10, 3); ctx.fill(); }
  else { rr(ctx, x, y, bw, 10, 3); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.meter >= 100 ? 'SUPER READY — press H / Right Shift!' : 'METER', flip ? x + w : x, y + 28);
}

function drawHUD(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${a.def.name} — ${a.def.title}`, 40, 34);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} — ${b.def.title}`, 1240, 34);
  healthBar(ctx, 40, 48, 500, a, false);
  healthBar(ctx, 740, 48, 500, b, true);
  // Timer.
  ctx.fillStyle = '#1d1426';
  ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = world.timer <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.timer)), 640, 73);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`ROUND ${world.round}`, 640, 116);
  // Meter bars.
  meterBar(ctx, 40, 660, 300, a, false);
  meterBar(ctx, 940, 660, 300, b, true);
  // Combo readout.
  for (const f of [a, b]) {
    if (f.combo >= 2) {
      ctx.fillStyle = f.def.accent;
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${f.combo} HITS`, f.x, f.y - f.def.height - 34);
    }
  }
}

function drawBanner(ctx, big, small, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 218, VIEW_WIDTH, 150);
  ctx.fillStyle = color || '#ffd23e';
  ctx.font = 'bold 84px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(big, 640, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(small, 640, 344);
  ctx.restore();
}

function drawButton(ctx, rect, label, hot) {
  ctx.fillStyle = hot ? '#ffd23e' : '#e8632c';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
  ctx.fillStyle = hot ? '#1d1426' : '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 9);
}

export const BUTTONS = {
  start: { x: 490, y: 470, w: 300, h: 64 },
  rematch: { x: 490, y: 470, w: 300, h: 64 },
  again: { x: 490, y: 392, w: 300, h: 64 },
  menu: { x: 490, y: 470, w: 300, h: 64 },
};

function drawControls(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1 KIKO — A / D move · W jump · S guard · F jab · G kick · R uppercut · T sweep · H fireball (full meter: super)', 640, 566);
  ctx.fillText('P2 SORA — ← / → move · ↑ jump · ↓ guard · , jab · . kick · / uppercut · \' sweep · Right Shift fireball', 640, 596);
  ctx.fillText('First to 2 rounds wins the match · M mute · P pause · click the button or press Enter', 640, 626);
}

export function drawWorld(ctx, world, screen, mouse) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 2, (Math.random() - 0.5) * world.shake * 2);
  }
  drawStage(ctx, world.time);
  for (const f of world.fighters) drawFighter(ctx, f);
  drawProjectiles(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();
  drawHUD(ctx, world);

  if (screen === 'title') {
    ctx.fillStyle = 'rgba(10,6,20,0.62)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 96px sans-serif';
    ctx.shadowColor = 'rgba(232,99,44,0.8)';
    ctx.shadowBlur = 26;
    ctx.fillText('EMBER CLASH', 640, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('Kiko the Ember Fox  vs  Sora the Storm Crane', 640, 246);
    ctx.font = '22px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('A two-player fighting game on a lantern rooftop at sunset. Best of 3 rounds.', 640, 292);
    ctx.fillText('Kiko is fast and fiery. Sora is tall, with longer reach. Learn the match-up.', 640, 324);
    const hot = mouse.x >= BUTTONS.start.x && mouse.x <= BUTTONS.start.x + BUTTONS.start.w
      && mouse.y >= BUTTONS.start.y && mouse.y <= BUTTONS.start.y + BUTTONS.start.h;
    drawButton(ctx, BUTTONS.start, 'START FIGHT', hot);
    drawControls(ctx);
  } else if (screen === 'intro') {
    drawBanner(ctx, `ROUND ${world.round}`, 'FIGHT!', '#ffd23e');
  } else if (screen === 'roundEnd') {
    const w = world.roundWinner;
    const label = w ? `${w.def.name} TAKES ROUND ${world.round}` : `ROUND ${world.round} — DRAW`;
    drawBanner(ctx, w ? 'K.O.!' : 'TIME UP!', label, '#ff5a3c');
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.matchWinner ? 'Match decided — see the winner below.' : 'Next round begins shortly…', 640, 392);
  } else if (screen === 'matchEnd') {
    const w = world.matchWinner;
    ctx.fillStyle = 'rgba(10,6,20,0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = w ? w.def.accent : '#ffffff';
    ctx.font = 'bold 88px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 20;
    ctx.fillText(w ? `${w.def.name} WINS!` : 'DRAW!', 640, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(w ? `${w.def.title} takes the match ${w.wins}–${world.fighters.find((f) => f !== w).wins} on the lantern rooftop.` : 'Nobody takes the match.', 640, 300);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press Enter or click REMATCH to fight again.', 640, 344);
    const hot = mouse.x >= BUTTONS.again.x && mouse.x <= BUTTONS.again.x + BUTTONS.again.w
      && mouse.y >= BUTTONS.again.y && mouse.y <= BUTTONS.again.y + BUTTONS.again.h;
    drawButton(ctx, BUTTONS.again, 'REMATCH', hot);
  } else if (screen === 'paused') {
    drawBanner(ctx, 'PAUSED', 'Press P to resume', '#ffffff');
  }
}
