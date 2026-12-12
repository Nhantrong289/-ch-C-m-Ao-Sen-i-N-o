import type {
  Critter,
  FloatingCallout,
  FrogPlayer,
  KoiShadow,
  LilyPad,
  Particle,
  RenderWorldState,
  Ripple,
  TongueState,
} from './types';

const INK = '#082517';

export function renderPondWorld(
  ctx: CanvasRenderingContext2D,
  world: RenderWorldState
): void {
  const { width, height } = world;
  ctx.save();
  ctx.translate(world.shakeX, world.shakeY);

  drawBackdrop(ctx, world);
  drawAmbientCaustics(ctx, width, height, world.time);
  drawKoiShadows(ctx, world.koi, world.time);
  drawRipples(ctx, world.ripples);
  drawLilyPads(ctx, world.lilyPads, world.time);

  // Draw hazard windup telegraph lanes underneath entities
  for (let i = 0; i < world.critters.length; i++) {
    const c = world.critters[i];
    if (!c.captured && c.phase === 'windup' && (c.kind === 'wasp' || c.kind === 'crab')) {
      drawHazardTelegraph(ctx, c, world.time);
    }
  }

  // Subtle aim sightline dots while actively playing
  if (world.gameState === 'PLAYING' && !world.tongue.active) {
    drawAimGuide(ctx, world.player, world.tongue.maxLength, world.feverActive, world.time);
  }

  // Waterborne critters (crabs, lotus dew)
  for (let i = 0; i < world.critters.length; i++) {
    const c = world.critters[i];
    if (!c.captured && (c.kind === 'crab' || c.kind === 'dew')) {
      drawCritter(ctx, c, world.time, world.feverActive);
    }
  }

  // Tongue underneath frog head snout
  if (world.tongue.active) {
    drawTongue(ctx, world.player, world.tongue, world.feverActive);
  }

  // Skewered critters retracting with the tongue
  for (let i = 0; i < world.critters.length; i++) {
    const c = world.critters[i];
    if (c.captured) {
      drawCritter(ctx, c, world.time, world.feverActive);
    }
  }

  // Hero frog
  drawFrog(ctx, world.player, world.feverActive, world.time);

  // Airborne critters
  for (let i = 0; i < world.critters.length; i++) {
    const c = world.critters[i];
    if (!c.captured && c.kind !== 'crab' && c.kind !== 'dew') {
      drawCritter(ctx, c, world.time, world.feverActive);
    }
  }

  drawParticles(ctx, world.particles);

  // Custom crisp crosshair dot for desktop mouse during active play
  if (world.gameState === 'PLAYING' && world.pointerActive && !world.isTouch) {
    drawCrosshair(ctx, world.pointerX, world.pointerY, world.feverActive, world.tongue.active);
  }

  drawCallouts(ctx, world.callouts);

  // Restore camera shake before full-frame edge tints / wave banner
  ctx.restore();

  if (world.feverActive) {
    drawFeverBorderGlow(ctx, width, height, world.feverRemaining, world.time);
  }

  if (world.hurtVignette > 0.01) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.25,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${(world.hurtVignette * 0.42).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  if (world.waveBannerAlpha > 0.01 && world.waveBannerText) {
    drawWaveBanner(ctx, width, height, world.waveBannerText, world.waveBannerAlpha);
  }
}

function drawBackdrop(ctx: CanvasRenderingContext2D, world: RenderWorldState): void {
  const { width, height, backdrop, backdropReady } = world;
  const pad = 28; // Overscan slightly to hide edges during camera shake

  if (backdrop && backdropReady && backdrop.naturalWidth > 0) {
    const targetW = width + pad * 2;
    const targetH = height + pad * 2;
    const imgRatio = backdrop.naturalWidth / backdrop.naturalHeight;
    const viewRatio = targetW / targetH;
    let drawW = targetW;
    let drawH = targetH;
    let offsetX = -pad;
    let offsetY = -pad;

    if (viewRatio > imgRatio) {
      drawH = targetW / imgRatio;
      offsetY = -pad - (drawH - targetH) * 0.5;
    } else {
      drawW = targetH * imgRatio;
      offsetX = -pad - (drawW - targetW) * 0.5;
    }
    ctx.drawImage(backdrop, offsetX, offsetY, drawW, drawH);

    // Subtle tonal balancing wash for reliable sprite & HUD contrast
    ctx.fillStyle = 'rgba(7, 38, 24, 0.16)';
    ctx.fillRect(-pad, -pad, targetW, targetH);
  } else {
    const grad = ctx.createRadialGradient(
      width * 0.52,
      height * 0.46,
      Math.min(width, height) * 0.06,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.76
    );
    grad.addColorStop(0, '#238C63');
    grad.addColorStop(0.45, '#136041');
    grad.addColorStop(0.82, '#0B3D28');
    grad.addColorStop(1, '#07271A');
    ctx.fillStyle = grad;
    ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);
  }
}

