import { drawPushSquareToCircleFrame } from '../components/DisciplinePushAnimation';

export type StoryCategory =
  | 'Discipline'
  | 'Consistency'
  | 'Motivation'
  | 'Inspiration'
  | 'Hard Work'
  | 'Struggle'
  | 'Dedication'
  | 'Life Lesson'
  | 'Mistake Study'
  | 'Study Focus';

export type StoryArchetype =
  | 'square-to-circle'
  | 'triangle-to-wheel'
  | 'daily-staircase'
  | 'rocket-countdown-climb'
  | 'break-the-wall'
  | 'tunnel-chisel'
  | 'drop-vessel'
  | 'ripple-ocean'
  | 'wind-shield'
  | 'deep-roots'
  | 'bamboo-shoot-sky'
  | 'fall-and-rise'
  | 'phoenix-rise'
  | 'mistake-to-check'
  | 'notebook-gold-pages'
  | 'recalibrate-aim'
  | 'radar-bullseye-lock'
  | 'stone-to-bridge'
  | 'hurdle-vault'
  | 'phone-vs-book'
  | 'hourglass-deep-flow'
  | 'forgetting-curve'
  | 'memory-vault-locks'
  | 'active-recall-spark'
  | 'prism-formula-merge'
  | 'clock-calm'
  | 'comparison-trap'
  | 'mirror-evolution'
  | 'synced-gears'
  | 'metronome-heartbeat'
  | 'domino-chain'
  | 'streak-constellation'
  | 'diamond-forge'
  | 'anvil-sword-temper'
  | 'tunnel-light'
  | 'lighthouse-lanterns'
  | 'balance-scale'
  | 'turtle-steady-rocket'
  | 'two-paths'
  | 'cliff-rope-anchor'
  | 'flywheel-spin'
  | 'sharpen-blade'
  | 'marathon-ghost'
  | 'torch-relay'
  | 'mountain-summit'
  | 'late-night-lamp'
  | 'weight-to-wings'
  | 'lighthouse-storm'
  | 'dawn-horizon';

export interface DisciplineVideoStory {
  id: string;
  number: string;
  title: string;
  category: StoryCategory;
  durationSec: number;
  durationMs: number;
  lesson: string;
  archetype: StoryArchetype;
  variant: 0 | 1;
  startRgb: [number, number, number];
  endRgb: [number, number, number];
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): string {
  const k = clamp01(t);
  return `${Math.round(lerp(a[0], b[0], k))}, ${Math.round(lerp(a[1], b[1], k))}, ${Math.round(lerp(a[2], b[2], k))}`;
}

function drawPerson(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  groundY: number,
  leanRad: number,
  stridePhase: number,
  scale: number,
  accentRgb: string,
  armTargetX?: number,
  armTargetY?: number,
  crouch = 0
) {
  const actualHipY = hipY + crouch * 6 * scale;
  const torsoLen = 14.5 * scale;
  const shoulderX = hipX + Math.sin(leanRad) * torsoLen;
  const shoulderY = actualHipY - Math.cos(leanRad) * torsoLen;

  const headR = 3.7 * scale;
  const headX = shoulderX + Math.sin(leanRad * 0.72) * (headR + 2.5 * scale);
  const headY = shoulderY - Math.cos(leanRad * 0.72) * (headR + 2.5 * scale);

  const strideAmp = 6.0 * scale * (1 - crouch * 0.65);
  const leg1 = Math.sin(stridePhase) * strideAmp;
  const leg2 = Math.sin(stridePhase + Math.PI) * strideAmp;

  const foot1X = hipX + leg1;
  const foot1Y = groundY - Math.max(0, -Math.cos(stridePhase)) * 2.6 * scale * (1 - crouch);
  const knee1X = (hipX + foot1X) * 0.5 + 2.6 * scale;
  const knee1Y = (actualHipY + foot1Y) * 0.5 - 1.1 * scale;

  const foot2X = hipX + leg2;
  const foot2Y = groundY - Math.max(0, -Math.cos(stridePhase + Math.PI)) * 2.6 * scale * (1 - crouch);
  const knee2X = (hipX + foot2X) * 0.5 + 2.6 * scale;
  const knee2Y = (actualHipY + foot2Y) * 0.5 - 1.1 * scale;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(hipX, actualHipY);
  ctx.lineTo(knee2X, knee2Y);
  ctx.lineTo(foot2X, foot2Y);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.76)';
  ctx.lineWidth = 2.3 * scale;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(hipX, actualHipY);
  ctx.lineTo(knee1X, knee1Y);
  ctx.lineTo(foot1X, foot1Y);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.5 * scale;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(hipX, actualHipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2 * scale;
  ctx.stroke();

  const targetX = armTargetX ?? shoulderX + Math.cos(stridePhase) * 5.6 * scale + 5 * scale;
  const targetY = armTargetY ?? shoulderY + 4.8 * scale + Math.sin(stridePhase) * 2.4 * scale;
  const elbowX = (shoulderX + targetX) * 0.5;
  const elbowY = (shoulderY + targetY) * 0.5 + 2 * scale;

  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(targetX, targetY);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2 * scale;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(headX - headR * 0.9, headY - headR * 0.25);
  ctx.lineTo(headX + headR * 0.9, headY - headR * 0.25);
  ctx.strokeStyle = `rgba(${accentRgb}, 0.96)`;
  ctx.lineWidth = 1.6 * scale;
  ctx.stroke();
}

