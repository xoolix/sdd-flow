# Technical Plan

## Domain analysis summary
CLI MEDIUM · Orchestration skills MEDIUM · artifact contracts SMALL · Test suite MEDIUM → **MEDIUM**: sequential slices, all additive.

## Current state
- No `AGENTS.md`, no marker helper; insertion: tails of `cmd_init` (:169-337) / `cmd_update` (:341-531); no copy-mode branch.
- `tree_digest()` (:1236-1248) = digest precedent. `cmd_doctor`:643 hardcodes `is_core_skill || architecture-map`; `CORE_SKILLS` (:11) is the wrong set (AC5 trap).
- `skill-map.md` read-only, 2 columns (CLAUDE.md:191-199); sdd-next Step 2b (:72) reads the registry; sdd-auto Step 1b (:38) delegates by reference; its Final Summary (:175-189) lacks `Risks`.

## Proposed design — six pinned decisions
| # | Decision | Rationale |
|---|---|---|
| D1 | Exit **0** fresh / no skills, **1** stale, **2** usage | Mirrors `verify-archive` (:1510: 1 = check verdict); no-skills = 0 per spec. |
| D2 | `skill-map.md` gains a 3rd column `Source`: `auto` on generated rows, empty on human ones | Keeps `applies-to` parseable and hand-editable; old 2-column tables still read as human rows. |
| D3 | sdd-auto Step 1b keeps its reference sentence **and** carries the clause verbatim | The byte-identical block is what the T007-style pin (tests:4050-4104) holds. |
| D4 | Seal = one HTML comment in the registry header, `<!-- sdd:registry-fingerprint v1 <skill>:<blob-sha>,… -->`, `LC_ALL=C sort`ed, SHAs via `git hash-object`; **build-registry obtains the line by running `sdd registry-check --seal`** (print mode, exit 0) and pastes it verbatim | Per-file SHAs let exit 1 name differences (AC3); `write-tree` is opaque. Grammar lives only in the CLI (ADR 0003). |
| D5 | New `is_excluded_skill()` = `is_core_skill "$1" \|\| [ "$1" = architecture-map ]`, shared by `cmd_doctor` and `cmd_registry_check` | Parsing build-registry's prose mis-extracts silently on a reformat → perpetual false-stale, no error. |
| D6 | Markers `<!-- sdd:skills:start -->`/`<!-- sdd:skills:end -->`; body = registry pointer + canonical-skills note + regenerate hint. `write_managed_section <file> <start> <end> <content>`: create-if-absent, replace-between, append-if-none (awk range + `mv`); start without end → untouched + warn | Byte-idempotent: run 2 finds run 1's markers; same path in copy mode. |

## Touched areas
| Module / path | Change |
|---|---|
| `bin/sdd` helpers `is_excluded_skill()`, `write_managed_section()` | D5 predicate; D6 marker merge |
| `bin/sdd` `cmd_init` (:169-337), `cmd_update` (:341-531) | Write the `AGENTS.md` section |
| `bin/sdd` `cmd_registry_check()` (new) + dispatch (:1932) + usage (:108-118) | Recompute, diff against seal, exit 0/1/2; `--seal` prints the seal line |
| `bin/sdd` `cmd_doctor` (:643) | Use `is_excluded_skill`; +2 warns (section absent, stale registry) |
| `.claude/skills/build-registry/SKILL.md` | Step 4.5 (auto rows) + seal via `--seal` in the step-5 template |
| sdd-next Step 2b (:72); sdd-auto Step 1b (:38) + Final Summary (:175-189) | Verbatim clause in both; `**Risks**:` line |
| `.claude/CLAUDE.md` (:164-172, :191-199) | +3 "How it works" items; 3-column table + `auto` sentence |
| `tests/sdd.test.js` | New cases (below) |

## Data flow
1. `sdd init`/`update` → `write_managed_section` → `AGENTS.md`; bytes outside markers untouched.
2. `/build-registry` → scan minus `is_excluded_skill` → distill → step 4.5 auto rows (prune deleted) → step 5 registry + seal.
3. `sdd registry-check` → same set → per-file `git hash-object` → sorted list vs seal → 0, else 1 naming differences.
4. Step 2b/1b run it once per run; stale warns + one `Risks` line, never blocks.

## Migration / rollout
No migration; projects get the section on next `sdd update`. Pre-027 registries lack a seal → stale, warn-only, cleared by one `/build-registry`. Revert drops the section.

## Observability
N/A — exit codes, stderr file list and two doctor warns are the whole surface.

## Test strategy
- **Unit** (fixtures :9-23, :220-240): `update` ×2 → `AGENTS.md` byte-identical (AC1); markerless content preserved + section appended; absent → created.
- **Integration**: fresh → 0 ×2; mutated/added/removed file → 1 naming it (`sddFail()`:46-53); `architecture-map` seeded → 0 (AC5); registry absent with skills → 1; no skills → 0; `--seal` output matches the sealed line.
- **Prose pins**: identical clause in both orchestrators; `--seal` cited in build-registry; `**Risks**:` present; :3332-3346 green.
- **Invariants (AC7)**: pure shell (comments included), retired-literal sweep 0 (`docs/adr/` out of scope), `CORE_SKILLS` one line, suite green (223 + new).

## Risks and mitigations
| Risk | Mitigation |
|---|---|
| Exclusion set drifts between prose and CLI | D5 helper + pin test asserting both agree |
| Malformed marker pair could eat user content | Untouched + warn; append only when neither marker exists |
| Seal line grows with many skills | One machine-only comment; only `registry-check` parses it |
| Seal grammar drifts between build-registry prose and CLI | `--seal` print mode: single source; the agent pastes, never computes |
| `auto` column breaks build-registry's step-4 read | Reader uses columns 1–2 only |

## Open questions
None — the spec's open question (ignore-set source) is pinned by D5.
