import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import { FloatingSticker } from './PartyStickers';

interface KineticWaveTextProps {
  lines: readonly string[];
  theme: ThemeMode;
  paused?: boolean;
  reducedMotion?: boolean;
}

interface GlyphCenter {
  cx: number;
  cy: number;
}

interface GlyphPhysics {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  glow: number;
}

interface CharToken {
  char: string;
  globalIndex: number;
  lineIndex: number;
  isSpace: boolean;
}

const MAGNETIC_SIGMA = 112;
const MAX_LIFT_PX = 28;
const MAX_SCALE_BOOST = 0.22;
const MAX_ROTATE_DEG = 8.5;
const LERP_FACTOR = 0.18;
const PULSE_DURATION_MS = 950;

export function KineticWaveText({
  lines,
  theme,
  paused = false,
  reducedMotion = false,
}: KineticWaveTextProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const glyphElsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const centersRef = useRef<GlyphCenter[]>([]);
  const physicsRef = useRef<GlyphPhysics[]>([]);
  const pointerRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const pulseStartRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;
  const [isHovering, setIsHovering] = useState(false);

  const { lineTokens, totalAnimatedChars, fullText } = useMemo(() => {
    let runningIndex = 0;
    const mapped: CharToken[][] = lines.map((line, lineIndex) =>
      Array.from(line).map((char) => {
        const isSpace = char === ' ';
        const token: CharToken = {
          char,
          globalIndex: isSpace ? -1 : runningIndex,
          lineIndex,
          isSpace,
        };
        if (!isSpace) runningIndex += 1;
        return token;
      })
    );
    return {
      lineTokens: mapped,
      totalAnimatedChars: runningIndex,
      fullText: lines.join(' '),
    };
  }, [lines]);

  // Keep physics array synced with character count
  if (physicsRef.current.length !== totalAnimatedChars) {
    physicsRef.current = Array.from({ length: totalAnimatedChars }, () => ({
      x: 0,
      y: 0,
      scale: 1,
      rotate: 0,
      glow: 0,
    }));
  }

  const measureGlyphCenters = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const measured: GlyphCenter[] = [];

    for (let i = 0; i < totalAnimatedChars; i += 1) {
      const el = glyphElsRef.current[i];
      if (!el) {
        measured.push({ cx: containerRect.width / 2, cy: containerRect.height / 2 });
        continue;
      }
      // Measure the static wrapper parent so animated transforms on the glyph never skew measurements
      const measureTarget = el.parentElement ?? el;
      const rect = measureTarget.getBoundingClientRect();
      measured.push({
        cx: rect.left - containerRect.left + rect.width / 2,
        cy: rect.top - containerRect.top + rect.height / 2,
      });
    }
    centersRef.current = measured;
  }, [totalAnimatedChars]);

  const resetAllGlyphStyles = useCallback(() => {
    for (let i = 0; i < totalAnimatedChars; i += 1) {
      const el = glyphElsRef.current[i];
      if (el) {
        el.style.transform = '';
        el.style.filter = '';
        el.style.color = '';
      }
      if (physicsRef.current[i]) {
        physicsRef.current[i] = { x: 0, y: 0, scale: 1, rotate: 0, glow: 0 };
      }
    }
    if (auraRef.current) {
      auraRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
    }
  }, [totalAnimatedChars]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stepPhysics = useCallback(
    (now: number) => {
      if (reducedMotion || paused) {
        stopLoop();
        return;
      }

      const pointer = pointerRef.current;
      const centers = centersRef.current;
      const states = physicsRef.current;
      const isDark = themeRef.current === 'dark';

      let pulseProgress = -1;
      if (pulseStartRef.current !== null) {
        const elapsed = now - pulseStartRef.current;
        if (elapsed >= PULSE_DURATION_MS) {
          pulseStartRef.current = null;
        } else {
          pulseProgress = elapsed / PULSE_DURATION_MS;
        }
      }

      let hasMotion = pointer.active || pulseProgress >= 0;

      for (let i = 0; i < totalAnimatedChars; i += 1) {
        const el = glyphElsRef.current[i];
        const state = states[i];
        if (!el || !state) continue;

        let targetX = 0;
        let targetY = 0;
        let targetScale = 1;
        let targetRotate = 0;
        let targetGlow = 0;

        if (pointer.active && centers[i]) {
          const dx = pointer.x - centers[i].cx;
          const dy = pointer.y - centers[i].cy;
          const distSq = dx * dx + dy * dy;
          const influence = Math.exp(-distSq / (2 * MAGNETIC_SIGMA * MAGNETIC_SIGMA));

          if (influence > 0.015) {
            targetY -= MAX_LIFT_PX * influence;
            targetX += Math.max(-11, Math.min(11, dx * 0.085)) * influence;
            targetScale += MAX_SCALE_BOOST * influence;
            targetRotate += Math.max(-MAX_ROTATE_DEG, Math.min(MAX_ROTATE_DEG, (dx / MAGNETIC_SIGMA) * MAX_ROTATE_DEG)) * influence;
            targetGlow = Math.max(targetGlow, influence);
          }
        }

        if (pulseProgress >= 0 && totalAnimatedChars > 1) {
          const charPos = i / (totalAnimatedChars - 1);
          const waveCenter = pulseProgress * 1.45 - 0.22;
          const delta = charPos - waveCenter;
          const pulseInfluence = Math.exp(-(delta * delta) / (2 * 0.13 * 0.13));
          if (pulseInfluence > 0.015) {
            targetY -= 24 * pulseInfluence;
            targetScale += 0.18 * pulseInfluence;
            targetRotate += Math.sin(delta * 10) * 6 * pulseInfluence;
            targetGlow = Math.max(targetGlow, pulseInfluence);
          }
        }

        state.x += (targetX - state.x) * LERP_FACTOR;
        state.y += (targetY - state.y) * LERP_FACTOR;
        state.scale += (targetScale - state.scale) * LERP_FACTOR;
        state.rotate += (targetRotate - state.rotate) * LERP_FACTOR;
        state.glow += (targetGlow - state.glow) * LERP_FACTOR;

        const isSettled =
          Math.abs(state.x) < 0.04 &&
          Math.abs(state.y) < 0.04 &&
          Math.abs(state.scale - 1) < 0.002 &&
          Math.abs(state.rotate) < 0.04 &&
          state.glow < 0.01;

        if (isSettled && !pointer.active && pulseProgress < 0) {
          state.x = 0;
          state.y = 0;
          state.scale = 1;
          state.rotate = 0;
          state.glow = 0;
          el.style.transform = '';
          el.style.filter = '';
          el.style.color = '';
        } else {
          hasMotion = true;
          el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) scale(${state.scale.toFixed(3)}) rotate(${state.rotate.toFixed(2)}deg)`;

          if (state.glow > 0.08) {
            const g = Math.min(1, state.glow);
            if (isDark) {
              el.style.color = g > 0.62 ? '#fde68a' : g > 0.36 ? '#22d3ee' : '#c084fc';
              el.style.filter = `drop-shadow(0 0 ${(18 * g).toFixed(1)}px rgba(245, 185, 66, ${(0.52 * g).toFixed(2)})) drop-shadow(0 6px ${(16 * g).toFixed(1)}px rgba(139, 92, 246, ${(0.45 * g).toFixed(2)}))`;
            } else {
              el.style.color = g > 0.62 ? '#b45309' : g > 0.36 ? '#0e7490' : '#5b21b6';
              el.style.filter = `drop-shadow(0 4px ${(10 * g).toFixed(1)}px rgba(180, 83, 9, ${(0.24 * g).toFixed(2)}))`;
            }
          } else {
            el.style.color = '';
            el.style.filter = '';
          }
        }
      }

      if (auraRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (pointer.active && rect.width > 0 && rect.height > 0) {
          const offsetX = ((pointer.x / rect.width) - 0.5) * 64;
          const offsetY = ((pointer.y / rect.height) - 0.5) * 44;
          auraRef.current.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) scale(1.08)`;
        } else {
          auraRef.current.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        }
      }

      if (hasMotion) {
        rafRef.current = window.requestAnimationFrame(stepPhysics);
      } else {
        rafRef.current = null;
      }
    },
    [paused, reducedMotion, stopLoop, totalAnimatedChars]
  );

  useEffect(() => {
    resetAllGlyphStyles();
  }, [theme, resetAllGlyphStyles]);

  const ensureLoopRunning = useCallback(() => {
    if (reducedMotion || paused) return;
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(stepPhysics);
    }
  }, [paused, reducedMotion, stepPhysics]);

  useEffect(() => {
    measureGlyphCenters();
    const handleResize = () => measureGlyphCenters();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      stopLoop();
    };
  }, [measureGlyphCenters, stopLoop]);

  useEffect(() => {
    if (reducedMotion || paused) {
      stopLoop();
      if (reducedMotion) {
        resetAllGlyphStyles();
      }
    }
  }, [paused, reducedMotion, resetAllGlyphStyles, stopLoop]);

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || paused || event.pointerType === 'touch') return;
    measureGlyphCenters();
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      active: true,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    setIsHovering(true);
    ensureLoopRunning();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || paused || event.pointerType === 'touch') return;
    if (centersRef.current.length !== totalAnimatedChars) {
      measureGlyphCenters();
    }
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      active: true,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
    ensureLoopRunning();
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    setIsHovering(false);
    ensureLoopRunning();
  };

  const triggerWavePulse = () => {
    if (reducedMotion || paused) return;
    measureGlyphCenters();
    pulseStartRef.current = performance.now();
    ensureLoopRunning();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerWavePulse();
    }
  };

  const getLineClasses = (lineIndex: number) => {
    if (lineIndex === 0) {
      return 'font-display font-bold tracking-tight text-[clamp(2.85rem,5.2vw,4.75rem)] leading-[0.98] text-[var(--text-primary)]';
    }
    if (lineIndex === 1) {
      return 'font-display italic font-medium tracking-normal text-[clamp(1.85rem,3.2vw,2.85rem)] leading-[1.12] text-[var(--accent-primary)]';
    }
    return 'font-display font-bold tracking-[0.04em] text-[clamp(3.05rem,5.8vw,5.25rem)] leading-[0.94] text-[var(--accent-gold)]';
  };

  const idleWaveActive = !reducedMotion && !paused;

  return (
    <div
      ref={containerRef}
      data-testid="hero-kinetic-text"
      role="button"
      tabIndex={0}
      aria-label={`${fullText} — hover or click to ripple`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={triggerWavePulse}
      onKeyDown={handleKeyDown}
      className="relative flex w-full min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] flex-col items-center justify-center select-none py-8 px-2 sm:py-10 sm:px-6 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cyan)] rounded-3xl"
    >
      {/* Frameless multi-tone festive celebration halo floating over hero backdrop */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto h-[320px] w-[360px] sm:h-[400px] sm:w-[500px] rounded-full blur-3xl transition-opacity duration-300"
        style={{
          opacity: isHovering ? 1 : 0.88,
          transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease',
          background:
            'radial-gradient(circle at 42% 38%, var(--glow-gold) 0%, var(--glow-violet) 44%, var(--glow-cyan) 72%, transparent 88%)',
        }}
      />

      {/* Subtle decorative celebration orbit rings framing the floating typography without heavy card edges */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[290px] w-[290px] sm:h-[370px] sm:w-[370px] rounded-full border border-dashed border-[var(--border-subtle)] opacity-55 ${
          idleWaveActive ? 'animate-orbit-slow' : ''
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[220px] w-[220px] sm:h-[290px] sm:w-[290px] rounded-full border border-[var(--border-subtle)] opacity-35"
      />

      {/* Playful floating festive stickers framing the kinetic typography */}
      <FloatingSticker
        emoji="🪩"
        motion="bob"
        className="absolute top-6 left-8 sm:top-8 sm:left-14 text-2xl sm:text-3xl z-10"
      />
      <FloatingSticker
        emoji="🎉"
        motion="wiggle"
        delayMs={350}
        className="absolute top-8 right-8 sm:top-10 sm:right-14 text-2xl sm:text-3xl z-10"
      />
      <FloatingSticker
        emoji="✨"
        motion="peek"
        delayMs={650}
        className="absolute bottom-8 left-10 sm:bottom-10 sm:left-16 text-xl sm:text-2xl z-10"
      />
      <FloatingSticker
        emoji="🎈"
        motion="bob"
        delayMs={900}
        className="absolute bottom-6 right-10 sm:bottom-8 sm:right-16 text-2xl sm:text-3xl z-10"
      />

      {/* Screen-reader clean text */}
      <span className="sr-only">{fullText}</span>

      {/* Stacked expressive display lines */}
      <div
        aria-hidden="true"
        className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2"
      >
        {lineTokens.map((tokens, lineIndex) => (
          <div
            key={`${lineIndex}-${lines[lineIndex]}`}
            className={`flex flex-wrap items-baseline justify-center ${getLineClasses(lineIndex)}`}
          >
            {tokens.map((token, charPosInLine) => {
              if (token.isSpace) {
                return (
                  <span
                    key={`space-${lineIndex}-${charPosInLine}`}
                    className="inline-block w-[0.32em]"
                  >
                    &nbsp;
                  </span>
                );
              }

              return (
                <span
                  key={`char-${lineIndex}-${charPosInLine}`}
                  className={idleWaveActive ? 'inline-block animate-kinetic-wave' : 'inline-block'}
                  style={
                    idleWaveActive
                      ? { animationDelay: `${token.globalIndex * 95}ms` }
                      : undefined
                  }
                >
                  <span
                    ref={(el) => {
                      glyphElsRef.current[token.globalIndex] = el;
                    }}
                    className="inline-block will-change-transform transition-colors duration-150"
                  >
                    {token.char}
                  </span>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
