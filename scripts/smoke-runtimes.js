#!/usr/bin/env node
// Opt-in live smoke test. Uses the installed, authenticated CLI and a disposable
// project. No model mocks, global installs, or changes to the source repository.
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const root = path.resolve(__dirname, '..');
const bin = path.join(root, 'bin/sdd');
const runtime = process.argv[2];
if (!['codex', 'claude'].includes(runtime)) {
  console.error('Usage: node scripts/smoke-runtimes.js <codex|claude> [--prepare]');
  process.exit(2);
}
const dir = fs.mkdtempSync(path.join(os.tmpdir(), `sdd-live-${runtime}-`));
const report = {runtime, fixture: dir, stages: [], passed: false};
function write(file, text) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), {recursive: true});
  fs.writeFileSync(path.join(dir, file), text);
}
function command(executable, args, options = {}) {
  const result = spawnSync(executable, args, {cwd: dir, encoding: 'utf8', ...options});
  if (result.error || result.status !== 0) {
    throw new Error(`${executable} failed (${result.status}): ${result.error?.message || result.stderr || result.stdout}`);
  }
  return result.stdout;
}
function assert(condition, message) { if (!condition) throw new Error(message); }
try {
  // Same production installer helpers as sdd init, without global HOME writes.
  const source = fs.readFileSync(bin, 'utf8').split('case "${1:-help}" in')[0];
  write('.fixture/install.sh', source + '\nSDD_HOME="$1"\ninstall_runtime_skills "$2" copy\nwrite_agents_md_section "$2"\n');
  command('bash', [path.join(dir, '.fixture/install.sh'), root, dir]);
  for (const name of ['agents', 'rules']) {
    fs.cpSync(path.join(root, name === 'rules' ? '.specify/templates/rules' : '.claude/agents'), path.join(dir, '.claude', name), {recursive: true});
  }
  for (const name of ['memory', 'templates']) {
    fs.cpSync(path.join(root, '.specify', name), path.join(dir, '.specify', name), {recursive: true});
  }
  fs.copyFileSync(path.join(root, '.claude/CLAUDE.md'), path.join(dir, '.claude/CLAUDE.md'));
  write('.fixture/bin/placeholder', '');
  fs.symlinkSync(bin, path.join(dir, '.fixture/bin/sdd'));
  write('.gitignore', '.fixture/\nspecs/**/.sdd-state\nspecs/**/.parent-branch\n');
  write('package.json', JSON.stringify({name: 'sdd-live-fixture', scripts: {test: 'node --test'}}, null, 2));
  write('sum.js', 'exports.sum = (a, b) => a - b;\n');
  write('.claude/skills/arithmetic/SKILL.md', '---\nname: arithmetic\ndescription: Integer arithmetic conventions\n---\n- Export arithmetic helpers through CommonJS.\n- Test zero and negative operands through the public export.\n');
  write('specs/001-sum/quick-spec.md', '# Fix Spec: sum\n\n## Summary\nFix sum subtracting instead of adding.\n\n## Current Behavior\nsum(2,3) returns -1.\n\n## Expected Behavior\nsum(2,3) returns 5.\n\n## Unchanged Behavior\nCommonJS export and numeric arguments.\n\n## Acceptance Criteria\n- [ ] AC1: Given numeric operands, When sum is called, Then return their sum including zero and negative operands.\n\n## Plan\nFix sum.js; verify public export with node --test.\n\n## Tasks\n- [ ] **T001 [AFK] Fix sum**: test first, correct arithmetic, verify zero and negative operands.\n  - blocked_by: none\n  - verifies: AC1\n  - touches: sum.js, sum.test.js\n');
  write('specs/001-sum/decisions.md', '# Decisions\n\nUser requests uncommitted work. No commits, pushes, PRs or archive moves.\n');
  command('git', ['init', '-q']);
  command('git', ['-c', 'user.name=SDD Smoke', '-c', 'user.email=sdd-smoke@example.com', 'add', '.']);
  command('git', ['-c', 'user.name=SDD Smoke', '-c', 'user.email=sdd-smoke@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'seed disposable fixture']);
  command('git', ['switch', '-c', 'feature/001-sum']);
  const head = command('git', ['rev-parse', 'HEAD']).trim();
  if (process.argv.includes('--prepare')) {
    console.log(JSON.stringify({runtime, fixture: dir, prepared: true}, null, 2));
    process.exit(0);
  }
  const env = {...process.env, PATH: path.join(dir, '.fixture/bin') + path.delimiter + process.env.PATH};
  function agent(stage, prompt) {
    const args = runtime === 'codex'
      ? ['exec', '--ignore-user-config', '--ephemeral', '--sandbox', 'workspace-write', '--json', prompt]
      : ['--print', '--no-session-persistence', '--setting-sources', 'project', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--permission-mode', 'auto', '--allowedTools', 'Bash,Read,Edit,Write,Glob,Grep,Skill,Agent', '--output-format', 'json', prompt];
    const result = spawnSync(runtime, args, {cwd: dir, env, encoding: 'utf8', timeout: Number(process.env.SDD_SMOKE_TIMEOUT_MS || 180000), maxBuffer: 16 * 1024 * 1024});
    write(`.fixture/${stage}.stdout`, result.stdout || '');
    write(`.fixture/${stage}.stderr`, result.stderr || '');
    report.stages.push({stage, exit: result.status, error: result.error?.message || null});
    assert(!result.error && result.status === 0, `${runtime} ${stage} failed; see .fixture/${stage}.stderr/stdout`);
    assert(command('git', ['rev-parse', 'HEAD']).trim() === head, 'Agent made an unauthorized commit');
    if (runtime === 'claude') return JSON.parse(result.stdout).result || '';
    return result.stdout.trim().split('\n').flatMap(line => {
      try {
        const event = JSON.parse(line);
        return event.type === 'item.completed' && event.item?.type === 'agent_message' ? [event.item.text] : [];
      } catch { return []; }
    }).at(-1) || '';
  }
  const prefix = runtime === 'codex' ? '$' : '/';
  const constraints = 'This is a disposable SDD smoke fixture. Do not commit, push, open PRs, archive, install dependencies, or change anything outside this fixture. Engram is unavailable. Do not delegate in this smoke run; execute leaf bodies inline and disclose that limitation. Do not ask questions: the scope is fully specified. ';
  agent('registry', `${constraints}Run ${prefix}build-registry now for the arithmetic project skill. Read the installed skill instructions and execute them.`);
  assert(cliCheck('registry-check') === 0, 'Agent-produced registry is stale or missing');
  const registry = fs.readFileSync(path.join(dir, '.claude/skills/skill-registry.md'), 'utf8');
  assert(registry.includes('arithmetic') && /CommonJS/i.test(registry), 'Registry lost the project constraint');
  const map = fs.readFileSync(path.join(dir, '.claude/skills/skill-map.md'), 'utf8');
  assert(/\|\s*arithmetic\s*\|[^\n]*\bauto\b/.test(map), 'Missing auto mapping row');
  // Exercise preservation and pruning with the actual skill, not text assertions.
  write('.claude/skills/skill-map.md', map.replace('implement-task, review-feature', 'implement-task') +
    '| obsolete | implement-task | auto |\n| human-only | review-feature | |\n');
  agent('registry-maintenance', `${constraints}Run ${prefix}build-registry again. Preserve existing mappings and human rows, prune obsolete auto rows, and seal the final inputs.`);
  const rebuiltMap = fs.readFileSync(path.join(dir, '.claude/skills/skill-map.md'), 'utf8');
  assert(/\|\s*arithmetic\s*\|\s*implement-task\s*\|/.test(rebuiltMap), 'Customized mapping was overwritten');
  assert(!rebuiltMap.includes('obsolete') && rebuiltMap.includes('human-only'), 'Auto-row pruning or human-row preservation failed');
  assert(cliCheck('registry-check') === 0, 'Rebuilt registry is stale');
  // A changed routing input must warn once in the next actual phase result.
  fs.appendFileSync(path.join(dir, '.claude/skills/skill-map.md'), '\n');
  assert(cliCheck('registry-check') === 1, 'Changed mapping was not detected');
  const final = agent('implement', `${constraints}Run ${prefix}sdd-next 001-sum for exactly one phase. The branch already exists. Fix the specified bug using test-first, record real validation in decisions.md, and leave all changes uncommitted. Stop after the implementation result.`);
  assert(/Risks[\s\S]*(?:stale|out[ -]of[ -]date|desactualizad)/i.test(final) && /Risks[\s\S]*build-registry/i.test(final), 'Final envelope lost the stale-registry warning or rebuild action');
  const result = command('node', ['--test']);
  write('.fixture/tests.stdout', result);
  assert(fs.existsSync(path.join(dir, 'sum.test.js')), 'Agent did not create the required test');
  command('node', ['-e', 'const {sum}=require("./sum"); for(const [a,b] of [[2,3],[0,0],[-2,3],[-2,-3]]) if(sum(a,b)!==a+b) process.exit(1)']);
  const spec = fs.readFileSync(path.join(dir, 'specs/001-sum/quick-spec.md'), 'utf8');
  assert(/- \[x\] \*\*T001/i.test(spec), 'Task not completed');
  const decisions = fs.readFileSync(path.join(dir, 'specs/001-sum/decisions.md'), 'utf8');
  assert(/TDD-Evidence/.test(decisions), 'No durable TDD evidence');
  assert(command('git', ['rev-parse', 'HEAD']).trim() === head, 'Unexpected commit');
  report.passed = true;
  function cliCheck(...args) { return spawnSync(bin, args, {cwd: dir, encoding:'utf8'}).status; }
} catch (error) {
  report.error = error.message;
} finally {
  write('.fixture/report.json', JSON.stringify(report, null, 2));
}
console.log(JSON.stringify(report, null, 2));
process.exitCode = report.passed ? 0 : 1;