function drawPolygonToCircle(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
  roundness: number,
  rotation: number
) {
  const steps = Math.max(sides * 8, 36);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const sector = (Math.PI * 2) / sides;
    const local = (((a % sector) + sector) % sector) - sector / 2;
    const polyR = (radius * Math.cos(sector / 2)) / Math.max(0.25, Math.cos(local));
    const r = lerp(polyR, radius, clamp01(roundness));
    const px = Math.cos(a + rotation) * r;
    const py = Math.sin(a + rotation) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawGroundBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  rgbStart: [number, number, number],
  rgbEnd: [number, number, number]
) {
  const leftGlow = ctx.createLinearGradient(0, 0, 16, 0);
  leftGlow.addColorStop(0, `rgba(${rgbStart.join(',')}, 0.18)`);
  leftGlow.addColorStop(1, `rgba(${rgbStart.join(',')}, 0)`);
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, 16, h);

  const rightGlow = ctx.createLinearGradient(w - 16, 0, w, 0);
  rightGlow.addColorStop(0, `rgba(${rgbEnd.join(',')}, 0)`);
  rightGlow.addColorStop(1, `rgba(${rgbEnd.join(',')}, 0.2)`);
  ctx.fillStyle = rightGlow;
  ctx.fillRect(w - 16, 0, 16, h);

  ctx.beginPath();
  ctx.moveTo(0, groundY + 1);
  ctx.lineTo(w, groundY + 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawDisciplineStoryFrame(
  story: DisciplineVideoStory,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rawElapsed: number
) {
  if (story.id === 'vid-01') {
    drawPushSquareToCircleFrame(ctx, w, h, rawElapsed, false, story.durationMs);
    return;
  }

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  const elapsed = rawElapsed % story.durationMs;
  const rawT = elapsed / story.durationMs;
  const scale = w < 360 ? 0.92 : w > 540 ? 1.25 : 1.08;
  const groundY = h - Math.round(16 * scale);
  const rgb = mixRgb(story.startRgb, story.endRgb, (rawT - 0.25) / 0.65);
  const v = story.variant;
  const walkCycle = Math.max(26, story.durationSec * 2.85);

  drawGroundBase(ctx, w, h, groundY, story.startRgb, story.endRgb);

  switch (story.archetype) {
    case 'square-to-circle': {
      // Variant 1: Sharp polygon morphing smoothly into a rolling wheel
      const sides = v === 1 ? 3 : 4;
      const halfSize = 14.5 * scale;
      const minX = halfSize + 2 * scale;
      const maxX = w + halfSize + 28 * scale;
      const morphStartT = 0.34;
      const convertT = 0.8;
      const travelT =
        rawT <= convertT
          ? 0.5 * Math.pow(rawT / convertT, 1.38)
          : 0.5 +
            0.5 *
              (0.32 * ((rawT - convertT) / 0.2) +
                0.68 * Math.pow((rawT - convertT) / 0.2, 1.45));
      const bx = lerp(minX, maxX, clamp01(travelT));
      const by = groundY - halfSize;
      const roundness =
        rawT >= convertT
          ? 1
          : rawT <= morphStartT
            ? 0
            : Math.pow((rawT - morphStartT) / (convertT - morphStartT), 1.05);
      const isFast = rawT >= convertT;
      const rot =
        roundness < 0.28
          ? 0
          : (Math.max(0, travelT - 0.16) * (maxX - minX)) / halfSize;

      ctx.save();
      ctx.translate(bx, by);
      drawPolygonToCircle(ctx, sides, halfSize, roundness, rot);
      ctx.fillStyle = `rgba(${rgb}, 0.28)`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${rgb}, 0.22)`;
      ctx.lineWidth = isFast ? 7 : 4.5;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${rgb}, 0.98)`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      const contactX = bx - halfSize + 1;
      const lean = lerp(0.54, 0.2, clamp01(rawT / convertT));
      drawPerson(
        ctx,
        contactX - (11 + Math.sin(lean) * 6) * scale,
        groundY - 12 * scale,
        groundY,
        lean,
        travelT * walkCycle,
        scale,
        rgb,
        contactX,
        by
      );
      break;
    }

    case 'daily-staircase': {
      const count = v === 0 ? 12 : 14;
      const padX = 24;
      const span = w - padX * 2;
      const stepW = span / count;
      const heights = Array.from({ length: count }, (_, i) =>
        lerp(6, h - 42, Math.pow(i / (count - 1), v === 0 ? 1.85 : 2.3))
      );
      const litIdx = Math.floor(rawT * (count + 1));

      for (let i = 0; i < count; i++) {
        const x = padX + i * stepW + 2;
        const bw = Math.max(4, stepW - 4);
        const bh = heights[i];
        const barRgb = mixRgb(story.startRgb, story.endRgb, i / (count - 1));
        const lit = i <= litIdx;
        ctx.fillStyle = lit ? `rgba(${barRgb}, 0.32)` : 'rgba(255,255,255,0.06)';
        ctx.strokeStyle = lit ? `rgba(${barRgb}, 0.95)` : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.4;
        ctx.fillRect(x, groundY - bh, bw, bh);
        ctx.strokeRect(x, groundY - bh, bw, bh);
      }

      const cx = lerp(-12, w + 20, rawT);
      const idf = clamp01((cx - padX) / Math.max(1, span)) * (count - 1);
      const i0 = Math.floor(idf);
      const i1 = Math.min(count - 1, i0 + 1);
      const sy = cx < padX ? groundY : cx > w - padX ? groundY - heights[count - 1] : groundY - lerp(heights[i0], heights[i1], idf - i0);
      drawPerson(ctx, cx, sy - 12 * scale, sy, 0.28, rawT * walkCycle, scale * 0.9, rgb);
      break;
    }

    case 'break-the-wall': {
      const strikes = v === 0 ? 5 : 6;
      const wallX = w * 0.56;
      const wallW = 18;
      const wallH = h * 0.54;
      const breakT = 0.74;
      const broken = rawT >= breakT;
      const sp = clamp01((rawT - 0.1) / (breakT - 0.1));
      const localS = (sp * strikes) % 1;
      const flash = !broken && rawT >= 0.1 && localS > 0.45 && localS < 0.65;

      if (!broken) {
        const shake = flash ? Math.sin(elapsed * 0.6) * 2.4 : 0;
        ctx.save();
        ctx.translate(wallX + shake, groundY - wallH);
        ctx.fillStyle = 'rgba(30,41,59,0.92)';
        ctx.strokeStyle = flash ? `rgba(${rgb}, 0.98)` : 'rgba(148,163,184,0.45)';
        ctx.lineWidth = 2;
        ctx.fillRect(0, 0, wallW, wallH);
        ctx.strokeRect(0, 0, wallW, wallH);
        const cracks = Math.min(4, Math.ceil(sp * 4));
        ctx.strokeStyle = `rgba(${story.startRgb.join(',')}, ${clamp01(sp + 0.2)})`;
        ctx.lineWidth = 1.6;
        for (let c = 0; c < cracks; c++) {
          ctx.beginPath();
          ctx.moveTo(2, wallH * (0.2 + c * 0.2));
          ctx.lineTo(wallW * 0.55, wallH * (0.3 + c * 0.16));
          ctx.lineTo(wallW - 2, wallH * (0.18 + c * 0.22));
          ctx.stroke();
        }
        ctx.restore();
      } else {
        const u = (rawT - breakT) / (1 - breakT);
        for (let k = 0; k < 7; k++) {
          ctx.fillStyle = `rgba(${rgb}, ${(1 - u) * 0.9})`;
          ctx.fillRect(wallX + u * (65 + k * 14), groundY - wallH * (0.15 + (k % 4) * 0.22) + u * u * 24, 4.5, 4.5);
        }
      }

      let hx = wallX - 24 * scale;
      let lean = 0.28;
      let stride = 0.3;
      let ax: number | undefined;
      let ay: number | undefined;
      if (rawT < 0.1) {
        hx = lerp(-14, wallX - 24 * scale, rawT / 0.1);
        stride = (rawT / 0.1) * 14;
      } else if (!broken) {
        const sw = Math.sin(localS * Math.PI * 2);
        lean = 0.32 + Math.max(0, sw) * 0.22;
        ax = wallX + (sw > 0 ? 3 : -10 * scale);
        ay = groundY - wallH * 0.5 - sw * 7 * scale;
      } else {
        const u = (rawT - breakT) / (1 - breakT);
        hx = lerp(wallX - 24 * scale, w + 24, u);
        lean = 0.2;
        stride = u * (walkCycle * 0.42);
      }
      drawPerson(ctx, hx, groundY - 13 * scale, groundY, lean, stride, scale, rgb, ax, ay);
      break;
    }

    case 'drop-vessel': {
      const cx = w * 0.46;
      const tankW = v === 0 ? 48 : 56;
      const tankH = h * 0.54;
      const fullT = 0.74;
      const fill = clamp01(rawT / fullT);
      const isFull = rawT >= fullT;

      if (!isFull) {
        const dc = (rawT * 8) % 1;
        const surfaceY = groundY - tankH * fill;
        const dy = lerp(10, surfaceY, dc * dc);
        ctx.beginPath();
        ctx.arc(cx, dy, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${story.startRgb.join(',')}, 0.96)`;
        ctx.fill();

        if (dc > 0.82) {
          const r = ((dc - 0.82) / 0.18) * (tankW * 0.35);
          ctx.beginPath();
          ctx.ellipse(cx, surfaceY, r, 2.2, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${rgb}, 0.75)`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      ctx.strokeStyle = `rgba(${rgb}, 0.9)`;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - tankW / 2, groundY - tankH, tankW, tankH);
      const liqH = Math.max(2, tankH * fill);
      ctx.fillStyle = `rgba(${rgb}, 0.42)`;
      ctx.fillRect(cx - tankW / 2 + 1.5, groundY - liqH, tankW - 3, liqH - 1);

      if (!isFull) {
        drawPerson(
          ctx,
          cx - tankW * 0.88,
          groundY - 12 * scale,
          groundY,
          0.18,
          Math.sin(rawT * Math.PI * 8) * 0.18,
          scale * 0.9,
          rgb,
          cx - tankW * 0.52,
          groundY - tankH * 0.72
        );
      } else {
        const u = (rawT - fullT) / (1 - fullT);
        ctx.beginPath();
        ctx.moveTo(cx + tankW / 2, groundY - tankH * 0.5);
        ctx.lineTo(lerp(cx + tankW / 2, w + 12, Math.min(1, u * 1.45)), groundY - tankH * 0.5);
        ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, 0.98)`;
        ctx.lineWidth = 4;
        ctx.stroke();
        drawPerson(
          ctx,
          lerp(cx - tankW * 0.88, w + 24, u),
          groundY - 13 * scale,
          groundY,
          0.22,
          u * (walkCycle * 0.45),
          scale,
          rgb
        );
      }
      break;
    }

    case 'wind-shield': {
      const travel = clamp01(0.45 * rawT + 0.55 * Math.pow(rawT, 1.38));
      const rx = lerp(-16, w + 24, travel);
      for (let p = 0; p < 12; p++) {
        const seed = (rawT * (2.6 + (p % 3) * 0.5) + p * 0.11) % 1;
        const px = w - seed * (w + 24);
        let py = 12 + ((p * 27 + v * 13) % (groundY - 22));
        const dist = Math.hypot(px - rx, py - (groundY - 16 * scale));
        if (dist < 26 * scale && dist > 1) py += ((py - (groundY - 16 * scale)) / dist) * (26 * scale - dist);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 10, py);
        ctx.strokeStyle = 'rgba(148,163,184,0.4)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(rx + 4 * scale, groundY - 15 * scale, 18 * scale, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.strokeStyle = `rgba(${rgb}, ${lerp(0.35, 0.96, rawT)})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      drawPerson(ctx, rx, groundY - 13 * scale, groundY, lerp(0.46, 0.18, rawT), travel * walkCycle, scale, rgb);
      break;
    }

    case 'deep-roots': {
      const cx = w * 0.54;
      const soilY = h * 0.64;
      ctx.beginPath();
      ctx.moveTo(0, soilY);
      ctx.lineTo(w, soilY);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const rootT = clamp01(rawT / 0.55);
      ctx.strokeStyle = `rgba(${story.startRgb.join(',')}, 0.84)`;
      ctx.lineWidth = 1.6;
      for (let b = 0; b < 5; b++) {
        const ang = Math.PI * 0.18 + (b / 4) * Math.PI * 0.64;
        const len = rootT * (h - soilY - 8);
        ctx.beginPath();
        ctx.moveTo(cx, soilY);
        ctx.lineTo(cx + Math.cos(ang) * len * 1.4, soilY + Math.sin(ang) * len);
        ctx.stroke();
      }
      drawPerson(ctx, cx - 32 * scale, soilY - 12 * scale, soilY, 0.24, Math.sin(rawT * Math.PI * 10) * 0.25, scale * 0.88, rgb, cx - 14 * scale, soilY - 10 * scale);
      if (rawT >= 0.5) {
        const shootT = clamp01((rawT - 0.5) / 0.5);
        const topY = soilY - Math.pow(shootT, 0.8) * (soilY - 14);
        ctx.beginPath();
        ctx.moveTo(cx, soilY);
        ctx.lineTo(cx, topY);
        ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, 0.98)`;
        ctx.lineWidth = 3;
        ctx.stroke();
        for (let lf = 1; lf <= 4; lf++) {
          const lt = clamp01((shootT - lf * 0.14) / 0.3);
          if (lt <= 0) continue;
          const ly = lerp(soilY, topY, lf / 4.5);
          const dir = lf % 2 === 0 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(cx, ly);
          ctx.quadraticCurveTo(cx + dir * 18 * lt, ly - 10 * lt, cx + dir * 28 * lt, ly - 4 * lt);
          ctx.stroke();
        }
      }
      break;
    }

    case 'fall-and-rise': {
      // Life Lesson: Trips & falls onto knee (0.28..0.44 & 0.58..0.68), recovers & finishes blazing fast!
      const rx = lerp(-12, w + 22, rawT);
      let crouch = 0;
      if (rawT >= 0.24 && rawT <= 0.38) {
        crouch = Math.sin(((rawT - 0.24) / 0.14) * Math.PI);
      } else if (v === 1 && rawT >= 0.54 && rawT <= 0.66) {
        crouch = Math.sin(((rawT - 0.54) / 0.12) * Math.PI);
      }
      // Rising halo when standing back up
      if (crouch > 0.2) {
        ctx.beginPath();
        ctx.arc(rx, groundY - 10 * scale, 16 * crouch, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${story.startRgb.join(',')}, 0.45)`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      drawPerson(ctx, rx, groundY - 12 * scale, groundY, crouch > 0.3 ? 0.55 : lerp(0.32, 0.18, rawT), rawT * walkCycle, scale, rgb, undefined, undefined, crouch * 0.8);
      break;
    }

    case 'mistake-to-check': {
      // Boy converts 4 Red 'X' mistake blocks along track into glowing Green Check blocks and crosses smoothly
      const count = 4;
      const startX = w * 0.22;
      const gap = (w * 0.62) / (count - 1);
      const walkerX = lerp(-14, w + 22, rawT);

      for (let i = 0; i < count; i++) {
        const bx = startX + i * gap;
        const fixed = walkerX >= bx - 6;
        const bSize = 11 * scale;
        ctx.save();
        ctx.translate(bx, groundY - bSize);
        ctx.strokeStyle = fixed ? 'rgba(52,211,153,0.95)' : 'rgba(244,63,94,0.9)';
        ctx.fillStyle = fixed ? 'rgba(52,211,153,0.18)' : 'rgba(244,63,94,0.14)';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-bSize, -bSize, bSize * 2, bSize * 2);
        ctx.strokeRect(-bSize, -bSize, bSize * 2, bSize * 2);
        ctx.beginPath();
        if (!fixed) {
          ctx.moveTo(-4, -4);
          ctx.lineTo(4, 4);
          ctx.moveTo(4, -4);
          ctx.lineTo(-4, 4);
        } else {
          ctx.moveTo(-5, 0);
          ctx.lineTo(-1, 4);
          ctx.lineTo(5, -4);
        }
        ctx.stroke();
        ctx.restore();
      }
      drawPerson(ctx, walkerX, groundY - 13 * scale, groundY, 0.28, rawT * walkCycle, scale, rgb);
      break;
    }

    case 'recalibrate-aim': {
      // Mistake Study: Boy fires 6 shots toward target on right; early ones miss wide, recalibrates angle to hit bullseye!
      const tx = w - 34;
      const ty = groundY * 0.45;
      for (let r = 3; r >= 1; r--) {
        ctx.beginPath();
        ctx.arc(tx, ty, r * 6 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = r === 1 ? `rgba(${story.endRgb.join(',')}, 0.95)` : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const shots = 6;
      const shotIdx = Math.min(shots - 1, Math.floor(rawT * shots));
      const shotT = (rawT * shots) % 1;
      const boyX = 44;
      const boyY = groundY - 16 * scale;
      const missOffsets = [-28, 22, -14, 8, -3, 0];
      const targetY = ty + missOffsets[shotIdx];
      const hitTarget = shotT > 0.72;
      const px = lerp(boyX + 12, tx, Math.min(1, shotT / 0.72));
      const py = lerp(boyY - 4, targetY, Math.min(1, shotT / 0.72));

      ctx.beginPath();
      ctx.moveTo(px - 10, py - (targetY - (boyY - 4)) * 0.04);
      ctx.lineTo(px, py);
      ctx.strokeStyle = shotIdx === shots - 1 ? `rgba(${story.endRgb.join(',')}, 1)` : 'rgba(251,191,36,0.9)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      if (hitTarget && shotIdx === shots - 1) {
        ctx.beginPath();
        ctx.arc(tx, ty, (shotT - 0.72) * 85, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, ${1 - (shotT - 0.72) * 3})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      drawPerson(ctx, boyX, groundY - 12 * scale, groundY, 0.14, 0.2, scale, rgb, boyX + 14 * scale, boyY - 4);
      break;
    }

    case 'stone-to-bridge': {
      // Gap in ground; worker places 4 obstacle boulders one by one into gap to build bridge & crosses smoothly
      const gapLeft = w * 0.36;
      const gapRight = w * 0.66;
      const gapW = gapRight - gapLeft;
      ctx.fillStyle = '#000000';
      ctx.fillRect(gapLeft, groundY - 2, gapW, 8);

      const stones = 4;
      const stoneW = gapW / stones;
      const placedCount = Math.min(stones, Math.floor((rawT / 0.68) * stones));
      for (let i = 0; i < placedCount; i++) {
        ctx.fillStyle = `rgba(${rgb}, 0.4)`;
        ctx.strokeStyle = `rgba(${rgb}, 0.96)`;
        ctx.lineWidth = 1.6;
        ctx.fillRect(gapLeft + i * stoneW + 2, groundY - 8, stoneW - 4, 10);
        ctx.strokeRect(gapLeft + i * stoneW + 2, groundY - 8, stoneW - 4, 10);
      }

      if (rawT < 0.68) {
        const phase = (rawT / 0.68) * stones;
        const frac = phase % 1;
        const bx = lerp(26, gapLeft - 14, Math.sin(frac * Math.PI));
        if (frac < 0.62) {
          const sx = bx + 9 * scale;
          const sy = groundY - 20 * scale;
          ctx.fillStyle = `rgba(${rgb}, 0.45)`;
          ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
          ctx.lineWidth = 1.5;
          ctx.fillRect(sx - 6, sy - 5, 12, 10);
          ctx.strokeRect(sx - 6, sy - 5, 12, 10);
        }
        drawPerson(ctx, bx, groundY - 12 * scale, groundY, 0.3, rawT * walkCycle, scale, rgb, bx + 9 * scale, groundY - 18 * scale);
      } else {
        const u = (rawT - 0.68) / 0.32;
        const bx = lerp(gapLeft - 14, w + 22, u);
        drawPerson(ctx, bx, groundY - 12 * scale, groundY, 0.22, u * (walkCycle * 0.45), scale, rgb);
      }
      break;
    }

    case 'phone-vs-book': {
      // Study Focus: Boy sits/stands by glowing desk beam while blocking flying notification squares
      const deskX = w * 0.28;
      ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(deskX, groundY - 14 * scale, 22 * scale, 14 * scale);

      // Focus lamp cone growing brighter
      const cone = ctx.createRadialGradient(deskX + 11 * scale, groundY - 14 * scale, 4, deskX + 11 * scale, groundY - 20 * scale, lerp(30, 110, rawT));
      cone.addColorStop(0, `rgba(${story.endRgb.join(',')}, 0.36)`);
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, groundY);

      // Incoming distraction notifications blocked by shield
      for (let n = 0; n < 5; n++) {
        const nt = (rawT * 3 + n * 0.2) % 1;
        const nx = lerp(w + 10, deskX + 38 * scale, nt);
        const ny = 18 + n * ((groundY - 36) / 5);
        ctx.strokeStyle = `rgba(244, 63, 94, ${1 - nt * 0.8})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(nx, ny, 9, 7);
      }

      drawPerson(ctx, deskX - 14 * scale, groundY - 12 * scale, groundY, 0.22, 0.1, scale, rgb, deskX + 6 * scale, groundY - 15 * scale);
      break;
    }

    case 'forgetting-curve': {
      // Study Revision: Curve drops, then 3 crisp revision pulses push it right back to 100% locked mastery
      const padX = 24;
      const span = w - padX * 2;
      const maxH = h - 38;
      ctx.beginPath();
      const segs = 60;
      const limit = Math.floor(rawT * segs);
      for (let i = 0; i <= limit; i++) {
        const t = i / segs;
        let yRatio = 1;
        if (t < 0.25) yRatio = 1 - (t / 0.25) * 0.55;
        else if (t < 0.28) yRatio = lerp(0.45, 0.96, (t - 0.25) / 0.03);
        else if (t < 0.55) yRatio = 0.96 - ((t - 0.28) / 0.27) * 0.32;
        else if (t < 0.58) yRatio = lerp(0.64, 0.99, (t - 0.55) / 0.03);
        else yRatio = lerp(0.99, 1.0, (t - 0.58) / 0.42);

        const px = padX + t * span;
        const py = groundY - yRatio * maxH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = `rgba(${rgb}, 0.98)`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      drawPerson(ctx, lerp(padX, w - padX, rawT), groundY - 12 * scale, groundY, 0.2, rawT * (walkCycle * 0.9), scale * 0.85, rgb);
      break;
    }

    case 'active-recall-spark': {
      // Neural nodes connect into full glowing constellation as boy steps across
      const nodes = 7;
      const pts = Array.from({ length: nodes }, (_, i) => ({
        x: lerp(34, w - 34, i / (nodes - 1)),
        y: 24 + Math.sin(i * 1.9 + v) * (groundY * 0.28) + groundY * 0.16,
      }));
      const activeN = Math.floor(rawT * (nodes + 1));

      for (let i = 0; i < Math.min(nodes - 1, activeN); i++) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.strokeStyle = `rgba(${rgb}, 0.9)`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      for (let i = 0; i < nodes; i++) {
        const lit = i <= activeN;
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, lit ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = lit ? `rgba(${rgb}, 1)` : 'rgba(255,255,255,0.2)';
        ctx.fill();
      }
      drawPerson(ctx, lerp(16, w - 16, rawT), groundY - 12 * scale, groundY, 0.24, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }

    case 'clock-calm': {
      // Exam hall panic ring pulses fast at start; boy steadies breath -> calm expanding halo
      const cx = w * 0.5;
      const cy = groundY * 0.48;
      const panicFade = clamp01(1 - rawT / 0.55);
      const clockR = 24 * scale;

      // Ticking outer ring slowing down into calm steady glow
      ctx.beginPath();
      ctx.arc(cx, cy, clockR + Math.sin(elapsed * lerp(0.03, 0.004, rawT)) * 3 * panicFade, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb}, 0.9)`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Clock hand slowing from frantic spin to calm tick
      const handAng = rawT * Math.PI * (v === 0 ? 8 : 6) * (1 - rawT * 0.35);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(handAng) * clockR * 0.72, cy + Math.sin(handAng) * clockR * 0.72);
      ctx.stroke();

      drawPerson(ctx, cx - 34 * scale, groundY - 12 * scale, groundY, 0.12, 0.1, scale, rgb);
      break;
    }

    case 'comparison-trap': {
      // Ghost competitors zoom early then fade; steady boy focuses on his own vertical bar and overtakes!
      const ghostX = lerp(20, w * 0.55, Math.min(1, rawT * 1.8));
      const boyX = lerp(-12, w + 20, Math.pow(rawT, 1.35));

      ctx.globalAlpha = clamp01(1 - rawT * 1.1);
      drawPerson(ctx, ghostX, groundY - 12 * scale, groundY, 0.35, rawT * (walkCycle * 1.45), scale * 0.86, '148,163,184');
      ctx.globalAlpha = 1;

      drawPerson(ctx, boyX, groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale, rgb);
      break;
    }

    case 'synced-gears': {
      const cy = groundY * 0.45;
      const count = 4;
      const spacing = w / (count + 1);
      const speedMul = lerp(0.5, 2.8, Math.pow(rawT, 1.4));
      for (let g = 0; g < count; g++) {
        const gx = spacing * (g + 1);
        const gr = (10 + (g % 2) * 3) * scale;
        ctx.save();
        ctx.translate(gx, cy);
        ctx.rotate(elapsed * 0.002 * speedMul * (g % 2 === 0 ? 1 : -1));
        drawPolygonToCircle(ctx, 8, gr, 0.15, 0);
        ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
      drawPerson(ctx, lerp(-12, w + 20, rawT), groundY - 12 * scale, groundY, 0.24, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }

    case 'domino-chain': {
      const count = 9;
      const padX = Math.max(46, w * 0.18);
      const spacing = (w - padX - 28) / (count - 1);
      const domH = 24 * scale;
      for (let i = 0; i < count; i++) {
        const dx = padX + i * spacing;
        const triggerT = 0.12 + (i / count) * 0.68;
        const fallP = clamp01((rawT - triggerT) / 0.12);
        const dRgb = mixRgb(story.startRgb, story.endRgb, i / (count - 1));
        ctx.save();
        ctx.translate(dx, groundY);
        ctx.rotate(lerp(0, Math.PI * 0.42, fallP));
        ctx.fillStyle = fallP > 0 ? `rgba(${dRgb}, 0.42)` : 'rgba(255,255,255,0.12)';
        ctx.strokeStyle = `rgba(${dRgb}, 0.95)`;
        ctx.lineWidth = 1.7;
        ctx.fillRect(-3, -domH, 6, domH);
        ctx.strokeRect(-3, -domH, 6, domH);
        ctx.restore();
      }
      const bx = rawT < 0.15 ? lerp(-14, padX - 16 * scale, rawT / 0.15) : lerp(padX - 16 * scale, w + 18, (rawT - 0.15) / 0.85);
      drawPerson(ctx, bx, groundY - 12 * scale, groundY, 0.28, rawT * walkCycle, scale * 0.9, rgb);
      break;
    }

    case 'diamond-forge': {
      const cx = w * 0.52;
      const cy = groundY - 22 * scale;
      const r = 18 * scale;
      const refineT = clamp01(rawT / 0.8);
      const localS = (refineT * 6) % 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = `rgba(${rgb}, 0.78)`;
      ctx.shadowBlur = refineT > 0.85 ? 16 : 5;
      drawPolygonToCircle(ctx, Math.round(lerp(9, 4, refineT)), r, 0, refineT * Math.PI * 0.25);
      ctx.fillStyle = `rgba(${rgb}, ${lerp(0.15, 0.45, refineT)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${rgb}, 0.98)`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      const swing = rawT < 0.8 ? Math.sin(localS * Math.PI * 2) : -0.5;
      drawPerson(ctx, cx - 32 * scale, groundY - 13 * scale, groundY, 0.28 + Math.max(0, swing) * 0.18, 0.2, scale, rgb, cx - 12 * scale + swing * 5, cy - swing * 6);
      break;
    }

    case 'tunnel-light': {
      // Pitch dark cave; boy walks with tiny flame that expands into massive glowing horizon!
      const rx = lerp(24, w - 34, rawT);
      const radius = lerp(24, w * 0.75, Math.pow(rawT, 2.2));
      const g = ctx.createRadialGradient(rx + 12, groundY - 18, 4, rx + 12, groundY - 18, radius);
      g.addColorStop(0, `rgba(${rgb}, 0.55)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, groundY);

      drawPerson(ctx, rx, groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale, rgb, rx + 11 * scale, groundY - 21 * scale);
      break;
    }

    case 'balance-scale': {
      // Left side drops 6 small golden discs one-by-one until heavy right-side bar lifts & flips!
      const cx = w * 0.54;
      const py = groundY - 28 * scale;
      const discs = Math.floor(rawT * 7);
      const tilt = lerp(-0.34, 0.28, clamp01((discs - 2) / 4));

      ctx.beginPath();
      ctx.moveTo(cx, groundY);
      ctx.lineTo(cx, py);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, py);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.moveTo(-48 * scale, 0);
      ctx.lineTo(48 * scale, 0);
      ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Added daily discs on left pan
      for (let d = 0; d < Math.min(6, discs); d++) {
        ctx.fillStyle = `rgba(${rgb}, 0.9)`;
        ctx.fillRect(-44 * scale, -4 - d * 4, 16 * scale, 3);
      }
      // Single big goal block on right pan
      ctx.strokeStyle = 'rgba(248,250,252,0.75)';
      ctx.strokeRect(28 * scale, -14, 18 * scale, 14);
      ctx.restore();

      drawPerson(ctx, cx - 72 * scale, groundY - 12 * scale, groundY, 0.2, rawT * (walkCycle * 0.72), scale * 0.88, rgb);
      break;
    }

    case 'two-paths': {
      // Lower flat easy shortcut ends abruptly at cliff; upper steep steady slope climbs into radiant horizon!
      ctx.beginPath();
      ctx.moveTo(20, groundY);
      ctx.lineTo(w * 0.5, groundY);
      ctx.strokeStyle = 'rgba(244,63,94,0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(20, groundY);
      ctx.quadraticCurveTo(w * 0.5, groundY - 10, w - 26, 20);
      ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      const t = rawT;
      const mt = 1 - t;
      const px = mt * mt * 20 + 2 * mt * t * (w * 0.5) + t * t * (w - 26);
      const py = mt * mt * groundY + 2 * mt * t * (groundY - 10) + t * t * 20;
      drawPerson(ctx, px, py - 12 * scale, py, 0.34, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }

    case 'flywheel-spin': {
      const cx = w * 0.55;
      const cy = groundY - 22 * scale;
      const r = 20 * scale;
      const spinAngle = Math.pow(rawT, 2.2) * Math.PI * 22;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(spinAngle);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb}, 0.96)`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();

      drawPerson(ctx, cx - 34 * scale, groundY - 12 * scale, groundY, lerp(0.48, 0.16, rawT), rawT * (walkCycle * 0.78), scale, rgb, cx - r + 2, cy);
      break;
    }

    case 'sharpen-blade': {
      const wx = w * 0.54;
      const wy = groundY - 16 * scale;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(rawT * Math.PI * 16);
      ctx.beginPath();
      ctx.arc(0, 0, 14 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(148,163,184,0.65)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      // Flying sparks while grinding
      for (let s = 0; s < 5; s++) {
        const st = (rawT * 7 + s * 0.2) % 1;
        ctx.beginPath();
        ctx.arc(wx - 10 + st * 26, wy - 12 - Math.sin(st * Math.PI) * 14, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${1 - st})`;
        ctx.fill();
      }
      drawPerson(ctx, wx - 32 * scale, groundY - 12 * scale, groundY, 0.3, 0.2, scale, rgb, wx - 11 * scale, wy - 8 * scale);
      break;
    }

    case 'marathon-ghost': {
      // Racing Yesterday-Self ghost; steady cadence edges ahead cleanly in final stretch
      const yesterdayX = lerp(24, w * 0.88, rawT);
      const todayX = lerp(16, w + 18, Math.pow(rawT, 0.92));

      ctx.globalAlpha = 0.35;
      drawPerson(ctx, yesterdayX, groundY - 12 * scale, groundY, 0.24, rawT * (walkCycle * 0.92), scale * 0.9, '148,163,184');
      ctx.globalAlpha = 1;
      drawPerson(ctx, todayX, groundY - 12 * scale, groundY, 0.22, rawT * (walkCycle * 1.05), scale, rgb);
      break;
    }

    case 'torch-relay': {
      // Boy shields tiny ember through rain until it roars into a golden-emerald finish torch
      const rx = lerp(-12, w + 20, rawT);
      const tx = rx + 12 * scale;
      const ty = groundY - 24 * scale;
      const flameR = lerp(3.5, 11, Math.pow(rawT, 1.5)) * scale;

      ctx.beginPath();
      ctx.arc(tx, ty, flameR * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 0.24)`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tx, ty, flameR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 0.88)`;
      ctx.fill();

      drawPerson(ctx, rx, groundY - 12 * scale, groundY, 0.25, rawT * walkCycle, scale, rgb, tx, ty + 4);
      break;
    }

    case 'mountain-summit': {
      // Student climbs steep uphill slope step by step through effort until reaching sunlit peak banner
      const startX = 24;
      const peakX = w * 0.72;
      const peakY = Math.max(28, h * 0.22);
      const endX = w - 22;

      ctx.beginPath();
      ctx.moveTo(startX, groundY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(endX, groundY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(startX, groundY);
      ctx.lineTo(peakX, peakY);
      ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Peak flag glowing as climber ascends
      const flagProgress = clamp01((rawT - 0.65) / 0.35);
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(peakX, peakY - 20 * scale);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(peakX, peakY - 20 * scale);
      ctx.lineTo(peakX + 13 * scale, peakY - 15 * scale);
      ctx.lineTo(peakX, peakY - 10 * scale);
      ctx.closePath();
      ctx.fillStyle = `rgba(${story.endRgb.join(',')}, ${lerp(0.35, 1, flagProgress)})`;
      ctx.fill();

      const climbT = clamp01(0.65 * Math.pow(rawT, 1.1) + 0.35 * rawT);
      const cx = lerp(startX + 4, peakX - 6, climbT);
      const cy = lerp(groundY, peakY, climbT);
      drawPerson(ctx, cx, cy - 12 * scale, cy, lerp(0.5, 0.24, rawT), climbT * walkCycle, scale * 0.9, rgb);
      break;
    }

    case 'late-night-lamp': {
      // Quiet dark room; warm desk lamp glows steadily as study hours tick until sunrise fills horizon
      const deskX = w * 0.34;
      const dawnGlow = clamp01((rawT - 0.62) / 0.38);
      if (dawnGlow > 0) {
        const dg = ctx.createLinearGradient(0, groundY, 0, 0);
        dg.addColorStop(0, `rgba(${story.endRgb.join(',')}, ${dawnGlow * 0.28})`);
        dg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = dg;
        ctx.fillRect(0, 0, w, groundY);
      }

      // Desk & glowing lamp cone
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 2;
      ctx.strokeRect(deskX, groundY - 15 * scale, 26 * scale, 15 * scale);

      const lampX = deskX + 20 * scale;
      const lampY = groundY - 28 * scale;
      const cone = ctx.createRadialGradient(lampX, lampY, 3, lampX - 8, groundY - 8, 62 * scale);
      cone.addColorStop(0, `rgba(${story.startRgb.join(',')}, 0.45)`);
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lampX, lampY);
      ctx.lineTo(deskX - 10, groundY);
      ctx.lineTo(deskX + 38 * scale, groundY);
      ctx.closePath();
      ctx.fill();

      // Subtle circling hour arc in upper-right
      const clockX = w * 0.72;
      const clockY = groundY * 0.38;
      ctx.beginPath();
      ctx.arc(clockX, clockY, 16 * scale, -Math.PI / 2, -Math.PI / 2 + rawT * Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      drawPerson(ctx, deskX - 12 * scale, groundY - 12 * scale, groundY, 0.22, 0.1, scale, rgb, deskX + 8 * scale, groundY - 16 * scale);
      break;
    }

    case 'weight-to-wings': {
      // Heavy weights pull student down during struggle (0->0.55); then weight shatters into luminous soaring wings
      const splitT = 0.55;
      if (rawT < splitT) {
        const p = rawT / splitT;
        const bx = lerp(w * 0.24, w * 0.48, p);
        const crouch = 0.58 * (1 - p * 0.35);
        // Heavy hanging iron weight
        ctx.fillStyle = 'rgba(71, 85, 105, 0.85)';
        ctx.strokeStyle = `rgba(${story.startRgb.join(',')}, 0.88)`;
        ctx.lineWidth = 1.8;
        ctx.fillRect(bx - 16 * scale, groundY - 9 * scale, 10 * scale, 9 * scale);
        ctx.strokeRect(bx - 16 * scale, groundY - 9 * scale, 10 * scale, 9 * scale);
        drawPerson(ctx, bx, groundY - 12 * scale, groundY, 0.44, p * (walkCycle * 0.45), scale, rgb, undefined, undefined, crouch);
      } else {
        const u = (rawT - splitT) / (1 - splitT);
        const fx = lerp(w * 0.48, w + 24, u);
        const fy = lerp(groundY - 14 * scale, Math.max(26, groundY * 0.34), Math.pow(u, 0.78));
        const flap = Math.sin(u * Math.PI * 8) * 7 * scale;
        ctx.beginPath();
        ctx.moveTo(fx - 4 * scale, fy - 4 * scale);
        ctx.quadraticCurveTo(fx - 22 * scale, fy - 18 * scale - flap, fx - 32 * scale, fy - 6 * scale - flap);
        ctx.moveTo(fx + 2 * scale, fy - 4 * scale);
        ctx.quadraticCurveTo(fx - 12 * scale, fy - 22 * scale + flap * 0.5, fx - 24 * scale, fy - 14 * scale + flap * 0.5);
        ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, 0.96)`;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        drawPerson(ctx, fx, fy, fy + 12 * scale, 0.24, u * (walkCycle * 0.4), scale, rgb);
      }
      break;
    }

    case 'lighthouse-storm': {
      // Tall steady lighthouse cuts bright beam across dark ocean waves to guide forward
      const lx = w * 0.24;
      const topY = Math.max(26, groundY - 56 * scale);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 8 * scale, groundY);
      ctx.lineTo(lx - 4 * scale, topY);
      ctx.lineTo(lx + 4 * scale, topY);
      ctx.lineTo(lx + 8 * scale, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sweeping bright lighthouse beam steadying toward horizon
      const beamSpread = lerp(22, 46, rawT) * scale;
      const beamY = topY + Math.sin(rawT * Math.PI * 3) * (1 - rawT) * 14;
      const beamGrad = ctx.createLinearGradient(lx, topY, w, beamY);
      beamGrad.addColorStop(0, `rgba(${rgb}, 0.62)`);
      beamGrad.addColorStop(1, `rgba(${story.endRgb.join(',')}, 0.04)`);
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(lx + 4 * scale, topY + 2);
      ctx.lineTo(w, beamY - beamSpread);
      ctx.lineTo(w, beamY + beamSpread);
      ctx.closePath();
      ctx.fill();

      // Rolling waves at base
      for (let i = 0; i < 4; i++) {
        const wx = ((i * 80 - elapsed * 0.04) % (w + 60)) + (w + 60);
        const modX = (wx % (w + 60)) - 30;
        ctx.beginPath();
        ctx.arc(modX, groundY, 12, Math.PI, 0);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      drawPerson(ctx, lerp(lx + 24 * scale, w - 18, rawT), groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale * 0.9, rgb);
      break;
    }

    case 'dawn-horizon': {
      // Sun rises steadily from horizon while early riser keeps moving ahead in golden dawn glow
      const sunY = lerp(groundY + 12, Math.max(30, groundY * 0.35), Math.pow(rawT, 0.78));
      const sunX = w * 0.76;
      const sunR = lerp(8, 18, rawT) * scale;
      const halo = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunR * 4.5);
      halo.addColorStop(0, `rgba(${rgb}, 0.55)`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, groundY);

      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 0.96)`;
      ctx.fill();

      drawPerson(ctx, lerp(-12, w + 18, rawT), groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale, rgb);
      break;
    }

    case 'triangle-to-wheel': {
      // Sharp-edged triangle scrapes ground with friction sparks, gradually rounding corners into smooth rolling wheel
      const halfSize = 15 * scale;
      const minX = halfSize + 4 * scale;
      const maxX = w + halfSize + 24 * scale;
      const morphT = clamp01((rawT - 0.28) / 0.5);
      const travelT = rawT < 0.78 ? 0.54 * Math.pow(rawT / 0.78, 1.35) : 0.54 + 0.46 * ((rawT - 0.78) / 0.22);
      const bx = lerp(minX, maxX, clamp01(travelT));
      const by = groundY - halfSize;
      const rot = morphT < 0.25 ? 0 : (Math.max(0, travelT - 0.14) * (maxX - minX)) / halfSize;

      ctx.save();
      ctx.translate(bx, by);
      drawPolygonToCircle(ctx, 3, halfSize, morphT, rot);
      ctx.fillStyle = `rgba(${rgb}, 0.28)`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${rgb}, 0.22)`;
      ctx.lineWidth = morphT > 0.8 ? 6.5 : 4;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${rgb}, 0.98)`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      if (morphT < 0.7) {
        for (let s = 0; s < 4; s++) {
          const st = (rawT * 9 + s * 0.25) % 1;
          ctx.beginPath();
          ctx.arc(bx - halfSize * 0.6 - st * 14, groundY - st * 8, 1.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${story.startRgb.join(',')}, ${1 - st})`;
          ctx.fill();
        }
      }
      const cx = bx - halfSize;
      drawPerson(ctx, cx - 12 * scale, groundY - 12 * scale, groundY, lerp(0.52, 0.22, morphT), travelT * walkCycle, scale, rgb, cx, by);
      break;
    }

    case 'rocket-countdown-climb': {
      // Vertical rank ladder of glowing horizontal tiers; student climbs floor-by-floor to crown star
      const cx = w * 0.52;
      const tiers = 7;
      const topY = Math.max(24, groundY * 0.18);
      const stepY = (groundY - topY) / tiers;
      const reached = Math.floor(rawT * (tiers + 0.8));

      for (let i = 0; i < tiers; i++) {
        const y = groundY - (i + 1) * stepY;
        const barW = lerp(74, 34, i / (tiers - 1)) * scale;
        const lit = i <= reached;
        ctx.fillStyle = lit ? `rgba(${rgb}, 0.34)` : 'rgba(255,255,255,0.06)';
        ctx.strokeStyle = lit ? `rgba(${rgb}, 0.95)` : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.6;
        ctx.fillRect(cx - barW / 2, y, barW, 5);
        ctx.strokeRect(cx - barW / 2, y, barW, 5);
      }

      const py = lerp(groundY, topY, clamp01(rawT * 1.05));
      // Crown beacon at top
      ctx.beginPath();
      ctx.arc(cx, topY - 10 * scale, lerp(3, 8, clamp01((rawT - 0.7) / 0.3)), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${story.endRgb.join(',')}, ${rawT > 0.7 ? 1 : 0.3})`;
      ctx.fill();

      drawPerson(ctx, cx - 22 * scale, py - 12 * scale, py, 0.24, rawT * walkCycle, scale * 0.88, rgb, cx - 6 * scale, py - 8 * scale);
      break;
    }

    case 'tunnel-chisel': {
      // Crystalline barrier splits cleanly along glowing fracture lines as student chips and walks straight through
      const wallX = w * 0.54;
      const wallH = h * 0.56;
      const breakT = 0.72;
      const p = clamp01(rawT / breakT);

      if (rawT < breakT) {
        ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wallX, groundY);
        ctx.lineTo(wallX + 10, groundY - wallH * 0.5);
        ctx.lineTo(wallX + 2, groundY - wallH);
        ctx.lineTo(wallX + 20, groundY - wallH);
        ctx.lineTo(wallX + 24, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing radiating energy vein inside crystal growing with effort
        ctx.beginPath();
        ctx.moveTo(wallX + 6, groundY - wallH * 0.45);
        ctx.lineTo(wallX + 18 * p, groundY - wallH * (0.45 + 0.25 * p));
        ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, 0.95)`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else {
        const u = (rawT - breakT) / (1 - breakT);
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI - Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(wallX + 10, groundY - wallH * 0.5);
          ctx.lineTo(wallX + 10 + Math.cos(ang) * u * 75, groundY - wallH * 0.5 + Math.sin(ang) * u * 50);
          ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, ${1 - u})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      const hx = rawT < breakT ? wallX - 18 * scale : lerp(wallX - 18 * scale, w + 22, (rawT - breakT) / (1 - breakT));
      const swing = rawT < breakT ? Math.sin(rawT * Math.PI * 12) : 0;
      drawPerson(ctx, hx, groundY - 12 * scale, groundY, 0.28, rawT < breakT ? 0.3 : rawT * walkCycle, scale, rgb, hx + (14 + swing * 6) * scale, groundY - wallH * 0.48);
      break;
    }

    case 'ripple-ocean': {
      // Three small streams converge at center into a towering glowing wave crest that surges forward
      const mergeX = w * 0.44;
      const surgeT = 0.65;
      const buildP = clamp01(rawT / surgeT);

      for (let s = 0; s < 3; s++) {
        const sy = lerp(24 + s * 22, groundY - 16, buildP);
        ctx.beginPath();
        ctx.moveTo(18, 28 + s * 24);
        ctx.quadraticCurveTo(mergeX * 0.55, sy, mergeX, groundY - 12);
        ctx.strokeStyle = `rgba(${story.startRgb.join(',')}, ${0.35 + buildP * 0.5})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      const crestX = rawT < surgeT ? mergeX : lerp(mergeX, w + 24, (rawT - surgeT) / (1 - surgeT));
      const waveH = lerp(6, 36, Math.sin(clamp01(rawT * 1.1) * Math.PI * 0.75)) * scale;
      ctx.beginPath();
      ctx.moveTo(mergeX - 10, groundY);
      ctx.quadraticCurveTo(crestX, groundY - waveH, crestX + 18, groundY);
      ctx.fillStyle = `rgba(${rgb}, 0.36)`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${rgb}, 0.96)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      drawPerson(ctx, rawT < surgeT ? mergeX - 24 : crestX - 8, groundY - 12 * scale, groundY, 0.24, rawT * walkCycle, scale * 0.9, rgb);
      break;
    }

    case 'bamboo-shoot-sky': {
      // Wide underground roots expand silently (0->0.6), then segmented green bamboo stalks shoot rapidly upward!
      const soilY = h * 0.68;
      ctx.beginPath();
      ctx.moveTo(0, soilY);
      ctx.lineTo(w, soilY);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const cx = w * 0.54;
      const rootP = clamp01(rawT / 0.6);
      for (let r = -2; r <= 2; r++) {
        ctx.beginPath();
        ctx.moveTo(cx, soilY);
        ctx.lineTo(cx + r * 26 * rootP, soilY + (h - soilY - 8) * rootP);
        ctx.strokeStyle = `rgba(${story.startRgb.join(',')}, 0.8)`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const shootP = rawT <= 0.6 ? 0.04 : Math.pow((rawT - 0.6) / 0.4, 0.75);
      const topY = lerp(soilY - 4, 18, shootP);
      const segs = 5;
      for (let s = 0; s < segs; s++) {
        const y0 = lerp(soilY, topY, s / segs);
        const y1 = lerp(soilY, topY, (s + 0.85) / segs);
        ctx.beginPath();
        ctx.moveTo(cx, y0);
        ctx.lineTo(cx, y1);
        ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, 0.98)`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      drawPerson(ctx, cx - 34 * scale, soilY - 12 * scale, soilY, 0.16, Math.sin(rawT * Math.PI * 8) * 0.12, scale * 0.88, rgb, cx - 12 * scale, soilY - 8 * scale);
      break;
    }

    case 'phoenix-rise': {
      // Stumbles into dark crater dip around 0.35, then glowing upward arc bursts high and strong
      const craterX = w * 0.42;
      const rx = lerp(-12, w + 22, rawT);
      let py = groundY;
      if (rawT > 0.25 && rawT < 0.45) {
        py = groundY + Math.sin(((rawT - 0.25) / 0.2) * Math.PI) * 10;
      } else if (rawT >= 0.45) {
        const u = (rawT - 0.45) / 0.55;
        py = groundY - Math.sin(u * Math.PI) * (groundY * 0.46);
      }

      if (rawT >= 0.42) {
        const pulse = clamp01((rawT - 0.42) / 0.25);
        ctx.beginPath();
        ctx.arc(craterX, groundY, pulse * 36 * scale, Math.PI, 0);
        ctx.strokeStyle = `rgba(${rgb}, ${(1 - pulse) * 0.8})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawPerson(ctx, rx, py - 12 * scale, py, rawT < 0.45 ? 0.42 : 0.2, rawT * walkCycle, scale, rgb);
      break;
    }

    case 'notebook-gold-pages': {
      // Red error cards stack and flip one-by-one into glowing golden coin bars forming a tall trophy stack
      const count = 5;
      const startX = w * 0.24;
      const spacing = (w * 0.56) / (count - 1);
      const flipped = Math.floor(rawT * (count + 0.6));

      for (let i = 0; i < count; i++) {
        const x = startX + i * spacing;
        const done = i < flipped;
        const cardH = done ? 26 + i * 5 : 18;
        ctx.fillStyle = done ? 'rgba(251, 191, 36, 0.34)' : 'rgba(244, 63, 94, 0.2)';
        ctx.strokeStyle = done ? 'rgba(251, 191, 36, 0.98)' : 'rgba(244, 63, 94, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.fillRect(x - 10, groundY - cardH, 20, cardH);
        ctx.strokeRect(x - 10, groundY - cardH, 20, cardH);
      }
      drawPerson(ctx, lerp(18, w - 20, rawT), groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }

    case 'radar-bullseye-lock': {
      // Scattered floating aim rings converge smoothly onto single glowing crosshair bullseye
      const tx = w * 0.62;
      const ty = groundY * 0.46;
      const spread = (1 - Math.pow(rawT, 1.3)) * 42 * scale;

      for (let d = 0; d < 6; d++) {
        const ang = d * 1.1 + rawT * Math.PI * 3;
        const dx = tx + Math.cos(ang) * spread;
        const dy = ty + Math.sin(ang) * spread * 0.7;
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, 0.85)`;
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, ${0.35 + rawT * 0.65})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(tx, ty, 20 * scale, 0, Math.PI * 2);
      ctx.moveTo(tx - 26 * scale, ty);
      ctx.lineTo(tx + 26 * scale, ty);
      ctx.moveTo(tx, ty - 26 * scale);
      ctx.lineTo(tx, ty + 26 * scale);
      ctx.stroke();

      drawPerson(ctx, w * 0.22, groundY - 12 * scale, groundY, 0.14, 0.1, scale, rgb, w * 0.34, ty);
      break;
    }

    case 'hurdle-vault': {
      // Runner hurdles over 4 taller obstacle bars cleanly one by one
      const hurdles = 4;
      const runnerX = lerp(-12, w + 20, rawT);
      let liftY = 0;

      for (let i = 0; i < hurdles; i++) {
        const hx = w * (0.24 + i * 0.18);
        const hh = (12 + i * 3.5) * scale;
        const cleared = runnerX > hx + 8;
        ctx.strokeStyle = cleared ? `rgba(${story.endRgb.join(',')}, 0.95)` : 'rgba(244, 63, 94, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(hx, groundY);
        ctx.lineTo(hx, groundY - hh);
        ctx.stroke();

        const dist = Math.abs(runnerX - hx);
        if (dist < 24 * scale) {
          liftY = Math.max(liftY, Math.cos((dist / (24 * scale)) * (Math.PI / 2)) * (hh + 8));
        }
      }
      drawPerson(ctx, runnerX, groundY - liftY - 12 * scale, groundY - liftY, 0.28, rawT * walkCycle, scale * 0.92, rgb);
      break;
    }

    case 'hourglass-deep-flow': {
      // Tall glowing hourglass channels sand into bright concentrated pillar while outside distractions fade
      const cx = w * 0.56;
      const topY = Math.max(24, groundY - 56 * scale);
      const midY = (topY + groundY) * 0.5;
      const halfW = 18 * scale;

      ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, topY);
      ctx.lineTo(cx + halfW, topY);
      ctx.lineTo(cx, midY);
      ctx.lineTo(cx + halfW, groundY);
      ctx.lineTo(cx - halfW, groundY);
      ctx.lineTo(cx, midY);
      ctx.closePath();
      ctx.stroke();

      // Sand draining down into bottom cone
      const bottomFill = rawT;
      ctx.fillStyle = `rgba(${rgb}, 0.42)`;
      ctx.beginPath();
      ctx.moveTo(cx - halfW * bottomFill, groundY);
      ctx.lineTo(cx + halfW * bottomFill, groundY);
      ctx.lineTo(cx, lerp(groundY, midY + 4, bottomFill));
      ctx.closePath();
      ctx.fill();

      drawPerson(ctx, cx - 44 * scale, groundY - 12 * scale, groundY, 0.16, 0.1, scale, rgb, cx - 22 * scale, midY);
      break;
    }

    case 'memory-vault-locks': {
      // Three concentric rings spin & snap into aligned golden lock around a bright memory core
      const cx = w * 0.56;
      const cy = groundY * 0.48;
      for (let r = 0; r < 3; r++) {
        const rad = (12 + r * 9) * scale;
        const lockT = clamp01((rawT - r * 0.25) / 0.28);
        const startA = lerp(rawT * Math.PI * 4 * (r % 2 === 0 ? 1 : -1), 0, lockT);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, startA, startA + Math.PI * (1.45 + 0.55 * lockT));
        ctx.strokeStyle = lockT >= 0.95 ? `rgba(${story.endRgb.join(',')}, 0.98)` : `rgba(${story.startRgb.join(',')}, 0.85)`;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      drawPerson(ctx, cx - 48 * scale, groundY - 12 * scale, groundY, 0.15, 0.1, scale, rgb);
      break;
    }

    case 'prism-formula-merge': {
      // Three separate colored streams enter central prism and unite into one bright white-gold beam
      const px = w * 0.5;
      const py = groundY * 0.46;
      const colors = ['56, 189, 248', '251, 191, 36', '167, 139, 250'];
      const beamReach = lerp(px, w - 16, clamp01(rawT * 1.15));

      colors.forEach((col, i) => {
        ctx.beginPath();
        ctx.moveTo(20, py + (i - 1) * 20 * scale);
        ctx.lineTo(px - 8 * scale, py);
        ctx.strokeStyle = `rgba(${col}, 0.85)`;
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py - 14 * scale);
      ctx.lineTo(px + 14 * scale, py + 12 * scale);
      ctx.lineTo(px - 14 * scale, py + 12 * scale);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px + 10 * scale, py);
      ctx.lineTo(beamReach, py);
      ctx.strokeStyle = `rgba(${story.endRgb.join(',')}, 0.98)`;
      ctx.lineWidth = 4;
      ctx.stroke();

      drawPerson(ctx, px - 28 * scale, groundY - 12 * scale, groundY, 0.2, 0.1, scale, rgb, px - 8 * scale, py + 8);
      break;
    }

    case 'mirror-evolution': {
      // Student walks forward while dimmer smaller past-self lags slightly behind along the track
      const xNow = lerp(24, w + 16, rawT);
      const xPast = lerp(24, w * 0.72, rawT * 0.86);

      ctx.globalAlpha = 0.34;
      drawPerson(ctx, xPast, groundY - 10 * scale, groundY, 0.35, rawT * (walkCycle * 0.85), lerp(0.95, 0.68, rawT) * scale, '148, 163, 184');
      ctx.globalAlpha = 1;
      drawPerson(ctx, xNow, groundY - 12 * scale, groundY, 0.2, rawT * walkCycle, lerp(0.92, 1.12, rawT) * scale, rgb);
      break;
    }

    case 'metronome-heartbeat': {
      // Steady pendulum overhead swings rhythmically as glowing daily path blocks click into place below
      const pivotX = w * 0.5;
      const pivotY = Math.max(22, groundY * 0.24);
      const swingAng = Math.sin(rawT * Math.PI * 10) * 0.65;
      const armLen = Math.min(48, groundY * 0.42);
      const bobX = pivotX + Math.sin(swingAng) * armLen;
      const bobY = pivotY + Math.cos(swingAng) * armLen;

      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.strokeStyle = `rgba(${rgb}, 0.92)`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bobX, bobY, 5 * scale, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${story.endRgb.join(',')}, 0.98)`;
      ctx.fill();

      const steps = 10;
      const lit = Math.floor(rawT * (steps + 1));
      for (let i = 0; i < steps; i++) {
        const sx = lerp(26, w - 34, i / (steps - 1));
        ctx.fillStyle = i <= lit ? `rgba(${rgb}, 0.85)` : 'rgba(255,255,255,0.12)';
        ctx.fillRect(sx - 6, groundY - 4, 12, 4);
      }
      drawPerson(ctx, lerp(16, w - 20, rawT), groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }

    case 'streak-constellation': {
      // Circular chain links lock one-by-one into a continuous blazing overhead arc across the canvas
      const links = 10;
      const locked = Math.floor(rawT * (links + 0.8));
      for (let i = 0; i < links; i++) {
        const frac = i / (links - 1);
        const lx = lerp(28, w - 28, frac);
        const ly = groundY - 28 * scale - Math.sin(frac * Math.PI) * 28 * scale;
        const on = i <= locked;
        if (i > 0 && on) {
          const prevF = (i - 1) / (links - 1);
          const px = lerp(28, w - 28, prevF);
          const py = groundY - 28 * scale - Math.sin(prevF * Math.PI) * 28 * scale;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(lx, ly);
          ctx.strokeStyle = `rgba(${rgb}, 0.72)`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(lx, ly, on ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = on ? `rgba(${story.endRgb.join(',')}, 0.98)` : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawPerson(ctx, lerp(16, w - 20, rawT), groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }

    case 'anvil-sword-temper': {
      // Glowing blade on anvil brightens and sharpens with steady hammer strikes until held skyward
      const ax = w * 0.56;
      const ay = groundY - 14 * scale;
      ctx.fillStyle = 'rgba(51, 65, 85, 0.88)';
      ctx.fillRect(ax - 16 * scale, ay, 32 * scale, 14 * scale);

      const strike = Math.sin(rawT * Math.PI * 12);
      const bladeLen = lerp(18, 34, rawT) * scale;
      ctx.beginPath();
      ctx.moveTo(ax - bladeLen * 0.4, ay - 3);
      ctx.lineTo(ax + bladeLen * 0.6, ay - 3);
      ctx.strokeStyle = `rgba(${rgb}, 0.98)`;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      drawPerson(ctx, ax - 30 * scale, groundY - 12 * scale, groundY, 0.26, 0.15, scale, rgb, ax - 4 * scale, ay - 10 - Math.max(0, strike) * 10);
      break;
    }

    case 'lighthouse-lanterns': {
      // Traveler lights 5 unlit roadside lanterns along a dark path; each spark brightens forward
      const lanterns = 5;
      const walkerX = lerp(18, w - 18, rawT);
      for (let i = 0; i < lanterns; i++) {
        const lx = lerp(w * 0.2, w * 0.86, i / (lanterns - 1));
        const lit = walkerX >= lx - 6;
        ctx.beginPath();
        ctx.moveTo(lx, groundY);
        ctx.lineTo(lx, groundY - 26 * scale);
        ctx.strokeStyle = 'rgba(148,163,184,0.55)';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lx, groundY - 28 * scale, lit ? 5.5 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = lit ? `rgba(${rgb}, 0.98)` : 'rgba(255,255,255,0.16)';
        ctx.fill();
      }
      drawPerson(ctx, walkerX, groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale * 0.9, rgb);
      break;
    }

    case 'turtle-steady-rocket': {
      // Fast rabbit-flare bolts out early then burns out & fades mid-track; steady golden walker glides uninterrupted past finish
      const fastT = Math.min(1, rawT * 2.3);
      const fastX = lerp(18, w * 0.58, 1 - Math.pow(1 - fastT, 2));
      const fastAlpha = rawT < 0.45 ? 0.9 : clamp01(1 - (rawT - 0.45) / 0.3);
      ctx.globalAlpha = fastAlpha;
      drawPerson(ctx, fastX, groundY - 12 * scale, groundY, 0.42, fastT * 18, scale * 0.85, '244, 63, 94');
      ctx.globalAlpha = 1;

      const steadyX = lerp(16, w + 18, rawT);
      drawPerson(ctx, steadyX, groundY - 12 * scale, groundY, 0.22, rawT * walkCycle, scale, rgb);
      break;
    }

    case 'cliff-rope-anchor': {
      // Sheer vertical cliff wall on right; climber climbs steadily upward with anchored glow pitons to stand on top ledge
      const wallX = w * 0.56;
      const topY = Math.max(26, h * 0.24);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
      ctx.fillRect(wallX, topY, w - wallX - 18, groundY - topY);
      ctx.strokeStyle = `rgba(${rgb}, 0.9)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wallX, groundY);
      ctx.lineTo(wallX, topY);
      ctx.lineTo(w - 18, topY);
      ctx.stroke();

      const climbT = clamp01(rawT / 0.8);
      const py = lerp(groundY, topY, climbT);
      const px = rawT < 0.8 ? wallX - 8 * scale : lerp(wallX, w - 34, (rawT - 0.8) / 0.2);

      // Anchor sparks along climbed edge
      for (let a = 1; a <= 4; a++) {
        const ay = lerp(groundY, topY, a / 5);
        if (py <= ay) {
          ctx.beginPath();
          ctx.arc(wallX, ay, 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${story.endRgb.join(',')}, 0.96)`;
          ctx.fill();
        }
      }
      drawPerson(ctx, px, py - 12 * scale, py, 0.22, rawT * walkCycle, scale * 0.88, rgb);
      break;
    }
  }
}

const RAW_STORIES: Array<{
  title: string;
  category: StoryCategory;
  durationSec: number;
  lesson: string;
  archetype: StoryArchetype;
  variant: 0 | 1;
  startRgb: [number, number, number];
  endRgb: [number, number, number];
}> = [
  // 01 — Core 16s Square to Rolling Circle (paired with OLD_SHADOW_PRIMARY at 02)
  { title: 'Square To Rolling Circle', category: 'Discipline', durationSec: 16, lesson: 'Shuru mein kaam bhaari lagta hai, par lagatar mehnat aur discipline se wahi effort effortless momentum ban jaata hai.', archetype: 'square-to-circle', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },

  // 48 unique animations -> Videos 03..50 (every single video has its own distinct animation)
  { title: 'Sharp Edges To Smooth Wheel', category: 'Discipline', durationSec: 13, lesson: 'Teekhe kone khud gol ho jaate hain jab aap bina ruke har din thoda aur dhakelte rehte ho.', archetype: 'triangle-to-wheel', variant: 0, startRgb: [249, 115, 22], endRgb: [34, 211, 238] },
  { title: '1% Better Every Day', category: 'Consistency', durationSec: 12, lesson: 'Chhote daily steps pehle flat lagte hain, par lagatar chalne se growth exponentially upar jaati hai.', archetype: 'daily-staircase', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Silent Climb To Top Rank', category: 'Dedication', durationSec: 13, lesson: 'Shanti se roz ek step upar chadhna aapko aakhir mein sabse unche shikhar par pahuncha deta hai.', archetype: 'rocket-countdown-climb', variant: 0, startRgb: [250, 204, 21], endRgb: [56, 189, 248] },

  { title: 'The 100th Hammer Strike', category: 'Hard Work', durationSec: 12, lesson: 'Patthar pehli chot se nahi, lagatar maari gayi har imaandar chot ke combined asar se toot-ta hai.', archetype: 'break-the-wall', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Crack The Tough Concept Wall', category: 'Struggle', durationSec: 14, lesson: 'Jo chapter mushkil lage, uspe roz imaandari se mehnat karne se uski deewar ek din zaroor toot-ti hai.', archetype: 'tunnel-chisel', variant: 0, startRgb: [244, 63, 94], endRgb: [52, 211, 153] },

  { title: 'Drop By Drop Power', category: 'Consistency', durationSec: 12, lesson: 'Roz ke sirf 10 extra questions saal bhar mein thousands of concepts ka bhandar bhar dete hain.', archetype: 'drop-vessel', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Wait For The Tipping Point', category: 'Inspiration', durationSec: 13, lesson: 'Bharosa rakho—jab tak vessel bharta nahi tab tak sabr aur mehnat rakho, bharte hi success beh niklegi.', archetype: 'ripple-ocean', variant: 0, startRgb: [56, 189, 248], endRgb: [16, 185, 129] },

  { title: 'Push Through Headwinds', category: 'Struggle', durationSec: 12, lesson: 'Aalas, thakaan aur mushkilein sirf tez hawa ke jhonke hain; steady kadam chalne se wahi aapko strong banate hain.', archetype: 'wind-shield', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },

  { title: 'Deep Roots Before Growth', category: 'Dedication', durationSec: 13, lesson: 'Shuruat mein result nahi dikhta kyunki pehle aapke basics ki jadein zameen ke niche mazboot hoti hain.', archetype: 'deep-roots', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'The Bamboo Tree Patience', category: 'Life Lesson', durationSec: 14, lesson: 'Kam scores par paudha mat ukhaadna—roz mehnat ka paani do, sahi waqt par growth aasman chhoo legi.', archetype: 'bamboo-shoot-sky', variant: 0, startRgb: [245, 158, 11], endRgb: [16, 185, 129] },

  { title: 'Fall Twice, Rise Stronger', category: 'Motivation', durationSec: 12, lesson: 'Mock test mein girna haar nahi hai; girkar turant uthne ki aadat hi asli winner banati hai.', archetype: 'fall-and-rise', variant: 0, startRgb: [249, 115, 22], endRgb: [52, 211, 153] },
  { title: 'Never Stay Down On Setbacks', category: 'Inspiration', durationSec: 13, lesson: 'Zindagi mein har badi safalta se pehle kuch thokrein aati hain—bas rukna mat, phir khade ho jao.', archetype: 'phoenix-rise', variant: 0, startRgb: [251, 113, 133], endRgb: [34, 211, 238] },

  { title: 'Turn Mistakes Into Lessons', category: 'Mistake Study', durationSec: 12, lesson: 'Har galat question ko red mark chhodne ki jagah use green solution mein badalna hi rank boost hai.', archetype: 'mistake-to-check', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Your Error Notebook Goldmine', category: 'Mistake Study', durationSec: 13, lesson: 'Jo student apni galtiyon ko sudhar kar aage badhta hai, exam hall mein wahi galti dobara nahi karta.', archetype: 'notebook-gold-pages', variant: 0, startRgb: [250, 204, 21], endRgb: [16, 185, 129] },

  { title: 'Adjust Aim After Every Miss', category: 'Mistake Study', durationSec: 13, lesson: 'Pehli baar nishana chooke toh target mat badlo, apna approach adjust karo jab tak bullseye na lage.', archetype: 'recalibrate-aim', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Mock Analysis Sharpens Aim', category: 'Mistake Study', durationSec: 14, lesson: 'Har mock test ke baad apni accuracy check karne se agla test seedha target par hit karta hai.', archetype: 'radar-bullseye-lock', variant: 0, startRgb: [56, 189, 248], endRgb: [52, 211, 153] },

  { title: 'Build Bridges From Failures', category: 'Hard Work', durationSec: 13, lesson: 'Purani galtiyon par rone se behtar hai unhi pattharon se aage badhne ka mazboot bridge bana lena.', archetype: 'stone-to-bridge', variant: 0, startRgb: [245, 158, 11], endRgb: [52, 211, 153] },
  { title: 'Stumbling Stones To Steps', category: 'Mistake Study', durationSec: 14, lesson: 'Jo obstacles aaj raasta rok rahe hain, kal wahi aapke anubhav ki sabse mazboot seedhi banenge.', archetype: 'hurdle-vault', variant: 0, startRgb: [249, 115, 22], endRgb: [34, 211, 238] },

  { title: 'Block Phone Pings During Study', category: 'Study Focus', durationSec: 11, lesson: 'Padhai ke waqt ek notification aapka 20 minute ka deep focus tod deta hai—phone door rakhkar padho.', archetype: 'phone-vs-book', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'One Deep Hour Beats Five', category: 'Study Focus', durationSec: 12, lesson: 'Distraction-free 1 ghante ki study 5 ghante phone check karte hue padhne se zyada yaad rehti hai.', archetype: 'hourglass-deep-flow', variant: 0, startRgb: [56, 189, 248], endRgb: [16, 185, 129] },

  { title: 'Beat The Forgetting Curve', category: 'Study Focus', durationSec: 12, lesson: 'Naya chapter 24 ghante mein revise na karne par bhool jaata hai—spaced revision se memory lock karo.', archetype: 'forgetting-curve', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Three Revisions Lock Memory', category: 'Consistency', durationSec: 14, lesson: 'Day 1, Day 3 aur Day 7 par revision karne se formulas exam ke din tak permanently yaad rehte hain.', archetype: 'memory-vault-locks', variant: 0, startRgb: [250, 204, 21], endRgb: [34, 211, 238] },

  { title: 'Connect Concepts Active Recall', category: 'Study Focus', durationSec: 12, lesson: 'Sirf book padhne se nahi, aankh band karke concepts ko aapas mein jodne se dimaag tez hota hai.', archetype: 'active-recall-spark', variant: 0, startRgb: [56, 189, 248], endRgb: [52, 211, 153] },
  { title: 'Link Formulas Into Mastery', category: 'Dedication', durationSec: 13, lesson: 'Physics, Chemistry aur Maths ke topics ko link karke solve karne se tough numericals aasan lagte hain.', archetype: 'prism-formula-merge', variant: 0, startRgb: [167, 139, 250], endRgb: [52, 211, 153] },

  { title: 'Stay Calm Under Exam Clock', category: 'Life Lesson', durationSec: 12, lesson: 'Tez chalti ghadi dekh kar ghabrane se aate hue sawal galat hote hain—gehri saans lo aur solve karo.', archetype: 'clock-calm', variant: 0, startRgb: [251, 113, 133], endRgb: [34, 211, 238] },

  { title: 'Run Your Own Pace Race', category: 'Life Lesson', durationSec: 12, lesson: 'Doosron ki speed dekh kar jaldi bhaagne se thakaan aati hai; apni steady speed se aap sabko cross karoge.', archetype: 'comparison-trap', variant: 0, startRgb: [249, 115, 22], endRgb: [52, 211, 153] },
  { title: 'Compare Only With Yesterday', category: 'Motivation', durationSec: 12, lesson: 'Har insaan ka safar alag hai—aapka competition kisi aur se nahi, sirf apne kal se hona chahiye.', archetype: 'mirror-evolution', variant: 0, startRgb: [250, 204, 21], endRgb: [56, 189, 248] },

  { title: 'Sync Sleep, Study & Revision', category: 'Discipline', durationSec: 12, lesson: 'Jab neend, padhai aur practice ek routine ke gears ki tarah ghoomte hain toh har din double result deta hai.', archetype: 'synced-gears', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Same Time Daily Builds Habit', category: 'Consistency', durationSec: 12, lesson: 'Roz ek hi fixed time par padhne baithne se dimaag bina aalas kiye turant focus mode mein aa jaata hai.', archetype: 'metronome-heartbeat', variant: 0, startRgb: [56, 189, 248], endRgb: [16, 185, 129] },

  { title: 'Morning Win Triggers Full Day', category: 'Motivation', durationSec: 11, lesson: 'Subah uthkar pehla chhota target poora karne se poore din ke saare bade kaam khud line se hote hain.', archetype: 'domino-chain', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Dont Break Your Daily Chain', category: 'Consistency', durationSec: 13, lesson: 'Bas aaj ka streak tootne mat do—yahi chhota faisla aapko ek saal mein top 1% mein le aayega.', archetype: 'streak-constellation', variant: 0, startRgb: [249, 115, 22], endRgb: [34, 211, 238] },

  { title: 'Pressure Turns Coal To Diamond', category: 'Struggle', durationSec: 13, lesson: 'Exam preparation ka dabav aur roz ke tests hi ek sadharan student ko chamakta heera banate hain.', archetype: 'diamond-forge', variant: 0, startRgb: [251, 191, 36], endRgb: [34, 211, 238] },
  { title: 'Polish Errors Into Strength', category: 'Hard Work', durationSec: 14, lesson: 'Har test ki galtiyon par ghisai karna hi aapki kamzori ko aapke sabse majboot weapon mein badalta hai.', archetype: 'anvil-sword-temper', variant: 0, startRgb: [250, 204, 21], endRgb: [52, 211, 153] },

  { title: 'Keep Walking In Dark Times', category: 'Inspiration', durationSec: 12, lesson: 'Jab aage ka raasta bilkul andhera lage tab bhi ek-ek kadam chalte raho—roshni khud badhti jaayegi.', archetype: 'tunnel-light', variant: 0, startRgb: [251, 191, 36], endRgb: [253, 224, 71] },
  { title: 'Small Spark Lights Horizon', category: 'Motivation', durationSec: 13, lesson: 'Chhoti si ummeed aur roz ka ek ghanta ek din poore future ko ujaale se bhar deta hai.', archetype: 'lighthouse-lanterns', variant: 0, startRgb: [245, 158, 11], endRgb: [52, 211, 153] },

  { title: 'Small Habits Tip Big Goals', category: 'Life Lesson', durationSec: 13, lesson: 'Bada syllabus pehle bhaari lagta hai, par roz ke chhote sessions us weight ko aasani se jhuka dete hain.', archetype: 'balance-scale', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Consistency Outweighs Talent', category: 'Hard Work', durationSec: 14, lesson: 'Sirf tez dimaag kaafi nahi—lagatar mehnat ke chhote sikke kisi bhi bade talent par bhaari padte hain.', archetype: 'turtle-steady-rocket', variant: 0, startRgb: [56, 189, 248], endRgb: [16, 185, 129] },

  { title: 'Avoid The Shortcut Trap', category: 'Life Lesson', durationSec: 12, lesson: 'Aasan shortcuts beech raaste mein khatam ho jaate hain; mushkil aur imaandar raasta hi manzil tak jaata hai.', archetype: 'two-paths', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Choose Hard Work Over Easy', category: 'Hard Work', durationSec: 13, lesson: 'Aaj ka mushkil hard work chunne se kal ki poori zindagi aasan aur proud ban jaati hai.', archetype: 'cliff-rope-anchor', variant: 0, startRgb: [249, 115, 22], endRgb: [34, 211, 238] },

  { title: 'Build The Flywheel Momentum', category: 'Dedication', durationSec: 12, lesson: 'Pehle 10 din padhai shuru karne mein sabse zyada zor lagta hai, phir habit wheel khud tez ghoomta hai.', archetype: 'flywheel-spin', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Sharpen Problem Solving Edge', category: 'Hard Work', durationSec: 12, lesson: 'Theory padhne ke baad daily tough numericals lagane se hi solving speed razor-sharp hoti hai.', archetype: 'sharpen-blade', variant: 0, startRgb: [251, 191, 36], endRgb: [56, 189, 248] },

  { title: 'Beat Yesterday Every Morning', category: 'Motivation', durationSec: 12, lesson: 'Kal jitne questions kiye the aaj bas 2 zyada karo—roz thoda aage rehna hi jeet ka formula hai.', archetype: 'marathon-ghost', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
  { title: 'Carry Effort To Victory', category: 'Dedication', durationSec: 13, lesson: 'Shuruat toh har koi karta hai, par jo aakhiri din tak apni lagan ki mashaal jalaaye rakhta hai wahi manzil paata hai.', archetype: 'torch-relay', variant: 0, startRgb: [245, 158, 11], endRgb: [110, 231, 183] },

  { title: 'Steep Climb To The Summit', category: 'Struggle', durationSec: 14, lesson: 'Chadhayi jitni seedhi aur mushkil hoti hai, shikhar par pahunchne ka nazara utna hi shandaar hota hai.', archetype: 'mountain-summit', variant: 0, startRgb: [249, 115, 22], endRgb: [52, 211, 153] },
  { title: 'Midnight Lamp, Morning Crown', category: 'Dedication', durationSec: 13, lesson: 'Jab poori duniya so rahi hoti hai, tab aapki study lamp ki khamosh roshni aapka kal likhti hai.', archetype: 'late-night-lamp', variant: 0, startRgb: [251, 191, 36], endRgb: [56, 189, 248] },
  { title: 'Struggle Turns Weight To Wings', category: 'Struggle', durationSec: 14, lesson: 'Aaj jo bojh aapko dabaa raha hai, wahi roz ka sangharsh aapko udan bharne ke pankh dega.', archetype: 'weight-to-wings', variant: 0, startRgb: [244, 63, 94], endRgb: [34, 211, 238] },
  { title: 'Stand Bright Like A Lighthouse', category: 'Inspiration', durationSec: 13, lesson: 'Toofani lehrein kitni bhi tez hon, apne lakshya par tika deepak andhere mein bhi raasta dikhata hai.', archetype: 'lighthouse-storm', variant: 0, startRgb: [56, 189, 248], endRgb: [251, 191, 36] },
  { title: 'Wake Early, Chase The Dawn', category: 'Inspiration', durationSec: 13, lesson: 'Har naya savera aapko ek naya chance deta hai—aaj thoda aur aage badho, bina ruke nirantar badho.', archetype: 'dawn-horizon', variant: 0, startRgb: [251, 191, 36], endRgb: [52, 211, 153] },
];

export const DISCIPLINE_VIDEO_STORIES: DisciplineVideoStory[] = RAW_STORIES.map(
  (item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return {
      id: `vid-${num}`,
      number: num,
      ...item,
      durationMs: item.durationSec * 1000,
    };
  }
);
