using NavX.Application.Abstractions;
using NavX.Domain.Enums;
using NavX.Domain.ValueObjects;

namespace NavX.Infrastructure.Engine.Algorithms;

/// <summary>
/// Depth-First Search (DFS) — explores deep before backtracking; complete on finite grids but not optimal.
/// </summary>
public sealed class DepthFirstSearch : ISearchAlgorithm
{
    public AlgorithmType Type => AlgorithmType.DFS;
    public string Name => "DFS";

    public EngineAlgorithmResult Search(Grid grid, Position start, Position goal)
    {
        if (!grid.IsTraversable(start) || !grid.IsTraversable(goal))
            return new EngineAlgorithmResult(Type, null, Array.Empty<Position>(), null, 0.0);

        var stack = new Stack<Position>();
        var visited = new HashSet<Position>();
        var parent = new Dictionary<Position, Position?> { [start] = null };
        var explored = new List<Position>();

        stack.Push(start);
        bool found = false;

        while (stack.Count > 0)
        {
            var current = stack.Pop();
            if (!visited.Add(current))
                continue;

            explored.Add(current);

            if (current == goal)
            {
                found = true;
                break;
            }

            // Push neighbors in reverse so Up -> Right -> Down -> Left is popped first
            var neighbors = SearchHelpers.GetNeighbors(grid, current);
            for (int i = neighbors.Count - 1; i >= 0; i--)
            {
                var nxt = neighbors[i];
                if (!visited.Contains(nxt))
                {
                    parent.TryAdd(nxt, current);
                    stack.Push(nxt);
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
