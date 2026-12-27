import React, { useEffect, useRef } from 'react';

const LOOP_DURATION_MS = 16000; // Exact 16-second loop (0->6s struggle, 7->13s morph to circle, 13->16s speed-up)

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Draws a square morphing smoothly into a circle (roundness: 0 = sharp square, 1 = pure circle).
 */
function traceMorphSquareToCircle(
  ctx: CanvasRenderingContext2D,
  halfSize: number,
  roundness: number
) {
  const r = clamp01(roundness) * halfSize;
  const s = halfSize;

  ctx.beginPath();
  if (r <= 0.25) {
    ctx.rect(-s, -s, s * 2, s * 2);
    return;
  }

  ctx.moveTo(-s + r, -s);
  ctx.lineTo(s - r, -s);
  ctx.arcTo(s, -s, s, -s + r, r);
  ctx.lineTo(s, s - r);
  ctx.arcTo(s, s, s - r, s, r);
  ctx.lineTo(-s + r, s);
  ctx.arcTo(-s, s, -s, s - r, r);
  ctx.lineTo(-s, -s + r);
  ctx.arcTo(-s, -s, -s + r, -s, r);
  ctx.closePath();
}

export function drawPushSquareToCircleFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rawElapsed: number,
  showDoubleClickHint = false,
  durationMs = LOOP_DURATION_MS
) {
  const safeDuration = Math.max(1000, durationMs);
  const elapsed = rawElapsed % safeDuration;
  const rawT = elapsed / safeDuration;

  const isCompact = width < 230;
  const scale = isCompact ? 0.92 : 1.1;
  const groundY = height - (isCompact ? 15 : 19);
  const halfSize = isCompact ? 12.5 : 15.5;

      // Box starts already outside the left wall while the pushing man starts inside the left wall
      const blockMinX = halfSize + 1.5 * scale;
      const blockMaxX = width + halfSize + 28 * scale;

      // 16s timeline:
      //   0s -> 6s: heavy struggle while box stays 100% sharp square (man emerges from inside left wall pushing it)
      //   6s -> 13s (7th through 13th second): gradual smooth morph transition from square -> pure circle
      //   13s -> 16s: full circle speed-up into right wall
      const circleStartT = 6 / 16;
      const convertEndT = 13 / 16;
      const struggleTravelEnd = 0.5;
      const struggleTravelAt = (p: number) =>
        struggleTravelEnd * (0.34 * p + 0.66 * Math.pow(p, 2.05));

      let travelT = 0;
      if (rawT <= convertEndT) {
        const p = rawT / convertEndT;
        // Heavy rhythmic shove-and-brace pulses right from 0.0s (never reverses backward)
        const surge =
          0.0022 * Math.pow(1 - p, 1.15) * Math.min(1, p * 20) * Math.sin(p * Math.PI * 14);
        travelT = Math.max(0, struggleTravelAt(p) + surge);
      } else {
        const u = (rawT - convertEndT) / (1 - convertEndT);
        travelT =
          struggleTravelEnd +
          (1 - struggleTravelEnd) * (0.391 * u + 0.609 * Math.pow(u, 1.55));
      }
      travelT = clamp01(travelT);

      const blockX = lerp(blockMinX, blockMaxX, travelT);
      const blockY = groundY - halfSize;

      // 0s -> 4s: strictly 0 roundness (pure sharp square); 4s -> 12s: smooth continuous transition to 1.0 circle
      const morphT = clamp01(rawT / convertEndT);
      let roundness = 0;
      if (rawT >= convertEndT) {
        roundness = 1.0;
      } else if (rawT > circleStartT) {
        const rp = (rawT - circleStartT) / (convertEndT - circleStartT);
        roundness = 0.35 * rp + 0.65 * easeInOutQuad(rp);
      }

      const isSpeedPhase = rawT >= convertEndT;
      const effortIntensity = isSpeedPhase
        ? 0
        : rawT <= circleStartT
          ? lerp(1.0, 0.82, rawT / circleStartT)
          : 0.82 * Math.pow(1 - roundness, 0.9);

      ctx.clearRect(0, 0, width, height);

      // Pure black canvas backdrop
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Color shifts from intense Effort Orange-Red (0->4s) -> Discipline Amber -> Consistency Emerald (at 12s full circle)
      let rCol: number;
      let gCol: number;
      let bCol: number;
      if (rawT <= circleStartT) {
        const heatMix = rawT / circleStartT;
        rCol = Math.round(lerp(249, 251, heatMix));
        gCol = Math.round(lerp(115, 191, heatMix));
        bCol = Math.round(lerp(22, 36, heatMix));
      } else {
        const flowMix = clamp01((rawT - circleStartT) / (convertEndT - circleStartT));
        rCol = Math.round(lerp(251, 52, flowMix));
        gCol = Math.round(lerp(191, 211, flowMix));
        bCol = Math.round(lerp(36, 153, flowMix));
      }
      const activeRgb = `${rCol}, ${gCol}, ${bCol}`;

      // Subtle glowing entry/exit portal light on the left & right walls (brighter orange heat while forcing out of left wall)
      const emergingHeat = blockX < halfSize * 2 ? clamp01(1 - blockX / (halfSize * 2)) : 0;
      const leftGlow = ctx.createLinearGradient(0, 0, 18, 0);
      leftGlow.addColorStop(0, `rgba(249, 115, 22, ${0.28 + emergingHeat * 0.28})`);
      leftGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = leftGlow;
      ctx.fillRect(0, 0, 18, height);

      const rightGlow = ctx.createLinearGradient(width - 14, 0, width, 0);
      rightGlow.addColorStop(0, 'rgba(52, 211, 153, 0)');
      rightGlow.addColorStop(1, 'rgba(52, 211, 153, 0.26)');
      ctx.fillStyle = rightGlow;
      ctx.fillRect(width - 14, 0, 14, height);

      // Clean Single Edge-to-Edge Ground Path (no dots/points, zero text)
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, groundY + 1);
      ctx.lineTo(width, groundY + 1);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Completed path trail behind the block from left wall
      const trailEnd = Math.max(0, Math.min(width, blockX));
      if (trailEnd > 0) {
        const progressGrad = ctx.createLinearGradient(0, 0, trailEnd, 0);
        progressGrad.addColorStop(0, 'rgba(249, 115, 22, 0.88)');
        progressGrad.addColorStop(1, `rgba(${activeRgb}, 0.98)`);

        ctx.beginPath();
        ctx.moveTo(0, groundY + 1);
        ctx.lineTo(trailEnd, groundY + 1);
        ctx.strokeStyle = progressGrad;
        ctx.lineWidth = isSpeedPhase ? 2.6 : 2.2;
        ctx.stroke();
      }

      // Heavy friction sparks & scraping dust right from emerging out of left wall, speed streaks as wheel rolls free
      if (!isSpeedPhase && roundness < 0.75) {
        const sparkCount = effortIntensity > 0.45 ? 6 : 4;
        const sparkSeed = (elapsed * 0.017) % 1;
        const sparkOriginX = Math.max(4, blockX - halfSize * 0.65);
        for (let s = 0; s < sparkCount; s++) {
          const tSpark = (sparkSeed + s / sparkCount) % 1;
          const flyDir = blockX < halfSize * 1.1 && s % 2 === 0 ? 1 : -1;
          const sx = sparkOriginX + flyDir * tSpark * (isCompact ? 15 : 23) * (0.7 + effortIntensity * 0.5);
          const sy = groundY - Math.sin(tSpark * Math.PI) * (3.5 + (s % 3) * 2.4 * (0.65 + effortIntensity * 0.5));
          ctx.beginPath();
          ctx.arc(sx, sy, (1 - tSpark) * (1.3 + effortIntensity * 0.7) + 0.45, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${activeRgb}, ${(1 - tSpark) * (0.65 + effortIntensity * 0.3)})`;
          ctx.fill();
        }
      } else {
        const streakCount = isSpeedPhase ? 4 : 2;
        const streakSpeed = isSpeedPhase ? 0.065 : 0.032;
        for (let l = 0; l < streakCount; l++) {
          const lineY = blockY - halfSize * 0.55 + l * (halfSize * 0.36);
          const lineLen = (isSpeedPhase ? (isCompact ? 15 : 22) : (isCompact ? 9 : 13)) - l * 2;
          const offset = (elapsed * streakSpeed + l * 7) % 12;
          ctx.beginPath();
          ctx.moveTo(blockX - halfSize - 16 - offset, lineY);
          ctx.lineTo(blockX - halfSize - 16 - offset - lineLen, lineY);
          ctx.strokeStyle = `rgba(${activeRgb}, ${(isSpeedPhase ? 0.72 : 0.42) - l * 0.1})`;
          ctx.lineWidth = isSpeedPhase ? 1.4 : 1.1;
          ctx.stroke();
        }
      }

      // Compute Block Rotation locked cleanly to roundness (flat 0 while pure square 0->4s, then smooth wobble -> roll)
      let rotation = 0;
      if (roundness > 0 && roundness < 0.35) {
        rotation = Math.sin((roundness / 0.35) * Math.PI * 2) * 0.08;
      } else if (roundness >= 0.35) {
        const rollStartP = (circleStartT + (convertEndT - circleStartT) * 0.4) / convertEndT;
        const rollStartTravel = struggleTravelAt(rollStartP);
        const rollDist = Math.max(0, travelT - rollStartTravel) * (blockMaxX - blockMinX);
        rotation = rollDist / halfSize;
      }

      // Draw Morphing Block (Square -> Circle)
      ctx.save();
      ctx.translate(blockX, blockY);
      ctx.rotate(rotation);

      traceMorphSquareToCircle(ctx, halfSize, roundness);
      const fillGrad = ctx.createLinearGradient(-halfSize, -halfSize, halfSize, halfSize);
      fillGrad.addColorStop(0, `rgba(${activeRgb}, ${isSpeedPhase ? 0.42 : 0.34})`);
      fillGrad.addColorStop(1, `rgba(${activeRgb}, 0.16)`);
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Lightweight outer neon halo stroke instead of expensive software shadowBlur
      ctx.lineWidth = (isCompact ? 1.8 : 2.1) + (isSpeedPhase ? 4 : 2 + effortIntensity * 2);
      ctx.strokeStyle = `rgba(${activeRgb}, ${isSpeedPhase ? 0.24 : 0.16 + effortIntensity * 0.08})`;
      ctx.stroke();

      ctx.lineWidth = isCompact ? 1.8 : 2.1;
      ctx.strokeStyle = `rgba(${activeRgb}, 0.98)`;
      ctx.stroke();

      // Wheel spokes fade in smoothly as the block turns into a circle and spin fast during speed-up
      if (roundness > 0.6) {
        const spokeAlpha = clamp01((roundness - 0.6) / 0.35) * 0.85;
        ctx.strokeStyle = `rgba(${activeRgb}, ${spokeAlpha})`;
        ctx.lineWidth = 1.25;
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (halfSize * 0.28), Math.sin(ang) * (halfSize * 0.28));
          ctx.lineTo(Math.cos(ang) * (halfSize * 0.72), Math.sin(ang) * (halfSize * 0.72));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, halfSize * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${activeRgb}, ${spokeAlpha})`;
        ctx.fill();
      }
      ctx.restore();

      // Draw Pushing Boy anchored directly behind the block
      const contactX = blockX - halfSize + (roundness > 0.7 ? 1.5 : 0.5);
      const contactY = blockY - halfSize * 0.08;

      const stridePhase = rawT * 26 + travelT * 38;
      const shovePulse = 0.5 + 0.5 * Math.sin(stridePhase * 2);

      // Deep power-push forward lean while square (0->4s), easing smoothly as block rounds (4s->12s), athletic sprint (12->15s)
      const leanRad = isSpeedPhase
        ? lerp(0.28, 0.16, clamp01((rawT - convertEndT) / (1 - convertEndT)))
        : rawT <= circleStartT
          ? lerp(0.78, 0.7, rawT / circleStartT) + effortIntensity * 0.04 * shovePulse
          : lerp(0.7, 0.28, Math.pow(roundness, 0.95)) + effortIntensity * 0.04 * shovePulse;

      const torsoLen = 13.5 * scale;
      const hipX = contactX - (10.5 + Math.sin(leanRad) * 6.8) * scale;
      const hipY =
        groundY -
        (11.5 - 2.1 * effortIntensity) * scale +
        Math.abs(Math.sin(stridePhase)) * (isSpeedPhase ? 1.3 : 0.65);

      const shoulderX = hipX + Math.sin(leanRad) * torsoLen;
      const shoulderY = hipY - Math.cos(leanRad) * torsoLen;

      const headR = 3.5 * scale;
      const strainJitter = effortIntensity * 0.45 * Math.sin(elapsed * 0.045);
      const headX = shoulderX + Math.sin(leanRad * 0.75) * (headR + 2.3 * scale) + strainJitter;
      const headY = shoulderY - Math.cos(leanRad * 0.75) * (headR + 2.3 * scale);

      const strideAmp = lerp(4.3, 7.2, isSpeedPhase ? 1 : morphT) * scale;
      const leg1Swing = Math.sin(stridePhase) * strideAmp;
      const leg2Swing = Math.sin(stridePhase + Math.PI) * strideAmp;
      const braceBackOffset = (2.0 + 3.8 * effortIntensity) * scale;

      const foot1X = hipX - braceBackOffset + leg1Swing;
      const foot1Y = groundY - Math.max(0, -Math.cos(stridePhase)) * (isSpeedPhase ? 2.5 : 1.8) * scale;
      const knee1X = (hipX + foot1X) * 0.5 + 2.5 * scale;
      const knee1Y = (hipY + foot1Y) * 0.5 - 0.9 * scale;

      const foot2X = hipX - braceBackOffset + leg2Swing;
      const foot2Y = groundY - Math.max(0, -Math.cos(stridePhase + Math.PI)) * (isSpeedPhase ? 2.5 : 1.8) * scale;
      const knee2X = (hipX + foot2X) * 0.5 + 2.5 * scale;
      const knee2Y = (hipY + foot2Y) * 0.5 - 0.9 * scale;

      // Contact pressure arcs & effort ticks during intense early struggle (visible right from left edge 0s)
      if (effortIntensity > 0.16) {
        const pulseWave = (elapsed * 0.0045) % 1;
        const rippleOriginX = Math.max(2, contactX);
        ctx.save();
        ctx.lineCap = 'round';
        // Force ripples at the block contact point (or left wall opening while emerging)
        for (let r = 0; r < 2; r++) {
          const wave = (pulseWave + r * 0.5) % 1;
          const arcRadius = (3.2 + wave * 6.5) * scale;
          const startAng = contactX < 2 ? -Math.PI * 0.32 : Math.PI * 0.68;
          const endAng = contactX < 2 ? Math.PI * 0.32 : Math.PI * 1.32;
          ctx.beginPath();
          ctx.arc(rippleOriginX, contactY, arcRadius, startAng, endAng);
          ctx.strokeStyle = `rgba(${activeRgb}, ${(1 - wave) * effortIntensity * 0.72})`;
          ctx.lineWidth = 1.4 * scale;
          ctx.stroke();
        }

        // Effort strain ticks radiating above head/shoulders
        if (effortIntensity > 0.28) {
          const tickAlpha = clamp01((effortIntensity - 0.28) / 0.55) * (0.45 + 0.45 * shovePulse);
          const tickAngles = [-2.35, -1.9, -1.45];
          for (let t = 0; t < tickAngles.length; t++) {
            const ang = tickAngles[t];
            const innerR = headR + (2.6 + (t === 1 ? 1.1 : 0)) * scale;
            const outerR = innerR + (2.6 + shovePulse * 1.4) * scale;
            ctx.beginPath();
            ctx.moveTo(headX + Math.cos(ang) * innerR, headY + Math.sin(ang) * innerR);
            ctx.lineTo(headX + Math.cos(ang) * outerR, headY + Math.sin(ang) * outerR);
            ctx.strokeStyle = `rgba(251, 191, 36, ${tickAlpha})`;
            ctx.lineWidth = 1.25 * scale;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Back Leg
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(knee2X, knee2Y);
      ctx.lineTo(foot2X, foot2Y);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.78)';
      ctx.lineWidth = 2.2 * scale;
      ctx.stroke();

      // Back Arm
      const elbowBackX = (shoulderX + contactX) * 0.5 - effortIntensity * 0.8 * scale;
      const elbowBackY = (shoulderY + contactY) * 0.5 + (2.1 - effortIntensity * 0.7) * scale;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY + 0.5);
      ctx.lineTo(elbowBackX, elbowBackY);
      ctx.lineTo(contactX, contactY + 1.5);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.lineWidth = 1.9 * scale;
      ctx.stroke();

      // Front Leg
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(knee1X, knee1Y);
      ctx.lineTo(foot1X, foot1Y);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.4 * scale;
      ctx.stroke();

      // Torso
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(shoulderX, shoulderY);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.1 * scale;
      ctx.stroke();

      // Front Arm
      const elbowFrontX = (shoulderX + contactX) * 0.5 - (0.5 + effortIntensity * 0.6) * scale;
      const elbowFrontY = (shoulderY + contactY) * 0.5 + (1.4 - effortIntensity * 0.6) * scale;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(elbowFrontX, elbowFrontY);
      ctx.lineTo(contactX, contactY);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.1 * scale;
      ctx.stroke();

      // Boy Head
      ctx.beginPath();
      ctx.arc(headX, headY, headR, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Focus headband
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.9, headY - headR * 0.25);
      ctx.lineTo(headX + headR * 0.9, headY - headR * 0.25);
      ctx.strokeStyle = `rgba(${activeRgb}, 0.95)`;
      ctx.lineWidth = 1.5 * scale;
      ctx.stroke();

      // Show "DOUBLE CLICK" on the right side empty space while the boy emerges from left box (0 -> 1.5s), then hide immediately
      if (showDoubleClickHint && elapsed < 1500) {
        const hintAlpha =
          elapsed < 180
            ? elapsed / 180
            : elapsed > 1250
              ? (1500 - elapsed) / 250
              : 1;
        ctx.save();
        ctx.font = `800 ${isCompact ? 8 : 10.5}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(251, 191, 36, ${clamp01(hintAlpha) * 0.92})`;
        ctx.fillText('DOUBLE CLICK', width - (isCompact ? 10 : 16), groundY * 0.48);
        ctx.restore();
      }
}

const OLD_HABIT_LOOP_DURATION_MS = 15000; // Exact 15-second loop

function drawShadowOrRunner(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  groundY: number,
  leanRad: number,
  stridePhase: number,
  strideAmp: number,
  scale: number,
  options: {
    isShadow: boolean;
    alpha: number;
    bodyColor: string;
    backLegColor: string;
    headbandColor: string;
    slump?: number;
    glowRgb?: string;
  }
) {
  if (options.alpha <= 0.02) return;

  const slump = options.slump ?? 0;
  const torsoLen = (13.5 - slump * 1.4) * scale;
  const bounce = Math.abs(Math.sin(stridePhase)) * (options.isShadow ? 0.55 : 1.35);
  const hipY = groundY - (11.5 - slump * 1.6) * scale + bounce;

  const shoulderX = hipX + Math.sin(leanRad) * torsoLen;
  const shoulderY = hipY - Math.cos(leanRad) * torsoLen;

  const headR = (options.isShadow ? 3.75 : 3.5) * scale;
  const headX =
    shoulderX + Math.sin(leanRad * (options.isShadow ? 1.05 : 0.75)) * (headR + (2.3 - slump * 0.5) * scale);
  const headY =
    shoulderY - Math.cos(leanRad * (options.isShadow ? 1.05 : 0.75)) * (headR + (2.3 - slump * 0.5) * scale);

  const leg1Swing = Math.sin(stridePhase) * strideAmp;
  const leg2Swing = Math.sin(stridePhase + Math.PI) * strideAmp;

  const foot1X = hipX + leg1Swing;
  const foot1Y = groundY - Math.max(0, -Math.cos(stridePhase)) * (options.isShadow ? 1.4 : 2.5) * scale;
  const knee1X = (hipX + foot1X) * 0.5 + 2.2 * scale;
  const knee1Y = (hipY + foot1Y) * 0.5 - 0.9 * scale;

  const foot2X = hipX + leg2Swing;
  const foot2Y = groundY - Math.max(0, -Math.cos(stridePhase + Math.PI)) * (options.isShadow ? 1.4 : 2.5) * scale;
  const knee2X = (hipX + foot2X) * 0.5 + 2.2 * scale;
  const knee2Y = (hipY + foot2Y) * 0.5 - 0.9 * scale;

  ctx.save();
  ctx.globalAlpha = clamp01(options.alpha);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Back Leg
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(knee2X, knee2Y);
  ctx.lineTo(foot2X, foot2Y);
  ctx.strokeStyle = options.backLegColor;
  ctx.lineWidth = 2.2 * scale;
  ctx.stroke();

  // Back Arm
  const backArmX = shoulderX - Math.cos(stridePhase) * 4.4 * scale - (options.isShadow ? 1.2 : 2.2) * scale;
  const backArmY = shoulderY + 4.8 * scale - Math.sin(stridePhase) * 2.1 * scale;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo((shoulderX + backArmX) * 0.5 - 1.2 * scale, (shoulderY + backArmY) * 0.5 + 1.4 * scale);
  ctx.lineTo(backArmX, backArmY);
  ctx.strokeStyle = options.backLegColor;
  ctx.lineWidth = 1.9 * scale;
  ctx.stroke();

  // Front Leg
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(knee1X, knee1Y);
  ctx.lineTo(foot1X, foot1Y);
  ctx.strokeStyle = options.bodyColor;
  ctx.lineWidth = 2.4 * scale;
  ctx.stroke();

  // Torso
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.strokeStyle = options.bodyColor;
  ctx.lineWidth = 3.1 * scale;
  ctx.stroke();

  // Front Arm
  const armReach = options.isShadow ? 3.4 : 5.6;
  const fx = shoulderX + Math.cos(stridePhase) * armReach * scale + (options.isShadow ? 2.4 : 4.6) * scale;
  const fy = shoulderY + (options.isShadow ? 5.6 : 4.2) * scale + Math.sin(stridePhase) * 2.4 * scale;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo((shoulderX + fx) * 0.5, (shoulderY + fy) * 0.5 + 1.8 * scale);
  ctx.lineTo(fx, fy);
  ctx.strokeStyle = options.bodyColor;
  ctx.lineWidth = 2.1 * scale;
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = options.bodyColor;
  ctx.fill();

  if (options.isShadow) {
    ctx.strokeStyle = options.headbandColor;
    ctx.lineWidth = 1.1 * scale;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(headX - headR * 0.9, headY - headR * 0.25);
    ctx.lineTo(headX + headR * 0.9, headY - headR * 0.25);
    ctx.strokeStyle = options.headbandColor;
    ctx.lineWidth = 1.6 * scale;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDropOldHabitFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rawElapsed: number,
  showDoubleClickHint = false,
  durationMs = OLD_HABIT_LOOP_DURATION_MS
) {
  const safeDuration = Math.max(1000, durationMs);
  const elapsed = rawElapsed % safeDuration;
  const rawT = elapsed / safeDuration;

  const isCompact = width < 230;
  const scale = isCompact ? 0.9 : 1.08;
  const groundOffset = isCompact ? 11 : Math.min(19, Math.max(12, Math.round(height * 0.16)));
  const groundY = height - groundOffset;

  // Color progression: warm amber while catching up -> gradually shifts to emerald/cyan as he pulls ahead
  const catchUpEndT = 5 / 15; // 0s -> 5s: shadow stays ahead through 4s while gap shrinks gradually until both align in the 5th second
  const evolveMix = clamp01((rawT - catchUpEndT) / 0.55);
  const rCol = Math.round(lerp(251, 52, evolveMix));
  const gCol = Math.round(lerp(191, 211, evolveMix));
  const bCol = Math.round(lerp(36, 153, evolveMix));
  const activeRgb = `${rCol}, ${gCol}, ${bCol}`;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Left (old shadow fade) & Right (bright forward destination) subtle edge portals
  const leftGlow = ctx.createLinearGradient(0, 0, 16, 0);
  leftGlow.addColorStop(0, 'rgba(148, 163, 184, 0.18)');
  leftGlow.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, 16, height);

  const rightGlow = ctx.createLinearGradient(width - 18, 0, width, 0);
  rightGlow.addColorStop(0, 'rgba(52, 211, 153, 0)');
  rightGlow.addColorStop(1, 'rgba(52, 211, 153, 0.28)');
  ctx.fillStyle = rightGlow;
  ctx.fillRect(width - 18, 0, 18, height);

  // Clean edge-to-edge ground line
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, groundY + 1);
  ctx.lineTo(width, groundY + 1);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Timeline (15s total):
  // 0s -> 4s: Old version shadow is much taller & stays ahead while distance & height gradually decrease
  // 4s -> 5s (5th second): Both meet horizontally at 5s while shadow still remains slightly taller
  // 5s -> 15s: Boy pulls ahead & grows taller while shadow continues shrinking gradually yet stays clearly visible
  const leadGap = 26 * scale;
  const maxGap = Math.min(width * 0.34, 96 * scale);
  const startBoyX = -3 * scale;
  const meetX = Math.max(width * 0.28, 54 * scale);

  let boyX = startBoyX;
  let shadowX = startBoyX + leadGap;
  let boyLean = 0.38;
  let shadowLean = 0.28;
  let boyStridePhase = 0;
  let shadowStridePhase = 0;
  let boyStrideAmp = 4.5 * scale;
  let shadowStrideAmp = 4.6 * scale;
  let boyScale = 0.86 * scale;
  let shadowScale = 1.54 * scale;
  let shadowSlump = 0.08;
  let shadowAlpha = 0.85;

  if (rawT <= catchUpEndT) {
    // 0s -> 5s: Shadow starts very tall & ahead, shrinking gradually until aligned at 5s (still slightly taller than boy)
    const p = rawT / catchUpEndT;
    const remainingLead = leadGap * (1 - Math.pow(p, 1.7));
    boyX = lerp(startBoyX, meetX, p);
    shadowX = boyX + remainingLead;
    boyLean = lerp(0.38, 0.34, p);
    shadowLean = lerp(0.28, 0.38, p);
    boyStridePhase = p * 16;
    shadowStridePhase = p * 13;
    boyScale = lerp(0.86, 0.98, p) * scale;
    shadowScale = lerp(1.54, 1.14, Math.pow(p, 1.1)) * scale;
    shadowSlump = lerp(0.08, 0.35, p);
    shadowAlpha = lerp(0.85, 0.78, p);
    boyStrideAmp = lerp(4.5, 5.0, p) * boyScale;
    shadowStrideAmp = lerp(4.6, 4.2, p) * shadowScale;
  } else {
    // 5s -> 15s: Boy pulls ahead & grows stronger while shadow shrinks gradually to smaller size without disappearing
    const u = (rawT - catchUpEndT) / (1 - catchUpEndT);
    const runnerU = 0.72 * u + 0.28 * Math.pow(u, 1.35);
    const currentGap = lerp(0, maxGap, Math.pow(u, 1.05));

    boyX = lerp(meetX, width + 22 * scale, clamp01(runnerU));
    shadowX = boyX - currentGap;

    boyLean = lerp(0.34, 0.2, clamp01(u * 1.4));
    shadowLean = lerp(0.38, 0.54, u);
    boyStridePhase = 16 + runnerU * 44;
    shadowStridePhase = 13 + u * 24;
    boyScale = lerp(0.98, 1.08, clamp01(u * 1.4)) * scale;
    shadowScale = lerp(1.14, 0.78, Math.pow(u, 0.92)) * scale;
    shadowSlump = lerp(0.35, 0.85, u);
    shadowAlpha = lerp(0.78, 0.64, u);
    boyStrideAmp = lerp(5.0, 6.6, u) * boyScale;
    shadowStrideAmp = lerp(4.2, 3.4, u) * shadowScale;
  }

  // Ground trail behind the runner (crimson/slate past fading into emerald present)
  const trailEnd = Math.max(0, Math.min(width, boyX));
  if (trailEnd > 0) {
    const grad = ctx.createLinearGradient(0, 0, trailEnd, 0);
    grad.addColorStop(0, 'rgba(148, 163, 184, 0.28)');
    grad.addColorStop(Math.min(0.75, Math.max(0.05, shadowX / Math.max(1, trailEnd))), 'rgba(244, 63, 94, 0.45)');
    grad.addColorStop(1, `rgba(${activeRgb}, 0.98)`);
    ctx.beginPath();
    ctx.moveTo(0, groundY + 1);
    ctx.lineTo(trailEnd, groundY + 1);
    ctx.strokeStyle = grad;
    ctx.lineWidth = rawT > 0.55 ? 2.4 : 2;
    ctx.stroke();
  }

  // Subtle shadow echo between old shadow and running boy once separation opens
  const separation = boyX - shadowX;
  if (separation > 14 * scale) {
    const echoX = lerp(shadowX, boyX, 0.32);
    drawShadowOrRunner(
      ctx,
      echoX,
      groundY,
      lerp(shadowLean, boyLean, 0.35),
      lerp(shadowStridePhase, boyStridePhase, 0.35),
      lerp(shadowStrideAmp, boyStrideAmp, 0.35),
      lerp(shadowScale, boyScale, 0.35),
      {
        isShadow: true,
        alpha: 0.16,
        bodyColor: 'rgba(148, 163, 184, 0.4)',
        backLegColor: 'rgba(100, 116, 139, 0.25)',
        headbandColor: 'rgba(244, 63, 94, 0.22)',
        slump: 0.65,
      }
    );
  }

  // Ground shadow pool beneath the Old Version Shadow
  if (shadowX > -16) {
    ctx.save();
    ctx.globalAlpha = shadowAlpha * 0.65;
    ctx.beginPath();
    ctx.ellipse(shadowX, groundY + 1, 10 * shadowScale, 2.3 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.fill();
    ctx.restore();
  }

  // Draw the Old Version Shadow (starts very tall, stays slightly taller at 5s alignment, shrinks without disappearing)
  drawShadowOrRunner(
    ctx,
    shadowX,
    groundY,
    shadowLean,
    shadowStridePhase,
    shadowStrideAmp,
    shadowScale,
    {
      isShadow: true,
      alpha: shadowAlpha,
      bodyColor: 'rgba(148, 163, 184, 0.88)',
      backLegColor: 'rgba(100, 116, 139, 0.68)',
      headbandColor: 'rgba(244, 63, 94, 0.72)',
      slump: shadowSlump,
      glowRgb: '148, 163, 184',
    }
  );

  // Gentle speed streaks behind the New Version Boy after overtaking the old shadow
  if (rawT > catchUpEndT + 0.08) {
    const streakStrength = clamp01((rawT - (catchUpEndT + 0.08)) / 0.35);
    for (let l = 0; l < 3; l++) {
      const lineY = groundY - (7 + l * 5.2) * boyScale;
      const lineLen = ((isCompact ? 11 : 17) - l * 2.5) * streakStrength;
      const offset = (elapsed * 0.052 + l * 8) % 12;
      ctx.beginPath();
      ctx.moveTo(boyX - 11 * boyScale - offset, lineY);
      ctx.lineTo(boyX - 11 * boyScale - offset - lineLen, lineY);
      ctx.strokeStyle = `rgba(${activeRgb}, ${(0.65 - l * 0.14) * streakStrength})`;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // Draw the New Version Boy running smoothly forward
  drawShadowOrRunner(
    ctx,
    boyX,
    groundY,
    boyLean,
    boyStridePhase,
    boyStrideAmp,
    boyScale,
    {
      isShadow: false,
      alpha: 1,
      bodyColor: '#ffffff',
      backLegColor: 'rgba(148, 163, 184, 0.82)',
      headbandColor: `rgba(${activeRgb}, 0.98)`,
      slump: 0,
      glowRgb: activeRgb,
    }
  );

  if (showDoubleClickHint && elapsed < 1500) {
    const hintAlpha =
      elapsed < 180
        ? elapsed / 180
        : elapsed > 1250
          ? (1500 - elapsed) / 250
          : 1;
    ctx.save();
    ctx.font = `800 ${isCompact ? 8 : 10.5}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(251, 191, 36, ${clamp01(hintAlpha) * 0.92})`;
    ctx.fillText('DOUBLE CLICK', width - (isCompact ? 10 : 16), groundY * 0.48);
    ctx.restore();
  }
}

type DisciplinePushVariant = 'square-to-circle' | 'drop-old-habit';

interface DisciplinePushAnimationProps {
  showDoubleClickHint?: boolean;
  variant?: DisciplinePushVariant;
}

export const DisciplinePushAnimation: React.FC<DisciplinePushAnimationProps> = React.memo(({
  showDoubleClickHint = true,
  variant = 'square-to-circle',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth || 200;
    let height = container.clientHeight || 74;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    const resize = () => {
      width = Math.max(120, container.clientWidth);
      height = Math.max(56, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let accumulatedMs = 0;
    let lastTimestamp: number | null = null;
    let lastDrawTimestamp = 0;
    let isInView = true;
    let isPageVisible = !document.hidden;

    const drawCurrent = (elapsed: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      if (variant === 'drop-old-habit') {
        drawDropOldHabitFrame(
          ctx,
          width,
          height,
          elapsed,
          showDoubleClickHint,
          OLD_HABIT_LOOP_DURATION_MS
        );
      } else {
        drawPushSquareToCircleFrame(ctx, width, height, elapsed, showDoubleClickHint);
      }
      ctx.restore();
    };

    const renderFrame = (timestamp: number) => {
      if (!isInView || !isPageVisible) {
        rafId = 0;
        lastTimestamp = null;
        return;
      }
      if (lastTimestamp !== null) {
        accumulatedMs += Math.min(100, timestamp - lastTimestamp);
      }
      lastTimestamp = timestamp;
      // Render at steady <=60fps (skips redundant intermediate frames on 120Hz/144Hz screens)
      if (timestamp - lastDrawTimestamp >= 14) {
        lastDrawTimestamp = timestamp;
        drawCurrent(accumulatedMs);
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const syncLoop = () => {
      if (isInView && isPageVisible) {
        if (!rafId) {
          lastTimestamp = null;
          lastDrawTimestamp = 0;
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        lastTimestamp = null;
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isInView = entries.some((entry) => entry.isIntersecting);
              syncLoop();
            },
            { threshold: 0.01 }
          )
        : null;
    io?.observe(container);

    const handleVisibility = () => {
      isPageVisible = !document.hidden;
      syncLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    drawCurrent(0);
    syncLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      ro.disconnect();
    };
  }, [showDoubleClickHint, variant]);

  return (
    <div ref={containerRef} className="w-full h-full bg-black">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
});

DisciplinePushAnimation.displayName = 'DisciplinePushAnimation';
