/**
 * Application Layer — Arena Controller Hook (`useArenaController`)
 * ----------------------------------------------------------------
 * Centralizes all interactive state and use-case orchestration for ArenaPage:
 *   1. Grid & Paint Tool State  (terrain matrix, start/goal coordinates, active brush)
 *   2. Race Execution Lifecycle (POST /api/races, animator playback, pause/resume/reset, speed)
 *   3. Map & Replay Management  (presets, random mazes, saved maps, deterministic replays)
 *   4. UI Overlays & Shortcuts  (modals, error toast, confetti on completion, hotkeys)
 *
 * Keeping this logic here lets `ArenaPage.tsx` remain a thin, declarative layout.
 */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { useContainer } from '../../app/container';
import {
  AlgorithmName,
  CellType,
  PaintTool,
  Position,
  RaceResult,
  SavedMap,
} from '../../domain/models/types';
import { ALL_ALGORITHMS } from '../../domain/rules/scoring';
import {
  createDefaultGrid,
  generateRandomMap,
  PRESET_MAPS,
  MapPreset,
} from '../../domain/rules/presetMaps';
import { AnimationFrameState } from '../services/RaceAnimator';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';

/**
 * Builds a clean initial animation frame with all 4 algorithm racers parked at `start`.
 */
function createInitialAnimState(start: Position): AnimationFrameState {
  const makeCar = (algorithm: AlgorithmName) => ({
    algorithm,
    currentPosition: start,
    targetPosition: start,
    progress: 0,
    costSoFar: 0,
    exploredCountSoFar: 0,
    arrived: false,
    arrivalRank: null,
  });

  return {
    cars: {
      BFS: makeCar('BFS'),
      DFS: makeCar('DFS'),
      Greedy: makeCar('Greedy'),
      'A*': makeCar('A*'),
    },
    exploredCells: { BFS: new Set(), DFS: new Set(), Greedy: new Set(), 'A*': new Set() },
    activePaths: { BFS: [], DFS: [], Greedy: [], 'A*': [] },
    isRunning: false,
    isCompleted: false,
    winner: null,
  };
}

