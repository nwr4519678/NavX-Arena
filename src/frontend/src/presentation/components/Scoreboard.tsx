import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { Trophy, Fuel, Compass, Clock, Award } from 'lucide-react';
import { ALGORITHMS, AlgorithmName } from '../../domain/models/types';
import { CarState } from '../../application/services/RaceAnimator';

interface Props {
  cars: Record<AlgorithmName, CarState>;
  winner: AlgorithmName | null;
  isCompleted: boolean;
  timeResults?: Record<AlgorithmName, number>;
  /** Authoritative final costs from backend results (null = no path found) */
  finalCosts?: Record<AlgorithmName, number | null>;
  /** Which algorithms are participating in the current race */
  activeAlgos?: Set<AlgorithmName>;
}

const ALGO_LIST: AlgorithmName[] = ['BFS', 'DFS', 'Greedy', 'A*'];

const RANK_MEDALS = ['🥇', '🥈', '🥉', '4th'];

const algoCardClass: Record<AlgorithmName, string> = {
  BFS: 'algo-card-bfs',
  DFS: 'algo-card-dfs',
  Greedy: 'algo-card-greedy',
  'A*': 'algo-card-astar',
};

const ALGO_TAGLINE: Record<AlgorithmName, string> = {
  BFS: 'Wavefront · Fewest Hops',
  DFS: 'Deep Dive · Stack Probe',
  Greedy: 'Heuristic Dash · Fast',
  'A*': 'Optimal AI · f = g + h',
};

/* Algorithm-specific neon emblem representing how each algorithm searches */
const AlgorithmGlyph: React.FC<{ algo: AlgorithmName; color: string }> = ({ algo, color }) => {
  const glowStyle = { filter: `drop-shadow(0 0 8px ${color}bb)` };

  if (algo === 'BFS') {
    // Concentric sonar/wavefront rings (level-by-level expansion)
    return (
      <svg viewBox="0 0 36 28" className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200" style={glowStyle} aria-hidden="true">
        <circle cx="18" cy="14" r="11.5" fill="none" stroke={color} strokeWidth="1.3" strokeDasharray="3 2.5" opacity="0.55" />
        <circle cx="18" cy="14" r="7.5" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.6" opacity="0.85" />
        <circle cx="18" cy="14" r="3.2" fill={color} />
        <circle cx="29.5" cy="14" r="1.6" fill="#E0F2FE" />
        <circle cx="6.5" cy="14" r="1.6" fill="#E0F2FE" />
      </svg>
    );
  }

  if (algo === 'DFS') {
    // Deep-dive branching spear (dives deep down one branch before backtracking)
    return (
      <svg viewBox="0 0 36 28" className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200" style={glowStyle} aria-hidden="true">
        <path d="M8 5 L8 21 M8 11 L18 11 L18 22 M18 16 L28 16" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M25 12.5 L30.5 16 L25 19.5" fill="none" stroke="#F3E8FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="8" cy="5" r="2.2" fill={color} />
        <circle cx="18" cy="22" r="1.8" fill={color} opacity="0.6" />
      </svg>
    );
  }

  if (algo === 'Greedy') {
    // Supersonic target-seeker rocket/dart (dashes straight toward heuristic)
    return (
      <svg viewBox="0 0 36 28" className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200" style={glowStyle} aria-hidden="true">
        <line x1="4" y1="10" x2="11" y2="10" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <line x1="2" y1="14" x2="9" y2="14" stroke="#FFEDD5" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
        <line x1="5" y1="18" x2="11" y2="18" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <path
          d="M12 8.5 L31 14 L12 19.5 L16 14 Z"
          fill={color}
          fillOpacity="0.38"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="14" r="1.7" fill="#FFF7ED" />
      </svg>
    );
  }

  // A*: Precision 4-point navigation star + compass ring (optimal f = g + h)
  return (
    <svg viewBox="0 0 36 28" className="w-9 h-7 shrink-0 group-hover:scale-110 transition-transform duration-200" style={glowStyle} aria-hidden="true">
      <circle cx="18" cy="14" r="10.5" fill={color} fillOpacity="0.12" stroke={color} strokeWidth="1.2" opacity="0.65" />
      <path
        d="M18 2.5 L20.8 11.2 L29.5 14 L20.8 16.8 L18 25.5 L15.2 16.8 L6.5 14 L15.2 11.2 Z"
        fill={color}
        fillOpacity="0.45"
        stroke="#A7F3D0"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="14" r="2.2" fill="#ECFDF5" />
    </svg>
  );
};

