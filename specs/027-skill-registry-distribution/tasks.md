# Tasks

<!-- Vertical slices, not horizontal layer chores.
     Each checkbox line is parsed by downstream skills; keep IDs stable. -->

## Execution order

### 1. Foundation

- [x] **T001 [AFK] AGENTS.md managed section (init/update)**: marker-merge helper + byte-idempotent AGENTS.md section from `cmd_init`/`cmd_update`.
  - blocked_by: none
  - verifies: AC1
  - touches: bin/sdd (cmd_init, cmd_update, new merge helper), tests/sdd.test.js
  - type: feat

- [x] **T002 [AFK] `sdd registry-check` + shared exclusion helper**: `cmd_registry_check` (+`--seal` print mode), per-file `git hash-object` fingerprint vs sealed line; shared `is_excluded_skill` helper (doctor refactor) so architecture-map never false-stales.
  - blocked_by: none
  - verifies: AC3, AC5
  - touches: bin/sdd (cmd_registry_check, dispatch, usage, shared exclusion helper, cmd_doctor refactor), tests/sdd.test.js
  - type: feat

### 2. Core implementation

- [x] **T003 [AFK] build-registry: skill-map auto-rows + fingerprint seal**: build-registry step 4.5 writes `Source: auto` rows (append-only, prune deleted, skip applies-to); step 5 pastes the `--seal` output verbatim; CLAUDE.md skill-map section updated.
  - blocked_by: none
  - verifies: AC2, AC3
  - touches: .claude/skills/build-registry/SKILL.md, .claude/CLAUDE.md (skill-map.md format note), tests/sdd.test.js (prose pins)
  - type: feat

- [x] **T004 [AFK] Orchestrator registry-check clause + sdd-auto Risks field**: identical registry-check clause in sdd-next Step 2b + sdd-auto Step 1b (warn-only, Risks line); `**Risks**:` field added to sdd-auto's Final Summary.
  - blocked_by: T002
  - verifies: AC4
  - touches: .claude/skills/sdd-next/SKILL.md, .claude/skills/sdd-auto/SKILL.md, tests/sdd.test.js (identical-clause pin, T007-style)
  - type: feat

- [x] **T005 [AFK] `sdd doctor` +2 warnings**: doctor warns: AGENTS.md section absent; registry stale (via registry-check probe).
  - blocked_by: T001, T002
  - verifies: AC6
  - touches: bin/sdd (cmd_doctor), tests/sdd.test.js
  - type: feat

### 3. Validation

- [x] **T006 [AFK] Docs sync + full-suite purity pass**: CLAUDE.md How-it-works +3 items; invariant sweep + full suite green.
  - blocked_by: T001, T002, T003, T004, T005
  - verifies: AC7
  - touches: .claude/CLAUDE.md, tests/sdd.test.js
  - type: docs

### 4. Judgment-day fixes

- [x] **T007 [AFK] Marker-merge hardening**: `write_managed_section` counts marker occurrences (`grep -cF`) — any count other than exactly one start + one end → untouched + warn + nonzero, same path as start-without-end; handle CRLF honestly (normalize `\r` in the awk comparison so the replace works, or detect CRLF and route to untouched+warn — pick one, record in decisions.md). Regression tests: duplicate-start, duplicate-end, CRLF file no longer silently frozen.
  - blocked_by: none
  - verifies: judge-high-1, judge-med-2
  - touches: cli, tests
  - type: fix

- [ ] **T008 [AFK] Stale-note landing + auto-row protection contract**: sdd-next Step 2b instructs merging its stale note into the Risks line of the envelope Step 6 displays, and the blocked branch gains "→ go to Step 6" routing (judge-med-3); the auto-row prune contract gets honest — CLAUDE.md + build-registry step 4.5 say explicitly that only clearing the `Source` cell protects a customized row (judge-med-4). Prose pins updated.
  - blocked_by: none
  - verifies: judge-med-3, judge-med-4
  - touches: orchestration, skills, docs, tests
  - type: fix

## Notes
- No `[HITL]` tasks — intake and the Discovery Checkpoint resolved every open decision.
- Update `decisions.md` if the plan changes.
