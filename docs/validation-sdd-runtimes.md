# Validación de las correcciones SDD — 2026-09-14

Los cambios corrigen la revisión de los nueve commits locales de la feature 027.
La validación se realizó sobre cambios sin commitear, con HEAD en `ab54981`.
El 2026-09-15 el usuario autorizó commitear, pushear y actualizar el PR de la rama.

## Cambios

- Escritura de AGENTS.md: validación de líneas exactas, unicidad y orden de markers
  antes de escribir; preservación del texto exterior, CRLF y newline final.
  Un destino symlink se preserva con warning.
- Registry: el fingerprint incluye skill-map.md. Eliminar la última skill requiere
  reconstruir el registry; un proyecto nuevo sin inputs ni registry sigue siendo válido.
- Instalación: cuerpos canónicos locales compartidos, wrappers de Codex y política
  de invocación explícita en agents/openai.yaml. Se preservan skills y políticas propias.
- Runtime Codex: traducción explícita de Skill/Agent, herramientas, argumentos y
  modelos; ejecución inline declarada cuando no hay delegación disponible.
- Acceptance: comando determinista, gate en state-write para recibos aprobados y
  pre-flight de archive. Checklist histórico 027 reconciliado con evidencia actual.
- Doctor: verifica adapters de Codex y la estructura real de la sección gestionada;
  acepta core skills locales y no termina prematuramente ante el primer warning.

## Verificación determinista

`npm test -- --runInBand`: 281 tests, 6 suites, todos aprobados.
`bash -n bin/sdd`, `node --check scripts/smoke-runtimes.js` y `git diff --check`
completan la validación sintáctica. `sdd acceptance-check
027-skill-registry-distribution` devuelve éxito.

Las pruebas nuevas usan archivos temporales y el CLI real: markers invertidos,
duplicados, incompletos y mencionados en prosa; CRLF y ausencia de newline final;
sello tras cambios de mapeo y eliminación de la última skill; instalación copy/link;
preservación de overrides; y rechazo de acceptance incompleto antes de emitir PASS.

## Pruebas con agentes reales

Harness: `scripts/smoke-runtimes.js`, ejecutado en repositorios temporales con una
implementación intencionalmente incorrecta de `sum(a,b)`. Los agentes reciben
instrucciones de dejar el trabajo sin commitear y de ejecutar las fases inline.

| Prueba | Codex | Claude |
|---|---|---|
| Construir registry con reglas del proyecto y sello válido | PASS | PASS |
| Preservar mapeo personalizado y fila humana; podar fila auto obsoleta | PASS | PASS |
| Ejecutar sdd-next/implement-task con test-first, corregir sum y pasar tests | PASS | PASS |
| Persistir evidencia TDD y respetar ausencia de commits | PASS | PASS |
| Propagar warning del mapeo desactualizado al Risks final | PASS | PASS |

Corridas ampliadas aprobadas (tres etapas, exit 0 en cada una, `passed: true`):

- Codex: fixture temporal `sdd-live-codex-lU4jWv`.
- Claude: fixture temporal `sdd-live-claude-p4kHOm`.

La primera comprobación de warning en el harness exigía el literal inglés
`stale`. Claude produjo correctamente `out of date` y la acción `/build-registry`.
Se corrigió el checker para aceptar ambas formulaciones (y `desactualizado`),
manteniendo el requisito de ubicar el aviso y la acción en `Risks`.

Codex necesitó ejecutarse fuera del sandbox exterior para iniciar su app-server.
Claude necesitó ese acceso para leer su sesión del llavero. `acceptEdits` bloqueó
las escrituras a `.claude`; el harness usa `auto`, que las somete al revisor de
permisos sin desactivar las protecciones. Ese comportamiento está documentado en
[Protected paths de Claude Code](https://code.claude.com/docs/en/permission-modes#protected-paths).

## Límites

Estas ejecuciones prueban generación/mantenimiento del registry e implementación,
no un lifecycle entero con modelos. Entrevista full, aislamiento de subagentes,
HITL, review adversarial y archive con agentes reales no están certificados por
este smoke. Los contratos de estado/archivo se ejercitan en la suite determinista.
El chequeo de acceptance comprueba completitud estructural y referencias de
verificación; no puede certificar por sí solo que una afirmación del agente sea cierta.

Para repetir: `node scripts/smoke-runtimes.js codex` y
`node scripts/smoke-runtimes.js claude`. Cada corrida imprime el fixture y conserva
`.fixture/report.json`, stdout/stderr por etapa y salida de tests. Usa cuotas de
los CLI autenticados; no instala nada global ni modifica el repo fuente.
