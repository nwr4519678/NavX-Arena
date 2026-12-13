import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Play, Pause, RotateCcw, FastForward, Database, Sparkles, Flame } from 'lucide-react';
import { AlgorithmName } from '../../../domain/models/types';
import { AlgorithmPicker } from './AlgorithmPicker';

interface Props {
  isRacing: boolean;
  isPaused: boolean;
  isCompleted: boolean;
  fromCache?: boolean;
  speed: number;
  selectedAlgos: Set<AlgorithmName>;
  onSelectAlgos: (selected: Set<AlgorithmName>) => void;
  onStartRace: () => void;
  onPauseResume: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  isLoading: boolean;
}

const SPEEDS = [0.5, 1, 2, 5, 10] as const;

export const RaceControls: React.FC<Props> = ({
  isRacing, isPaused, isCompleted, fromCache, speed,
  selectedAlgos, onSelectAlgos,
  onStartRace, onPauseResume, onReset, onChangeSpeed, isLoading,
}) => {
  const [countdown, setCountdown] = useState<number | null>(null);
  const [shimmer, setShimmer] = useState(false);
  const countdownRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /* Trigger shimmer on mount for start button */
  useEffect(() => {
    if (!isRacing && !isCompleted) {
      const id = setTimeout(() => setShimmer(true), 800);
      return () => clearTimeout(id);
    }
  }, [isRacing, isCompleted]);

  /* Countdown sequence before actually starting */
  const handleStart = () => {
    setCountdown(3);
    let n = 3;
    const tick = () => {
      n -= 1;
      if (n <= 0) {
        setCountdown(null);
        onStartRace();
      } else {
        setCountdown(n);
        countdownRef.current = setTimeout(tick, 700);
      }
    };
    countdownRef.current = setTimeout(tick, 700);
  };

  useEffect(() => () => clearTimeout(countdownRef.current), []);

  const speedLabel = speed >= 10 ? 'MAX' : speed < 1 ? 'SLOW' : `${speed}×`;

  return (
    <div className="shrink-0 glass-panel rounded-2xl overflow-hidden shadow-xl shadow-black/50">
      {/* Top accent line reflecting current state */}
      <div className={`h-[2px] transition-all duration-700 ${isRacing && !isPaused
          ? 'bg-gradient-to-r from-sky-400 via-cyan-300 to-purple-500 animate-bg-move'
          : isPaused
            ? 'bg-gradient-to-r from-transparent via-amber-400 to-transparent'
            : isCompleted
              ? 'bg-gradient-to-r from-sky-400 via-purple-400 to-emerald-400'
              : 'bg-gradient-to-r from-sky-500/30 via-purple-500/30 to-sky-500/30'
        }`} />

      <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* ── Primary Actions ── */}
        <div className="flex items-center gap-2">

          {/* Modern Esports Launch Countdown / Computing Overlay */}
          {(countdown !== null || isLoading) && createPortal(
            <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center pointer-events-none bg-[#030614]/55 backdrop-blur-md">
              <div className="relative flex flex-col items-center gap-5">
                {/* Orbital Neon Ring Assembly */}
                <div className="relative flex items-center justify-center w-48 h-48">
                  {/* Ambient radial aura */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-sky-500/30 via-cyan-400/20 to-purple-500/30 blur-2xl animate-pulse" />

                  {/* Expanding pulse ring on each tick */}
                  <span
                    key={`pulse-${countdown ?? 'load'}`}
                    className="absolute inset-3 rounded-full border border-cyan-400/60 animate-pulse-ring"
                  />

                  {/* Outer rotating dashed cyber ring */}
                  <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full animate-spin" style={{ animationDuration: '6s' }} aria-hidden="true">
                    <defs>
                      <linearGradient id="cd-ring-1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#38BDF8" />
                        <stop offset="50%" stopColor="#22D3EE" />
                        <stop offset="100%" stopColor="#A855F7" />
                      </linearGradient>
                    </defs>
                    <circle cx="80" cy="80" r="74" fill="none" stroke="url(#cd-ring-1)" strokeWidth="2" strokeDasharray="18 10 4 10" strokeLinecap="round" opacity="0.85" />
                  </svg>

                  {/* Inner counter-rotating arc */}
                  <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full animate-spin" style={{ animationDuration: '2.4s', animationDirection: 'reverse' }} aria-hidden="true">
                    <circle cx="80" cy="80" r="62" fill="none" stroke="#10B981" strokeWidth="2.5" strokeDasharray="70 160" strokeLinecap="round" opacity="0.9" />
                  </svg>

                  {/* Frosted glass core */}
                  <div className="relative flex items-center justify-center w-32 h-32 rounded-full glass-bright border border-sky-400/40 shadow-2xl shadow-sky-500/30">
                    {countdown !== null ? (
                      <span
                        key={countdown}
                        className="block text-[76px] leading-none font-black animate-countdown bg-gradient-to-b from-white via-cyan-200 to-sky-400 bg-clip-text text-transparent"
                        style={{
                          fontFamily: 'Space Grotesk, sans-serif',
                          filter: 'drop-shadow(0 0 24px rgba(56,189,248,0.85))',
                        }}
                      >
                        {countdown}
                      </span>
                    ) : (
                      <div className="w-10 h-10 rounded-full border-3 border-cyan-400 border-t-transparent animate-spin" />
                    )}
                  </div>
                </div>

                {/* Status HUD Pill */}
                <div className="flex flex-col items-center gap-2">
                  <div className="px-4 py-1.5 rounded-full glass-panel border border-sky-400/35 flex items-center gap-2.5 shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-cyan-200">
                      {countdown !== null ? 'Launching Search Race' : 'Computing Optimal Paths'}
                    </span>
                  </div>
                  {/* Active racers indicator */}
                  <div className="flex items-center gap-2 text-[10px] font-mono text-slate-300/80">
                    {[...selectedAlgos].map((algo) => (
                      <span key={algo} className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.1]">
                        {algo}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}

          {!isRacing && !isCompleted ? (
            /* START RACE button */
            <button
              onClick={handleStart}
              disabled={isLoading || countdown !== null}
              className="btn-shimmer group relative flex items-center gap-2 px-5 py-2 rounded-lg
                font-black text-xs text-white overflow-hidden
                bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500
                hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-400
                shadow-md shadow-emerald-500/30 hover:shadow-emerald-500/50
                transition-all duration-200 disabled:opacity-60
                active:scale-95 cursor-pointer"
            >
              {isLoading || countdown !== null ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform duration-300" />
              )}
              <span className="tracking-wider uppercase">
                {countdown !== null ? 'Ready...' : 'Start Race'}
              </span>
              {/* Shimmer strip */}
              {shimmer && (
                <span className="absolute inset-0 animate-shimmer pointer-events-none" />
              )}
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              {/* PAUSE / RESUME */}
              <button
                onClick={onPauseResume}
                className={`btn-shimmer flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg
                  font-bold text-xs text-white shadow-md transition-all duration-200
                  active:scale-95 cursor-pointer ${isPaused
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-500/20'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-amber-500/20'
                  }`}
              >
                {isPaused
                  ? <><Play className="w-3.5 h-3.5" /> Resume</>
                  : <><Pause className="w-3.5 h-3.5" /> Pause</>
                }
              </button>

              {/* RESET */}
              <button
                onClick={onReset}
                className="btn-shimmer flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                  font-medium text-xs text-slate-300
                  bg-white/[0.05] hover:bg-white/[0.09]
                  border border-white/[0.08] hover:border-white/[0.14]
                  transition-all duration-200 active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          )}

          {/* Cache badge */}
          {fromCache && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg
              bg-cyan-950/50 border border-cyan-700/40 text-cyan-300 text-[10px] font-mono">
              <Database className="w-3 h-3" />
              Engine Cache
            </div>
          )}
        </div>

        {/* ── Algorithm Picker (center) ── */}
        <div className="flex flex-1 justify-center">
          <AlgorithmPicker
            selected={selectedAlgos}
            onChange={onSelectAlgos}
            disabled={isRacing && !isPaused}
          />
        </div>

        {/* ── Speed Controls ── */}
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:flex items-center gap-1 text-[10px] text-slate-500 font-mono font-medium">
            <FastForward className="w-3 h-3" />
            Speed
          </span>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/40 border border-white/[0.06]">
            {SPEEDS.map((s) => (
              <button
                key={s}
                onClick={() => onChangeSpeed(s)}
                className={`relative px-2 py-1 rounded-md text-[10px] font-mono font-bold
                  transition-all duration-200 cursor-pointer ${speed === s
                    ? 'bg-gradient-to-r from-violet-600 to-purple-500 text-white shadow-md shadow-purple-500/50 border border-purple-400/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.08]'
                  }`}
              >
                {s === 0.5 ? '½×' : `${s}×`}
                {speed === s && s >= 5 && (
                  <Flame className="absolute -top-1.5 -right-0.5 w-2.5 h-2.5 text-orange-400 animate-bounce" />
                )}
              </button>
            ))}
          </div>
          <span className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded transition-colors ${speed >= 10 ? 'text-orange-400' : speed >= 5 ? 'text-amber-400' : 'text-slate-500'
            }`}>
            {speedLabel}
          </span>
        </div>
      </div>
    </div>
  );
};
