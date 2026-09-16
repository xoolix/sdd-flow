# Feature: 027-skill-registry-distribution

## Summary
Distribución de skills de stack para claude y codex: `sdd init`/`update` escriben una sección gestionada (entre markers) en el AGENTS.md del proyecto apuntando al skill-registry; `/build-registry` materializa el mapeo skill→fase con filas `(auto)` en skill-map.md; y un nuevo `sdd registry-check` determinista (fingerprint sellado en el registry) detecta stale al arrancar el pipeline. ADR 0005: la CLI verifica el efecto; la destilación sigue humana.

## Trigger
`sdd init`/`update` (sección AGENTS.md) · `/build-registry` (filas + sello) · arranque de pipeline (Step 2b/1b → `sdd registry-check`) · `sdd doctor` (warns).

## Happy Path
1. `sdd update` crea/actualiza la sección entre markers: puntero minimal al registry + nota "skills canónicos en `.claude/skills/`". Fuera de markers byte-intacto; idempotente.
2. `/build-registry`, además de destilar: (a) filas `(auto)` en skill-map.md para skills sin `applies-to` ni fila — nunca modifica existentes, poda `(auto)` de borrados, con `applies-to` no escribe; (b) sella en el registry el fingerprint de contenido de lo escaneado.
3. `sdd registry-check` recomputa y compara contra el sello — exit 0 fresco; exit ≠ 0 nombrando los archivos que difieren; sin inputs y sin registry = exit 0 con nota; eliminar la última skill de un registry existente = stale hasta reconstruirlo.
4. sdd-next/sdd-auto lo corren al cargar el registry (cláusula idéntica); stale → warning visible + línea en Risks, sin bloquear (build-registry es human-only).
5. `sdd doctor` warnea sección ausente y registry stale.

## Domains
- **CLI surface** — `cmd_init`/`cmd_update` (sección AGENTS.md), nuevo `cmd_registry_check`, `cmd_doctor` +2 warns.
- **Orchestration skills** — sdd-next Step 2b / sdd-auto Step 1b (cláusula), build-registry (skill-map + sello).
- Artefactos de proyecto (contrato nuevo) — AGENTS.md (sección gestionada, commiteada) y skill-map.md (filas auto).
- **Test suite** — repos temporales (idempotencia, fingerprint, falso-stale) + pins de prosa.

## Edge Cases
- Set de exclusión ≠ CORE_SKILLS: `architecture-map` está ignorado por build-registry sin ser core — el set equivocado da falso-stale perpetuo (AC5).
- AGENTS.md sin markers → append al final; con un par exacto y ordenado → replace solo entre ellos; nunca tocar fuera. Pares invertidos o duplicados y destinos symlink → preservar y advertir; menciones en prosa no son delimitadores.
- Hash de contenido, no mtime — git no preserva mtimes (lo de gentle-ai no sobrevive un clone).
- Warning: una vez por corrida, no por fase.
- Registry ausente con inputs presentes = stale ("nunca construido"); sin inputs y sin registry = no aplica, exit 0. El fingerprint incluye skill-map.md; editar, agregar o eliminar ese archivo invalida el registry.

## Acceptance Criteria
- [x] AC1: Given AGENTS.md propio, When corre `sdd update`/`init`, Then la sección aparece solo entre markers, lo del usuario queda byte-idéntico y la segunda corrida también; Given sin AGENTS.md, Then se crea con la sección.
- [x] AC2: Given skills sin `applies-to` ni fila, When `/build-registry`, Then skill-map.md gana filas `(auto)`; existentes nunca se modifican; `(auto)` de borrados se podan; con `applies-to` no hay fila.
- [x] AC3: Given un registry recién generado, Then lleva el sello y `registry-check` da exit 0; When un SKILL.md cambia, aparece o desaparece, Then exit ≠ 0 nombrando archivos.
- [x] AC4: Given sdd-next/sdd-auto, When cargan el registry, Then corren `registry-check` (cláusula idéntica); stale → warning + línea en Risks, sin bloquear.
- [x] AC5: Given architecture-map instalado y registry fresco, When `registry-check`, Then exit 0 (cero falso-stale).
- [x] AC6: Given `sdd doctor`, Then warnea sección AGENTS.md ausente y registry stale.
- [x] AC7: Given el repo, Then bin/sdd sigue shell puro (grep = 0), cero literales retirados (títulos incluidos), suite completa verde.

## Rollback Plan
- Un commit por slice sobre `feature/027-…` contra `integration/sdd-020-021`: `git revert` del rango deshace todo. La sección de AGENTS.md se borra entre markers; el check se desactiva revirtiendo la cláusula (warn-only). Sin migraciones, nada pusheado.

## Success Criteria
- Tras `/build-registry`, `registry-check` ×2 → exit 0; editar un byte escaneado → exit ≠ 0; architecture-map → exit 0.
- Segunda corrida de `sdd update` byte-idéntica en AGENTS.md.
- Suite completa verde (223 actuales + nuevos, 0 fallos).

## Open Questions
- Cómo conoce registry-check el set de ignorados de build-registry (parsear su línea vs derivarlo del registry): designer (AC5 lo pinea).

## Revalidation

Checklist reconciliado durante la corrección del 2026-09-14. La evidencia y los
límites de la validación actual figuran en `decisions.md`, sección Acceptance
Evidence; no implica que esas verificaciones hubieran ocurrido al archivar en 09-06.
