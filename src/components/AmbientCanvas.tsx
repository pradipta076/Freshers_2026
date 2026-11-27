import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface AmbientCanvasProps {
  theme: 'dark' | 'light';
  paused?: boolean;
}

interface FestiveFloatParticle {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
  kind: 'dot' | 'ribbon' | 'sparkle';
  colorIndex: number;
}

interface AmbientPopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  colorIndex: number;
  life: number;
  maxLife: number;
}

const DARK_COLORS = [
  '167, 139, 250', // electric violet
  '34, 211, 238',  // vibrant cyan
  '251, 191, 36',  // festive gold
  '251, 113, 133', // celebration coral
  '52, 211, 153',  // fresh mint
];

const LIGHT_COLORS = [
  '109, 40, 217',
  '8, 145, 178',
  '217, 119, 6',
  '225, 29, 72',
  '5, 150, 105',
];

export function AmbientCanvas({ theme, paused = false }: AmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let lastTick = 0;
    let lastPopAt = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = width < 640 ? 34 : 64;
    const floaters: FestiveFloatParticle[] = Array.from({ length: count }, (_, idx) => {
      const kind: FestiveFloatParticle['kind'] =
        idx % 4 === 0 ? 'ribbon' : idx % 5 === 0 ? 'sparkle' : 'dot';
      return {
        x: (((idx * 173.3) % 1000) / 1000) * width,
        y: (((idx * 317.7) % 1000) / 1000) * height,
        size: kind === 'ribbon' ? 4.5 + (idx % 4) * 1.4 : kind === 'sparkle' ? 3 + (idx % 3) : 1.2 + (idx % 3) * 0.75,
        vx: ((idx % 5) - 2) * 0.22,
        vy: -0.18 - (idx % 4) * 0.1,
        alpha: kind === 'ribbon' ? 0.34 + (idx % 3) * 0.1 : 0.26 + (idx % 5) * 0.09,
        rotation: (idx * 0.9) % (Math.PI * 2),
        rotationSpeed: ((idx % 2 === 0 ? 1 : -1) * (0.015 + (idx % 4) * 0.008)),
        kind,
        colorIndex: idx % DARK_COLORS.length,
      };
    });

    const ambientPops: AmbientPopParticle[] = [];

    const spawnAmbientPop = (cx: number, cy: number) => {
      const pieces = 18;
      for (let i = 0; i < pieces; i += 1) {
        const angle = (Math.PI * 2 * i) / pieces + (Math.random() - 0.5) * 0.3;
        const speed = 1.6 + Math.random() * 3.4;
        ambientPops.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.1,
          size: 3.5 + Math.random() * 3.5,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.18,
          colorIndex: i % DARK_COLORS.length,
          life: 0,
          maxLife: 48 + Math.floor(Math.random() * 20),
        });
      }
    };

    const drawFrame = (advance: boolean, now: number) => {
      ctx.clearRect(0, 0, width, height);
      const palette = theme === 'dark' ? DARK_COLORS : LIGHT_COLORS;
      const alphaScale = theme === 'dark' ? 1 : 0.62;

      if (advance && !paused && now - lastPopAt > 2800 && width > 200 && height > 150) {
        lastPopAt = now;
        // Soft background party-popper bursts distributed across the hero backdrop
        const popX = width * (0.14 + Math.random() * 0.76);
        const popY = height * (0.18 + Math.random() * 0.62);
        spawnAmbientPop(popX, popY);
      }

      for (const p of floaters) {
        if (advance) {
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.rotationSpeed;
          if (p.y < -12) p.y = height + 12;
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        const rgb = palette[p.colorIndex];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * alphaScale).toFixed(2)})`;

        if (p.kind === 'ribbon') {
          ctx.fillRect(-p.size / 2, -p.size * 0.24, p.size, p.size * 0.48);
        } else if (p.kind === 'sparkle') {
          ctx.beginPath();
          for (let s = 0; s < 8; s += 1) {
            const a = (s * Math.PI) / 4;
            const r = s % 2 === 0 ? p.size : p.size * 0.38;
            const sx = Math.cos(a) * r;
            const sy = Math.sin(a) * r;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = ambientPops.length - 1; i >= 0; i -= 1) {
        const b = ambientPops[i];
        if (advance) {
          b.life += 1;
          if (b.life >= b.maxLife) {
            ambientPops.splice(i, 1);
            continue;
          }
          b.vx *= 0.96;
          b.vy = b.vy * 0.96 + 0.08;
          b.x += b.vx;
          b.y += b.vy;
          b.rotation += b.rotationSpeed;
        }

        const progress = b.life / b.maxLife;
        const opacity = (1 - progress) * 0.65 * alphaScale;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rotation);
        ctx.fillStyle = `rgba(${palette[b.colorIndex]}, ${opacity.toFixed(2)})`;
        ctx.fillRect(-b.size / 2, -b.size * 0.24, b.size, b.size * 0.48);
        ctx.restore();
      }
    };

    // Seed one subtle celebratory burst on initial load so the hero looks immediately festive
    if (width > 200 && height > 150) {
      spawnAmbientPop(width * 0.74, height * 0.28);
      spawnAmbientPop(width * 0.46, height * 0.68);
      for (const b of ambientPops) {
        b.x += b.vx * 8;
        b.y += b.vy * 8;
        b.life = 10;
      }
    }

    drawFrame(false, performance.now());

    if (!reducedMotion && !paused) {
      const tick = (now: number) => {
        if (!document.hidden && now - lastTick >= 33) {
          lastTick = now;
          drawFrame(true, now);
        }
        animationFrameId = window.requestAnimationFrame(tick);
      };
      animationFrameId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, [theme, reducedMotion, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