/* Animated number counter */
const AnimatedNumber: React.FC<{ value: number; className?: string }> = ({ value, className }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value === prev.current) return;
    el.style.transform = 'translateY(-6px)';
    el.style.opacity = '0';
    const raf = requestAnimationFrame(() => {
      el.style.transition = 'transform 0.2s ease, opacity 0.2s ease';
      el.style.transform = 'translateY(0)';
      el.style.opacity = '1';
    });
    prev.current = value;
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span ref={ref} className={className}>{value}</span>;
};

export const Scoreboard: React.FC<Props> = ({ cars, winner, isCompleted, timeResults, finalCosts, activeAlgos }) => {
  // Only show algorithms that are active (selected by user), or all if none specified
  const ACTIVE_LIST = activeAlgos && activeAlgos.size > 0
    ? ALGO_LIST.filter(a => activeAlgos.has(a))
    : ALGO_LIST;
  // --- Post-race composite scoring using AUTHORITATIVE backend costs ---
  // Formula (range-normalised, lower = better):
  //   Score = 0.6 × (cost − minCost)/(maxCost − minCost)
  //         + 0.4 × (time − minTime)/(maxTime − minTime)
  //
  // Range normalisation ensures cost differences are fully preserved even
  // when values are close — prevents time from dominating on flat-cost maps.
  const compositeScore = (algo: AlgorithmName): number | null => {
    if (!finalCosts || !timeResults) return null;
    const cost = finalCosts[algo];
    if (cost === null) return null; // no path found

    const validAlgos = ACTIVE_LIST.filter(a => finalCosts[a] !== null);
    if (validAlgos.length === 0) return null;

    const validCosts = validAlgos.map(a => finalCosts[a] as number);
    const validTimes = validAlgos.map(a => timeResults[a] ?? 0);

    const maxCost = Math.max(...validCosts);
    const minCost = Math.min(...validCosts);
    const maxTime = Math.max(...validTimes);
    const minTime = Math.min(...validTimes);

    const costRange = maxCost - minCost > 0 ? maxCost - minCost : 1;
    const timeRange = maxTime - minTime > 0 ? maxTime - minTime : 1;

    return 0.6 * ((cost - minCost) / costRange)
      + 0.4 * ((timeResults[algo] - minTime) / timeRange);
  };

  // --- Ranking ---
  const ranked = (() => {
    if (isCompleted && finalCosts && timeResults) {
      const others = ACTIVE_LIST.filter(a => a !== winner);
      const sorted = others.sort((a, b) => {
        const sa = compositeScore(a);
        const sb = compositeScore(b);
        if (sa === null && sb === null) return 0;
        if (sa === null) return 1;
        if (sb === null) return -1;
        return sa - sb;
      });
      return winner && ACTIVE_LIST.includes(winner) ? [winner, ...sorted] : sorted;
    }
    return [...ACTIVE_LIST].sort((a, b) => {
      const ca = cars[a].costSoFar;
      const cb = cars[b].costSoFar;
      if (ca !== cb) return ca - cb;
      return cars[a].exploredCountSoFar - cars[b].exploredCountSoFar;
    });
  })();

  const maxCostBar = Math.max(
    ...ACTIVE_LIST.map((a) => (isCompleted && finalCosts ? (finalCosts[a] ?? 0) : cars[a].costSoFar)),
    1
  );
  const maxExplored = Math.max(...ACTIVE_LIST.map((a) => cars[a].exploredCountSoFar), 1);

  // Winner composite score for header pill
  const winnerScore = winner ? compositeScore(winner) : null;

  // FLIP animation refs for smooth card reordering when ranks change
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevRectsRef = useRef<Record<string, DOMRect>>({});
  const rankKey = ranked.join(',');

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    const nextRects: Record<string, DOMRect> = {};

    ranked.forEach((algo) => {
      const el = cardRefs.current[algo];
      if (!el) return;
      const next = el.getBoundingClientRect();
      nextRects[algo] = next;

      const prev = prevRects[algo];
      if (prev) {
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          el.style.transition = 'none';
          el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          void el.getBoundingClientRect();
          el.style.transition = 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)';
          el.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    });

    prevRectsRef.current = nextRects;
  }, [rankKey]);

  return (
    <div className="glass-panel rounded-2xl overflow-hidden shadow-2xl shadow-black/50">
      {/* Header bar with inline winner announcement */}
      <div className="px-4 py-2 border-b border-white/[0.06] bg-white/[0.015] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 shadow-inner">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs text-white tracking-tight" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Live Race Telemetry
            </span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-mono text-slate-400 bg-white/[0.04] border border-white/[0.05]">
              60% Fuel · 40% Time
            </span>
          </div>
        </div>

        {/* Center / Right: Winner highlight OR Live indicator */}
        <div className="flex items-center gap-2">
          {isCompleted && winner && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full
              border border-amber-500/35 bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-cyan-500/10
              text-[11px] animate-winner shadow-lg shadow-amber-500/10">
              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[10px] uppercase font-bold text-amber-300/90 tracking-wider">Winner</span>
              <span
                className="font-black text-xs"
                style={{ color: ALGORITHMS[winner].color }}
              >
                {winner}
              </span>
              <span className="text-[10px] text-slate-200 font-mono tabular-nums">
                {finalCosts ? (finalCosts[winner] ?? '—') : cars[winner].costSoFar} fuel
                {timeResults && ` · ${timeResults[winner].toFixed(1)} ms`}
                {winnerScore !== null && ` · Score ${winnerScore.toFixed(2)}`}
              </span>
            </div>
          )}

          {isCompleted && !winner && (
            <span className="text-[10px] text-rose-300 font-mono px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30">
              No path found
            </span>
          )}

          {!isCompleted && ACTIVE_LIST.some((a) => cars[a].exploredCountSoFar > 0) && (
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300 font-mono animate-tick">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Algorithm Cards — column count adapts to number of active algos */}
      <div className={`p-2.5 grid gap-2.5 ${ranked.length <= 2 ? 'grid-cols-1 sm:grid-cols-2' :
          ranked.length === 3 ? 'grid-cols-1 sm:grid-cols-3' :
            'grid-cols-2 lg:grid-cols-4'
        }`}>
        {ranked.map((algo, rankIdx) => {
          const cfg = ALGORITHMS[algo];
          const car = cars[algo];
          const isWinner = isCompleted && winner === algo;
          const timeMs = timeResults?.[algo];
          const noPath = Boolean(isCompleted && finalCosts && finalCosts[algo] === null);
          // Display cost: use final backend cost post-race, animated value during race
          const displayCost: number | null = noPath
            ? null
            : (isCompleted && finalCosts)
              ? (finalCosts[algo] ?? car.costSoFar)
              : car.costSoFar;
          const score = compositeScore(algo);

          const costPct = displayCost !== null && maxCostBar > 0 ? (displayCost / maxCostBar) * 100 : 0;
          const explPct = maxExplored > 0 ? (car.exploredCountSoFar / maxExplored) * 100 : 0;

          const medal = isCompleted
            ? RANK_MEDALS[rankIdx] ?? `${rankIdx + 1}th`
            : car.arrivalRank
              ? RANK_MEDALS[(car.arrivalRank - 1)] ?? `${car.arrivalRank}th`
              : null;

          return (
            <div
              key={algo}
              ref={(el) => { cardRefs.current[algo] = el; }}
              className={`group relative px-3 py-2 rounded-xl border transition-[background-color,border-color,box-shadow,opacity] duration-500 ease-out cursor-default overflow-hidden will-change-transform
                ${algoCardClass[algo]}
                ${isWinner
                  ? 'bg-gradient-to-br from-amber-500/18 via-slate-900/85 to-amber-950/25 shadow-lg'
                  : noPath
                    ? 'border-rose-500/30 bg-rose-950/15 opacity-70'
                    : 'bg-gradient-to-br from-white/[0.04] to-slate-950/70 hover:bg-white/[0.06]'
                }`}
              style={!noPath ? {
                borderColor: isWinner ? 'rgba(251, 191, 36, 0.85)' : `${cfg.color}88`,
                borderWidth: '1.5px',
                boxShadow: isWinner
                  ? '0 0 26px -4px rgba(251, 191, 36, 0.42), inset 0 0 20px rgba(251, 191, 36, 0.12)'
                  : `0 0 20px -6px ${cfg.color}60, inset 0 0 14px ${cfg.color}12`,
              } : undefined}
            >
              {/* Top subtle algo / gold championship accent bar */}
              <div
                className="absolute top-0 left-0 right-0 h-[2px] opacity-95"
                style={{
                  background: isWinner
                    ? `linear-gradient(90deg, #FBBF24, ${cfg.color}, transparent)`
                    : `linear-gradient(90deg, ${cfg.color}, transparent)`,
                }}
              />

              {/* Row 1: Algo name, medal, car silhouette */}
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: cfg.color,
                      boxShadow: `0 0 8px ${cfg.color}90`,
                    }}
                  />
                  <span
                    className="font-black text-sm text-white tracking-wide"
                    style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                  >
                    {algo}
                  </span>
                  {isWinner && (
                    <span className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-200 border border-amber-400/50 shadow-sm shadow-amber-400/25">
                      1st
                    </span>
                  )}
                  {noPath && (
                    <span className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40">
                      NO PATH
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5" title={ALGO_TAGLINE[algo]}>
                  <AlgorithmGlyph algo={algo} color={cfg.color} />
                  {medal && (
                    <span className="text-sm leading-none">
                      {medal}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 2: Metrics (Fuel & Explored) in 2 columns */}
              <div className="grid grid-cols-2 gap-2.5 text-[10px]">
                {/* Fuel */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] text-slate-400 flex items-center gap-1 font-mono uppercase">
                      <Fuel className="w-2.5 h-2.5 text-amber-400" /> Fuel
                    </span>
                    {displayCost !== null ? (
                      <AnimatedNumber
                        value={displayCost}
                        className={`font-mono text-xs font-bold tabular-nums ${isWinner ? 'text-amber-200' : 'text-slate-100'}`}
                      />
                    ) : (
                      <span className="font-mono text-xs font-bold text-rose-400/80">—</span>
                    )}
                  </div>
                  <div className="h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/[0.06]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${displayCost !== null ? Math.max(4, costPct) : 0}%`,
                        backgroundColor: cfg.color,
                        boxShadow: `0 0 6px ${cfg.color}80`,
                      }}
                    />
                  </div>
                </div>

                {/* Explored */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] text-slate-400 flex items-center gap-1 font-mono uppercase">
                      <Compass className="w-2.5 h-2.5 text-sky-400" /> Nodes
                    </span>
                    <AnimatedNumber
                      value={car.exploredCountSoFar}
                      className="font-mono text-xs text-slate-200 tabular-nums"
                    />
                  </div>
                  <div className="h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/[0.06]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${car.exploredCountSoFar > 0 ? Math.max(4, explPct) : 0}%`,
                        backgroundColor: `${cfg.color}90`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Time & Composite Score */}
              <div className="mt-2 pt-1.5 border-t border-white/[0.05] flex items-center justify-between text-[9.5px] font-mono text-slate-400 tabular-nums">
                <span className="flex items-center gap-1">
                  <Clock className="w-2.5 h-2.5 text-purple-400" />
                  {timeMs !== undefined ? `${timeMs.toFixed(1)} ms` : '—'}
                </span>
                {score !== null ? (
                  <span className={`font-semibold ${isWinner ? 'text-amber-300' : 'text-slate-300'}`}>
                    Score: {score.toFixed(2)}
                  </span>
                ) : noPath ? (
                  <span className="text-rose-400/80 font-semibold">DNF</span>
                ) : (
                  <span className="text-slate-500">
                    Rank #{rankIdx + 1}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
