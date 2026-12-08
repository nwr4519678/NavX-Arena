# Smart IT Help Desk — OWL Ontology (CF321 Project 2)

## 1. Idea
A university help desk receives issues about IT services (LMS, Wi-Fi, e-mail, VPN, printing).
The reasoner **infers which support team is responsible** for each issue from the affected service
and the team that supports that service, and also classifies issues automatically
(LMS issue, network issue, high-priority issue, student issue).

**Intended user:** help desk staff / ticketing system.
**Questions answered:** Who handles this issue? Which issues are high priority? Which issues are from students? What does each team handle?

## 2. Ontology (`SmartITHelpDesk.owl`)
| Element | Content |
|---|---|
| Classes | `Issue`, `Service` (`NetworkService`, `ApplicationService`, `PeripheralService`), `SupportTeam`, `Person` (`Student`, `Staff`) |
| Defined classes | `LMSIssue`, `NetworkIssue`, `HighPriorityIssue`, `StudentIssue`, `CriticalService` |
| Object properties | `affectsService`, `supportedBy` ↔ `supportsService`, `responsibleTeam` ↔ `handlesIssue`, `reportedBy` |
| Data properties | `ticketID`, `issueDescription`, `isCritical` |
| Individuals | 5 services, 3 teams, 3 people, 5 issues |
| Key axiom | **Property chain:** `affectsService ∘ supportedBy → responsibleTeam` |
| Consistency axioms | Disjoint: Issue / Service / SupportTeam / Person; the 3 service types; Student / Staff |

Issues are asserted only as `Issue` + `affectsService` + `reportedBy`. **Team and sub-classes are never asserted — they are inferred.**

## 3. How to open and run
1. Install [Protégé 5.x](https://protege.stanford.edu/).
2. `File → Open…` → `SmartITHelpDesk.owl`.
3. `Reasoner → HermiT → Start reasoner` (consistent = no red/inconsistency message).
4. Check **Individuals → select `Issue_001` → Property assertions** (yellow = inferred): `responsibleTeam AppSupport_Team`, types `LMSIssue`, `HighPriorityIssue`, `StudentIssue`.
5. Run the queries in `queries/dl_queries.md` (DL Query tab, tick *Instances*) or `queries/sparql_queries.rq`.

## 4. Worked inference example
| Facts entered | Applied definition | Inferred |
|---|---|---|
| `Issue_001 affectsService LMS_Service`, `AppSupport_Team supportsService LMS_Service` | `affectsService ∘ supportedBy → responsibleTeam` | `Issue_001 responsibleTeam AppSupport_Team` |
| `Issue_001 affectsService LMS_Service` | `LMSIssue ≡ Issue ⊓ ∃affectsService.{LMS_Service}` | `Issue_001 : LMSIssue` |
| `LMS_Service isCritical true` | `HighPriorityIssue ≡ Issue ⊓ ∃affectsService.CriticalService` | `Issue_001 : HighPriorityIssue` |

## 5. Demo change
Change `Issue_002 affectsService WiFi_Service` to `Printing_Service`, re-run the reasoner:
responsible team changes from `Network_Team` to `Hardware_Team`, and it is no longer a High Priority / Network issue.

## 6. Tests
See `tests/test_cases.md` (inputs, expected and actual results — 8 cases incl. inference, fact change, consistency).

## 7. Repository structure
```
SmartITHelpDesk.owl
queries/dl_queries.md
queries/sparql_queries.rq
tests/test_cases.md
README.md
```
## 8. Team
(Add member names and student IDs here)
