import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ALGORITHMS, AlgorithmName, CellType, PaintTool, Position } from '../../domain/models/types';
import { CarState } from '../../application/services/RaceAnimator';

interface Props {
  grid: number[][];
  start: Position;
  goal: Position;
  cars: Record<AlgorithmName, CarState>;
  exploredCells: Record<AlgorithmName, Set<string>>;
  activePaths: Record<AlgorithmName, Position[]>;
  activeAlgos?: Set<AlgorithmName>;
  currentTool: PaintTool;
  onCellPaint: (row: number, col: number, tool: PaintTool) => void;
  isRacing: boolean;
}

const ALL_ALGOS: AlgorithmName[] = ['BFS', 'DFS', 'Greedy', 'A*'];

export const GridCanvas: React.FC<Props> = ({
  grid, start, goal, cars, exploredCells, activePaths, activeAlgos, currentTool, onCellPaint, isRacing,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<Position | null>(null);
  const timeRef = useRef(0);
  const frameRef = useRef(0);

  // Refs keep the single 60fps RAF loop reading fresh state without re-subscribing
  const latestRef = useRef({ grid, start, goal, cars, exploredCells, activePaths, activeAlgos, hoveredCell, isRacing });
  latestRef.current = { grid, start, goal, cars, exploredCells, activePaths, activeAlgos, hoveredCell, isRacing };

  const rows = grid.length;
  const cols = grid[0]?.length || 1;

  const getCellSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 32;
    return Math.min(canvas.width / cols, canvas.height / rows);
  }, [rows, cols]);

  const getCell = useCallback((e: React.MouseEvent<HTMLCanvasElement>): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const cellSize = getCellSize();
    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);
    if (row >= 0 && row < rows && col >= 0 && col < cols) return [row, col];
    return null;
  }, [rows, cols, getCellSize]);

  /* ──────────────────────────────────────────────────────────
     RENDER LOOP
  ────────────────────────────────────────────────────────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const {
        grid: g,
        start: st,
        goal: gl,
        cars: cMap,
        exploredCells: expMap,
        activePaths: pathMap,
        activeAlgos: actSet,
        hoveredCell: hov,
        isRacing: racing,
      } = latestRef.current;

      timeRef.current += 0.025;
      const t = timeRef.current;
      const cellSize = getCellSize();
      const W = canvas.width;
      const H = canvas.height;

      ctx.clearRect(0, 0, W, H);

      /* Deep cyber board backdrop */
      ctx.fillStyle = '#040814';
      ctx.fillRect(0, 0, W, H);

      const gap = Math.max(1.5, cellSize * 0.06);
      const tileRad = Math.max(3, cellSize * 0.16);

      /* ── 1. Grid tiles (Open, Blocked, Traffic) ── */
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const val = g[r][c];
          const x = c * cellSize + gap;
          const y = r * cellSize + gap;
          const s = cellSize - gap * 2;
          const isStart = r === st[0] && c === st[1];
          const isGoal = r === gl[0] && c === gl[1];

          if (val === CellType.Blocked) {
            /* Solid 3D beveled cyber wall block */
            ctx.save();
            const wallGrad = ctx.createLinearGradient(x, y, x, y + s);
            wallGrad.addColorStop(0, '#1e2b4a');
            wallGrad.addColorStop(1, '#111a33');
            ctx.fillStyle = wallGrad;
            ctx.beginPath();
            ctx.roundRect(x, y, s, s, tileRad);
            ctx.fill();

            /* Crisp top-edge highlight & outer border */
            ctx.strokeStyle = 'rgba(99, 130, 195, 0.38)';
            ctx.lineWidth = 1;
            ctx.stroke();

            /* Subtle recessed center core */
            const inset = Math.max(3, s * 0.22);
            ctx.fillStyle = 'rgba(7, 11, 24, 0.55)';
            ctx.beginPath();
            ctx.roundRect(x + inset, y + inset, s - inset * 2, s - inset * 2, Math.max(2, tileRad * 0.5));
            ctx.fill();
            ctx.restore();
          } else if (val === CellType.Traffic) {
            /* Sleek amber-orange traffic tile */
            const pulse = 0.5 + 0.5 * Math.sin(t * 2 + r * 0.5 + c * 0.3);
            ctx.save();
            const tGrad = ctx.createLinearGradient(x, y, x + s, y + s);
            tGrad.addColorStop(0, '#c2410c');
            tGrad.addColorStop(1, '#7c2d12');
            ctx.fillStyle = tGrad;
            ctx.beginPath();
            ctx.roundRect(x, y, s, s, tileRad);
            ctx.fill();
            ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 + pulse * 0.35})`;
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();
          } else if (!isStart && !isGoal) {
            /* Clean recessed dark-navy road tile */
            ctx.save();
            ctx.fillStyle = '#0a1226';
            ctx.beginPath();
            ctx.roundRect(x, y, s, s, tileRad);
            ctx.fill();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.lineWidth = 0.75;
            ctx.stroke();
            ctx.restore();
          }

          /* Hover highlight */
          if (hov && hov[0] === r && hov[1] === c && !racing) {
            ctx.save();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(x, y, s, s, tileRad);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      const algos = actSet && actSet.size > 0
        ? ALL_ALGOS.filter((a) => actSet.has(a))
        : ALL_ALGOS;

      /* ── 2. Explored cells — clean translucent neon wash (never muddies traffic tiles) ── */
      algos.forEach((algo) => {
        const explored = expMap[algo];
        if (!explored || explored.size === 0) return;
        const cfg = ALGORITHMS[algo];

        explored.forEach((key) => {
          const [r, c] = key.split(',').map(Number);
          const x = c * cellSize + gap;
          const y = r * cellSize + gap;
          const s = cellSize - gap * 2;
          const isTraffic = g[r]?.[c] === CellType.Traffic;

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x, y, s, s, tileRad);
          if (isTraffic) {
            /* Keep traffic tile vivid; just add a crisp neon rim */
            ctx.strokeStyle = cfg.color;
            ctx.lineWidth = 1.4;
            ctx.globalAlpha = 0.85;
            ctx.stroke();
          } else {
            ctx.fillStyle = cfg.color;
            ctx.globalAlpha = 0.16;
            ctx.fill();
            ctx.strokeStyle = cfg.color;
            ctx.lineWidth = 0.9;
            ctx.globalAlpha = 0.42;
            ctx.stroke();
          }
          ctx.restore();
        });
      });

      /* ── 2b. Crisp Traffic '5' labels on top of wash ── */
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (g[r][c] === CellType.Traffic) {
            ctx.save();
            ctx.fillStyle = '#FEF3C7';
            ctx.font = `bold ${Math.max(9, Math.floor(cellSize * 0.36))}px JetBrains Mono, monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('5', c * cellSize + cellSize / 2, r * cellSize + cellSize / 2);
            ctx.restore();
          }
        }
      }

      /* ── 3. Active paths — smooth curved fiber-optic neon traces ── */
      const traceSmoothPath = (pts: [number, number][]) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        if (pts.length === 2) {
          ctx.lineTo(pts[1][0], pts[1][1]);
          return;
        }
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i][0] + pts[i + 1][0]) / 2;
          const yc = (pts[i][1] + pts[i + 1][1]) / 2;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last[0], last[1]);
      };

      algos.forEach((algo, idx) => {
        const path = pathMap[algo];
        if (!path || path.length < 2) return;
        const cfg = ALGORITHMS[algo];
        const offset = (idx - (algos.length - 1) / 2) * (cellSize * 0.10);
        const pts: [number, number][] = path.map((p) => [
          p[1] * cellSize + cellSize / 2 + offset,
          p[0] * cellSize + cellSize / 2 + offset,
        ]);

        /* Layer 1: Soft ambient neon bloom */
        ctx.save();
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = Math.max(5.5, cellSize * 0.28);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.22;
        traceSmoothPath(pts);
        ctx.stroke();
        ctx.restore();

        /* Layer 2: Crisp saturated neon ribbon */
        ctx.save();
        ctx.shadowColor = cfg.color;
        ctx.shadowBlur = cellSize * 0.35;
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = Math.max(2.2, cellSize * 0.11);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.96;
        traceSmoothPath(pts);
        ctx.stroke();
        ctx.restore();

        /* Layer 3: Animated flowing energy pulse */
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.1, cellSize * 0.045);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.65;
        ctx.setLineDash([cellSize * 0.35, cellSize * 0.9]);
        ctx.lineDashOffset = -t * 28;
        traceSmoothPath(pts);
        ctx.stroke();
        ctx.restore();
      });

      /* ── 4. Start & Goal markers ── */
      const drawPulsingMarker = (
        pr: number, pc: number,
        mainColor: string, glowColor: string, label: string,
        t2: number, phase: number
      ) => {
        const mx = pc * cellSize + cellSize / 2;
        const my = pr * cellSize + cellSize / 2;
        const radius = cellSize * 0.38;
        const pulse = 0.5 + 0.5 * Math.sin(t2 * 3 + phase);

        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, radius + 4 + pulse * 5, 0, Math.PI * 2);
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.4 * (1 - pulse * 0.5);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 20 + pulse * 10;

        const grad = ctx.createRadialGradient(mx - radius * 0.3, my - radius * 0.3, 0, mx, my, radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, mainColor);
        grad.addColorStop(1, glowColor);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.font = `bold ${Math.max(10, Math.floor(cellSize * 0.42))}px Space Grotesk, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
        ctx.restore();
      };

      drawPulsingMarker(st[0], st[1], '#10B981', '#059669', 'S', t, 0);
      drawPulsingMarker(gl[0], gl[1], '#EAB308', '#D97706', 'G', t, Math.PI);

      /* ── 5. Algorithm Racers — distinct shapes per algorithm ── */
      algos.forEach((algo, idx) => {
        const car = cMap[algo];
        const cfg = ALGORITHMS[algo];

        const r = car.currentPosition[0] + (car.targetPosition[0] - car.currentPosition[0]) * car.progress;
        const c = car.currentPosition[1] + (car.targetPosition[1] - car.currentPosition[1]) * car.progress;

        const subOffset = (idx - (algos.length - 1) / 2) * (cellSize * 0.16);
        const cx2 = c * cellSize + cellSize / 2 + subOffset;
        const cy2 = r * cellSize + cellSize / 2 + subOffset;
        const carR = Math.max(5.5, cellSize * 0.25);
        const arrived = car.arrived;

        ctx.save();
        ctx.shadowColor = cfg.color;
        ctx.shadowBlur = arrived ? 28 : 16;

        const cg = ctx.createRadialGradient(cx2 - carR * 0.25, cy2 - carR * 0.25, 0, cx2, cy2, carR);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.35, cfg.carColor);
        cg.addColorStop(1, cfg.color);
        ctx.fillStyle = cg;
        ctx.strokeStyle = arrived ? '#ffffff' : 'rgba(255,255,255,0.8)';
        ctx.lineWidth = arrived ? 2.2 : 1.4;

        ctx.beginPath();
        if (algo === 'BFS') {
          // Circle + outer sonar ring
          ctx.arc(cx2, cy2, carR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx2, cy2, carR * 1.38, 0, Math.PI * 2);
          ctx.strokeStyle = cfg.carColor;
          ctx.lineWidth = 1;
          ctx.globalAlpha = 0.65;
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (algo === 'DFS') {
          // Sharp diamond (deep-dive probe)
          const d = carR * 1.18;
          ctx.moveTo(cx2, cy2 - d);
          ctx.lineTo(cx2 + d, cy2);
          ctx.lineTo(cx2, cy2 + d);
          ctx.lineTo(cx2 - d, cy2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (algo === 'Greedy') {
          // Forward-pointing dart/rocket oriented along movement direction
          const dr = car.targetPosition[0] - car.currentPosition[0];
          const dc = car.targetPosition[1] - car.currentPosition[1];
          const angle = (dr === 0 && dc === 0) ? 0 : Math.atan2(dr, dc);
          ctx.translate(cx2, cy2);
          ctx.rotate(angle);
          const s = carR * 1.25;
          ctx.moveTo(s, 0);
          ctx.lineTo(-s * 0.8, -s * 0.8);
          ctx.lineTo(-s * 0.4, 0);
          ctx.lineTo(-s * 0.8, s * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        } else {
          // A*: 4-point navigation star
          const outer = carR * 1.35;
          const inner = carR * 0.55;
          for (let p = 0; p < 8; p++) {
            const rad = p % 2 === 0 ? outer : inner;
            const ang = (p * Math.PI) / 4 - Math.PI / 2;
            const px = cx2 + Math.cos(ang) * rad;
            const py = cy2 + Math.sin(ang) * rad;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.fillStyle = '#040715';
        ctx.globalAlpha = 0.92;
        ctx.font = `bold ${Math.max(6.5, Math.floor(carR * 0.78))}px Space Grotesk, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(algo === 'A*' ? 'A*' : algo[0], cx2, cy2);
        ctx.restore();
      });

      frameRef.current = requestAnimationFrame(render);
    };

    frameRef.current = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frameRef.current);
    };
  }, [rows, cols, getCellSize]);

  /* ──────────────────────────────────────────────────────────
     MOUSE HANDLERS
  ────────────────────────────────────────────────────────── */
  const handlePointerAction = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isRacing) return;
    const cell = getCell(e);
    if (cell) {
      setHoveredCell(cell);
      onCellPaint(cell[0], cell[1], currentTool);
    }
  }, [isRacing, getCell, currentTool, onCellPaint]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isMouseDown) {
      handlePointerAction(e);
    } else {
      const cell = getCell(e);
      if (cell) setHoveredCell(cell);
    }
  }, [isMouseDown, handlePointerAction, getCell]);

  /* Tool cursor colors */
  const toolCursor: Record<PaintTool, string> = {
    start: 'cursor-cell',
    goal: 'cursor-cell',
    open: 'cursor-crosshair',
    traffic: 'cursor-pointer',
    blocked: 'cursor-not-allowed',
  };

  const hoveredVal = hoveredCell ? grid[hoveredCell[0]][hoveredCell[1]] : null;
  const hoveredLabel =
    hoveredVal === CellType.Blocked ? 'Blocked (impassable)'
      : hoveredVal === CellType.Traffic ? 'Traffic · Cost 5'
        : 'Open Road · Cost 1';

  return (
    <div className="relative flex-1 min-h-0 w-full
      glass-panel rounded-2xl overflow-hidden
      shadow-2xl shadow-black/60 flex items-center justify-center p-2">

      {/* Corner decorations */}
      <span className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-500/30 rounded-tl-lg pointer-events-none" />
      <span className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-500/30 rounded-tr-lg pointer-events-none" />
      <span className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-500/30 rounded-bl-lg pointer-events-none" />
      <span className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-500/30 rounded-br-lg pointer-events-none" />

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={cols * 36}
        height={rows * 36}
        style={{ aspectRatio: `${cols} / ${rows}` }}
        className={`max-w-full max-h-full object-contain touch-none select-none rounded-lg ${toolCursor[currentTool]}`}
        onMouseDown={(e) => { setIsMouseDown(true); handlePointerAction(e); }}
        onMouseMove={handleMouseMove}
        onMouseUp={() => setIsMouseDown(false)}
        onMouseLeave={() => { setIsMouseDown(false); setHoveredCell(null); }}
      />

      {/* Top-left Status HUD */}
      <div className="absolute top-3 left-3 flex items-center gap-2
        px-3 py-1 rounded-full glass border border-sky-400/25
        text-[10.5px] font-mono font-bold tracking-wider uppercase shadow-lg pointer-events-none">
        <span className={`w-2 h-2 rounded-full ${isRacing ? 'bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400' : 'bg-sky-400/80'}`} />
        <span className={isRacing ? 'text-emerald-300' : 'text-sky-200/90'}>
          {isRacing ? 'Race in Progress' : 'Arena Ready'}
        </span>
      </div>

      {/* Bottom-left Compass & Legend HUD */}
      <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 pointer-events-none">
        {hoveredCell && (
          <div className="px-2.5 py-1 glass border border-sky-400/25 rounded-lg
            text-[10.5px] font-mono text-slate-200 shadow-lg flex items-center gap-2">
            <span className="text-sky-300 font-bold">[{hoveredCell[0]}, {hoveredCell[1]}]</span>
            <span className="text-slate-500">·</span>
            <span>{hoveredLabel}</span>
          </div>
        )}
        <div className="hidden sm:flex items-center gap-2.5 px-2.5 py-1 glass border border-white/[0.08] rounded-lg text-[10px] font-mono text-slate-300">
          <span className="flex items-center gap-1 text-sky-300 font-bold">
            <span className="text-[11px] leading-none">▲</span> N
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-amber-600/90 border border-orange-400/80 text-[8px] font-bold text-amber-100 flex items-center justify-center">5</span>
            Traffic
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-[#0b1120] border border-slate-600/70"
              style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(100,116,139,0.5) 2px, rgba(100,116,139,0.5) 3px)' }}
            />
            Blocked
          </span>
        </div>
      </div>
    </div>
  );
};