export function useArenaController() {
  const { raceGateway, soundPlayer, raceAnimator } = useContainer();

  // Grid & tool state
  const defaultPreset = PRESET_MAPS[0];
  const [grid, setGrid] = useState<number[][]>(() => defaultPreset.grid.map((r) => [...r]));
  const [start, setStart] = useState<Position>(defaultPreset.start);
  const [goal, setGoal] = useState<Position>(defaultPreset.goal);
  const [currentTool, setCurrentTool] = useState<PaintTool>('blocked');

  // Race & animation state
  const [animState, setAnimState] = useState<AnimationFrameState>(() =>
    createInitialAnimState(defaultPreset.start)
  );
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(2.0);
  const [isLoading, setIsLoading] = useState(false);
  const [lastResult, setLastResult] = useState<RaceResult | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedAlgos, setSelectedAlgos] = useState<Set<AlgorithmName>>(
    () => new Set<AlgorithmName>(ALL_ALGORITHMS)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [totalRaceCount, setTotalRaceCount] = useState(0);
  const prevCompletedRef = useRef(false);

  // Modal state
  const [legendOpen, setLegendOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  const anyModalOpen = legendOpen || historyOpen || statsOpen || saveModalOpen;

  // Subscribe to RaceAnimator
  useEffect(() => {
    const unsubscribe = raceAnimator.subscribe((state) => {
      setAnimState(state);
      if (state.isCompleted && !prevCompletedRef.current && state.winner) {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
      prevCompletedRef.current = state.isCompleted;
    });
    return () => unsubscribe();
  }, [raceAnimator]);

  // Global keyboard shortcuts
  const closeAllOverlays = useCallback(() => {
    setLegendOpen(false);
    setHistoryOpen(false);
    setStatsOpen(false);
    setSaveModalOpen(false);
    setErrorMsg(null);
  }, []);

  useKeyboardShortcuts({
    disabled: animState.isRunning || anyModalOpen,
    onSelectTool: setCurrentTool,
    onEscape: closeAllOverlays,
  });

  // Grid cell painter
  const handleCellPaint = useCallback(
    (row: number, col: number, tool: PaintTool) => {
      if (animState.isRunning) return;

      if (animState.isCompleted) {
        setLastResult(null);
        raceAnimator.reset(start);
      }

      if (tool === 'start') {
        if (row === goal[0] && col === goal[1]) return;
        const newStart: Position = [row, col];
        setStart(newStart);
        if (grid[row][col] === CellType.Blocked) {
          const next = grid.map((r) => [...r]);
          next[row][col] = CellType.Open;
          setGrid(next);
        }
        raceAnimator.reset(newStart);
        setLastResult(null);
        soundPlayer.playEvent('start_placed');
        return;
      }

      if (tool === 'goal') {
        if (row === start[0] && col === start[1]) return;
        setGoal([row, col]);
        if (grid[row][col] === CellType.Blocked) {
          const next = grid.map((r) => [...r]);
          next[row][col] = CellType.Open;
          setGrid(next);
        }
        raceAnimator.reset(start);
        setLastResult(null);
        soundPlayer.playEvent('goal_placed');
        return;
      }

      if ((row === start[0] && col === start[1]) || (row === goal[0] && col === goal[1])) {
        return;
      }

      const nextVal =
        tool === 'open'
          ? CellType.Open
          : tool === 'traffic'
            ? CellType.Traffic
            : CellType.Blocked;

      if (grid[row][col] === nextVal) return;

      const next = grid.map((r) => [...r]);
      next[row][col] = nextVal;
      setGrid(next);

      if (nextVal === CellType.Open) soundPlayer.playEvent('click');
      else if (nextVal === CellType.Traffic) soundPlayer.playEvent('traffic');
      else if (nextVal === CellType.Blocked) soundPlayer.playEvent('thud');
    },
    [animState.isRunning, animState.isCompleted, start, goal, grid, soundPlayer, raceAnimator]
  );

  // Race lifecycle handlers
  const handleStartRace = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    await soundPlayer.unlockAudio();
    soundPlayer.playEvent('countdown_go');

    try {
      const res = await raceGateway.runRace(grid, start, goal, [...selectedAlgos]);
      setLastResult(res);
      setTotalRaceCount((n) => n + 1);
      raceAnimator.setRace(res);
      raceAnimator.setSpeed(speed);
      raceAnimator.start();
      setIsPaused(false);
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || 'Failed to run race. Check API connection.');
      soundPlayer.playEvent('nopath');
    } finally {
      setIsLoading(false);
    }
  }, [grid, start, goal, selectedAlgos, speed, raceGateway, raceAnimator, soundPlayer]);

  const handlePauseResume = useCallback(() => {
    if (isPaused) {
      raceAnimator.start();
      setIsPaused(false);
    } else {
      raceAnimator.pause();
      setIsPaused(true);
    }
  }, [isPaused, raceAnimator]);

  const handleReset = useCallback(() => {
    setIsPaused(false);
    if (lastResult) {
      raceAnimator.setRace(lastResult);
    } else {
      raceAnimator.reset(start);
    }
  }, [lastResult, start, raceAnimator]);

  const handleSpeedChange = useCallback(
    (newSpeed: number) => {
      setSpeed(newSpeed);
      raceAnimator.setSpeed(newSpeed);
    },
    [raceAnimator]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundPlayer.setMuted(next);
      return next;
    });
  }, [soundPlayer]);

  // Map management handlers
  const handleSelectPreset = useCallback(
    (preset: MapPreset) => {
      setGrid(preset.grid.map((r) => [...r]));
      setStart([...preset.start]);
      setGoal([...preset.goal]);
      setLastResult(null);
      setIsPaused(false);
      raceAnimator.reset(preset.start);
    },
    [raceAnimator]
  );

  const handleGenerateRandom = useCallback(() => {
    const newGrid = generateRandomMap(grid.length, grid[0].length, 0.22, 0.15, start, goal);
    setGrid(newGrid);
    setLastResult(null);
    setIsPaused(false);
    raceAnimator.reset(start);
    soundPlayer.playEvent('click');
  }, [grid, start, goal, raceAnimator, soundPlayer]);

  const handleClearGrid = useCallback(() => {
    setGrid(createDefaultGrid(grid.length, grid[0].length));
    setLastResult(null);
    setIsPaused(false);
    raceAnimator.reset(start);
    soundPlayer.playEvent('thud');
  }, [grid, start, raceAnimator, soundPlayer]);

  const handleLoadMap = useCallback(
    (saved: SavedMap) => {
      const nextStart = saved.defaultStart ? ([...saved.defaultStart] as Position) : start;
      const nextGoal = saved.defaultGoal ? ([...saved.defaultGoal] as Position) : goal;
      setGrid(saved.grid.map((r) => [...r]));
      if (saved.defaultStart) setStart(nextStart);
      if (saved.defaultGoal) setGoal(nextGoal);
      setLastResult(null);
      setIsPaused(false);
      raceAnimator.reset(nextStart);
    },
    [start, goal, raceAnimator]
  );

  const handleLoadReplay = useCallback(
    (replay: RaceResult) => {
      setGrid(replay.grid.map((r) => [...r]));
      setStart(replay.start);
      setGoal(replay.goal);
      setLastResult(replay);
      setSelectedAlgos(new Set(replay.results.map((r) => r.algorithm)));
      raceAnimator.setRace(replay);
      raceAnimator.start();
      setIsPaused(false);
    },
    [raceAnimator]
  );

  // Derived telemetry views
  const displayedAlgos = useMemo<Set<AlgorithmName>>(
    () => (lastResult ? new Set(lastResult.results.map((r) => r.algorithm)) : selectedAlgos),
    [lastResult, selectedAlgos]
  );

  const timeResults = useMemo<Record<AlgorithmName, number> | undefined>(() => {
    if (!lastResult) return undefined;
    return {
      BFS: lastResult.results.find((r) => r.algorithm === 'BFS')?.timeMs ?? 0,
      DFS: lastResult.results.find((r) => r.algorithm === 'DFS')?.timeMs ?? 0,
      Greedy: lastResult.results.find((r) => r.algorithm === 'Greedy')?.timeMs ?? 0,
      'A*': lastResult.results.find((r) => r.algorithm === 'A*')?.timeMs ?? 0,
    };
  }, [lastResult]);

  const finalCosts = useMemo<Record<AlgorithmName, number | null> | undefined>(() => {
    if (!lastResult) return undefined;
    return {
      BFS: lastResult.results.find((r) => r.algorithm === 'BFS')?.cost ?? null,
      DFS: lastResult.results.find((r) => r.algorithm === 'DFS')?.cost ?? null,
      Greedy: lastResult.results.find((r) => r.algorithm === 'Greedy')?.cost ?? null,
      'A*': lastResult.results.find((r) => r.algorithm === 'A*')?.cost ?? null,
    };
  }, [lastResult]);

  return {
    // State
    grid,
    start,
    goal,
    currentTool,
    setCurrentTool,
    animState,
    isPaused,
    speed,
    isLoading,
    lastResult,
    isMuted,
    selectedAlgos,
    setSelectedAlgos,
    errorMsg,
    setErrorMsg,
    totalRaceCount,
    // Modals
    modals: {
      legendOpen,
      setLegendOpen,
      historyOpen,
      setHistoryOpen,
      statsOpen,
      setStatsOpen,
      saveModalOpen,
      setSaveModalOpen,
    },
    // Derived
    displayedAlgos,
    timeResults,
    finalCosts,
    // Handlers
    handleCellPaint,
    handleStartRace,
    handlePauseResume,
    handleReset,
    handleSpeedChange,
    handleToggleMute,
    handleSelectPreset,
    handleGenerateRandom,
    handleClearGrid,
    handleLoadMap,
    handleLoadReplay,
  };
}
