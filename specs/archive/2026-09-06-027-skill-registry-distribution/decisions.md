# Decisions

## JUDGMENT-DAY-HIGH — 027-skill-registry-distribution

| # | Severity | Category | Evidence | Description | Suggested Action |
|---|----------|----------|----------|-------------|------------------|
| 1 | high | edge-case | `bin/sdd:128-150` (`write_managed_section`); REPRODUCIDO con harness vivo: `start...OLD-A...start...OLD-B...end` → exit 0 y reescribe a `start...NEW...start...NEW...end` — ambas secciones viejas reemplazadas por dos copias, sin warning | `has_start`/`has_end` usan `grep -qF` (presencia, no conteo), así que dos markers de start + un end NO caen en el guard de malformado (que solo detecta start-sin-end); el awk re-dispara la regla `$0==start` por cada línea start, imprime el contenido una vez por marker y se traga lo que hay entre el primer y el segundo start. AGENTS.md es un archivo commiteado y compartido — un start duplicado es exactamente la forma de una mala resolución de merge. Contradice el "lo del usuario queda byte-idéntico" de AC1, en silencio (exit 0). D6 solo modeló 4 estados; "múltiples start" nunca estuvo en el modelo — la mitigación del plan es incompleta por omisión. | Contar ocurrencias (`grep -cF`): cualquier conteo distinto de exactamente 1 start y 1 end → mismo camino untouched+warn+return 1 del caso existente. Tests de regresión para start duplicado (y end duplicado). |
| 2 | medium | edge-case | `bin/sdd:112-153`; REPRODUCIDO: AGENTS.md con CRLF y ambos markers queda COMPLETAMENTE intacto (sigue OLD CONTENT), exit 0, sin warning | `grep -qF` (substring, tolera `\r` final) reporta true y rutea a la rama awk-replace — pero `$0 == start` es comparación exacta y el `$0` de una línea CRLF incluye el `\r`, así que nunca matchea. La sección queda congelada para siempre: cada `sdd update` futuro es un no-op silencioso, indetectable por el test de idempotencia de AC1 (un archivo congelado ES byte-idéntico entre corridas, por la razón equivocada). | Normalizar line endings antes de comparar (tr -d '\r' en copia scratch, o `sub(/\r$/,"")` en awk), o detectar CRLF y rutear al camino untouched+warn. Test de regresión CRLF. |
| 3 | medium | undocumented-assumption | `sdd-next/SKILL.md:197-201` vs `:220-229` vs la cláusula de T004 (`:72,82`) | La cláusula promete que la nota de stale "carries one line into the final envelope's Risks field" — coherente en sdd-auto (Step 3 posee el Final Summary con el campo Risks que T004 agregó), pero sdd-next no tiene envelope propio del orquestador: su Step 6 re-muestra el envelope del sub-agente lanzado, que no sabe nada del registry-check del Step 2b; y la rama BLOCKED-JUDGMENT-DAY-HIGH ni siquiera rutea a Step 6. No hay mecanismo textual que lleve la nota al campo Risks en sdd-next. | (a) Step 2b de sdd-next instruye mergear su nota en el Risks del envelope que Step 6 muestra + agregar "→ go to Step 6" a la rama de bloqueo, o (b) darle a sdd-next un bloque terminal propio análogo al Step 3 de sdd-auto. |
| 4 | medium | undocumented-assumption | `CLAUDE.md:204` ("editing one makes it yours") vs `build-registry/SKILL.md:38-48` (step 4.5) | El contrato documentado dice que editar una fila auto la protege, pero el único mecanismo real es el match literal `Source == auto` al podar: un usuario que edita solo las fases (columnas 1-2) sin blanquear `Source` "la hizo suya" según el doc, pero la fila sigue leyendo `auto` y se borra en silencio cuando el skill se elimine — perdiendo su customización. | Ajustar el doc ("blanqueá la celda Source para proteger la fila") quitando el claim implícito de "cualquier edición protege", o hacer que step 4.5 detecte filas auto modificadas y limpie el marcador. |

