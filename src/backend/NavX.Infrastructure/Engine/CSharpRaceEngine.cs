using System.Diagnostics;
using NavX.Application.Abstractions;
using NavX.Domain.ValueObjects;
using NavX.Infrastructure.Engine.Algorithms;

namespace NavX.Infrastructure.Engine;

/// <summary>
/// Native C# in-process implementation of <see cref="IRaceEngine"/>.
/// Runs BFS, DFS, Greedy, and A* (or a requested subset) directly inside the Infrastructure layer.
/// </summary>
public sealed class CSharpRaceEngine : IRaceEngine
{
    private readonly IReadOnlyList<ISearchAlgorithm> _allAlgorithms;
    private readonly Dictionary<string, ISearchAlgorithm> _byName;

    public CSharpRaceEngine()
    {
        _allAlgorithms =
        [
            new BreadthFirstSearch(),
            new DepthFirstSearch(),
            new GreedyBestFirstSearch(),
            new AStarSearch(),
        ];

        _byName = new Dictionary<string, ISearchAlgorithm>(StringComparer.OrdinalIgnoreCase);
        foreach (var algo in _allAlgorithms)
        {
            _byName[algo.Name] = algo;
            _byName[algo.Type.ToString()] = algo;
        }
    }

    public Task<EngineExecutionResult> RunAsync(
        int[][] grid,
        Position start,
        Position goal,
        IReadOnlyList<string>? algorithms = null,
        CancellationToken ct = default)
    {
        ct.ThrowIfCancellationRequested();

        var domainGrid = new Grid(grid);

        IEnumerable<ISearchAlgorithm> selected;
        if (algorithms is { Count: > 0 })
        {
            var list = new List<ISearchAlgorithm>(algorithms.Count);
            foreach (var name in algorithms)
            {
                if (_byName.TryGetValue(name.Trim(), out var impl) && !list.Contains(impl))
                    list.Add(impl);
            }
            selected = list.Count > 0 ? list : _allAlgorithms;
        }
        else
        {
            selected = _allAlgorithms;
        }

        var results = new List<EngineAlgorithmResult>();
        foreach (var algo in selected)
        {
            ct.ThrowIfCancellationRequested();

            long startTicks = Stopwatch.GetTimestamp();
            var raw = algo.Search(domainGrid, start, goal);
            double elapsedMs = Math.Round(Stopwatch.GetElapsedTime(startTicks).TotalMilliseconds, 3);

            results.Add(raw with { TimeMs = elapsedMs });
        }

        return Task.FromResult(new EngineExecutionResult(results, FromCache: false));
    }
}
