/**
 * Presentation Layer — Pure 2D Canvas Renderer (`canvasRenderer.ts`)
 * ------------------------------------------------------------------
 * Renders a single 60fps frame of the NavX Arena in 6 layered passes:
 *   1. `drawTiles`         — Open road, 3D beveled walls, pulsing traffic tiles, hover highlight
 *   2. `drawExploredWash`  — Translucent algorithm exploration overlay
 *   3. `drawTrafficLabels` — Crisp '5' cost labels drawn above the exploration wash
 *   4. `drawActivePaths`   — Smooth quadratic Bezier neon fiber-optic paths with flowing pulse
 *   5. `drawPulsingMarker` — Animated Start ('S') and Goal ('G') beacons
 *   6. `drawRacers`        — Distinct geometric tokens (BFS circle, DFS diamond, Greedy dart, A* star)
 */
import { ALGORITHMS, AlgorithmName, CellType, Position } from '../../../domain/models/types';
import { ALL_ALGORITHMS } from '../../../domain/rules/scoring';
import { CarState } from '../../../application/services/RaceAnimator';

export interface ArenaRenderState {
  grid: number[][];
  start: Position;
  goal: Position;
  cars: Record<AlgorithmName, CarState>;
  exploredCells: Record<AlgorithmName, Set<string>>;
  activePaths: Record<AlgorithmName, Position[]>;
  activeAlgos?: Set<AlgorithmName>;
  hoveredCell: Position | null;
  isRacing: boolean;
}

/**
 * Pure 2D Canvas renderer for a single 60fps frame of the NavX Arena.
 * Zero React dependencies — easy to unit-test, profile, and theme.
 */
export function renderArenaFrame(
  ctx: CanvasRenderingContext2D,
  state: ArenaRenderState,
  width: number,
  height: number,
  cellSize: number,
  t: number
): void {
  const { grid, start, goal, cars, exploredCells, activePaths, activeAlgos, hoveredCell, isRacing } = state;
  const rows = grid.length;
  const cols = grid[0]?.length || 1;
  const gap = Math.max(1.5, cellSize * 0.06);
  const tileRad = Math.max(3, cellSize * 0.16);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#040814';
  ctx.fillRect(0, 0, width, height);

  const algos =
    activeAlgos && activeAlgos.size > 0
      ? ALL_ALGORITHMS.filter((a) => activeAlgos.has(a))
      : ALL_ALGORITHMS;

  drawTiles(ctx, grid, rows, cols, start, goal, hoveredCell, isRacing, cellSize, gap, tileRad, t);
  drawExploredWash(ctx, grid, exploredCells, algos, cellSize, gap, tileRad);
  drawTrafficLabels(ctx, grid, rows, cols, cellSize);
  drawActivePaths(ctx, activePaths, algos, cellSize, t);
  drawPulsingMarker(ctx, start[0], start[1], '#10B981', '#059669', 'S', cellSize, t, 0);
  drawPulsingMarker(ctx, goal[0], goal[1], '#EAB308', '#D97706', 'G', cellSize, t, Math.PI);
  drawRacers(ctx, cars, algos, cellSize);
}

