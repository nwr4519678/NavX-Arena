/**
 * Presentation Layer — Main Arena Page
 * ------------------------------------
 * Thin, declarative layout component that composes the NavX Arena UI:
 *   - Header (branding, audio toggle, modal triggers)
 *   - Top Stage: Interactive GridCanvas + RaceControls (left) and Map Painter Toolbox (right)
 *   - Bottom HUD: Live Scoreboard Telemetry
 *   - Non-blocking Error Toast & Feature Modals (Audio Legend, History, Stats, Save Map)
 *
 * All state and side-effects live in `useArenaController()` so this file stays easy to read.
 */
import React from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useArenaController } from '../../application/hooks';
import {
  Header,
  GridCanvas,
  Toolbox,
  RaceControls,
  Scoreboard,
  SonificationLegend,
  HistoryModal,
  StatsModal,
  SaveMapModal,
} from '../components';

export const ArenaPage: React.FC = () => {
  const arena = useArenaController();

  return (
    <div className="h-screen bg-[#040715] text-slate-100 flex flex-col font-sans grid-bg overflow-hidden">
      {/* Ambient neon esports radial glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-36 left-1/6 w-[32rem] h-[32rem] rounded-full bg-sky-500/15 blur-3xl animate-float" />
        <div
          className="absolute top-1/4 -right-28 w-[30rem] h-[30rem] rounded-full bg-purple-600/15 blur-3xl"
          style={{ animation: 'navx-float 4s ease-in-out 1s infinite' }}
        />
        <div
          className="absolute -bottom-24 left-1/3 w-[28rem] h-[28rem] rounded-full bg-indigo-500/12 blur-3xl"
          style={{ animation: 'navx-float 5s ease-in-out 2s infinite' }}
        />
      </div>

      <Header
        onOpenLegend={() => arena.modals.setLegendOpen(true)}
        onOpenHistory={() => arena.modals.setHistoryOpen(true)}
        onOpenStats={() => arena.modals.setStatsOpen(true)}
        isMuted={arena.isMuted}
        onToggleMute={arena.handleToggleMute}
        raceCount={arena.totalRaceCount}
      />

      <main className="flex-1 min-h-0 max-w-[1720px] w-full mx-auto px-2 sm:px-3 py-2 flex flex-col gap-2 overflow-hidden">
        {/* Top Stage: Canvas + Controls on Left, Toolbox on Right */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 items-stretch overflow-hidden">
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            <GridCanvas
              grid={arena.grid}
              start={arena.start}
              goal={arena.goal}
              cars={arena.animState.cars}
              exploredCells={arena.animState.exploredCells}
              activePaths={arena.animState.activePaths}
              activeAlgos={arena.displayedAlgos}
              currentTool={arena.currentTool}
              onCellPaint={arena.handleCellPaint}
              isRacing={arena.animState.isRunning}
            />

            <RaceControls
              isRacing={arena.animState.isRunning}
              isPaused={arena.isPaused}
              isCompleted={arena.animState.isCompleted}
              fromCache={arena.lastResult?.fromCache}
              speed={arena.speed}
              selectedAlgos={arena.selectedAlgos}
              onSelectAlgos={arena.setSelectedAlgos}
              onStartRace={arena.handleStartRace}
              onPauseResume={arena.handlePauseResume}
              onReset={arena.handleReset}
              onChangeSpeed={arena.handleSpeedChange}
              isLoading={arena.isLoading}
            />
          </div>

          <div className="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col min-h-0">
            <Toolbox
              currentTool={arena.currentTool}
              onSelectTool={arena.setCurrentTool}
              onSelectPreset={arena.handleSelectPreset}
              onGenerateRandom={arena.handleGenerateRandom}
              onClearGrid={arena.handleClearGrid}
              onOpenSaveModal={() => arena.modals.setSaveModalOpen(true)}
              isRacing={arena.animState.isRunning}
            />
          </div>
        </div>

        {/* Live Scoreboard Telemetry HUD */}
        <div className="shrink-0">
          <Scoreboard
            cars={arena.animState.cars}
            winner={arena.animState.winner}
            isCompleted={arena.animState.isCompleted}
            timeResults={arena.timeResults}
            finalCosts={arena.finalCosts}
            activeAlgos={arena.displayedAlgos}
          />
        </div>
      </main>

      {/* Non-blocking Error Toast */}
      {arena.errorMsg && (
        <div
          className="fixed bottom-4 right-4 z-50 max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-xl
            bg-rose-950/90 border border-rose-500/40 text-rose-200 text-xs shadow-2xl shadow-black/70 backdrop-blur-md"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="flex-1">{arena.errorMsg}</span>
          <button
            onClick={() => arena.setErrorMsg(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-rose-300 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Modals */}
      <SonificationLegend
        isOpen={arena.modals.legendOpen}
        onClose={() => arena.modals.setLegendOpen(false)}
      />
      <HistoryModal
        isOpen={arena.modals.historyOpen}
        onClose={() => arena.modals.setHistoryOpen(false)}
        onLoadReplay={arena.handleLoadReplay}
      />
      <StatsModal
        isOpen={arena.modals.statsOpen}
        onClose={() => arena.modals.setStatsOpen(false)}
      />
      <SaveMapModal
        isOpen={arena.modals.saveModalOpen}
        onClose={() => arena.modals.setSaveModalOpen(false)}
        currentGrid={arena.grid}
        currentStart={arena.start}
        currentGoal={arena.goal}
        onLoadMap={arena.handleLoadMap}
      />
    </div>
  );
};
