# Test Cases

Reasoner: **HermiT** (Protégé). For every test: run *Reasoner → Synchronize/Start*, then check the *Inferred* view / DL Query.
Fill the **Actual** column while running the demo.

| ID | Input (facts) | Axiom that applies | Expected result | Actual |
|----|---------------|--------------------|-----------------|--------|
| T1 – Inference (team) | `Issue_001 affectsService LMS_Service`; `AppSupport_Team supportsService LMS_Service` | Property chain `affectsService ∘ supportedBy → responsibleTeam` (+ inverse of `supportsService`) | `Issue_001 responsibleTeam AppSupport_Team` (not asserted) | ☐ |
| T2 – Inference (class) | `Issue_001 affectsService LMS_Service` | `LMSIssue ≡ Issue and affectsService value LMS_Service` | `Issue_001` is inferred `LMSIssue` | ☐ |
| T3 – Inference (priority) | `LMS_Service isCritical true`; `Issue_001 affectsService LMS_Service` | `CriticalService ≡ Service and isCritical value true`; `HighPriorityIssue ≡ Issue and affectsService some CriticalService` | `LMS_Service` ∈ CriticalService; `Issue_001` ∈ HighPriorityIssue | ☐ |
| T4 – Inference (student) | `Issue_002 reportedBy Sara`; `Sara a Student` | `StudentIssue ≡ Issue and reportedBy some Student` | `Issue_002` ∈ StudentIssue | ☐ |
| T5 – **Change fact (team changes)** | Change `Issue_002 affectsService WiFi_Service` → `Printing_Service` | Same property chain | `Issue_002 responsibleTeam` becomes `Hardware_Team`; no longer `Network_Team`; no longer NetworkIssue / HighPriorityIssue | ☐ |
| T6 – **Change fact (priority changes)** | Change `LMS_Service isCritical true` → `false` | `CriticalService` definition | `LMS_Service` no longer CriticalService; `Issue_001` no longer HighPriorityIssue (still LMSIssue and still handled by AppSupport_Team) | ☐ |
| T7 – Consistency | Ontology as delivered | Disjointness (Issue / Service / SupportTeam / Person) | Reasoner reports **consistent**, no unsatisfiable classes | ☐ |
| T8 – Inconsistency check | Temporarily add type `SupportTeam` to `Issue_001` | `Issue` disjoint with `SupportTeam` | Reasoner reports **inconsistent ontology** (undo afterwards) | ☐ |

## How to change a fact in Protégé
1. *Individuals* tab → select the individual (e.g. `Issue_002`).
2. In *Property assertions*, delete the old assertion and add the new one.
3. *Reasoner → Synchronize reasoner* (or restart it) and re-check the *Inferred* view / DL Query.
