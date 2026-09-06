# Discovery Report
status: findings-present

## High-impact findings
- [edge-case] El template de Final Summary de sdd-auto (SKILL.md:175-189) NO tiene campo `Risks` hoy, y AC4 exige "stale → warning + línea en Risks del envelope final". Implementar AC4 requiere agregar una línea `**Risks**:` al template de sdd-auto (cambio aditivo, sin campo equivalente donde anclar el warning once-per-run si no se agrega). sdd-next no necesita cambio: su Step 6 ya muestra el envelope de fase, que trae Risks nativo. [impact: high]

## Other findings
- [edge-case] No existe helper de merge por markers en bin/sdd — se escribe de cero; puntos de inserción: fin de cmd_init (:169-337) y fin de cmd_update (:341-531). AGENTS.md no branchea por is_copy_install (archivo plano commiteado). [impact: low]
- [edge-case] tree_digest() (:1236-1248) usa índice git scratch + git write-tree; registry-check lo adapta con pathspec include-only o git hash-object por archivo — pure-git, bash 3.2 safe. [impact: low]
- [edge-case] Trampa AC5 con precedente shipping: cmd_doctor:643 ya hardcodea `is_core_skill || architecture-map` — extraer helper de exclusión compartido doctor+registry-check; NO parsear la prosa de build-registry (mis-extract silencioso en un reformat → falso-stale sin error). [impact: medium]
- [edge-case] Contadores nuevos con la forma defensiva `: $((x++))` (cmd_update la usa; cmd_doctor usa la bare, verificada no-rota en bash 3.2.57). [impact: low]
- [edge-case] Taxonomía de exit codes de registry-check: exploradores discrepan (0/1/2 estilo verify-archive vs stale=3/nunca-1); AMBAS son harness-safe — documented-cli-usage solo auto-ejecuta invocaciones de ≥3 tokens (el bare `sdd registry-check` queda excluido como domain-vocab) y su fixture no tiene .claude/skills. El spec solo pinea exit ≠ 0; decide el designer. [impact: medium]
- [edge-case] build-registry: skill-map write = nuevo step 4.5 (entre mapping y registry write); sello = tercera línea de comentario HTML en el header del template del registry, sin cache file. [impact: low]
- [edge-case] skill-map.md documentado como tabla de 2 columnas (CLAUDE.md:191-199) sin slot de procedencia — el marcador `(auto)` necesita formato (3ra columna vs sufijo vs comentario por fila); cero tests lo referencian hoy. [impact: medium]
- [edge-case] Patrón de pin idéntico de 026 a espejar: T007 (tests/sdd.test.js:4050-4104), literal byte-idéntico en 3 archivos + scoping por sección. Nota: sdd-auto Step 1b hoy delega por referencia a sdd-next Step 2b — decisión de wording para llevar la cláusula idéntica. [impact: low]
- [edge-case] Test "build-registry ignores every core skill" (:3332-3346) queda verde si sobreviven la línea del skip-list y los literales "default to `implement-task, review-feature`" y "5-15 lines". [impact: low]
- [edge-case] Corrección al explorador: el knob retirado de commiteo fue borrado entero en 025; sus menciones en ADR 0002/0003 son historia inmutable y docs/adr/ está FUERA del scope del sweep — invariante intacto; el marcador "(auto)" es seguro. [impact: low]
- [edge-case] CLAUDE.md "How it works" (:164-172) gana 3 ítems (skill-map auto-write, sello, registry-check) + una oración en la sección skill-map.md; es archivo fuente plano en SDD_HOME, editarlo acá es in-scope. [impact: low]
- [edge-case] Anclas de tests: makeTempProject() (:9-23); único test de cmd_update en proyecto temporal (:220-240, fake $HOME + env.HOME) es el patrón para la idempotencia de AGENTS.md (update ×2 + byte-compare); no existe test de init en temp; sddFail() (:46-53); caso architecture-map: seed del dir + build-registry + assert exit 0. [impact: low]

## User decisions
- [2026-09-05T14:07:26Z] DISCOVERY-ACCEPTED: agregar `**Risks**:` al template de Final Summary de sdd-auto como parte de AC4 (cambio aditivo; sdd-next no necesita cambio). — decisión del usuario en conversación: "aceptalo"
