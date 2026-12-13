/**
 * Presentation Layer — Interactive Arena Canvas (`GridCanvas`)
 * ------------------------------------------------------------
 * Manages the `<canvas>` DOM element, pointer painting interactions, HUD overlays,
 * and a single 60fps `requestAnimationFrame` loop.
 *
 * Performance pattern:
 *   `latestRef` holds the newest props so the RAF loop never restarts on hover/state updates.
 *   Actual 2D drawing is delegated to the pure `renderArenaFrame()` function in `canvasRenderer.ts`.
 */
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { AlgorithmName, CellType, PaintTool, Position } from '../../../domain/models/types';
import { CarState } from '../../../application/services/RaceAnimator';
import { ArenaRenderState, renderArenaFrame } from './canvasRenderer';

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

const TOOL_CURSOR: Record<PaintTool, string> = {
  start: 'cursor-cell',
  goal: 'cursor-cell',
  open: 'cursor-crosshair',
  traffic: 'cursor-pointer',
  blocked: 'cursor-not-allowed',
};

export const GridCanvas: React.FC<Props> = ({
  grid,
  start,
  goal,
  cars,
  exploredCells,
  activePaths,
  activeAlgos,
  currentTool,
  onCellPaint,
  isRacing,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<Position | null>(null);
  const timeRef = useRef(0);
  const frameRef = useRef(0);

  // Refs keep the single 60fps RAF loop reading fresh state without re-subscribing
  const latestRef = useRef<ArenaRenderState>({
    grid,
    start,
    goal,
    cars,
    exploredCells,
    activePaths,
    activeAlgos,
    hoveredCell,
    isRacing,
  });
  latestRef.current = {
    grid,
    start,
    goal,
    cars,
    exploredCells,
    activePaths,
    activeAlgos,
    hoveredCell,
    isRacing,
  };

  const rows = grid.length;
  const cols = grid[0]?.length || 1;

  const getCellSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 32;
    return Math.min(canvas.width / cols, canvas.height / rows);
  }, [rows, cols]);

  // Converts mouse client coordinates into a [row, col] grid cell index
  const getCell = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): [number, number] | null => {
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
    },
    [rows, cols, getCellSize]
  );

  // Single 60fps animation loop delegating to pure canvasRenderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      timeRef.current += 0.025;
      renderArenaFrame(ctx, latestRef.current, canvas.width, canvas.height, getCellSize(), timeRef.current);
      frameRef.current = requestAnimationFrame(render);
    };

    frameRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameRef.current);
  }, [rows, cols, getCellSize]);

  const handlePointerAction = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isRacing) return;
      const cell = getCell(e);
      if (cell) {
        setHoveredCell(cell);
        onCellPaint(cell[0], cell[1], currentTool);
      }
    },
    [isRacing, getCell, currentTool, onCellPaint]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (isMouseDown) {
        handlePointerAction(e);
      } else {
        const cell = getCell(e);
        if (cell) setHoveredCell(cell);
      }
    },
    [isMouseDown, handlePointerAction, getCell]
  );

  const hoveredVal = hoveredCell ? grid[hoveredCell[0]][hoveredCell[1]] : null;
  const hoveredLabel =
    hoveredVal === CellType.Blocked
      ? 'Blocked (impassable)'
      : hoveredVal === CellType.Traffic
        ? 'Traffic · Cost 5'
        : 'Open Road · Cost 1';

  return (
    <div
      className="relative flex-1 min-h-0 w-full
        glass-panel rounded-2xl overflow-hidden
        shadow-2xl shadow-black/60 flex items-center justify-center p-2"
    >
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
        className={`max-w-full max-h-full object-contain touch-none select-none rounded-lg ${TOOL_CURSOR[currentTool]}`}
        onMouseDown={(e) => {
          setIsMouseDown(true);
          handlePointerAction(e);
        }}
        onMouseMove={handleMouseMove}
        onMouseUp={() => setIsMouseDown(false)}
        onMouseLeave={() => {
          setIsMouseDown(false);
          setHoveredCell(null);
        }}
      />

      {/* Top-left Status HUD */}
      <div
        className="absolute top-3 left-3 flex items-center gap-2
          px-3 py-1 rounded-full glass border border-sky-400/25
          text-[10.5px] font-mono font-bold tracking-wider uppercase shadow-lg pointer-events-none"
      >
        <span
          className={`w-2 h-2 rounded-full ${
            isRacing ? 'bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400' : 'bg-sky-400/80'
          }`}
        />
        <span className={isRacing ? 'text-emerald-300' : 'text-sky-200/90'}>
          {isRacing ? 'Race in Progress' : 'Arena Ready'}
        </span>
      </div>

      {/* Bottom-left Compass & Legend HUD */}
      <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 pointer-events-none">
        {hoveredCell && (
          <div
            className="px-2.5 py-1 glass border border-sky-400/25 rounded-lg
              text-[10.5px] font-mono text-slate-200 shadow-lg flex items-center gap-2"
          >
            <span className="text-sky-300 font-bold">
              [{hoveredCell[0]}, {hoveredCell[1]}]
            </span>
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
            <span className="w-3.5 h-3.5 rounded bg-amber-600/90 border border-orange-400/80 text-[8px] font-bold text-amber-100 flex items-center justify-center">
              5
            </span>
            Traffic
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded bg-[#0b1120] border border-slate-600/70"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(100,116,139,0.5) 2px, rgba(100,116,139,0.5) 3px)',
              }}
            />
            Blocked
          </span>
        </div>
      </div>
    </div>
  );
};
