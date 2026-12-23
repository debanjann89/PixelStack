'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Snowflake } from 'lucide-react';

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  opacity: number;
  layer: 0 | 1 | 2; // 0 = far, 1 = mid, 2 = near bokeh
}

const STORAGE_KEY = 'dab-digitals-snow';

function createFlakeSprite(colorRgb: string): HTMLCanvasElement {
  const size = 32;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext('2d');
  if (!sctx) return sprite;

  const half = size / 2;
  const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${colorRgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${colorRgb}, 0.85)`);
  grad.addColorStop(0.7, `rgba(${colorRgb}, 0.25)`);
  grad.addColorStop(1, `rgba(${colorRgb}, 0)`);

  sctx.fillStyle = grad;
  sctx.beginPath();
  sctx.arc(half, half, half, 0, Math.PI * 2);
  sctx.fill();
  return sprite;
}

export default function ChristmasSnow() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(true);
  const [mounted, setMounted] = useState(false);

  const isAdmin = pathname?.startsWith('/admin');

  // Sync initial preference from localStorage
  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'off') {
        setEnabled(false);
        document.documentElement.classList.add('snow-off');
      } else {
        setEnabled(true);
        document.documentElement.classList.remove('snow-off');
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Main lightweight 60fps Canvas snowfall loop
  useEffect(() => {
    if (!mounted || !enabled || isAdmin) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pre-rendered soft glow sprites (avoids expensive per-frame shadowBlur)
    const darkModeSprite = createFlakeSprite('255, 255, 255');
    const darkModeIceSprite = createFlakeSprite('210, 238, 255');
    const lightModeSprite = createFlakeSprite('148, 163, 184');
    const lightModeIceSprite = createFlakeSprite('125, 175, 220');

    let isLight = document.documentElement.classList.contains('light');
    let flakes: Flake[] = [];

    const createFlake = (randomY: boolean): Flake => {
      const roll = Math.random();
      const layer: 0 | 1 | 2 = roll < 0.55 ? 0 : roll < 0.88 ? 1 : 2;
      const r =
        layer === 0
          ? Math.random() * 1.6 + 1.2
          : layer === 1
            ? Math.random() * 2.2 + 2.6
            : Math.random() * 2.8 + 4.4;

      const speedY =
        layer === 0
          ? Math.random() * 18 + 20
          : layer === 1
            ? Math.random() * 26 + 38
            : Math.random() * 24 + 54;

      const opacity =
        layer === 0
          ? Math.random() * 0.3 + 0.2
          : layer === 1
            ? Math.random() * 0.35 + 0.42
            : Math.random() * 0.28 + 0.48;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -r * 3,
        r,
        speedY,
        swayAmp: layer === 0 ? 12 + Math.random() * 10 : 18 + Math.random() * 18,
        swaySpeed: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        opacity,
        layer,
      };
    };

    const initFlakes = () => {
      const isMobile = width < 768;
      const targetCount = prefersReducedMotion
        ? isMobile
          ? 18
          : 30
        : isMobile
          ? 42
          : Math.min(92, Math.max(60, Math.round(width / 16)));
      flakes = Array.from({ length: targetCount }, () => createFlake(true));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initFlakes();
    };

    resize();

    // Gentle pointer-reactive breeze (zero DOM reads, ultra cheap)
    let targetWind = 0;
    let currentWind = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetWind = ((e.clientX / width) - 0.5) * 28;
    };

    // Observe light/dark theme toggle automatically
    const themeObserver = new MutationObserver(() => {
      isLight = document.documentElement.classList.contains('light');
      if (prefersReducedMotion) drawFrame(0, 0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    let resizeTimer: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    };

    const drawFrame = (dt: number, elapsed: number) => {
      ctx.clearRect(0, 0, width, height);

      // Smoothly damp global breeze + natural subtle gust
      const naturalBreeze = Math.sin(elapsed * 0.22) * 14;
      currentWind += (targetWind + naturalBreeze - currentWind) * Math.min(1, dt * 1.6);

      const primarySprite = isLight ? lightModeSprite : darkModeSprite;
      const accentSprite = isLight ? lightModeIceSprite : darkModeIceSprite;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (dt > 0) {
          const depthFactor = f.layer === 0 ? 0.55 : f.layer === 1 ? 0.9 : 1.2;
          f.y += f.speedY * dt;
          f.x += (Math.sin(elapsed * f.swaySpeed + f.phase) * f.swayAmp + currentWind * depthFactor) * dt;

          // Wrap horizontally
          if (f.x > width + 20) f.x = -20;
          else if (f.x < -20) f.x = width + 20;

          // Respawn at top when passing bottom
          if (f.y > height + 20) {
            f.y = -f.r * 3;
            f.x = Math.random() * width;
          }
        }

        // Subtle twinkle on foreground/mid flakes
        const twinkle =
          f.layer === 2 ? 0.8 + 0.2 * Math.sin(elapsed * 2.2 + f.phase) : 1;
        ctx.globalAlpha = f.opacity * twinkle * (isLight ? 0.82 : 1);

        const size = f.r * 2.4;
        const sprite = i % 5 === 0 ? accentSprite : primarySprite;
        ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
      }

      ctx.globalAlpha = 1;
    };

    // Static gentle snowfall if user prefers reduced motion
    if (prefersReducedMotion) {
      drawFrame(0, 0);
    }

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let paused = document.hidden;

    const tick = (now: number) => {
      if (paused || prefersReducedMotion) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      drawFrame(dt, (now - startTime) / 1000);
      rafId = requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (!paused && !prefersReducedMotion) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(rafId);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      cancelAnimationFrame(rafId);
      initFlakes();
      if (prefersReducedMotion) {
        drawFrame(0, 0);
      } else {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    reducedMotionQuery.addEventListener('change', handleMotionChange);

    if (!paused && !prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      reducedMotionQuery.removeEventListener('change', handleMotionChange);
      themeObserver.disconnect();
    };
  }, [mounted, enabled, isAdmin]);

  const toggleSnow = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage restrictions
    }
    if (next) {
      document.documentElement.classList.remove('snow-off');
    } else {
      document.documentElement.classList.add('snow-off');
    }
  };

  if (isAdmin) return null;

  return (
    <>
      {/* Full-viewport 60fps Canvas Snowfall */}
      {mounted && enabled && (
        <>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 z-[45] pointer-events-none select-none"
          />

          {/* Subtle settled snowdrift bank along the bottom viewport edge */}
          <div
            aria-hidden="true"
            className="christmas-snow-bank fixed bottom-0 left-0 right-0 z-[35] pointer-events-none select-none overflow-hidden h-[22px] md:h-[28px]"
          >
            <svg
              viewBox="0 0 1440 48"
              preserveAspectRatio="none"
              className="w-full h-full block"
            >
              <defs>
                <linearGradient id="snow-bank-back" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(219, 238, 255, 0.35)" />
                  <stop offset="100%" stopColor="rgba(255, 255, 255, 0.2)" />
                </linearGradient>
                <linearGradient id="snow-bank-front" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255, 255, 255, 0.85)" />
                  <stop offset="100%" stopColor="rgba(232, 244, 255, 0.55)" />
                </linearGradient>
              </defs>
              {/* Soft rear drift */}
              <path
                d="M0,26 C140,10 260,36 420,24 C590,12 720,38 910,22 C1080,8 1250,34 1440,18 L1440,48 L0,48 Z"
                fill="url(#snow-bank-back)"
              />
              {/* Crisp front snowbank */}
              <path
                d="M0,34 C120,20 240,42 390,32 C540,22 690,44 860,30 C1040,16 1210,42 1360,26 C1400,22 1425,26 1440,28 L1440,48 L0,48 Z"
                fill="url(#snow-bank-front)"
              />
            </svg>
          </div>
        </>
      )}

      {/* Subtle corner toggle so visitors can pause/resume snowfall anytime */}
      {mounted && (
        <button
          type="button"
          onClick={toggleSnow}
          aria-label={enabled ? 'Turn off snowfall effect' : 'Turn on snowfall effect'}
          title={enabled ? 'Pause Snow' : 'Let it Snow'}
          className={`fixed bottom-6 left-6 z-40 w-10 h-10 rounded-full border backdrop-blur-md flex items-center justify-center transition-all duration-300 cursor-pointer shadow-lg ${
            enabled
              ? 'bg-zinc-900/85 border-primary/40 text-primary hover:border-primary hover:scale-105'
              : 'bg-zinc-900/75 border-zinc-800 text-zinc-500 hover:text-zinc-200 hover:border-zinc-700'
          }`}
        >
          <Snowflake
            className={`w-4 h-4 transition-transform duration-500 ${
              enabled ? 'rotate-0 opacity-100' : '-rotate-45 opacity-60'
            }`}
          />
        </button>
      )}
    </>
  );
}
