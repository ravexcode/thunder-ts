/**
 * The lit canvas behind the glass: a dark orb wrapped in blurred gold and ember
 * ribbons, drifting slowly. Fixed to the viewport, behind everything.
 */
export function Backdrop({ intensity = 1 }: { intensity?: number }) {
  return (
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink-950">
      <div class="absolute inset-0 animate-drift" style={{ opacity: intensity }}>
        {/* Dark glossy orb. */}
        <div
          class="absolute top-[-18%] left-1/2 h-[85vh] w-[85vh] -translate-x-1/2 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(circle at 35% 30%, rgb(120 120 135 / 0.55), rgb(40 40 48 / 0.6) 35%, rgb(10 10 12 / 0.2) 65%, transparent 72%)",
          }}
        />
        {/* Light ribbons. A blurred wide pass for the glow, a thin pass for the core. */}
        <svg class="absolute top-[-10%] left-1/2 h-[95vh] w-[160vh] -translate-x-1/2" viewBox="0 0 1600 950" fill="none">
          <defs>
            <linearGradient id="tt-ribbon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#f5df8a" stop-opacity="0" />
              <stop offset="0.35" stop-color="#e6b325" />
              <stop offset="0.65" stop-color="#ff9a3c" />
              <stop offset="1" stop-color="#f07a1a" stop-opacity="0" />
            </linearGradient>
            <filter id="tt-blur-lg" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="18" />
            </filter>
            <filter id="tt-blur-sm" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          <g class="animate-glow-pulse" stroke="url(#tt-ribbon)" stroke-linecap="round">
            <g filter="url(#tt-blur-lg)" stroke-width="34" opacity="0.55">
              <path d="M180 520 C 420 300, 700 640, 980 430 S 1380 260, 1480 420" />
              <path d="M260 700 C 520 520, 760 820, 1060 600 S 1340 520, 1420 640" />
            </g>
            <g filter="url(#tt-blur-sm)" stroke-width="7" opacity="0.9">
              <path d="M180 520 C 420 300, 700 640, 980 430 S 1380 260, 1480 420" />
              <path d="M260 700 C 520 520, 760 820, 1060 600 S 1340 520, 1420 640" />
              <path d="M560 260 C 700 180, 880 300, 960 230" stroke-width="5" opacity="0.7" />
            </g>
          </g>
        </svg>
      </div>
      {/* Vignette: keep the edges black so the glass reads. */}
      <div
        class="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 70% 60% at 50% 30%, transparent 30%, #050506 80%)" }}
      />
    </div>
  );
}

/** Giant outlined word that fades into the bottom of the page. */
export function Watermark({ text }: { text: string }) {
  return (
    <div aria-hidden="true" class="pointer-events-none overflow-hidden select-none">
      <p class="text-watermark -mb-[0.18em] text-center text-[min(22vw,16rem)] leading-none font-bold tracking-[-0.06em] whitespace-nowrap">
        {text}
      </p>
    </div>
  );
}
