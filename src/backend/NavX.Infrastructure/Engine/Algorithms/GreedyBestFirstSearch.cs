using NavX.Application.Abstractions;
using NavX.Domain.Enums;
using NavX.Domain.ValueObjects;

namespace NavX.Infrastructure.Engine.Algorithms;

/// <summary>
/// Greedy Best-First Search — expands lowest Manhattan heuristic h(n); fast but not guaranteed optimal.
/// </summary>
public sealed class GreedyBestFirstSearch : ISearchAlgorithm
{
    public AlgorithmType Type => AlgorithmType.Greedy;
    public string Name => "Greedy";

    public EngineAlgorithmResult Search(Grid grid, Position start, Position goal)
    {
        if (!grid.IsTraversable(start) || !grid.IsTraversable(goal))
            return new EngineAlgorithmResult(Type, null, Array.Empty<Position>(), null, 0.0);

        int counter = 0;
        var pq = new PriorityQueue<Position, (int H, int Tie)>();
        pq.Enqueue(start, (SearchHelpers.Manhattan(start, goal), counter));

        var visited = new HashSet<Position> { start };
        var parent = new Dictionary<Position, Position?> { [start] = null };
        var explored = new List<Position>();

        bool found = false;

        while (pq.Count > 0)
        {
            var current = pq.Dequeue();
            explored.Add(current);

            if (current == goal)
            {
                found = true;
                break;
            }

            foreach (var nxt in SearchHelpers.GetNeighbors(grid, current))
            {
                if (visited.Add(nxt))
                {
                    parent[nxt] = current;
                    counter++;
                    pq.Enqueue(nxt, (SearchHelpers.Manhattan(nxt, goal), counter));
                }
            }
        }

        if (!found)
            return new EngineAlgorithmResult(Type, null, explored, null, 0.0);

        var path = SearchHelpers.ReconstructPath(parent, goal);
        int totalCost = SearchHelpers.ComputePathCost(grid, path);

        return new EngineAlgorithmResult(Type, path, explored, totalCost, 0.0);
    }
}