### Blocking Rationale
El hallazgo #1 es un bug de pérdida de contenido con falso éxito en la función exacta que la tabla de riesgos del plan decía mitigar ("Malformed marker pair could eat user content" → "Untouched + warn"); la mitigación cubre solo uno de varios estados malformados. Verificado por reproducción directa, no inferido.

Source: sdd-judge, review-feature phase
Date: 2026-09-05

[2026-09-06T14:07:19Z] Cross-Review (re-review): skipped — cross-agent failure: codex broker colgado otra vez (dos intentos con bail temprano — 4min + 90s — cero output, exit 143; checks de plugin/registro todos OK, es el runtime de codex, no configuración). Tercera vez esta semana; el veredicto consolidó con reviewer + judge.

## JUDGMENT-DAY — 027-skill-registry-distribution (re-review)

| # | Severity | Category | Evidence | Description | Suggested Action |
|---|----------|----------|----------|-------------|------------------|
| 1 | medium | edge-case | `bin/sdd:136-137` (count guard de `write_managed_section`); REPRODUCIDO: un par de markers válido + una línea de prosa que solo MENCIONA el texto del marker → `start_count=2` → clasificado malformado → sección congelada, exit 1, warn | `grep -cF` cuenta líneas que *contienen* el texto, no líneas *iguales* — prosa del usuario documentando el marker (plausible en un AGENTS.md commiteado) dispara el guard pensado para duplicados reales. El check de doctor (`bin/sdd:812`) usa el mismo substring `grep -qF` y sigue reportando "present" aunque los updates queden trabados — no hay señal durable más allá del warn único del momento. Byproduct directo del fix de T007 (el check de presencia viejo dejaba pasar esta forma al replace exacto, que funcionaba). | Reemplazar el conteo substring por conteo de líneas exactas usando la misma comparación CRLF-stripped que la rama replace del awk (unificar semánticas de conteo y reemplazo). Test de regresión: par real + prosa mencionando el marker → replace normal exit 0. |

Reviewer (re-review): PASS, 27/27 filas (AC1-AC7 + los 4 cierres verificados). Judge: PASS WITH WARNINGS — los cuatro hallazgos originales confirmados cerrados por reproducción directa; el medium nuevo queda registrado acá, no bloqueante.

Source: sdd-judge, review-feature phase (re-review)
Date: 2026-09-06

[2026-09-06T13:39:26Z] JUDGMENT-DAY-HIGH RESOLUTION: el usuario decidió cerrar los CUATRO hallazgos ("cerra los cuatro"). T007 cierra #1 (conteo de markers con grep -cF, cualquier conteo ≠ 1+1 → untouched+warn+nonzero) y #2 (manejo honesto de CRLF — normalizar \r en la comparación awk o rutear a untouched+warn, a decidir por el implementador y registrar acá). T008 cierra #3 (sdd-next Step 2b mergea su nota de stale en el Risks del envelope que Step 6 muestra + routing "→ go to Step 6" en la rama de bloqueo) y #4 (contrato honesto del prune: solo blanquear la celda Source protege una fila customizada — CLAUDE.md + build-registry step 4.5). Re-review completo requerido tras los fixes.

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

## Simplify: 2026-09-05 — /simplify-code
- **Files simplified**: none (zero-edit pass)
- **Changes**: Scope resolved to `bin/sdd` only (base `integration/sdd-020-021`, merge-base `f41d54d`; the other 11 changed paths — `.claude/CLAUDE.md`, three `SKILL.md` files, six `specs/027-skill-registry-distribution/*.md` files, `tests/sdd.test.js` — were excluded as SDD artifacts/tests per the exclusion filters). Reviewed T001-T005's `bin/sdd` additions in full: `is_excluded_skill`, `write_managed_section`/`agents_md_section_content`/`write_agents_md_section`, `registry_fingerprint_lines`/`registry_seal_line`/`cmd_registry_check`, and the `cmd_doctor`/`cmd_init`/`cmd_update` call sites. No KISS/DRY/YAGNI violation found worth the risk of editing tested shell code: (1) the loop-skeleton similarity between `registry_fingerprint_lines` and `cmd_doctor`'s project-skill walk is incidental (different per-skill bodies) and bash's lack of callbacks makes extraction add indirection rather than remove it; (2) `registry_seal_line`'s manual comma-join loop could become `paste -sd, -` but that risks the tested zero-skills empty-list edge case on cross-platform `paste` (GNU vs BSD) differences; (3) `cmd_registry_check`'s three-way added/removed/changed awk diff shares only the generic `NR==FNR` idiom with commit-slice's one-directional `pre_staged` exclusion awk, not the underlying domain logic. All four `write_managed_section` branches are reachable and match its documented semantics; no dead code, no unused params.
- **Baseline**: pass (253/253 tests, 5 suites) | **Post-edit**: n/a (no edits applied, post-validation skipped per step 4.5)

