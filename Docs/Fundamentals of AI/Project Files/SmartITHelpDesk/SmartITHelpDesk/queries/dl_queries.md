# DL Queries (Protégé → DL Query tab)

Run the reasoner first (Reasoner → HermiT → Start reasoner), then tick **Instances** in the DL Query tab.

| #   | Query                                               | What it answers                            | Expected result                 |
| --- | --------------------------------------------------- | ------------------------------------------ | ------------------------------- |
| Q1  | `Issue and responsibleTeam value Network_Team`      | Which issues must the Network Team handle? | Issue_002, Issue_005            |
| Q2  | `Issue and responsibleTeam value AppSupport_Team`   | Which issues go to App Support?            | Issue_001, Issue_004            |
| Q3  | `Issue and responsibleTeam value Hardware_Team`     | Which issues go to Hardware?               | Issue_003                       |
| Q4  | `LMSIssue`                                          | Which issues are LMS issues?               | Issue_001                       |
| Q5  | `NetworkIssue`                                      | Which issues affect a network service?     | Issue_002, Issue_005            |
| Q6  | `HighPriorityIssue`                                 | Which issues affect a critical service?    | Issue_001, Issue_002            |
| Q7  | `StudentIssue`                                      | Which issues were reported by students?    | Issue_001, Issue_002, Issue_005 |
| Q8  | `CriticalService`                                   | Which services are critical?               | LMS_Service, WiFi_Service       |
| Q9  | `SupportTeam and supportsService value LMS_Service` | Which team supports the LMS?               | AppSupport_Team                 |
| Q10 | `HighPriorityIssue and StudentIssue`                | Urgent issues reported by students         | Issue_001, Issue_002            |