function drawAmbientCaustics(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
): void {
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#CCFBF1';
  const count = 6;
  for (let i = 0; i < count; i++) {
    const seed = i * 1.73;
    const cx = width * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(time * 0.22 + seed)));
    const cy = height * (0.2 + 0.6 * (0.5 + 0.5 * Math.cos(time * 0.18 + seed * 1.3)));
    const rx = 56 + 24 * Math.sin(time * 0.5 + seed);
    const ry = 28 + 12 * Math.cos(time * 0.45 + seed);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, seed + time * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKoiShadows(
  ctx: CanvasRenderingContext2D,
  koiList: KoiShadow[],
  time: number
): void {
  ctx.save();
  for (let i = 0; i < koiList.length; i++) {
    const k = koiList[i];
    const wag = Math.sin(k.tailPhase + time * 3.8) * 0.34;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle);
    ctx.globalAlpha = 0.24;

    // Soft underwater shadow
    ctx.fillStyle = '#041C11';
    ctx.beginPath();
    ctx.ellipse(-2, 7, k.size * 1.05, k.size * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Koi body silhouette
    ctx.fillStyle = k.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, k.size, k.size * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing tail fin
    ctx.save();
    ctx.translate(-k.size * 0.82, 0);
    ctx.rotate(wag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-k.size * 0.62, -k.size * 0.34);
    ctx.quadraticCurveTo(-k.size * 0.35, 0, -k.size * 0.62, k.size * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Pectoral fins
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.ellipse(k.size * 0.18, -k.size * 0.38, k.size * 0.28, k.size * 0.12, -0.6, 0, Math.PI * 2);
    ctx.ellipse(k.size * 0.18, k.size * 0.38, k.size * 0.28, k.size * 0.12, 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

function drawRipples(ctx: CanvasRenderingContext2D, ripples: Ripple[]): void {
  ctx.save();
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    if (!r.active) continue;
    ctx.globalAlpha = r.alpha;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLilyPads(
  ctx: CanvasRenderingContext2D,
  pads: LilyPad[],
  time: number
): void {
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    const bobX = Math.sin(time * pad.bobSpeed + pad.bobPhase) * 2.2;
    const bobY = Math.cos(time * pad.bobSpeed * 0.85 + pad.bobPhase) * 1.8;
    const rot = pad.angle + Math.sin(time * 0.55 + pad.bobPhase) * 0.05;
    const scale = 1 - pad.depress * 0.08;

    ctx.save();
    ctx.translate(pad.x + bobX, pad.y + bobY);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    const notch = 0.32;
    // Soft water drop shadow
    ctx.fillStyle = 'rgba(4, 24, 15, 0.34)';
    ctx.beginPath();
    ctx.moveTo(3, 6);
    ctx.arc(3, 6, pad.radius, pad.notchAngle + notch, pad.notchAngle + Math.PI * 2 - notch);
    ctx.closePath();
    ctx.fill();

    // Main pad body
    ctx.fillStyle = pad.tint;
    ctx.strokeStyle = '#0D422A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pad.radius, pad.notchAngle + notch, pad.notchAngle + Math.PI * 2 - notch);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle radial veins
    ctx.strokeStyle = 'rgba(187, 247, 208, 0.28)';
    ctx.lineWidth = 1.25;
    for (let v = 0; v < 7; v++) {
      const a = pad.notchAngle + notch + 0.4 + (v / 6) * (Math.PI * 2 - notch * 2 - 0.8);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * pad.radius * 0.82, Math.sin(a) * pad.radius * 0.82);
      ctx.stroke();
    }

    // Occasional blooming lotus flower
    if (pad.hasLotus) {
      const fx = Math.cos(pad.notchAngle + Math.PI) * pad.radius * 0.28;
      const fy = Math.sin(pad.notchAngle + Math.PI) * pad.radius * 0.28;
      drawLotusFlower(ctx, fx, fy, pad.radius * 0.34, pad.lotusColor, time + pad.bobPhase);
    }

    ctx.restore();
  }
}

function drawLotusFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  phase: number
): void {
  const bloom = 1 + Math.sin(phase * 1.4) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(bloom, bloom);

  // Outer petals
  const petals = 8;
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i / petals) * Math.PI * 2);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(size * 0.56, 0, size * 0.52, size * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Inner pale petals
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate(((i + 0.5) / petals) * Math.PI * 2);
    ctx.fillStyle = '#FCE7F3';
    ctx.beginPath();
    ctx.ellipse(size * 0.34, 0, size * 0.32, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Golden seed center
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#854D0E';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawAimGuide(
  ctx: CanvasRenderingContext2D,
  player: FrogPlayer,
  maxLength: number,
  feverActive: boolean,
  time: number
): void {
  ctx.save();
  const start = player.radius + 14;
  const step = 28;
  const drift = (time * 36) % step;
  for (let dist = start + drift; dist < maxLength; dist += step) {
    const t = (dist - start) / Math.max(1, maxLength - start);
    const x = player.x + Math.cos(player.angle) * dist;
    const y = player.y + Math.sin(player.angle) * dist;
    ctx.globalAlpha = (1 - t) * (feverActive ? 0.45 : 0.28);
    ctx.fillStyle = feverActive ? '#FDE047' : '#ECFDF5';
    ctx.beginPath();
    ctx.arc(x, y, 2.8 - t * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHazardTelegraph(
  ctx: CanvasRenderingContext2D,
  c: Critter,
  time: number
): void {
  const pulse = 0.55 + 0.45 * Math.sin(time * 28);
  const length = c.kind === 'crab' ? 270 : 220;
  ctx.save();

  // Pulsing warning ring around hazard
  ctx.strokeStyle = `rgba(254, 202, 202, ${(0.55 + pulse * 0.4).toFixed(2)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.radius + 8 + pulse * 7, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed crimson charge path
  ctx.strokeStyle = `rgba(239, 68, 68, ${(0.42 + pulse * 0.36).toFixed(2)})`;
  ctx.lineWidth = c.kind === 'crab' ? 5 : 4;
  ctx.lineCap = 'round';
  ctx.setLineDash([12, 10]);
  ctx.lineDashOffset = -time * 90;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x + c.chargeDirX * length, c.y + c.chargeDirY * length);
  ctx.stroke();

  // Small chevron exclamation above enemy
  ctx.setLineDash([]);
  ctx.fillStyle = '#FEE2E2';
  ctx.strokeStyle = '#991B1B';
  ctx.lineWidth = 3;
  ctx.font = '800 18px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('!', c.x, c.y - c.radius - 16);
  ctx.fillText('!', c.x, c.y - c.radius - 16);

  ctx.restore();
}

function drawTongue(
  ctx: CanvasRenderingContext2D,
  player: FrogPlayer,
  tongue: TongueState,
  feverActive: boolean
): void {
  const startX = player.x + Math.cos(tongue.angle) * (player.radius * 0.65);
  const startY = player.y + Math.sin(tongue.angle) * (player.radius * 0.65);

  const strokeColor = feverActive ? '#92400E' : '#881337';
  const fillColor = feverActive ? '#FBBF24' : '#FB7185';
  const highlightColor = feverActive ? '#FEF3C7' : '#FECDD3';
  const width = Math.max(8, tongue.tipRadius * 0.64);

  ctx.save();
  ctx.lineCap = 'round';

  // Outline stroke
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = width + 5;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(tongue.tipX, tongue.tipY);
  ctx.stroke();

  // Inner elastic tongue ribbon
  ctx.strokeStyle = fillColor;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(tongue.tipX, tongue.tipY);
  ctx.stroke();

  // Specular glossy center line
  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = Math.max(2, width * 0.24);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(tongue.tipX, tongue.tipY);
  ctx.stroke();

  // Sticky round tip bulb
  const bulbR = Math.max(8.5, tongue.tipRadius * 0.56);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(tongue.tipX, tongue.tipY, bulbR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = highlightColor;
  ctx.beginPath();
  ctx.arc(tongue.tipX - bulbR * 0.25, tongue.tipY - bulbR * 0.25, bulbR * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFrog(
  ctx: CanvasRenderingContext2D,
  p: FrogPlayer,
  feverActive: boolean,
  time: number
): void {
  const isDashing = p.dashTimer > 0;
  const dashArc = isDashing ? Math.sin((p.dashTimer / p.dashDuration) * Math.PI) : 0;
  const hopScale = 1 + dashArc * 0.24;

  // Flicker lightly during brief post-hit invulnerability (not while dashing)
  const flickerAlpha =
    p.invulnTimer > 0 && !isDashing && Math.floor(time * 18) % 2 === 0 ? 0.52 : 1;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = flickerAlpha;

  // Golden fever aura beneath frog
  if (feverActive) {
    const auraR = p.radius + 14 + Math.sin(time * 14) * 4;
    const aura = ctx.createRadialGradient(0, 0, p.radius * 0.3, 0, 0, auraR);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    aura.addColorStop(0.65, 'rgba(245, 158, 11, 0.24)');
    aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Contact / airborne hop shadow
  ctx.fillStyle = 'rgba(3, 20, 12, 0.38)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    7 + dashArc * 12,
    p.radius * (1.06 - dashArc * 0.14),
    p.radius * (0.88 - dashArc * 0.14),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Hop lift + squash-and-stretch oriented along facing angle
  ctx.translate(0, -dashArc * 10);
  ctx.rotate(p.angle);
  ctx.scale(p.scaleX * hopScale, p.scaleY * hopScale);

  const bodyMain = feverActive ? '#FACC15' : '#4ADE80';
  const bodyDeep = feverActive ? '#CA8A04' : '#16A34A';
  const bodySpot = feverActive ? '#A16207' : '#15803D';

  const kick = isDashing ? 1.15 : Math.sin(p.swimCycle) * 0.65;

  // Webbed hind legs
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(-p.radius * 0.42, side * p.radius * 0.66);
    ctx.rotate(side * (0.45 + kick * 0.48));
    // Thigh
    ctx.fillStyle = bodyDeep;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-6, side * 3, 12, 7.5, side * -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Foot webbing
    ctx.fillStyle = feverActive ? '#FDE047' : '#22C55E';
    ctx.beginPath();
    ctx.moveTo(-13, side * 5);
    ctx.lineTo(-24 - kick * 5, side * 12);
    ctx.lineTo(-22 - kick * 5, side * 3);
    ctx.lineTo(-25 - kick * 5, side * -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Little front paws gripping forward
  for (const side of [-1, 1]) {
    ctx.fillStyle = bodyDeep;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(p.radius * 0.56, side * p.radius * 0.68, 7.5, 5.2, side * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Plump rounded frog torso
  const puff = 1 + p.cheekPuff * 0.16;
  const bodyGrad = ctx.createRadialGradient(6, -4, 4, -2, 0, p.radius * 1.15);
  bodyGrad.addColorStop(0, feverActive ? '#FEF08A' : '#86EFAC');
  bodyGrad.addColorStop(0.55, bodyMain);
  bodyGrad.addColorStop(1, bodyDeep);

  ctx.fillStyle = p.hitFlash > 0 ? '#FFFFFF' : bodyGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, p.radius * 1.04, p.radius * 0.94 * puff, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (p.hitFlash <= 0) {
    // Soft cheek blushes (grow brighter after swallowing a bug)
    ctx.fillStyle = feverActive
      ? 'rgba(249, 115, 22, 0.52)'
      : `rgba(251, 113, 133, ${(0.34 + p.cheekPuff * 0.45).toFixed(2)})`;
    const blushR = 5.4 + p.cheekPuff * 2.8;
    ctx.beginPath();
    ctx.arc(p.radius * 0.44, -p.radius * 0.58 * puff, blushR, 0, Math.PI * 2);
    ctx.arc(p.radius * 0.44, p.radius * 0.58 * puff, blushR, 0, Math.PI * 2);
    ctx.fill();

    // Cute dorsal dots near back
    ctx.fillStyle = bodySpot;
    ctx.globalAlpha = flickerAlpha * 0.55;
    ctx.beginPath();
    ctx.arc(-10, -7, 3.8, 0, Math.PI * 2);
    ctx.arc(-13, 5, 4.4, 0, Math.PI * 2);
    ctx.arc(-4, 10, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = flickerAlpha;

    // Expressive big bulbous eyes positioned forward
    const blinking = p.blinkDuration > 0;
    for (const side of [-1, 1]) {
      const ex = p.radius * 0.52;
      const ey = side * p.radius * 0.44;
      ctx.fillStyle = bodyMain;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (blinking) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 2, ey - 4.5);
        ctx.lineTo(ex + 2, ey + 4.5);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 1.2, ey, 6.4, 0, Math.PI * 2);
        ctx.fill();

        // Pupil looking eagerly forward
        ctx.fillStyle = '#091B12';
        ctx.beginPath();
        ctx.arc(ex + 3.4, ey, 3.3, 0, Math.PI * 2);
        ctx.fill();

        // Catchlight spark
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 4.4, ey - 1.4, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Miniature woven Vietnamese Nón Lá perched behind the eyes so face stays vivid
    ctx.save();
    ctx.translate(-p.radius * 0.26, 0);
    ctx.rotate(p.hatTilt + Math.sin(time * 4.5) * 0.04);
    const hatR = p.radius * 0.78 + p.hatBob;

    // Hat shadow cast on frog back
    ctx.fillStyle = 'rgba(7, 38, 24, 0.28)';
    ctx.beginPath();
    ctx.arc(-2.5, 2.5, hatR, 0, Math.PI * 2);
    ctx.fill();

    // Conical straw disk with bright apex offset
    const hatGrad = ctx.createRadialGradient(2.5, -2.5, 1.5, 0, 0, hatR);
    hatGrad.addColorStop(0, feverActive ? '#FEF9C3' : '#FEF3C7');
    hatGrad.addColorStop(0.48, feverActive ? '#FDE047' : '#FCD34D');
    hatGrad.addColorStop(1, feverActive ? '#D97706' : '#B45309');

    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = '#5C2D0C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, hatR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Concentric bamboo rim rings
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, hatR * 0.68, 0, Math.PI * 2);
    ctx.arc(0, 0, hatR * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    // Radial palm-leaf seam lines
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * hatR * 0.96, Math.sin(a) * hatR * 0.96);
      ctx.stroke();
    }

    // Little red silk ribbon knot at peak
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawCritter(
  ctx: CanvasRenderingContext2D,
  c: Critter,
  time: number,
  feverActive: boolean
): void {
  ctx.save();
  const jitterX = c.phase === 'windup' ? (Math.random() - 0.5) * 4.5 : 0;
  const jitterY = c.phase === 'windup' ? (Math.random() - 0.5) * 4.5 : 0;
  const bobY = c.captured || c.kind === 'crab' ? 0 : Math.sin(time * 5.2 + c.bobSeed) * 3;

  ctx.translate(c.x + jitterX, c.y + jitterY + bobY);
  ctx.globalAlpha = c.spawnAlpha;
  ctx.scale(c.scaleX, c.scaleY);

  if (c.kind === 'dew') {
    const pulse = 1 + Math.sin(time * 6 + c.bobSeed) * 0.08;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, c.radius * 1.9);
    glow.addColorStop(0, 'rgba(244, 114, 182, 0.72)');
    glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, c.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#F472B6';
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, c.radius * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner heart symbol so healing is never hue-only
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, 5.5);
    ctx.bezierCurveTo(-8.5, 0.5, -8.5, -6.5, -3.5, -6.5);
    ctx.bezierCurveTo(-1, -6.5, 0, -4.5, 0, -3.2);
    ctx.bezierCurveTo(0, -4.5, 1, -6.5, 3.5, -6.5);
    ctx.bezierCurveTo(8.5, -6.5, 8.5, 0.5, 0, 5.5);
    ctx.fill();

    ctx.restore();
    return;
  }

  // Water shadow for hovering insects
  if (!c.captured && c.kind !== 'crab') {
    ctx.fillStyle = 'rgba(4, 22, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14 - bobY * 0.4, c.radius * 0.72, c.radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.rotate(c.angle + (c.phase === 'stunned' ? Math.sin(time * 16) * 0.35 : 0));

  if (c.kind === 'fly') {
    const flap = Math.sin(c.wingPhase) * 0.55;
    // Translucent wings
    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(s * (0.95 + flap));
      ctx.beginPath();
      ctx.ellipse(-2, s * 8, 8.5, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Glossy dark teal-navy body
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#60A5FA';
    ctx.beginPath();
    ctx.ellipse(-2, -2, 3.4, 2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Tiny coral eyes
    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.arc(7, -3.2, 2.7, 0, Math.PI * 2);
    ctx.arc(7, 3.2, 2.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'firefly') {
    const pulse = 0.82 + 0.18 * Math.sin(time * 10 + c.bobSeed);
    const glow = ctx.createRadialGradient(-4, 0, 2, -4, 0, 28 * pulse);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.36)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-4, 0, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    const flap = Math.sin(c.wingPhase) * 0.5;
    ctx.fillStyle = 'rgba(254, 249, 195, 0.85)';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(s * (0.85 + flap));
      ctx.beginPath();
      ctx.ellipse(-1, s * 8.5, 8.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Lantern tail
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-4.5, 0, 8.5, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute warm-brown head
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(5.8, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'dragonfly') {
    const flap = Math.sin(c.wingPhase) * 0.25;
    // Four swept translucent wings
    ctx.fillStyle = 'rgba(224, 242, 254, 0.82)';
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 1.2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(2, s * 14, 4.6, 13, s * (0.18 + flap), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-5, s * 11, 3.8, 10.5, s * (-0.22 - flap), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Segmented slender crimson tail
    ctx.fillStyle = '#F43F5E';
    ctx.strokeStyle = '#4C0519';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-13, 0, 12, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright turquoise-coral thorax & eyes
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(3, 0, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(9.5, -3.5, 3.6, 0, Math.PI * 2);
    ctx.arc(9.5, 3.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (c.kind === 'wasp') {
    // Speed glow while charging
    if (c.phase === 'charge' && !feverActive) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-12, 0, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const flap = Math.sin(c.wingPhase) * 0.45;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(s * (0.9 + flap));
      ctx.beginPath();
      ctx.ellipse(0, s * 11, 11.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Sharp stinger
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(-14, -3.5);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-14, 3.5);
    ctx.closePath();
    ctx.fill();

    // Striped body
    ctx.fillStyle = c.hitFlash > 0 ? '#FFFFFF' : c.phase === 'stunned' ? '#FDE68A' : '#FACC15';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#111827';
    ctx.fillRect(-12, -14, 4.5, 28);
    ctx.fillRect(-3.5, -14, 4.5, 28);
    ctx.restore();

    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14.5, 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Grumpy eyes & furrowed brows
    ctx.fillStyle = c.phase === 'charge' ? '#EF4444' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(9, -4.4, 3.5, 0, Math.PI * 2);
    ctx.arc(9, 4.4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(10.2, -4.4, 1.7, 0, Math.PI * 2);
    ctx.arc(10.2, 4.4, 1.7, 0, Math.PI * 2);
    ctx.fill();

    if (c.phase !== 'stunned') {
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(6, -8.5);
      ctx.lineTo(12, -4.5);
      ctx.moveTo(6, 8.5);
      ctx.lineTo(12, 4.5);
      ctx.stroke();
    }
  } else if (c.kind === 'crab') {
    const legWiggle = Math.sin(time * 14 + c.bobSeed) * 0.28;
    const clawOpen = c.phase === 'windup' ? 0.5 : 0.16;

    // Shadow
    ctx.fillStyle = 'rgba(4, 22, 14, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Side legs
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      for (let l = -1; l <= 1; l++) {
        const a = l * 0.35 + legWiggle * (l % 2 === 0 ? 1 : -1);
        ctx.beginPath();
        ctx.moveTo(l * 6, s * 10);
        ctx.lineTo(l * 9 + Math.sin(a) * 4, s * 20);
        ctx.stroke();
      }
    }

    // Twin front snapping pincers facing +X
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(12, s * 13);
      ctx.rotate(s * (0.25 + clawOpen));
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(6, 0, 7.5, 0.45, Math.PI * 2 - 0.45);
      ctx.lineTo(6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Shell
    ctx.fillStyle = c.hitFlash > 0 ? '#FFFFFF' : '#EF4444';
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright shell highlight
    ctx.fillStyle = '#FCA5A5';
    ctx.globalAlpha = c.spawnAlpha * 0.55;
    ctx.beginPath();
    ctx.ellipse(-3, -5, 4.5, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = c.spawnAlpha;

    // Stalk eyes
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(10, s * 5.8, 3.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090D16';
      ctx.beginPath();
      ctx.arc(11.3, s * 5.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Orbiting dizzy stars when stunned (readable cue that wasp/crab is safe & edible!)
  if (c.phase === 'stunned' && !c.captured) {
    for (let s = 0; s < 3; s++) {
      const a = time * 6.5 + (s / 3) * Math.PI * 2;
      const sx = Math.cos(a) * (c.radius * 0.85);
      const sy = -c.radius - 6 + Math.sin(a) * 4.5;
      drawStar(ctx, sx, sy, 4.5, '#FEF08A', '#854D0E');
    }
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  ctx.save();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!p.active) continue;
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = t;

    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, 3.5 * t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (1.85 - t * 0.9), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'star') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      drawStar(ctx, 0, 0, p.radius * (0.5 + t * 0.6), p.color, p.outline || INK);
      ctx.restore();
    } else if (p.kind === 'petal') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.3, p.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.radius * t), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  fill: string,
  stroke: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.42;
    const a = (i / 8) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  feverActive: boolean,
  tongueActive: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  const r = tongueActive ? 8 : 11;
  ctx.strokeStyle = feverActive ? '#FDE047' : 'rgba(240, 253, 244, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = feverActive ? '#F59E0B' : '#FB7185';
  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCallouts(
  ctx: CanvasRenderingContext2D,
  callouts: FloatingCallout[]
): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < callouts.length; i++) {
    const c = callouts[i];
    if (!c.active) continue;
    const t = Math.max(0, c.life / c.maxLife);
    const alpha = t < 0.28 ? t / 0.28 : 1;
    const pop = c.life > c.maxLife - 0.12 ? 1 + (0.12 - (c.maxLife - c.life)) * 2.2 : 1;

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale * pop, c.scale * pop);
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${c.size}px "Bricolage Grotesque", sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3.5, c.size * 0.22);
    ctx.strokeStyle = c.stroke;
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function drawFeverBorderGlow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  remaining: number,
  time: number
): void {
  const pulse = 0.22 + 0.1 * Math.sin(time * 12);
  const fade = remaining < 1.2 ? remaining / 1.2 : 1;
  const alpha = pulse * fade;

  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.34,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.7
  );
  grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
  grad.addColorStop(1, `rgba(245, 158, 11, ${alpha.toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function drawWaveBanner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = Math.round(Math.max(34, Math.min(54, width * 0.048)));
  ctx.font = `800 ${fontSize}px "Bricolage Grotesque", sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#062013';
  ctx.strokeText(text, width * 0.5, height * 0.34);
  ctx.fillStyle = '#FEF3C7';
  ctx.fillText(text, width * 0.5, height * 0.34);
  ctx.restore();
}
