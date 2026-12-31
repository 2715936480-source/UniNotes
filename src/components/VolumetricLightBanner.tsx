import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';

export type LightBannerTheme = 'forest' | 'obsidian';

type RgbTuple = readonly [number, number, number];

export interface LightBannerThemePreset {
  baseStops: readonly [string, string, string];
  borderClass: string;
  canopyCore: RgbTuple;
  canopyMid: RgbTuple;
  canopyOuter: RgbTuple;
  beamCore: RgbTuple;
  beamMid: RgbTuple;
  beamOuter: RgbTuple;
  dustCore: RgbTuple;
  dustTint: RgbTuple;
  sparkCore: RgbTuple;
  sparkTint: RgbTuple;
  ringColor: RgbTuple;
  vignette: string;
}

export const LIGHT_BANNER_THEMES: Record<LightBannerTheme, LightBannerThemePreset> = {
  forest: {
    baseStops: ['#030605', '#040907', '#060D0A'],
    borderClass: 'border-[#0F241B]',
    canopyCore: [240, 253, 244],
    canopyMid: [52, 211, 153],
    canopyOuter: [16, 185, 129],
    beamCore: [240, 253, 244],
    beamMid: [52, 211, 153],
    beamOuter: [16, 185, 129],
    dustCore: [240, 253, 244],
    dustTint: [110, 231, 183],
    sparkCore: [255, 255, 255],
    sparkTint: [52, 211, 153],
    ringColor: [110, 231, 183],
    vignette: 'rgba(3, 6, 5, 0.42)',
  },
  obsidian: {
    baseStops: ['#040406', '#060609', '#09090D'],
    borderClass: 'border-[#1F1F24]',
    canopyCore: [255, 250, 250],
    canopyMid: [248, 113, 113],
    canopyOuter: [220, 38, 38],
    beamCore: [255, 252, 252],
    beamMid: [248, 113, 113],
    beamOuter: [185, 28, 28],
    dustCore: [255, 252, 252],
    dustTint: [254, 202, 202],
    sparkCore: [255, 255, 255],
    sparkTint: [248, 113, 113],
    ringColor: [254, 202, 202],
    vignette: 'rgba(4, 4, 6, 0.45)',
  },
};

interface ShaftSpec {
  originX: number;
  baseAngle: number;
  widthRatio: number;
  lengthRatio: number;
  parallax: number;
  alpha: number;
  phase: number;
  speed: number;
  tintMix: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speedY: number;
  driftX: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  baseAlpha: number;
}

interface ActiveShaft {
  ox: number;
  oy: number;
  angle: number;
  rx: number;
  ry: number;
  dx: number;
  dy: number;
}

interface ClickPulse {
  x: number;
  y: number;
  age: number;
  duration: number;
  rotation: number;
  rayScales: readonly number[];
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  radius: number;
  tint: boolean;
}

const SHAFT_SPECS: readonly ShaftSpec[] = [
  {
    originX: 0.1,
    baseAngle: 0.44,
    widthRatio: 0.14,
    lengthRatio: 1.92,
    parallax: 0.18,
    alpha: 0.16,
    phase: 0.3,
    speed: 0.36,
    tintMix: 0.72,
  },
  {
    originX: 0.25,
    baseAngle: 0.36,
    widthRatio: 0.085,
    lengthRatio: 2.02,
    parallax: 0.28,
    alpha: 0.28,
    phase: 1.5,
    speed: 0.46,
    tintMix: 0.34,
  },
  {
    originX: 0.39,
    baseAngle: 0.26,
    widthRatio: 0.19,
    lengthRatio: 1.98,
    parallax: 0.22,
    alpha: 0.18,
    phase: 2.7,
    speed: 0.3,
    tintMix: 0.62,
  },
  {
    originX: 0.5,
    baseAngle: 0.12,
    widthRatio: 0.072,
    lengthRatio: 2.08,
    parallax: 0.34,
    alpha: 0.31,
    phase: 0.9,
    speed: 0.52,
    tintMix: 0.2,
  },
  {
    originX: 0.62,
    baseAngle: -0.06,
    widthRatio: 0.12,
    lengthRatio: 2.0,
    parallax: 0.26,
    alpha: 0.23,
    phase: 3.8,
    speed: 0.41,
    tintMix: 0.42,
  },
  {
    originX: 0.75,
    baseAngle: -0.22,
    widthRatio: 0.08,
    lengthRatio: 1.96,
    parallax: 0.24,
    alpha: 0.24,
    phase: 4.9,
    speed: 0.44,
    tintMix: 0.36,
  },
  {
    originX: 0.9,
    baseAngle: -0.36,
    widthRatio: 0.13,
    lengthRatio: 1.88,
    parallax: 0.16,
    alpha: 0.15,
    phase: 5.7,
    speed: 0.32,
    tintMix: 0.74,
  },
];

