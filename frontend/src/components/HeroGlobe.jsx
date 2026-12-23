const ARCS = [
  { d: "M 118 332 Q 208 70 362 250", dur: "5s", delay: "0s" },
  { d: "M 300 380 Q 440 108 522 310", dur: "6s", delay: ".8s" },
  { d: "M 182 372 Q 300 140 470 280", dur: "7s", delay: ".4s" },
  { d: "M 92 292 Q 250 120 430 352", dur: "6.5s", delay: "1.2s" },
  { d: "M 230 332 Q 320 180 540 250", dur: "5.5s", delay: ".6s" },
];

const NODES = [
  [150, 335, 0], [205, 300, 0.6], [260, 325, 1.2], [315, 290, 0.3],
  [365, 320, 0.9], [420, 300, 1.5], [465, 335, 0.2], [240, 270, 1.1],
  [330, 255, 0.7], [400, 265, 1.4], [120, 300, 0.5], [510, 320, 1.3],
];

const STARS = [
  [42, 38, 1.2], [96, 82, 0.8], [158, 34, 1.1], [232, 70, 0.7],
  [300, 26, 1.3], [372, 66, 0.9], [444, 40, 1.0], [512, 88, 0.8],
  [556, 42, 1.2], [70, 140, 0.7], [520, 150, 0.9], [196, 118, 0.6],
];

const HeroGlobe = () => {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* soft glow behind the card */}
      <div
        aria-hidden="true"
        className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-blue-600/30 via-cyan-400/20 to-emerald-400/30 blur-2xl"
      />

      <div className="relative aspect-[6/5] overflow-hidden rounded-3xl bg-slate-950 shadow-2xl ring-1 ring-white/10">
        <svg
          viewBox="0 0 600 460"
          className="h-full w-full"
          role="img"
          aria-label="Animated glowing globe with people connected across the world"
        >
          <defs>
            <radialGradient id="gc-sky" cx="50%" cy="35%" r="85%">
              <stop offset="0%" stopColor="#0b1f4b" />
              <stop offset="55%" stopColor="#07132e" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
            <radialGradient id="gc-globe" cx="50%" cy="30%" r="75%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="35%" stopColor="#2563eb" />
              <stop offset="75%" stopColor="#0c2a66" />
              <stop offset="100%" stopColor="#06163a" />
            </radialGradient>
            <radialGradient id="gc-horizon" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
              <stop offset="60%" stopColor="#1d4ed8" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="gc-rim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#a5f3fc" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id="gc-arc" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="50%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <clipPath id="gc-clip">
              <circle cx="300" cy="395" r="245" />
            </clipPath>
            <filter id="gc-soft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>

          {/* sky */}
          <rect width="600" height="460" fill="url(#gc-sky)" />

          {/* twinkling stars */}
          {STARS.map(([x, y, delay], i) => (
            <circle
              key={`star-${i}`}
              cx={x}
              cy={y}
              r="1.4"
              fill="#e0f2fe"
              className="gc-pulse"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}

          {/* horizon glow */}
          <ellipse cx="300" cy="420" rx="310" ry="130" fill="url(#gc-horizon)" />

          {/* globe */}
          <g clipPath="url(#gc-clip)">
            <circle cx="300" cy="395" r="245" fill="url(#gc-globe)" />

            {/* graticule (longitude + latitude wireframe) */}
            {[40, 90, 140, 190, 245].map((rx) => (
              <ellipse
                key={`lon-${rx}`}
                cx="300"
                cy="395"
                rx={rx}
                ry="245"
                fill="none"
                stroke="#7dd3fc"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
            ))}
            {[40, 90, 140, 190].map((ry) => (
              <ellipse
                key={`lat-${ry}`}
                cx="300"
                cy="395"
                rx="245"
                ry={ry}
                fill="none"
                stroke="#7dd3fc"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
            ))}

            {/* pulsing network nodes */}
            {NODES.map(([x, y, delay], i) => (
              <g key={`node-${i}`}>
                <circle
                  cx={x}
                  cy={y}
                  r="9"
                  fill="#67e8f9"
                  opacity="0.22"
                  className="gc-pulse"
                  style={{ animationDelay: `${delay}s` }}
                />
                <circle
                  cx={x}
                  cy={y}
                  r="3.2"
                  fill="#f0f9ff"
                  className="gc-pulse"
                  style={{ animationDelay: `${delay}s` }}
                />
              </g>
            ))}
          </g>

          {/* rim light on the horizon */}
          <circle
            cx="300"
            cy="395"
            r="245"
            fill="none"
            stroke="url(#gc-rim)"
            strokeWidth="2.5"
            opacity="0.85"
          />

          {/* animated connection arcs */}
          {ARCS.map((arc, i) => (
            <g key={`arc-${i}`}>
              <path
                d={arc.d}
                fill="none"
                stroke="url(#gc-arc)"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.22"
                filter="url(#gc-soft)"
              />
              <path
                d={arc.d}
                fill="none"
                stroke="url(#gc-arc)"
                strokeWidth="2.6"
                strokeLinecap="round"
                className="gc-dash"
                style={{ animationDuration: arc.dur, animationDelay: arc.delay }}
              />
            </g>
          ))}
        </svg>

        {/* floating glass chips */}
        <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-cyan-100 ring-1 ring-white/20 backdrop-blur">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          Live network
        </div>

        <div
          className="gc-float absolute right-4 top-14 rounded-2xl bg-white/10 px-3.5 py-2 text-sm font-medium text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md sm:right-6"
          style={{ animationDelay: "0.8s" }}
        >
          🌍 Global reach
        </div>

        <div className="gc-float absolute bottom-5 left-4 rounded-2xl bg-white/10 px-4 py-2.5 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md sm:left-6">
          <div className="text-[11px] uppercase tracking-wide text-cyan-200">Connections</div>
          <div className="text-sm font-semibold">People · Skills · Opportunities</div>
        </div>
      </div>
    </div>
  );
};

export default HeroGlobe;
