/**
 * Application Root Component
 * --------------------------
 * Initializes the Clean Architecture Dependency Injection (DI) container once
 * and wraps the application in an ErrorBoundary + ContainerContext provider.
 */
import React, { useMemo } from 'react';
import { ContainerContext, createContainer } from './app/container';
import { ArenaPage } from './presentation/pages/ArenaPage';
import { ErrorBoundary } from './app/ErrorBoundary';

export const App: React.FC = () => {
  // Instantiate gateways, Web Audio player, and race animator once per app lifecycle
  const container = useMemo(() => createContainer(), []);

  return (
    <ErrorBoundary>
      <ContainerContext.Provider value={container}>
        <ArenaPage />
      </ContainerContext.Provider>
    </ErrorBoundary>
  );
};

export default App;