function drawTiles(
  ctx: CanvasRenderingContext2D,
  grid: number[][],
  rows: number,
  cols: number,
  start: Position,
  goal: Position,
  hoveredCell: Position | null,
  isRacing: boolean,
  cellSize: number,
  gap: number,
  tileRad: number,
  t: number
): void {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = grid[r][c];
      const x = c * cellSize + gap;
      const y = r * cellSize + gap;
      const s = cellSize - gap * 2;
      const isStart = r === start[0] && c === start[1];
      const isGoal = r === goal[0] && c === goal[1];

      if (val === CellType.Blocked) {
        ctx.save();
        const wallGrad = ctx.createLinearGradient(x, y, x, y + s);
        wallGrad.addColorStop(0, '#1e2b4a');
        wallGrad.addColorStop(1, '#111a33');
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        ctx.roundRect(x, y, s, s, tileRad);
        ctx.fill();

        ctx.strokeStyle = 'rgba(99, 130, 195, 0.38)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const inset = Math.max(3, s * 0.22);
        ctx.fillStyle = 'rgba(7, 11, 24, 0.55)';
        ctx.beginPath();
        ctx.roundRect(x + inset, y + inset, s - inset * 2, s - inset * 2, Math.max(2, tileRad * 0.5));
        ctx.fill();
        ctx.restore();
      } else if (val === CellType.Traffic) {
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

      if (hoveredCell && hoveredCell[0] === r && hoveredCell[1] === c && !isRacing) {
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
}

function drawExploredWash(
  ctx: CanvasRenderingContext2D,
  grid: number[][],
  exploredCells: Record<AlgorithmName, Set<string>>,
  algos: readonly AlgorithmName[],
  cellSize: number,
  gap: number,
  tileRad: number
): void {
  algos.forEach((algo) => {
    const explored = exploredCells[algo];
    if (!explored || explored.size === 0) return;
    const cfg = ALGORITHMS[algo];

    explored.forEach((key) => {
      const [r, c] = key.split(',').map(Number);
      const x = c * cellSize + gap;
      const y = r * cellSize + gap;
      const s = cellSize - gap * 2;
      const isTraffic = grid[r]?.[c] === CellType.Traffic;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, s, s, tileRad);
      if (isTraffic) {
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
}

function drawTrafficLabels(
  ctx: CanvasRenderingContext2D,
  grid: number[][],
  rows: number,
  cols: number,
  cellSize: number
): void {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === CellType.Traffic) {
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
}

function traceSmoothPath(ctx: CanvasRenderingContext2D, pts: [number, number][]): void {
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
}

function drawActivePaths(
  ctx: CanvasRenderingContext2D,
  activePaths: Record<AlgorithmName, Position[]>,
  algos: readonly AlgorithmName[],
  cellSize: number,
  t: number
): void {
  algos.forEach((algo, idx) => {
    const path = activePaths[algo];
    if (!path || path.length < 2) return;
    const cfg = ALGORITHMS[algo];
    const offset = (idx - (algos.length - 1) / 2) * (cellSize * 0.1);
    const pts: [number, number][] = path.map((p) => [
      p[1] * cellSize + cellSize / 2 + offset,
      p[0] * cellSize + cellSize / 2 + offset,
    ]);

    // Layer 1: Soft ambient neon bloom
    ctx.save();
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = Math.max(5.5, cellSize * 0.28);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.22;
    traceSmoothPath(ctx, pts);
    ctx.stroke();
    ctx.restore();

    // Layer 2: Crisp saturated neon ribbon
    ctx.save();
    ctx.shadowColor = cfg.color;
    ctx.shadowBlur = cellSize * 0.35;
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = Math.max(2.2, cellSize * 0.11);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.96;
    traceSmoothPath(ctx, pts);
    ctx.stroke();
    ctx.restore();

    // Layer 3: Animated flowing energy pulse
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.1, cellSize * 0.045);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.65;
    ctx.setLineDash([cellSize * 0.35, cellSize * 0.9]);
    ctx.lineDashOffset = -t * 28;
    traceSmoothPath(ctx, pts);
    ctx.stroke();
    ctx.restore();
  });
}

function drawPulsingMarker(
  ctx: CanvasRenderingContext2D,
  pr: number,
  pc: number,
  mainColor: string,
  glowColor: string,
  label: string,
  cellSize: number,
  t: number,
  phase: number
): void {
  const mx = pc * cellSize + cellSize / 2;
  const my = pr * cellSize + cellSize / 2;
  const radius = cellSize * 0.38;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3 + phase);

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
}

function drawRacers(
  ctx: CanvasRenderingContext2D,
  cars: Record<AlgorithmName, CarState>,
  algos: readonly AlgorithmName[],
  cellSize: number
): void {
  algos.forEach((algo, idx) => {
    const car = cars[algo];
    const cfg = ALGORITHMS[algo];

    const r = car.currentPosition[0] + (car.targetPosition[0] - car.currentPosition[0]) * car.progress;
    const c = car.currentPosition[1] + (car.targetPosition[1] - car.currentPosition[1]) * car.progress;

    const subOffset = (idx - (algos.length - 1) / 2) * (cellSize * 0.16);
    const cx = c * cellSize + cellSize / 2 + subOffset;
    const cy = r * cellSize + cellSize / 2 + subOffset;
    const carR = Math.max(5.5, cellSize * 0.25);
    const arrived = car.arrived;

    ctx.save();
    ctx.shadowColor = cfg.color;
    ctx.shadowBlur = arrived ? 28 : 16;

    const cg = ctx.createRadialGradient(cx - carR * 0.25, cy - carR * 0.25, 0, cx, cy, carR);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.35, cfg.carColor);
    cg.addColorStop(1, cfg.color);
    ctx.fillStyle = cg;
    ctx.strokeStyle = arrived ? '#ffffff' : 'rgba(255,255,255,0.8)';
    ctx.lineWidth = arrived ? 2.2 : 1.4;

    ctx.beginPath();
    if (algo === 'BFS') {
      ctx.arc(cx, cy, carR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, carR * 1.38, 0, Math.PI * 2);
      ctx.strokeStyle = cfg.carColor;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.65;
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (algo === 'DFS') {
      const d = carR * 1.18;
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx + d, cy);
      ctx.lineTo(cx, cy + d);
      ctx.lineTo(cx - d, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (algo === 'Greedy') {
      const dr = car.targetPosition[0] - car.currentPosition[0];
      const dc = car.targetPosition[1] - car.currentPosition[1];
      const angle = dr === 0 && dc === 0 ? 0 : Math.atan2(dr, dc);
      ctx.translate(cx, cy);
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
      const outer = carR * 1.35;
      const inner = carR * 0.55;
      for (let p = 0; p < 8; p++) {
        const rad = p % 2 === 0 ? outer : inner;
        const ang = (p * Math.PI) / 4 - Math.PI / 2;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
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
    ctx.fillText(algo === 'A*' ? 'A*' : algo[0], cx, cy);
    ctx.restore();
  });
}