[2026-09-06T13:44:19Z] T007 DECISION (CRLF handling, judgment-day finding #2): chose option (a) — normalize `\r` in the `write_managed_section` awk comparison (a scratch copy of `$0` has its trailing `\r` stripped before matching `start`/`end`) rather than option (b), detect-CRLF-and-warn. This keeps a Windows-touched `AGENTS.md`'s managed section genuinely replaceable on every `sdd update` instead of freezing it forever behind a silent no-op. The tradeoff is accepted and documented: marker lines keep whatever line ending they already had (the raw `$0`, `\r` included, is what gets printed), while the replaced content itself is written LF-only, so a CRLF-originated file ends up with mixed line endings around the managed section. This is cosmetic, not structural — every consumer of the file (git, editors, this same awk on the next run) tolerates it, and it beats routing a merely-CRLF file into the same untouched+warn path as a genuinely malformed marker pair.

### TDD-Evidence: T007
- RED: two new duplicate-marker tests failed with `expect(received).toBe(expected)` diffs showing the awk merge silently duplicating/eating content (e.g. `- OLD-A` / `- OLD-B` replaced by two copies of the new section body, exit 0, no warning); the CRLF test failed with `expect(content).not.toBe(crlf)` — the file came back byte-identical to the original CRLF input, proving the replace path was a silent no-op. Full run: "Tests: 3 failed, 219 skipped, 1 passed, 223 total"
- GREEN: all 4 new tests pass — "Tests: 219 skipped, 4 passed, 223 total"; the 5 pre-existing T001 tests stay green ("218 skipped, 5 passed, 223 total" on that filter); full suite "257 passed, 257 total" (5 suites)
- TRIANGULATE: 3 cases beyond the first (duplicate-start): duplicate-end (mirrors the guard from the other marker), CRLF-with-both-markers-gets-replaced (the honest-CRLF fix, not just the count guard), and a CRLF idempotent-second-run regression case confirming the replace path doesn't keep rewriting bytes forever

### TDD-Evidence: T008
- RED: 4 of 5 new prose-pin tests failed against the unmodified `sdd-next/SKILL.md`, `CLAUDE.md`, and `build-registry/SKILL.md` — e.g. `expect(buildRegistry).toContain("clear its \`Source\` cell")` received the full unmodified step 4.5 prune bullet with no such phrase; the pre-existing regression-guard test passed vacuously. Full filtered run: "Tests: 4 failed, 223 skipped, 1 passed, 228 total"
- GREEN: all 5 new tests pass — "Tests: 223 skipped, 5 passed, 228 total"; the T003/T004 guardrail describe blocks stay green (4/4 each); full suite "262 passed, 262 total" (5 suites, ~34s)
- TRIANGULATE: 4 cases beyond the first (Step 2b stale-note-to-Risks merge instruction, section-scoped): the BLOCKED-JUDGMENT-DAY-HIGH → Step 6 routing fix (both occurrences, exact-count assertion), CLAUDE.md's honest prune contract (new phrase present + false "editing one makes it yours" claim gone), build-registry step 4.5's mirrored honest contract, and a regression guard re-asserting T004's byte-identical clause plus all four T003 prune-rule substrings — each exercising a distinct file/section

## Simplify: 2026-09-06 — /simplify-code
- **Files simplified**: none (zero-edit pass)
- **Changes**: Scope resolved to `bin/sdd` only (base `integration/sdd-020-021`, merge-base `f41d54d`; `.claude/CLAUDE.md`, three `SKILL.md` files, six `specs/027-skill-registry-distribution/*.md` files, and `tests/sdd.test.js` excluded per the exclusion filters — SDD artifacts/tests). Reviewed the full delta to `bin/sdd` since the prior zero-edit pass (`git diff 5342618..HEAD -- bin/sdd`): T007's rework of `write_managed_section` is the only change — the presence-based `has_start`/`has_end` guard became a count-based three-way branch (0/0 append, 1/1 replace, else malformed), and the awk replace path gained a CRLF-safe comparison (`cmp = $0; sub(/\r$/, "", cmp)`). Both branches are minimal and map 1:1 onto the documented state machine in the function's header comment; the CRLF strip can't be simplified further without reintroducing judgment-day finding #2. The two `grep -cF ... | tr -d '[:space:]'` calls are technically redundant (empirically verified: `grep -c` on a single file never emits whitespace beyond the trailing newline, which command substitution already strips) but match an existing defensive idiom already used elsewhere in `bin/sdd` for reading string values (the `.parent-branch` sidecar read); editing adversarially-hardened, freshly-re-reviewed marker-merge logic for a cosmetic no-op was judged not worth the risk, consistent with the prior pass's bar for this same file. No dead code, unused params, or duplicated logic found in the changed region.
- **Baseline**: pass (262/262 tests, 5 suites) | **Post-edit**: n/a (no edits applied, post-validation skipped per step 4.5)


## Verification correction — 2026-09-14

El archivo se había archivado con un PASS registrado pero todos los AC sin marcar.
Se reconcilia ahora el checklist contra la revalidación de esta corrección, sin
reescribir el registro histórico. Los cambios actuales quedan sin commitear por
instrucción del usuario.

- Los markers invertidos perdían contenido: se validan líneas exactas, unicidad y
  orden antes de escribir. Se preservan CRLF, texto exterior y ausencia de newline final.
- El sello omitía skill-map.md y aceptaba eliminar la última skill sin reconstruir:
  ahora ambos cambios invalidan el registry.
- Codex recibe adapters descubribles en .agents/skills y traducción explícita de
  herramientas/agentes/modelos; los cuerpos siguen siendo compartidos con Claude.
- `acceptance-check` exige checklist completo y evidencia por criterio. `state-write`
  no emite un recibo PASS/PASS-WITH-WARNINGS si falla este gate. Archive vuelve a
  verificarlo antes de mover archivos. La evidencia textual sigue requiriendo revisión.

## Acceptance Evidence

- AC1: `tests/review-regressions.test.js` y la suite de instalación en `tests/sdd.test.js`: pares malformados, CRLF, menciones en prosa, idempotencia y preservación del contenido exterior verificados con archivos reales.
- AC2: `scripts/smoke-runtimes.js codex` y `claude`: build-registry y registry-maintenance reales pasaron; fila auto creada, mapeo personalizado preservado, fila auto obsoleta podada y fila humana preservada. La rama applies-to conserva además su contrato estático en la suite existente.
- AC3: `tests/review-regressions.test.js`: agregar/cambiar/eliminar skill-map y eliminar la última skill producen stale; reconstruir el sello vacío vuelve a fresh. La suite existente cubre cambios/add/remove de SKILL.md. Los smoke de Codex y Claude validaron el sello producido por el agente.
- AC4: smoke ampliado en Codex y Claude: un cambio de skill-map produjo stale; sdd-next terminó implementación con tests verdes y propagó stale al Risks del resultado final. sdd-auto conserva cobertura estática, no ejecución completa con modelo.
- AC5: suite `tests/sdd.test.js` conserva las pruebas de exclusión de architecture-map y core skills; pasaron.
- AC6: tests de doctor existentes y `tests/review-regressions.test.js` verifican advertencias por registry stale, sección gestionada inválida y adapter Codex ausente; pasaron.
- AC7: `npm test -- --runInBand`: suite completa pasó tras las correcciones; el CLI sigue siendo Bash sin dependencia nueva. Los totales finales y pruebas de runtimes se registran en docs/validation-sdd-runtimes.md.