const DEFAULT_REST_X = 0.5;
const DEFAULT_REST_Y = 0.38;
const LERP_DAMPING = 0.08;
const DUST_COUNT = 108;
const MAX_PULSES = 8;
const MAX_SPARKS = 240;
const SPARKS_PER_CLICK = 34;

function rgba(color: RgbTuple, alpha: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${Math.max(0, Math.min(1, alpha))})`;
}

function mixRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function createDustMotes(count: number): DustMote[] {
  const motes: DustMote[] = [];
  let seed = 20261231;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    motes.push({
      x: rand(),
      y: rand(),
      vx: 0,
      vy: 0,
      radius: 0.6 + rand() * 1.2,
      speedY: 0.008 + rand() * 0.018,
      driftX: -0.006 + rand() * 0.012,
      swayAmp: 0.004 + rand() * 0.01,
      swaySpeed: 0.38 + rand() * 0.62,
      phase: rand() * Math.PI * 2,
      baseAlpha: 0.045 + rand() * 0.055,
    });
  }
  return motes;
}

export interface VolumetricLightBannerProps {
  theme?: LightBannerTheme;
  className?: string;
  children: ReactNode;
}

export function VolumetricLightBanner({
  theme = 'forest',
  className = '',
  children,
}: VolumetricLightBannerProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pointerRef = useRef({
    targetX: DEFAULT_REST_X,
    targetY: DEFAULT_REST_Y,
    targetHover: 0,
    currentX: DEFAULT_REST_X,
    currentY: DEFAULT_REST_Y,
    currentHover: 0,
  });

  const surgeRef = useRef({
    beamPulse: 0,
    focusX: DEFAULT_REST_X,
    focusMix: 0,
  });

  const pulsesRef = useRef<ClickPulse[]>([]);
  const sparksRef = useRef<BurstSpark[]>([]);
  const dustRef = useRef<DustMote[]>([]);
  const reducedMotionRef = useRef(false);
  const triggerClickRef = useRef<((px: number, py: number, nx: number) => void) | null>(
    null,
  );

  const preset = LIGHT_BANNER_THEMES[theme];

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const activePreset = LIGHT_BANNER_THEMES[theme];
    const dustMotes = createDustMotes(DUST_COUNT);
    dustRef.current = dustMotes;
    pulsesRef.current = [];
    sparksRef.current = [];
    surgeRef.current = { beamPulse: 0, focusX: DEFAULT_REST_X, focusMix: 0 };

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = reducedMotionQuery.matches;

    let width = 0;
    let height = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let isDisposed = false;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawShaft = (
      ox: number,
      oy: number,
      angle: number,
      rx: number,
      ry: number,
      coreColor: RgbTuple,
      midColor: RgbTuple,
      outerColor: RgbTuple,
      intensity: number,
    ) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(angle);
      ctx.scale(rx, ry);

      const gradient = ctx.createRadialGradient(0, -0.35, 0.01, 0, 0, 1);
      gradient.addColorStop(0, rgba(coreColor, intensity));
      gradient.addColorStop(0.18, rgba(midColor, intensity * 0.72));
      gradient.addColorStop(0.45, rgba(outerColor, intensity * 0.34));
      gradient.addColorStop(0.78, rgba(outerColor, intensity * 0.07));
      gradient.addColorStop(1, rgba(outerColor, 0));

      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };

    const renderFrame = (timeSec: number, dt: number) => {
      if (width <= 0 || height <= 0) {
        return;
      }

      const pointer = pointerRef.current;
      const surge = surgeRef.current;

      const offsetX = pointer.currentX - 0.5;
      const offsetY = pointer.currentY - DEFAULT_REST_Y;
      const beamPulse = surge.beamPulse;
      const hoverBoost = pointer.currentHover;

      // 1. Pitch-dark base background gradient
      ctx.globalCompositeOperation = 'source-over';
      const baseGrad = ctx.createLinearGradient(0, 0, width * 0.16, height);
      baseGrad.addColorStop(0, activePreset.baseStops[0]);
      baseGrad.addColorStop(0.55, activePreset.baseStops[1]);
      baseGrad.addColorStop(1, activePreset.baseStops[2]);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Additive high-contrast volumetric scattering
      ctx.globalCompositeOperation = 'screen';

      const canopyTargetX =
        0.5 + offsetX * 0.34 + (surge.focusX - 0.5) * surge.focusMix * 0.42;
      const canopyX = width * (canopyTargetX + Math.sin(timeSec * 0.25) * 0.015);
      const canopyY = -height * 0.2;
      const canopyRx = Math.max(width * (0.42 + hoverBoost * 0.08 + beamPulse * 0.1), 360);
      const canopyRy = height * (1.02 + beamPulse * 0.14);

      ctx.save();
      ctx.translate(canopyX, canopyY);
      ctx.scale(canopyRx, canopyRy);
      const canopyGrad = ctx.createRadialGradient(0, 0, 0.01, 0, 0, 1);
      canopyGrad.addColorStop(
        0,
        rgba(activePreset.canopyCore, 0.22 + hoverBoost * 0.14 + beamPulse * 0.2),
      );
      canopyGrad.addColorStop(
        0.22,
        rgba(activePreset.canopyMid, 0.18 + hoverBoost * 0.1 + beamPulse * 0.14),
      );
      canopyGrad.addColorStop(0.52, rgba(activePreset.canopyOuter, 0.08 + beamPulse * 0.06));
      canopyGrad.addColorStop(1, rgba(activePreset.canopyOuter, 0));
      ctx.fillStyle = canopyGrad;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();

      const activeShafts: ActiveShaft[] = [];

      // 7 layered overhead shafts pivoting noticeably toward cursor
      for (const spec of SHAFT_SPECS) {
        const breathe = 0.86 + 0.14 * Math.sin(timeSec * spec.speed + spec.phase);
        const driftX = Math.sin(timeSec * spec.speed * 0.55 + spec.phase) * 0.012;
        const ox =
          width *
          (spec.originX +
            driftX +
            offsetX * spec.parallax +
            (surge.focusX - spec.originX) * surge.focusMix * 0.12);
        const oy = -height * 0.22;

        const targetAimAngle = Math.max(
          -0.62,
          Math.min(0.62, -Math.atan2(pointer.currentX * width - ox, height * 0.92)),
        );
        const swayAngle = Math.sin(timeSec * 0.24 + spec.phase) * 0.022;
        const angle =
          spec.baseAngle * (1 - hoverBoost * 0.35) +
          targetAimAngle * (hoverBoost * 0.55) +
          offsetY * 0.05 +
          swayAngle;

        const widthScale = 1 + hoverBoost * 0.22 + beamPulse * 0.25;
        const rx = Math.max(width * spec.widthRatio * widthScale, 58);
        const ry = height * (spec.lengthRatio + beamPulse * 0.12);
        const coreColor = mixRgb(
          activePreset.beamCore,
          activePreset.beamMid,
          spec.tintMix * 0.35,
        );
        const alpha =
          spec.alpha * breathe * (1 + hoverBoost * 0.52 + beamPulse * 0.65);

        drawShaft(
          ox,
          oy,
          angle,
          rx,
          ry,
          coreColor,
          activePreset.beamMid,
          activePreset.beamOuter,
          alpha,
        );

        activeShafts.push({
          ox,
          oy,
          angle,
          rx: rx * 0.68,
          ry,
          dx: -Math.sin(angle),
          dy: Math.cos(angle),
        });
      }

      // Dedicated high-intensity cursor-aimed main beam
      if (hoverBoost > 0.01 || beamPulse > 0.01) {
        const beamAnchorX = width * (0.5 + (pointer.currentX - 0.5) * 0.62);
        const beamAnchorY = -height * 0.24;
        const cursorPx = pointer.currentX * width;
        const cursorPy = Math.max(height * 0.35, pointer.currentY * height);
        const cursorAngle = Math.max(
          -0.66,
          Math.min(0.66, -Math.atan2(cursorPx - beamAnchorX, cursorPy - beamAnchorY)),
        );
        const rx = Math.max(width * 0.115 * (1 + beamPulse * 0.35), 96);
        const ry = height * 2.15;

        drawShaft(
          beamAnchorX,
          beamAnchorY,
          cursorAngle,
          rx,
          ry,
          activePreset.beamCore,
          activePreset.beamMid,
          activePreset.beamOuter,
          (0.32 * hoverBoost + 0.28 * beamPulse) * (0.9 + 0.1 * Math.sin(timeSec * 1.4)),
        );

        activeShafts.push({
          ox: beamAnchorX,
          oy: beamAnchorY,
          angle: cursorAngle,
          rx: rx * 0.82,
          ry,
          dx: -Math.sin(cursorAngle),
          dy: Math.cos(cursorAngle),
        });

        // Local cursor spotlight halo
        if (hoverBoost > 0.01) {
          const spotRadius = 175 * (0.92 + beamPulse * 0.2);
          const spotGrad = ctx.createRadialGradient(
            cursorPx,
            pointer.currentY * height,
            2,
            cursorPx,
            pointer.currentY * height,
            spotRadius,
          );
          spotGrad.addColorStop(0, rgba(activePreset.canopyCore, 0.22 * hoverBoost));
          spotGrad.addColorStop(0.28, rgba(activePreset.canopyMid, 0.14 * hoverBoost));
          spotGrad.addColorStop(0.62, rgba(activePreset.canopyOuter, 0.05 * hoverBoost));
          spotGrad.addColorStop(1, rgba(activePreset.canopyOuter, 0));
          ctx.fillStyle = spotGrad;
          ctx.beginPath();
          ctx.arc(cursorPx, pointer.currentY * height, spotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Dense Tyndall star-dust motes (108 crisp dots)
      const cursorPx = pointer.currentX * width;
      const cursorPy = pointer.currentY * height;
      const dragFactor = dt > 0 ? Math.exp(-dt * 2.8) : 1;

      for (const mote of dustMotes) {
        if (dt > 0) {
          mote.x += (mote.driftX + mote.vx) * dt;
          mote.y += (-mote.speedY + mote.vy) * dt;
          mote.vx *= dragFactor;
          mote.vy *= dragFactor;
          if (mote.x < 0) mote.x += 1;
          if (mote.x > 1) mote.x -= 1;
          if (mote.y < 0) mote.y += 1;
          if (mote.y > 1) mote.y -= 1;
        }

        const swayX = Math.sin(timeSec * mote.swaySpeed + mote.phase) * mote.swayAmp;
        const px = (((mote.x + swayX) % 1) + 1) % 1 * width;
        const py = mote.y * height;

        // Compute illumination inside active volumetric beam cones
        let beamLit = 0;
        for (const shaft of activeShafts) {
          const rx = px - shaft.ox;
          const ry = py - shaft.oy;
          const along = rx * shaft.dx + ry * shaft.dy;
          if (along <= 0 || along > shaft.ry) continue;
          const perp = Math.abs(rx * shaft.dy - ry * shaft.dx);
          const coneRatio = perp / (shaft.rx * (0.45 + 0.55 * (along / shaft.ry)));
          if (coneRatio < 1) {
            const contrib = (1 - coneRatio) * (1 - coneRatio);
            if (contrib > beamLit) beamLit = contrib;
          }
        }

        // Cursor proximity boost
        const cursorDist = Math.hypot(px - cursorPx, py - cursorPy);
        const cursorLit = Math.max(0, 1 - cursorDist / 190) * (0.4 + hoverBoost * 0.95);

        // Shockwave illumination boost
        let pulseLit = 0;
        for (const pulse of pulsesRef.current) {
          const t = pulse.age / pulse.duration;
          const easeOut = 1 - Math.pow(1 - t, 3);
          const ringR = 10 + easeOut * 210;
          const dRing = Math.abs(Math.hypot(px - pulse.x, py - pulse.y) - ringR);
          if (dRing < 48) {
            pulseLit = Math.max(pulseLit, (1 - dRing / 48) * (1 - t) * 0.95);
          }
        }

        const twinkle = 0.72 + 0.28 * Math.sin(timeSec * 1.65 + mote.phase);
        const totalLit = Math.min(1, beamLit * 0.85 + cursorLit * 0.75 + pulseLit);
        const alpha = Math.min(
          0.92,
          (mote.baseAlpha + totalLit * (0.62 + beamPulse * 0.25)) * twinkle,
        );

        const dotColor = mixRgb(activePreset.dustTint, activePreset.dustCore, totalLit * 0.8);

        if (mote.radius >= 1.15 && totalLit > 0.32) {
          ctx.beginPath();
          ctx.arc(px, py, mote.radius * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = rgba(activePreset.dustTint, alpha * 0.22);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(px, py, mote.radius, 0, Math.PI * 2);
        ctx.fillStyle = rgba(dotColor, alpha);
        ctx.fill();
      }

      // 4. Left-click shockwaves, flare cores & starburst needles
      if (pulsesRef.current.length > 0) {
        const survivingPulses: ClickPulse[] = [];

        for (const pulse of pulsesRef.current) {
          const nextAge = pulse.age + dt;
          if (nextAge >= pulse.duration) {
            continue;
          }
          pulse.age = nextAge;
          survivingPulses.push(pulse);

          const t = pulse.age / pulse.duration;
          const easeOut = 1 - Math.pow(1 - t, 3);
          const fade = Math.pow(1 - t, 1.85);

          // Expanding outer luminous shockwave ring
          const ringRadius = 10 + easeOut * 215;
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, ringRadius, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(activePreset.ringColor, fade * 0.38);
          ctx.lineWidth = Math.max(1, 5.5 * (1 - easeOut * 0.72));
          ctx.stroke();

          // Sharp white inner shockwave crest
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, ringRadius, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(activePreset.sparkCore, fade * 0.72);
          ctx.lineWidth = Math.max(0.75, 1.6 * (1 - easeOut * 0.55));
          ctx.stroke();

          // White-hot flare core
          const flareRadius = 22 + easeOut * 78;
          const flareGrad = ctx.createRadialGradient(
            pulse.x,
            pulse.y,
            0,
            pulse.x,
            pulse.y,
            flareRadius,
          );
          flareGrad.addColorStop(0, rgba(activePreset.sparkCore, Math.pow(1 - t, 2.2) * 0.95));
          flareGrad.addColorStop(0.24, rgba(activePreset.sparkTint, fade * 0.58));
          flareGrad.addColorStop(0.6, rgba(activePreset.beamOuter, fade * 0.16));
          flareGrad.addColorStop(1, rgba(activePreset.beamOuter, 0));
          ctx.fillStyle = flareGrad;
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, flareRadius, 0, Math.PI * 2);
          ctx.fill();

          // 10 radial starburst needles
          const rayCount = pulse.rayScales.length;
          ctx.save();
          ctx.translate(pulse.x, pulse.y);
          ctx.rotate(pulse.rotation);
          for (let i = 0; i < rayCount; i += 1) {
            const angle = (i / rayCount) * Math.PI * 2;
            const maxLen = pulse.rayScales[i];
            const innerR = easeOut * 16;
            const outerR = innerR + maxLen * (0.28 + easeOut * 0.95);
            const rayFade = fade * (i % 2 === 0 ? 0.92 : 0.62);

            ctx.save();
            ctx.rotate(angle);
            const halfW = (i % 2 === 0 ? 2.1 : 1.35) * (1 - t * 0.65);
            const rayGrad = ctx.createLinearGradient(innerR, 0, outerR, 0);
            rayGrad.addColorStop(0, rgba(activePreset.sparkCore, rayFade));
            rayGrad.addColorStop(0.35, rgba(activePreset.sparkTint, rayFade * 0.68));
            rayGrad.addColorStop(1, rgba(activePreset.sparkTint, 0));

            ctx.fillStyle = rayGrad;
            ctx.beginPath();
            ctx.moveTo(innerR, -halfW);
            ctx.lineTo(outerR, 0);
            ctx.lineTo(innerR, halfW);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        pulsesRef.current = survivingPulses;
      }

      // 5. Excited flying sparks with drag and velocity-aligned tails
      if (sparksRef.current.length > 0) {
        const survivingSparks: BurstSpark[] = [];
        const sparkDrag = dt > 0 ? Math.exp(-dt * 3.6) : 1;

        for (const spark of sparksRef.current) {
          const nextAge = spark.age + dt;
          if (nextAge >= spark.life) {
            continue;
          }
          spark.age = nextAge;
          spark.x += spark.vx * dt;
          spark.y += spark.vy * dt;
          spark.vx *= sparkDrag;
          spark.vy *= sparkDrag;
          survivingSparks.push(spark);

          const lifeRatio = spark.age / spark.life;
          const alpha = Math.pow(1 - lifeRatio, 1.55);
          const color = spark.tint ? activePreset.sparkTint : activePreset.sparkCore;

          // Short streak tail along velocity vector
          const tailScale = 0.028;
          ctx.beginPath();
          ctx.moveTo(spark.x, spark.y);
          ctx.lineTo(spark.x - spark.vx * tailScale, spark.y - spark.vy * tailScale);
          ctx.strokeStyle = rgba(color, alpha * 0.72);
          ctx.lineWidth = Math.max(0.7, spark.radius * 0.9);
          ctx.lineCap = 'round';
          ctx.stroke();

          // Bright spark tip
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.radius * (0.75 + 0.35 * (1 - lifeRatio)), 0, Math.PI * 2);
          ctx.fillStyle = rgba(activePreset.sparkCore, alpha * 0.95);
          ctx.fill();
        }

        sparksRef.current = survivingSparks;
      }

      // 6. Subtle bottom edge vignette for razor-sharp seam into white workspace
      ctx.globalCompositeOperation = 'source-over';
      const vignetteGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
      vignetteGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignetteGrad.addColorStop(1, activePreset.vignette);
      ctx.fillStyle = vignetteGrad;
      ctx.fillRect(0, height * 0.62, width, height * 0.38);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (isDisposed || reducedMotionQuery.matches || document.hidden) {
        rafId = null;
        return;
      }

      const dtMs = Math.min(48, Math.max(0, now - lastTime));
      const dt = dtMs / 1000;
      lastTime = now;
      elapsed += dt;

      const pointer = pointerRef.current;
      const ease = 1 - Math.pow(1 - LERP_DAMPING, dtMs / 16.667);
      pointer.currentX += (pointer.targetX - pointer.currentX) * ease;
      pointer.currentY += (pointer.targetY - pointer.currentY) * ease;
      pointer.currentHover += (pointer.targetHover - pointer.currentHover) * ease;

      const surge = surgeRef.current;
      surge.beamPulse *= Math.exp(-dt * 3.8);
      if (surge.beamPulse < 0.002) surge.beamPulse = 0;
      surge.focusMix *= Math.exp(-dt * 2.5);
      if (surge.focusMix < 0.002) surge.focusMix = 0;

      renderFrame(elapsed, dt);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      stopLoop();
      if (reducedMotionQuery.matches || document.hidden) {
        renderFrame(0, 0);
        return;
      }
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    triggerClickRef.current = (px: number, py: number, nx: number) => {
      if (reducedMotionRef.current || width <= 0 || height <= 0) {
        return;
      }

      // 1. Add shockwave + starburst pulse
      const rayScales = Array.from({ length: 10 }, (_, idx) => {
        const base = idx % 2 === 0 ? 105 : 70;
        return base + Math.random() * 34;
      });
      pulsesRef.current.push({
        x: px,
        y: py,
        age: 0,
        duration: 0.72,
        rotation: Math.random() * Math.PI * 2,
        rayScales,
      });
      if (pulsesRef.current.length > MAX_PULSES) {
        pulsesRef.current.splice(0, pulsesRef.current.length - MAX_PULSES);
      }

      // 2. Surge overhead volumetric beams toward click locus
      surgeRef.current.beamPulse = Math.min(1.4, surgeRef.current.beamPulse + 0.9);
      surgeRef.current.focusX = nx;
      surgeRef.current.focusMix = 1;

      // 3. Emit high-velocity sparks
      for (let i = 0; i < SPARKS_PER_CLICK; i += 1) {
        const angle = (i / SPARKS_PER_CLICK) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const speed = 140 + Math.random() * 340;
        sparksRef.current.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 0.55 + Math.random() * 0.3,
          radius: 0.8 + Math.random() * 1.2,
          tint: Math.random() > 0.42,
        });
      }
      if (sparksRef.current.length > MAX_SPARKS) {
        sparksRef.current.splice(0, sparksRef.current.length - MAX_SPARKS);
      }

      // 4. Radial push wave on nearby ambient dust motes
      const influenceRadius = 240;
      for (const mote of dustMotes) {
        const mx = mote.x * width;
        const my = mote.y * height;
        const dx = mx - px;
        const dy = my - py;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.5 && dist < influenceRadius) {
          const strength = (1 - dist / influenceRadius) * 0.42;
          mote.vx += (dx / dist) * strength;
          mote.vy += (dy / dist) * strength * (width / Math.max(height, 1)) * 0.45;
        }
      }

      if (rafId === null && !document.hidden) {
        startLoop();
      }
    };

    const handleResize = () => {
      resize();
      if (reducedMotionQuery.matches || document.hidden) {
        renderFrame(0, 0);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleReducedMotionChange = () => {
      reducedMotionRef.current = reducedMotionQuery.matches;
      if (reducedMotionQuery.matches) {
        stopLoop();
        pulsesRef.current = [];
        sparksRef.current = [];
        surgeRef.current = { beamPulse: 0, focusX: DEFAULT_REST_X, focusMix: 0 };
        pointerRef.current.targetX = DEFAULT_REST_X;
        pointerRef.current.targetY = DEFAULT_REST_Y;
        pointerRef.current.targetHover = 0;
        pointerRef.current.currentX = DEFAULT_REST_X;
        pointerRef.current.currentY = DEFAULT_REST_Y;
        pointerRef.current.currentHover = 0;
        renderFrame(0, 0);
      } else {
        startLoop();
      }
    };

    resize();
    renderFrame(0, 0);
    startLoop();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    return () => {
      isDisposed = true;
      triggerClickRef.current = null;
      stopLoop();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
    };
  }, [theme]);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    pointerRef.current.targetX = nx;
    pointerRef.current.targetY = ny;
    pointerRef.current.targetHover = 1;
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetX = DEFAULT_REST_X;
    pointerRef.current.targetY = DEFAULT_REST_Y;
    pointerRef.current.targetHover = 0;
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || reducedMotionRef.current) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, button, a, form, label, select, textarea')) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const nx = Math.max(0, Math.min(1, px / rect.width));
    pointerRef.current.targetX = nx;
    pointerRef.current.targetY = Math.max(0, Math.min(1, py / rect.height));
    pointerRef.current.targetHover = 1;
    triggerClickRef.current?.(px, py, nx);
  };

  return (
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      className={`relative flex min-h-[244px] items-center overflow-hidden border-b select-none sm:min-h-[258px] ${preset.borderClass} ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div className="relative z-10 w-full select-text">{children}</div>
    </section>
  );
}
