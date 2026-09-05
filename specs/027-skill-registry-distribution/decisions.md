# Decisions

[2026-09-05T14:16:00Z] PLAN-AMENDMENT (orquestador, post cross-check): el designer falló (error de runtime) DESPUÉS de escribir plan.md completo — sin relanzamiento. El cross-check plan↔tasks encontró tres defectos (octava feature consecutiva con exactamente tres): notación del marcador auto (tasks decía "(auto)", el plan pinó columna `Source: auto` — alineado a D2), T002 citaba "tree_digest-style" contra el `git hash-object` por archivo de D4 (alineado), y drift latente de la gramática del sello entre la prosa de build-registry y la CLI — cerrado enmendando D4: `sdd registry-check --seal` IMPRIME la línea exacta y build-registry la pega verbatim (la gramática vive solo en la CLI, ADR 0003; ningún agente ensambla hashes a mano).

[2026-09-05T14:07:26Z] DISCOVERY-ACCEPTED: agregar `**Risks**:` al template de Final Summary de sdd-auto como parte de AC4 (cambio aditivo; sdd-next no necesita cambio — su Step 6 ya muestra el envelope de fase con Risks nativo). Hallazgo high del Discovery Checkpoint de /plan-feature; el resto de los hallazgos (medium/low) quedan como contexto inyectado al diseño vía discovery.md.

[2026-09-05T14:26:13Z] implemented-by: claude

## TDD-Evidence

### TDD-Evidence: T001
- RED: `expect(fs.existsSync(agentsPath)).toBe(true)` — Expected: true, Received: false (AGENTS.md didn't exist before `write_agents_md_section` was wired into `cmd_update`)
- GREEN: all 5 new tests pass — "Tests: 190 skipped, 5 passed, 195 total"; full suite "228 passed, 228 total"
- TRIANGULATE: 4 cases beyond the first (create-from-absent): append-preserving-user-bytes, idempotent double-run byte-identical, malformed start-without-end left untouched + warned, `sdd init` also writes the section — 5 total, each exercising a distinct branch of `write_managed_section`
