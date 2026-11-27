import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { ThemeMode } from '../hooks/useTheme';

interface PartyPopperOverlayProps {
  theme: ThemeMode;
  disabled?: boolean;
}

type ConfettiShape = 'ribbon' | 'star' | 'circle';

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  shape: ConfettiShape;
  rotation: number;
  rotationSpeed: number;
  spinPhase: number;
  spinSpeed: number;
  life: number;
  maxLife: number;
}

const DARK_PALETTE = ['#a78bfa', '#22d3ee', '#fbbf24', '#fb7185', '#34d399', '#e879f9'];
const LIGHT_PALETTE = ['#6d28d9', '#0891b2', '#d97706', '#e11d48', '#059669', '#9333ea'];

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const radius = i % 2 === 0 ? r : r * 0.42;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function PartyPopperOverlay({ theme, disabled = false }: PartyPopperOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (reducedMotion || disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId: number | null = null;
    const particles: BurstParticle[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const spawnBurst = (originX: number, originY: number, count = 34) => {
      const palette = themeRef.current === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
      const shapes: ConfettiShape[] = ['ribbon', 'ribbon', 'star', 'circle'];

      // Keep total particle cap bounded for guaranteed 60fps performance
      if (particles.length > 260) {
        particles.splice(0, particles.length - 220);
      }

      for (let i = 0; i < count; i += 1) {
        // Fan burst slightly biased upward like a festive party popper cone + radial celebration
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 3.2 + Math.random() * 6.8;
        const shape = shapes[i % shapes.length];

        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.6,
          size: shape === 'ribbon' ? 5.5 + Math.random() * 4.5 : 3.2 + Math.random() * 3.2,
          aspect: 0.45 + Math.random() * 0.35,
          color: palette[Math.floor(Math.random() * palette.length)],
          shape,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.24,
          spinPhase: Math.random() * Math.PI * 2,
          spinSpeed: 0.14 + Math.random() * 0.14,
          life: 0,
          maxLife: 52 + Math.floor(Math.random() * 28),
        });
      }

      if (rafId === null) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    const step = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        p.vx *= 0.965;
        p.vy = p.vy * 0.965 + 0.19;
        p.x += p.vx + Math.sin(p.spinPhase) * 0.45;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.spinPhase += p.spinSpeed;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          const flipScale = 0.25 + 0.75 * Math.abs(Math.cos(p.spinPhase));
          ctx.fillRect(-p.size / 2, (-p.size * p.aspect * flipScale) / 2, p.size, p.size * p.aspect * flipScale);
        } else if (p.shape === 'star') {
          drawFourPointStar(ctx, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      // Avoid popping while user is typing in form inputs
      const target = event.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select')) return;
      spawnBurst(event.clientX, event.clientY, 34);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', resize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [disabled, reducedMotion]);

  if (reducedMotion || disabled) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="party-popper-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
