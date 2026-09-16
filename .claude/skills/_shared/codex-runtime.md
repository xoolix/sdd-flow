# SDD runtime adapter for Codex

Apply these translations to every SDD skill and agent body read during this run.
The shared workflow, artifacts, phase gates and result envelopes remain canonical.

## Instruction precedence and project context

The current user's instructions override SDD defaults. In particular, if the user
requests no commits, do not call `sdd commit-slice`, `git commit`, push, or PR tools.
Report `Commit: none (user requested uncommitted work)`. Do not claim an archive
commit was verified: leave archive pending, with the reviewed active feature intact.
Read `.claude/CLAUDE.md`, `.claude/rules/*.md`, and
`.specify/memory/constitution.md` as project context. This adapter takes precedence
over Claude-specific tool and model names in those files. Preserve all shared
safety checks and user decision gates. Never invent tool outputs or evidence.

## Skill invocation

`/sdd-new`, `/sdd-next`, and other slash commands in shared documentation denote
skills, not shell executables. In Codex, invoke them with `$skill-name`, or read
`.claude/skills/<skill-name>/SKILL.md` and execute inline. A `Skill(...)` call means
read that skill body and execute it inline with the supplied arguments. Resolve
`$ARGUMENTS` and `$FEATURE_ID` from the invocation; do not pass literal placeholders.
Use the installed `sdd` executable on PATH for CLI operations.

## Agent invocation

Claude's `Agent(subagent_type: "sdd-<name>", prompt: ...)` means execute the body of
`.claude/agents/sdd-<name>.md` with that prompt. Do not call a nonexistent `Agent`
tool or register Claude agent names as Codex agent types.

When Codex exposes a sub-agent tool and delegation is allowed, spawn a generic
worker with the full agent body, this adapter, shared phase context, resolved
arguments, and project standards. Wait for its result before validating the phase.
Ignore Claude-only frontmatter (`model`, `disallowedTools`, `mcpServers`, `context`)
as runtime configuration; inherit the current model unless the user requested an
override. Enforce the executor boundary in the body: leaf workers never delegate.
Do not force Claude model aliases such as `haiku`, `sonnet`, or `opus` into Codex.

If sub-agents are unavailable or prohibited, execute the same body inline. Run
independent reviewer and judge passes sequentially, preserving separate verdicts;
disclose the lack of context isolation in `Risks`. Never describe inline work as
an independent cross-model review. Inline execution of an orchestrator is normal.

## Tools and completion

Translate `Read`, `Glob`, `Grep`, `Write`, `Edit`, and `Bash` to the available file,
search, patch, and shell tools. Use the available user-input mechanism for a real
HITL decision. Do not invoke Claude's plan-mode tools. If Engram is unavailable,
follow the shared protocol's no-memory path. If a cross-model review tool is
unavailable, record that limitation honestly and follow its existing failure policy.

The archive pre-flight must run `sdd acceptance-check <feature-id>` as well as the
existing fresh passing-review gate. A successful test suite does not prove that
acceptance was checked: each criterion needs a checked row and durable evidence.
CLI failures remain failures; translate syntax, never bypass gates.
