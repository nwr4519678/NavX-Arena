/*
 * DFA minimization based on backward depth information (minimal C# implementation)
 * Paper: Liu D, Huang Z, Zhang Y, Guo X, Su S (2016). "Efficient Deterministic Finite
 *        Automata Minimization Based on Backward Depth Information". PLoS ONE 11(11): e0165864.
 *
 * What it does: merges equivalent states of a DFA to get the smallest DFA that accepts
 * the same language.
 *   Input : delta[s,c] (complete transition table), acc[s] (is state s accepting)
 *   Output: block id per state; equal ids = equivalent states (max id + 1 = minimal size)
 *
 * How it works:
 *   Phase 1: reverse BFS from each accepting state gives every state's backward depth
 *            (shortest word length to that accepting state). Different depths => not
 *            equivalent, so states are split into coarse blocks.
 *   Phase 2: hash table refinement. A state's signature = its block + its successors'
 *            blocks. Split blocks by signature; repeat until the block count is stable.
 *
 * Notes: every accepting state is treated as distinct (as in the paper's example); only
 * the depth is stored (not the last symbol); Dictionary compares full keys, so no
 * separate hash-collision check is needed.
 */

using System;
using System.Collections.Generic;
using System.Linq;

// ---- Demo ----
// Input symbols: a=0, b=1 | States 0..4 | State 3 is accepting
int[,] delta = {
 // a=0,b=1
    {1, 2},   // 0
    {3, 4},   // 1
    {3, 4},   // 2  (equivalent to state 1)
    {3, 3},   // 3  (accepting)
    {4, 4}    // 4  (dead state)
};
bool[] acc = { false, false, false, true, false };

int[] block = DfaMin.Minimize(delta, acc);
Console.WriteLine("block of each state: " + string.Join(", ", block));   // 0, 1, 1, 2, 3
Console.WriteLine("minimal DFA states  : " + (block.Max() + 1));          // 4

static class DfaMin
{
    // delta[s,c] = next state | acc[s] = true if state s is accepting
    // Returns the block id of each state (equivalent states share the same id)
    public static int[] Minimize(int[,] delta, bool[] acc)
    {
        int n = delta.GetLength(0), k = delta.GetLength(1);

        // Reversal DFA: for each state, which states reach it and with which symbol
        var rev = new List<(int from, int c)>[n];
        for (int s = 0; s < n; s++) rev[s] = new();
        for (int s = 0; s < n; s++)
            for (int c = 0; c < k; c++)
                rev[delta[s, c]].Add((s, c));

        // ===== Phase 1: coarse partition by backward depth =====
        // Reverse BFS from every accepting state t.
        // Each state's key = accepting flag + its depth to every accepting state.
        var key = Enumerable.Range(0, n).Select(s => acc[s] ? "A" : "N").ToArray();
        foreach (int t in Enumerable.Range(0, n).Where(s => acc[s]))
        {
            var depth = Enumerable.Repeat(-1, n).ToArray();   // -1 = t is unreachable from this state
            depth[t] = 0;
            var q = new Queue<int>();
            q.Enqueue(t);
            while (q.Count > 0)
            {
                int s = q.Dequeue();
                foreach (var (p, _) in rev[s])
                    if (depth[p] < 0) { depth[p] = depth[s] + 1; q.Enqueue(p); }
            }
            for (int s = 0; s < n; s++) key[s] += "|" + depth[s];
        }
        int[] blk = Renumber(key);          // coarse partition
        int count = blk.Max() + 1;

        // ===== Phase 2: refinement using a hash table =====
        // State signature = its own block + the blocks of its successor states.
        // Repeat until the number of blocks stops changing.
        while (true)
        {
            var sig = new string[n];
            for (int s = 0; s < n; s++)
                sig[s] = blk[s] + ":" + string.Join(",", Enumerable.Range(0, k).Select(c => blk[delta[s, c]]));
            blk = Renumber(sig);
            int newCount = blk.Max() + 1;
            if (newCount == count) return blk;
            count = newCount;
        }
    }

    // Dictionary acts as the hash table (it compares full keys, so no separate collision check is needed)
    static int[] Renumber(string[] keys)
    {
        var map = new Dictionary<string, int>();
        return keys.Select(k => map.TryGetValue(k, out int id) ? id : map[k] = map.Count).ToArray();
    }
}
