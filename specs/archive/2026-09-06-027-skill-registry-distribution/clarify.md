# Clarify — 027-skill-registry-distribution

Idea original (verbatim del usuario, `/sdd-new` 2026-09-05):

> mejorar la distribución de skills de stack para claude y codex: (1) sdd init/update escriben sección gestionada en AGENTS.md apuntando al skill-registry; (2) /build-registry escribe las filas inferidas en skill-map.md (auto-generadas, editables); (3) nuevo sdd registry-check con fingerprint que los orquestadores corren al arrancar el pipeline para detectar registry stale. Inspirado en gentle-ai skillregistry (refresh determinista por hooks + puente AGENTS.md por instalador).

Contexto conversacional previo (misma sesión): el usuario preguntó cómo distribuir skills de stack (UI, best practices de lenguaje) por proyecto usando codex o claude code; se investigó el mecanismo de gentle-ai (`internal/skillregistry/`) y se guardó en Engram (#2346, `sdd/research/gentle-ai-skill-registry`); el usuario pidió armar esta feature con los tres ítems y descartó escanear `.codex/skills` y otras carpetas de hosts (`.claude/skills/` queda como fuente única).

## Step 0 — code-resolved

- `code-resolved: specs/ + specs/archive/` — próximo número 027; archive termina en `2026-09-02-026-gentle-ai-skills-tdd-archive-verify`.
- `code-resolved: repo root + grep` — NO existe `AGENTS.md` en el framework ni ninguna referencia a `AGENTS.md` en `bin/sdd`, build-registry u orquestadores. Contrato greenfield.
- `code-resolved: .claude/skills/build-registry/SKILL.md:35` — `skill-map.md` hoy solo se LEE (prioridad 2 del mapeo de fases: frontmatter `applies-to` → skill-map.md → default `implement-task, review-feature`). Nadie lo escribe; frontmatter: `disable-model-invocation: true` (el modelo no puede auto-invocar build-registry).
- `code-resolved: sdd-next/SKILL.md:72 (Step 2b) + sdd-auto/SKILL.md:38 (Step 1b)` — los orquestadores leen `.claude/skills/skill-registry.md` una vez al arrancar el pipeline y cachean; ahí encaja `sdd registry-check`.
- `code-resolved: bin/sdd:1236 tree_digest()` — precedente de digest de contenido en shell puro (usado por state-write/status). Nota: fingerprint por mtime (estilo gentle-ai) NO sirve acá — git no preserva mtimes entre clones/checkouts; hash de contenido es lo robusto.
- `code-resolved: cmd_update (bin/sdd:341-531, leído esta sesión)` — update ya tiene la maquinaria de secciones/symlinks idempotentes por proyecto; el punto natural para escribir la sección de AGENTS.md.
- Research gentle-ai (leída de su código esta sesión, Engram #2346): refresh determinista por SessionStart hooks + cache fingerprint; index-first (name/description/path, sin destilación); exclusión por prefijo hardcodeado; el instalador escribe secciones gestionadas con markers en el config de cada host (para codex: AGENTS.md).

## Block 1 — Comportamiento

### Q: ¿Qué contenido lleva la sección gestionada de AGENTS.md?
Recommended answer: puntero minimal — "seguí las reglas compactas de .claude/skills/skill-registry.md; los skills canónicos viven en .claude/skills/". Nada del protocolo SDD (otra feature) ni registry embebido (segunda copia que se desactualiza). Crear el archivo si falta; si existe, reemplazar solo entre markers.

> **Puntero minimal (Recommended)**

### Q: ¿Qué hace registry-check al detectar stale (o registry ausente con skills presentes)?
Recommended answer: avisar y seguir — warning visible al arrancar + línea en Risks del envelope final; el pipeline no bloquea (las compact rules son guía de calidad, no gate de correctitud) y build-registry sigue siendo human-only.

> **Avisar y seguir (Recommended)**

## Block 2/3 — Scope / contrato

### Q: ¿Cómo escribe /build-registry el skill-map.md?
Recommended answer: append-only inferido — filas `(auto)` solo para skills sin applies-to y sin fila; nunca modificar filas existentes (editarla la vuelve del usuario); podar filas `(auto)` de skills borrados; skills con applies-to no generan fila.

> **Append-only inferido (Recommended)**

- `code-resolved: bin/sdd cmd_update/cmd_init` — el punto de escritura de la sección AGENTS.md es la maquinaria idempotente por proyecto que update ya tiene; markers estilo `<!-- sdd:skills:start -->` / `<!-- sdd:skills:end -->` (naming exacto lo fija el designer). AGENTS.md se commitea (es para el equipo/codex), NO va a .gitignore.
- `code-resolved: bin/sdd:1236 tree_digest()` — fingerprint por HASH DE CONTENIDO de los SKILL.md escaneados, sellado como línea dentro del propio skill-registry.md (sin archivo de cache aparte; regenerar el registry actualiza el sello atómicamente). No mtime: git no preserva mtimes entre clones — el approach de gentle-ai no sobrevive un checkout.

## Block 4 — Riesgos / edge cases (code-resolved + designer)

- **Trampa de coherencia del set de exclusión** (para el designer, importante): el fingerprint de registry-check debe excluir EXACTAMENTE lo que build-registry ignora, y esa lista NO es igual a CORE_SKILLS (`architecture-map` está en los ignorados de build-registry pero no en CORE_SKILLS — verificado en 026). Si registry-check usa CORE_SKILLS a secas, un proyecto con architecture-map da falso-stale perpetuo. Opciones: parsear la línea de ignorados de build-registry/SKILL.md desde la CLI (ADR 0003, prosa-como-contenido), o fingerprint sobre el set que el propio registry lista + detección de dirs no-core no listados. Decide el designer; el falso-stale perpetuo es el caso a testear.
- Proyecto sin skills de proyecto: registry-check exit 0 con nota (nada que chequear); si además no hay registry, no es stale — es "no aplica".
- AGENTS.md con contenido del usuario y sin markers → append de la sección al final; con markers → replace solo entre ellos; nunca tocar fuera. Segunda corrida de update = byte-idéntica (idempotencia testeable).
- Warning de stale: una sola vez por corrida de pipeline (en el load del registry), no por fase.
- sdd doctor gana dos checks (sección AGENTS.md presente; registry fresco) como warns.
- Invariantes permanentes de siempre: bin/sdd shell puro, cero literales retirados (incl. títulos de test), suite verde.

## Block 5 — Acceptance + rollback

### Q: Gate de calidad — 7 ACs en GWT (idempotencia AGENTS.md, filas auto, fingerprint, cláusula orquestadores, falso-stale architecture-map, doctor, invariantes), rollback por revert de slices, success metric (determinismo del check + update byte-idéntico + suite verde).
Recommended answer: los tres bloques como quedaron redactados en el gate.

> **OK, generá spec.md** (confirmado sin correcciones, 2026-09-05T13:28Z)

Los bloques validados quedaron en `spec.md` (§ Acceptance Criteria, § Rollback Plan, § Success Criteria), con compresión de fraseo para el budget de 650 palabras — sustancia intacta.
