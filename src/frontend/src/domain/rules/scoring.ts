import { AlgorithmName } from '../models/types';

export const ALL_ALGORITHMS: readonly AlgorithmName[] = ['BFS', 'DFS', 'Greedy', 'A*'] as const;

export const COST_WEIGHT = 0.6;
export const TIME_WEIGHT = 0.4;

/**
 * Computes the range-normalised composite score (lower = better) for an algorithm.
 * Mirrors NavX.Infrastructure.Services.WinnerPolicyService on the backend:
 *   Score = 0.6 * (cost - minCost) / (maxCost - minCost)
 *         + 0.4 * (time - minTime) / (maxTime - minTime)
 * Algorithms with no valid path (cost === null) are excluded from min/max bounds and return null.
 */
export function computeCompositeScore(
  algo: AlgorithmName,
  activeAlgos: readonly AlgorithmName[],
  finalCosts?: Record<AlgorithmName, number | null>,
  timeResults?: Record<AlgorithmName, number>,
): number | null {
  if (!finalCosts || !timeResults) return null;
  const cost = finalCosts[algo];
  if (cost === null) return null;

  const validAlgos = activeAlgos.filter((a) => finalCosts[a] !== null);
  if (validAlgos.length === 0) return null;

  const validCosts = validAlgos.map((a) => finalCosts[a] as number);
  const validTimes = validAlgos.map((a) => timeResults[a] ?? 0);

  const maxCost = Math.max(...validCosts);
  const minCost = Math.min(...validCosts);
  const maxTime = Math.max(...validTimes);
  const minTime = Math.min(...validTimes);

  const costRange = maxCost - minCost > 0 ? maxCost - minCost : 1;
  const timeRange = maxTime - minTime > 0 ? maxTime - minTime : 1;

  return (
    COST_WEIGHT * ((cost - minCost) / costRange) +
    TIME_WEIGHT * (((timeResults[algo] ?? 0) - minTime) / timeRange)
  );
}
