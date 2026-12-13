# Assignment 6 — Refactoring Notes

## 1. Baseline & Static-Analysis Evidence

- **Branch:** `refactor/code-improvement` (branched from `main` at commit `1fb2b87`)
- **Baseline evidence files:**
  - `evidence/before-lint.txt` — **9 warnings, 0 errors**
  - `evidence/before-test.txt` — **4/4 tests passing**
  - `evidence/before-cli.txt` — baseline CLI output from `npm start`

### Initial ESLint Warnings (`evidence/before-lint.txt`)

| File | Line:Col | Rule | Message |
| --- | --- | --- | --- |
| `src/format.js` | `9:68` | `no-magic-numbers` | `No magic number: 3600000` |
| `src/report.js` | `28:8` | `max-lines-per-function` | `Function 'buildMaintenanceReport' has too many lines (81). Maximum allowed is 40` |
| `src/report.js` | `28:8` | `max-statements` | `Function 'buildMaintenanceReport' has too many statements (44). Maximum allowed is 18` |
| `src/report.js` | `28:8` | `complexity` | `Function 'buildMaintenanceReport' has a complexity of 17. Maximum allowed is 6` |
| `src/report.js` | `68:23` | `no-magic-numbers` | `No magic number: 72` |
| `src/report.js` | `70:51` | `no-magic-numbers` | `No magic number: 24` |
| `src/report.js` | `79:36` | `no-magic-numbers` | `No magic number: 3` |
| `src/week.js` | `13:40` | `no-magic-numbers` | `No magic number: 3600000` |
| `src/week.js` | `13:51` | `no-magic-numbers` | `No magic number: 24` |

---

## 2. Diagnosis, Refactors, and Benefits

### RF-01 — Duplicated Date Calculation Logic

- **Code Smell & Exact Lines:**
  - `src/format.js` lines 1–10 (`hoursSince`) and `src/week.js` lines 6–13 (`isOverdueFor`) both parsed `createdAt` and `nowText` with `new Date(...)`, checked `Number.isNaN(date.getTime())`, and divided the millisecond delta by `3600000`.
- **Refactor Applied (commit `8cfdb76`):**
  - Updated `src/week.js` to import and call `hoursSince(createdAt, nowText)` from `src/format.js`, removing the duplicated `Date` parsing, `NaN` validation, and hour conversion.
- **Benefit:**
  - Establishes a single source of truth for elapsed-hour calculation. Any future change to date parsing or timezone handling only needs to be updated in one place, preventing subtle drift between reported ages and overdue checks.

### RF-02 — Long, Overly Complex Function (`buildMaintenanceReport`)

- **Code Smell & Exact Lines:**
  - `src/report.js` lines 28–118: `buildMaintenanceReport` had 81 lines (limit 40), 44 statements (limit 18), and cyclomatic complexity 17 (limit 6). It combined input validation, status/overdue counting, priority computation, multi-key sorting, and string formatting inside a single loop and function body.
- **Refactor Applied (commit `d307be1`):**
  - Decomposed `buildMaintenanceReport` into focused helper functions:
    - `determinePriority` & `buildPriorityEntries` (date validation and priority calculation)
    - `countRequests` (total, per-status, and overdue counting using a lookup table instead of an `if/else if` chain)
    - `sortEntries` (non-mutating sort by priority rank, age, and status rank)
    - `formatEntryLine` & `formatReport` (summary header and entry line formatting)
  - Reduced `buildMaintenanceReport` to a concise top-level pipeline composing these four steps.
- **Benefit:**
  - Eliminated all `max-lines-per-function`, `max-statements`, and `complexity` warnings. Each step now has one clear responsibility, is easy to read and test in isolation, and avoids mutating intermediate arrays.

### RF-03 — Hard-Coded Policy Values & Magic Numbers

- **Code Smell & Exact Lines:**
  - `src/format.js` line 9 (`3600000`)
  - `src/week.js` line 13 (`3600000`, `24`)
  - `src/report.js` lines 4–26 (`statusRank`, `statusLabel` strings), line 68 (`72`), line 70 (`24`), line 79 (`3`, `2`, `1`), and lines 66–73 / 98–102 (hard-coded priority/status/impact strings)
- **Refactor Applied (commit `bc2c0a7`):**
  - Created `src/policy.js` to centralize all domain constants and mappings: `MS_PER_HOUR`, `OVERDUE_HOURS`, `HIGH_PRIORITY_AGE_HOURS`, `MEDIUM_PRIORITY_AGE_HOURS`, `PRIORITY_LABELS`, `PRIORITY_RANK`, `STATUS_RANK`, `STATUS_LABELS`, and `IMPACT_LEVELS`.
  - Updated `src/format.js`, `src/week.js`, and `src/report.js` to import these constants, replacing the `statusLabel` branching ladder with a direct `STATUS_LABELS` lookup and replacing the nested priority rank ternary with `PRIORITY_RANK[priority]`.
- **Benefit:**
  - Eliminated all 5 remaining `no-magic-numbers` ESLint warnings. Business rules (SLA thresholds, ranks, and display labels) are now self-documenting and can be changed in one module without hunting across multiple files.

### RF-04 — Unclear Identifiers & Inline Priority Branching

- **Code Smell & Exact Lines:**
  - `src/report.js` lines 12 (`st`), 33 (`d`), 34 (`n`), 65–74 (`x` and multi-branch inline priority conditions), plus generic `item` and `age` variables.
  - `src/week.js` lines 6–7 (`a`, `b` — already removed in RF-01).
- **Refactor Applied (commit `66eee44`):**
  - Renamed cryptic identifiers to domain-specific names: `d` → `reportEntries` / `sortedEntries`, `n` → `totalCount`, `x` → `priority`, `st` → `status`, `item` → `request` / `entry`, `age` → `ageHours`, `overdue` → `overdueCount`.
  - Extracted named priority predicates `isHighPriority(request, ageHours)` and `isMediumPriority(request, ageHours)` and simplified `determinePriority` to clean early returns.
- **Benefit:**
  - Makes the business rules read directly like plain English ("if high priority return HIGH, if medium priority return MEDIUM, otherwise LOW") and removes cognitive overhead from single-letter variable names.

---

## 3. Final Verification & Repository Evidence

- **ESLint (`evidence/after-lint.txt`):** **0 errors, 0 warnings** (down from 9 warnings).
- **Automated Tests (`evidence/after-test.txt`):** **4/4 tests passing** (`npm test` verified after every single refactor commit).
- **CLI Output Comparison (`evidence/before-cli.txt` vs `evidence/after-cli.txt`):** **Exact match** (`Compare-Object` reported zero differences — observable behavior is 100% preserved).
- **Commit History (`refactor/code-improvement`):**
  - `b7586c9` — `docs: record baseline lint, test, and CLI evidence`
  - `8cfdb76` — `refactor(RF-01): reuse shared hoursSince date helper in isOverdueFor`
  - `d307be1` — `refactor(RF-02): split buildMaintenanceReport into counting, priority, sorting, and formatting steps`
  - `bc2c0a7` — `refactor(RF-03): move thresholds, ranks, and labels into src/policy.js`
  - `66eee44` — `refactor(RF-04): use domain names and named priority predicates`
- **GitHub Pull Request & Screenshots:**
  - Pull Request: https://github.com/smasr7/fse_assignment6/pull/1 (`refactor/code-improvement` → `main`)
  - Screenshots saved in `evidence/github-pr.png` (PR overview) and `evidence/github-commits.png` (commit history).
