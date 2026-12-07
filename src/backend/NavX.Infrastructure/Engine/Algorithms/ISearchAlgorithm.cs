using NavX.Application.Abstractions;
using NavX.Domain.Enums;
using NavX.Domain.ValueObjects;

namespace NavX.Infrastructure.Engine.Algorithms;

/// <summary>
/// Strategy interface for a single grid pathfinding algorithm.
/// </summary>
public interface ISearchAlgorithm
{
    AlgorithmType Type { get; }
    string Name { get; }
    EngineAlgorithmResult Search(Grid grid, Position start, Position goal);
}

internal static class SearchHelpers
{
    // Up, Right, Down, Left (matches original direction order)
    public static readonly (int Dr, int Dc)[] Directions =
    [
        (-1, 0),
        (0, 1),
        (1, 0),
        (0, -1),
    ];

    public static int Manhattan(Position a, Position b)
        => Math.Abs(a.Row - b.Row) + Math.Abs(a.Col - b.Col);

    public static List<Position> GetNeighbors(Grid grid, Position pos)
    {
        var neighbors = new List<Position>(4);
        foreach (var (dr, dc) in Directions)
        {
            var next = new Position(pos.Row + dr, pos.Col + dc);
            if (grid.IsTraversable(next))
                neighbors.Add(next);
        }
        return neighbors;
    }

    public static List<Position> ReconstructPath(Dictionary<Position, Position?> parent, Position goal)
    {
        var path = new List<Position>();
        Position? curr = goal;
        while (curr.HasValue)
        {
            path.Add(curr.Value);
            curr = parent.TryGetValue(curr.Value, out var prev) ? prev : null;
        }
        path.Reverse();
        return path;
    }

    public static int ComputePathCost(Grid grid, IReadOnlyList<Position> path)
    {
        int total = 0;
        for (int i = 1; i < path.Count; i++)
            total += grid.CostAt(path[i]);
        return total;
    }
}
