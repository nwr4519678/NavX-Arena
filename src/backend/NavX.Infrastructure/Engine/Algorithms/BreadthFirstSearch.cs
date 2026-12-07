using NavX.Application.Abstractions;
using NavX.Domain.Enums;
using NavX.Domain.ValueObjects;

namespace NavX.Infrastructure.Engine.Algorithms;

/// <summary>
/// Breadth-First Search (BFS) — optimal for unweighted graphs (fewest hops).
/// </summary>
public sealed class BreadthFirstSearch : ISearchAlgorithm
{
    public AlgorithmType Type => AlgorithmType.BFS;
    public string Name => "BFS";

    public EngineAlgorithmResult Search(Grid grid, Position start, Position goal)
    {
        if (!grid.IsTraversable(start) || !grid.IsTraversable(goal))
            return new EngineAlgorithmResult(Type, null, Array.Empty<Position>(), null, 0.0);

        var queue = new Queue<Position>();
        var visited = new HashSet<Position> { start };
        var parent = new Dictionary<Position, Position?> { [start] = null };
        var explored = new List<Position>();

        queue.Enqueue(start);
        bool found = false;

        while (queue.Count > 0)
        {
            var current = queue.Dequeue();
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
                    queue.Enqueue(nxt);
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
