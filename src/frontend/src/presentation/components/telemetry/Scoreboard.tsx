/**
 * Presentation Layer — Live Race Telemetry Scoreboard
 * ---------------------------------------------------
 * Displays real-time fuel cost, explored nodes, execution time, and composite score
 * for each active pathfinding algorithm.
 *
 * Key behaviors:
 *   - Uses `computeCompositeScore()` from the Domain layer (60% Fuel + 40% Time)
 *   - Smoothly animates rank changes via the `useFlipReorder()` FLIP hook
 *   - Highlights the 1st-place winner with a Championship Gold frame
 */
import React, { useEffect, useRef } from 'react';
import { Trophy, Fuel, Compass, Clock, Award } from 'lucide-react';
import { ALGORITHMS, AlgorithmName } from '../../../domain/models/types';
import { ALL_ALGORITHMS, computeCompositeScore } from '../../../domain/rules/scoring';
import { CarState } from '../../../application/services/RaceAnimator';
import { useFlipReorder } from '../../../application/hooks/useFlipReorder';
import { AlgorithmGlyph } from './AlgorithmGlyph';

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

const RANK_MEDALS = ['🥇', '🥈', '🥉', '4th'];

const ALGO_CARD_CLASS: Record<AlgorithmName, string> = {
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

const AnimatedNumber: React.FC<{ value: number; className?: string }> = ({ value, className }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === prev.current) return;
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

export const Scoreboard: React.FC<Props> = ({
  cars,
  winner,
  isCompleted,
  timeResults,
  finalCosts,
  activeAlgos,
}) => {
  const activeList =
    activeAlgos && activeAlgos.size > 0
      ? ALL_ALGORITHMS.filter((a) => activeAlgos.has(a))
      : ALL_ALGORITHMS;

  const scoreOf = (algo: AlgorithmName) =>
    computeCompositeScore(algo, activeList, finalCosts, timeResults);

  const ranked = (() => {
    if (isCompleted && finalCosts && timeResults) {
      const others = activeList.filter((a) => a !== winner);
      const sorted = others.sort((a, b) => {
        const sa = scoreOf(a);
        const sb = scoreOf(b);
        if (sa === null && sb === null) return 0;
        if (sa === null) return 1;
        if (sb === null) return -1;
        return sa - sb;
      });
      return winner && activeList.includes(winner) ? [winner, ...sorted] : sorted;
    }
    return [...activeList].sort((a, b) => {
      const ca = cars[a].costSoFar;
      const cb = cars[b].costSoFar;
      if (ca !== cb) return ca - cb;
      return cars[a].exploredCountSoFar - cars[b].exploredCountSoFar;
    });
  })();

  const maxCostBar = Math.max(
    ...activeList.map((a) => (isCompleted && finalCosts ? (finalCosts[a] ?? 0) : cars[a].costSoFar)),
    1
  );
  const maxExplored = Math.max(...activeList.map((a) => cars[a].exploredCountSoFar), 1);
  const winnerScore = winner ? scoreOf(winner) : null;

  const { registerRef } = useFlipReorder(ranked);

  return (
    <div className="glass-panel rounded-2xl overflow-hidden shadow-2xl shadow-black/50">
      {/* Header bar with inline winner announcement */}
      <div className="px-4 py-2 border-b border-white/[0.06] bg-white/[0.015] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 shadow-inner">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className="font-bold text-xs text-white tracking-tight"
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              Live Race Telemetry
            </span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-mono text-slate-400 bg-white/[0.04] border border-white/[0.05]">
              60% Fuel · 40% Time
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isCompleted && winner && (
            <div
              className="flex items-center gap-2 px-3 py-1 rounded-full
                border border-amber-500/35 bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-cyan-500/10
                text-[11px] animate-winner shadow-lg shadow-amber-500/10"
            >
              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[10px] uppercase font-bold text-amber-300/90 tracking-wider">Winner</span>
              <span className="font-black text-xs" style={{ color: ALGORITHMS[winner].color }}>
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

          {!isCompleted && activeList.some((a) => cars[a].exploredCountSoFar > 0) && (
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300 font-mono animate-tick">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Algorithm Cards — column count adapts to number of active algos */}
      <div
        className={`p-2.5 grid gap-2.5 ${
          ranked.length <= 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : ranked.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {ranked.map((algo, rankIdx) => {
          const cfg = ALGORITHMS[algo];
          const car = cars[algo];
          const isWinner = isCompleted && winner === algo;
          const timeMs = timeResults?.[algo];
          const noPath = Boolean(isCompleted && finalCosts && finalCosts[algo] === null);
          const displayCost: number | null = noPath
            ? null
            : isCompleted && finalCosts
              ? (finalCosts[algo] ?? car.costSoFar)
              : car.costSoFar;
          const score = scoreOf(algo);

          const costPct = displayCost !== null && maxCostBar > 0 ? (displayCost / maxCostBar) * 100 : 0;
          const explPct = maxExplored > 0 ? (car.exploredCountSoFar / maxExplored) * 100 : 0;

          const medal = isCompleted
            ? RANK_MEDALS[rankIdx] ?? `${rankIdx + 1}th`
            : car.arrivalRank
              ? RANK_MEDALS[car.arrivalRank - 1] ?? `${car.arrivalRank}th`
              : null;

          return (
            <div
              key={algo}
              ref={registerRef(algo)}
              className={`group relative px-3 py-2 rounded-xl border transition-[background-color,border-color,box-shadow,opacity] duration-500 ease-out cursor-default overflow-hidden will-change-transform
                ${ALGO_CARD_CLASS[algo]}
                ${
                  isWinner
                    ? 'bg-gradient-to-br from-amber-500/18 via-slate-900/85 to-amber-950/25 shadow-lg'
                    : noPath
                      ? 'border-rose-500/30 bg-rose-950/15 opacity-70'
                      : 'bg-gradient-to-br from-white/[0.04] to-slate-950/70 hover:bg-white/[0.06]'
                }`}
              style={
                !noPath
                  ? {
                      borderColor: isWinner ? 'rgba(251, 191, 36, 0.85)' : `${cfg.color}88`,
                      borderWidth: '1.5px',
                      boxShadow: isWinner
                        ? '0 0 26px -4px rgba(251, 191, 36, 0.42), inset 0 0 20px rgba(251, 191, 36, 0.12)'
                        : `0 0 20px -6px ${cfg.color}60, inset 0 0 14px ${cfg.color}12`,
                    }
                  : undefined
              }
            >
              {/* Top algo / gold championship accent bar */}
              <div
                className="absolute top-0 left-0 right-0 h-[2px] opacity-95"
                style={{
                  background: isWinner
                    ? `linear-gradient(90deg, #FBBF24, ${cfg.color}, transparent)`
                    : `linear-gradient(90deg, ${cfg.color}, transparent)`,
                }}
              />

              {/* Row 1: Algo name, medal, emblem */}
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
                  {medal && <span className="text-sm leading-none">{medal}</span>}
                </div>
              </div>

              {/* Row 2: Metrics (Fuel & Explored) */}
              <div className="grid grid-cols-2 gap-2.5 text-[10px]">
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
                  <span className="text-slate-500">Rank #{rankIdx + 1}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
