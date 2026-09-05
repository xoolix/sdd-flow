# Tasks

<!-- Vertical slices, not horizontal layer chores.
     Each checkbox line is parsed by downstream skills; keep IDs stable. -->

## Execution order

### 1. Foundation

- [x] **T001 [AFK] AGENTS.md managed section (init/update)**: add a marker-merge helper in `bin/sdd` and call it from `cmd_init`/`cmd_update` to create-or-replace a byte-idempotent AGENTS.md section pointing at `skill-registry.md`; append if no markers exist, create the file if absent, leave everything outside the markers byte-identical across reruns.
  - blocked_by: none
  - verifies: AC1
  - touches: bin/sdd (cmd_init, cmd_update, new merge helper), tests/sdd.test.js
  - type: feat

- [x] **T002 [AFK] `sdd registry-check` + shared exclusion helper**: add `cmd_registry_check` (dispatch case + usage entry) that recomputes the content fingerprint (per-file `git hash-object`, plan.md D4) and compares it to the registry's sealed line; includes a `--seal` print mode emitting that exact line — exit 0 fresh, non-zero naming the changed files, exit 0 with a note when no project skills exist. Extract cmd_doctor's `is_core_skill || architecture-map` check (bin/sdd:643) into a shared exclusion helper reused by registry-check so architecture-map never triggers false-stale.
  - blocked_by: none
  - verifies: AC3, AC5
  - touches: bin/sdd (cmd_registry_check, dispatch, usage, shared exclusion helper, cmd_doctor refactor), tests/sdd.test.js
  - type: feat

### 2. Core implementation

- [x] **T003 [AFK] build-registry: skill-map auto-rows + fingerprint seal**: new step 4.5 in build-registry/SKILL.md writes rows marked `auto` in the new `Source` column (plan.md D2) for skills with no `applies-to` and no existing row, never edits existing rows, prunes auto rows for deleted skills, skips skills with `applies-to`. Step 5's template gains the seal line obtained by running `sdd registry-check --seal` and pasting it verbatim.
  - blocked_by: none
  - verifies: AC2, AC3
  - touches: .claude/skills/build-registry/SKILL.md, .claude/CLAUDE.md (skill-map.md format note), tests/sdd.test.js (prose pins)
  - type: feat

- [ ] **T004 [AFK] Orchestrator registry-check clause + sdd-auto Risks field**: add an identical clause to sdd-next Step 2b and sdd-auto Step 1b — on registry load, run `sdd registry-check`; stale → one warning per run plus a `**Risks**` line in the final envelope, never blocking. Add the missing `**Risks**` field to sdd-auto's Final Summary template (Step 3) so AC4 has somewhere to land the line.
  - blocked_by: T002
  - verifies: AC4
  - touches: .claude/skills/sdd-next/SKILL.md, .claude/skills/sdd-auto/SKILL.md, tests/sdd.test.js (identical-clause pin, T007-style)
  - type: feat

- [ ] **T005 [AFK] `sdd doctor` +2 warnings**: warn when the AGENTS.md managed section is absent and when `sdd registry-check` reports stale, reusing the shared exclusion helper from T002.
  - blocked_by: T001, T002
  - verifies: AC6
  - touches: bin/sdd (cmd_doctor), tests/sdd.test.js
  - type: feat

### 3. Validation

- [ ] **T006 [AFK] Docs sync + full-suite purity pass**: CLAUDE.md "How it works" gains 3 items (skill-map auto-write, seal, registry-check) plus a sentence in the skill-map.md section on the `Source: auto` column; confirm bin/sdd stays pure shell (0 non-shell literals removed, titles included) and the full suite (223 existing + new) is green.
  - blocked_by: T001, T002, T003, T004, T005
  - verifies: AC7
  - touches: .claude/CLAUDE.md, tests/sdd.test.js
  - type: docs

## Notes
- No `[HITL]` tasks — intake and the Discovery Checkpoint resolved every open decision.
- Update `decisions.md` if the plan changes.
