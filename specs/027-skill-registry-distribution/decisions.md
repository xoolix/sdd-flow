# Decisions

[2026-09-05T14:16:00Z] PLAN-AMENDMENT (orquestador, post cross-check): el designer falló (error de runtime) DESPUÉS de escribir plan.md completo — sin relanzamiento. El cross-check plan↔tasks encontró tres defectos (octava feature consecutiva con exactamente tres): notación del marcador auto (tasks decía "(auto)", el plan pinó columna `Source: auto` — alineado a D2), T002 citaba "tree_digest-style" contra el `git hash-object` por archivo de D4 (alineado), y drift latente de la gramática del sello entre la prosa de build-registry y la CLI — cerrado enmendando D4: `sdd registry-check --seal` IMPRIME la línea exacta y build-registry la pega verbatim (la gramática vive solo en la CLI, ADR 0003; ningún agente ensambla hashes a mano).

[2026-09-05T14:07:26Z] DISCOVERY-ACCEPTED: agregar `**Risks**:` al template de Final Summary de sdd-auto como parte de AC4 (cambio aditivo; sdd-next no necesita cambio — su Step 6 ya muestra el envelope de fase con Risks nativo). Hallazgo high del Discovery Checkpoint de /plan-feature; el resto de los hallazgos (medium/low) quedan como contexto inyectado al diseño vía discovery.md.

[2026-09-05T14:26:13Z] implemented-by: claude

## TDD-Evidence

### TDD-Evidence: T001
- RED: `expect(fs.existsSync(agentsPath)).toBe(true)` — Expected: true, Received: false (AGENTS.md didn't exist before `write_agents_md_section` was wired into `cmd_update`)
- GREEN: all 5 new tests pass — "Tests: 190 skipped, 5 passed, 195 total"; full suite "228 passed, 228 total"
- TRIANGULATE: 4 cases beyond the first (create-from-absent): append-preserving-user-bytes, idempotent double-run byte-identical, malformed start-without-end left untouched + warned, `sdd init` also writes the section — 5 total, each exercising a distinct branch of `write_managed_section`

### TDD-Evidence: T002
- RED: `Command failed: bin/sdd registry-check --seal` — "✖ Unknown command: registry-check" (7 of 9 new tests failed loudly before `cmd_registry_check` existed; 2 incidentally passed on the top-level dispatch's own exit-1 "unknown command" path, not the real behavior)
- GREEN: all 9 new tests pass — "Tests: 195 skipped, 9 passed, 204 total"; full suite "237 passed, 237 total"
- TRIANGULATE: 8 cases beyond the first (fresh, exit 0 twice): mutated-byte (changed), added skill dir, removed skill dir, architecture-map present + fresh (AC5 false-stale trap), registry file absent, registry present with no seal line, zero project skills (exit 0 + note), `--seal` determinism across two calls plus the zero-skills empty-list shape — 9 total, each exercising a distinct branch of `cmd_registry_check`/`registry_fingerprint_lines`/`registry_seal_line`

### TDD-Evidence: T003
- RED: 4 new prose-pin tests run against the unmodified `build-registry/SKILL.md` and `CLAUDE.md` all failed on `expect(received).toContain(expected)` (e.g. `claudeMd` missing `"| Skill | applies-to | Source |"`) — "Tests: 4 failed, 204 skipped, 208 total"
- GREEN: all 4 new tests pass — "Tests: 204 skipped, 4 passed, 208 total"; full suite "242 passed, 242 total"; the pre-existing "build-registry ignores every core skill" pin (tests:3332-3346) and `documented-cli-usage.test.js`'s new `` `sdd registry-check --seal` `` candidate both stay green
- TRIANGULATE: 3 cases beyond the first (step 4.5 generation rules — 3-column header, skip-`applies-to`, never-edit-existing-row): the prune rule (`auto` rows of deleted skills vs. a missing `Source` cell reading as human), the step-5 seal instruction (`sdd registry-check --seal` pasted verbatim), and CLAUDE.md's `Source` column + auto-row-lifecycle sentence — each pinning prose in a different file/section

### TDD-Evidence: T004
- RED: 3 of 4 new prose-pin tests run against the unmodified `sdd-next/SKILL.md` and `sdd-auto/SKILL.md` failed on `expect(received).toContain(expected)` (e.g. missing the registry-check clause, missing `**Risks**:` in the Final Summary template) — "Tests: 3 failed, 208 skipped, 1 passed, 212 total"
- GREEN: all 4 new tests pass — "Tests: 208 skipped, 4 passed, 212 total"; full suite "246 passed, 246 total"; `documented-cli-usage.test.js` stayed at 18/18 passed (the bare `sdd registry-check` mention is 2 tokens, correctly excluded as a name-mention, not executed)
- TRIANGULATE: 3 cases beyond the first (verbatim presence in both files): section-scoped heading-to-heading slicing (Step 2b→Step 3 in sdd-next, Step 1b→Step 2 in sdd-auto), the Final Summary template's new `**Risks**` field ordered after `**Next**`, and a regression guard that the pre-existing Step 2b/1b sentences survive byte-identical — each exercising a distinct facet of the change

### TDD-Evidence: T005
- RED: 2 of 3 new doctor tests failed against the unmodified `cmd_doctor` — `expect(result.stdout).toContain("managed skill-routing section — MISSING")` and `expect(result.stdout).toContain("skill-registry.md is stale")` both failed with `Received string` showing neither new section in doctor's output — "Tests: 2 failed, 212 skipped, 1 passed, 215 total"
- GREEN: all 3 new tests pass — "Tests: 212 skipped, 3 passed, 215 total"; full suite "249 passed, 249 total"
- TRIANGULATE: 2 cases beyond the first (AGENTS.md section absent warns): update-run-with-no-project-skills fires neither new warn (negative case, passed vacuously pre-implementation, confirmed non-regressing post-implementation), and a sealed registry mutated post-seal fires the stale warn via the shared `cmd_registry_check` exit-code probe — each exercising a distinct branch of the two new checks

### TDD-Evidence: T006
- RED: 3 of 4 new prose-pin tests run against the unmodified `.claude/CLAUDE.md` failed on `expect(received).toContain(expected)` (e.g. `expect(claudeMd).toContain("They first run \`sdd registry-check\`")` — item didn't exist yet); the 4th (regression guard) passed vacuously since the pre-existing items were already present — "Tests: 3 failed, 249 skipped, 1 passed, 253 total"
- GREEN: all 4 new tests pass — "Tests: 249 skipped, 4 passed, 253 total"; full suite "253 passed, 253 total"; invariant sweep re-confirmed post-edit (`bin/sdd` untouched, node/npx/src grep 0, retired `auto-commit: off` literal 0 hits across bin/ .claude/ .specify/ tests/, `CORE_SKILLS=` one line)
- TRIANGULATE: 3 cases beyond the first (the fingerprint-seal item): the skill-map auto-rows item and the pre-inject registry-check item, each pinning a distinct new "How it works" sentence, plus a regression guard confirming the pre-existing items (compact-rules injection wording, `## Project Standards (auto-resolved)`, "never read original skill files") survive byte-for-byte — 4 total, each exercising a different sentence/facet of the numbered list
