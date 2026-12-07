using NavX.Application.Abstractions;
using NavX.Domain.Enums;
using NavX.Domain.ValueObjects;

namespace NavX.Infrastructure.Engine.Algorithms;

/// <summary>
/// A* Search — optimal minimum-cost pathfinding via f(n) = g(n) + h(n) with admissible Manhattan heuristic.
/// </summary>
public sealed class AStarSearch : ISearchAlgorithm
{
    public AlgorithmType Type => AlgorithmType.AStar;
    public string Name => "A*";

    public EngineAlgorithmResult Search(Grid grid, Position start, Position goal)
    {
        if (!grid.IsTraversable(start) || !grid.IsTraversable(goal))
            return new EngineAlgorithmResult(Type, null, Array.Empty<Position>(), null, 0.0);

        int counter = 0;
        var pq = new PriorityQueue<Position, (int F, int Tie)>();
        pq.Enqueue(start, (SearchHelpers.Manhattan(start, goal), counter));

        var gScore = new Dictionary<Position, int> { [start] = 0 };
        var parent = new Dictionary<Position, Position?> { [start] = null };
        var explored = new List<Position>();
        var closedSet = new HashSet<Position>();

        bool found = false;

        while (pq.Count > 0)
        {
            var current = pq.Dequeue();
            if (!closedSet.Add(current))
                continue;

            explored.Add(current);

            if (current == goal)
            {
                found = true;
                break;
            }

            foreach (var nxt in SearchHelpers.GetNeighbors(grid, current))
            {
                if (closedSet.Contains(nxt))
                    continue;

                int tentativeG = gScore[current] + grid.CostAt(nxt);
                if (!gScore.TryGetValue(nxt, out int existingG) || tentativeG < existingG)
                {
                    gScore[nxt] = tentativeG;
                    parent[nxt] = current;
                    counter++;
                    int fVal = tentativeG + SearchHelpers.Manhattan(nxt, goal);
                    pq.Enqueue(nxt, (fVal, counter));
                }
            }
        }

        if (!found)
            return new EngineAlgorithmResult(Type, null, explored, null, 0.0);

        var path = SearchHelpers.ReconstructPath(parent, goal);
        int totalCost = gScore[goal];

        return new EngineAlgorithmResult(Type, path, explored, totalCost, 0.0);
    }
}
