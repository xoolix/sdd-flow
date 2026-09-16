const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const root = path.resolve(__dirname, '..');
const bin = path.join(root, 'bin/sdd');
const fixtures = [];
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-regression-'));
  fixtures.push(dir);
  return dir;
}
function cli(dir, ...args) {
  return spawnSync(bin, args, {cwd: dir, encoding: 'utf8'});
}
function helper(dir, command, ...args) {
  // Load the real functions from a regular file (portable across /dev/fd variants).
  const source = fs.readFileSync(bin, 'utf8').split('case "${1:-help}" in')[0];
  const script = path.join(dir, 'helpers.sh');
  fs.writeFileSync(script, source + '\nSDD_HOME="$(cd "$(dirname "$1")/.." && pwd)"\n' + command + '\n');
  return spawnSync('bash', [script, bin, dir, ...args], {cwd: dir, encoding: 'utf8'});
}
function skill(dir) {
  fs.mkdirSync(path.join(dir, '.claude/skills/demo'), {recursive: true});
  fs.writeFileSync(path.join(dir, '.claude/skills/demo/SKILL.md'), '---\nname: demo\ndescription: Demo conventions\n---\nUse explicit types.\n');
}
function seal(dir) {
  const result = cli(dir, 'registry-check', '--seal');
  expect(result.status).toBe(0);
  fs.writeFileSync(path.join(dir, '.claude/skills/skill-registry.md'), result.stdout + '\n## Compact Rules\nOld rules\n');
}
afterAll(() => fixtures.forEach(dir => fs.rmSync(dir, {recursive: true, force: true})));

describe('managed section preserves user bytes', () => {
  const start = '<!-- sdd:skills:start -->';
  const end = '<!-- sdd:skills:end -->';
  test.each([
    `before\n${end}\nmiddle\n${start}\ntail`,
    `${start}\n${start}\n${end}\ntail`,
    `${start}\ntail`,
    `${end}\ntail`,
  ])('rejects malformed markers without mutation: %s', original => {
    const dir = project();
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), original);
    const result = helper(dir, 'write_agents_md_section "$2"');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('Malformed');
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8')).toBe(original);
  });
  test('allows mentions in prose, CRLF, and preserves final missing newline', () => {
    const dir = project();
    const prefix = `# Notes\r\nMention ${start} in prose.\r\n`;
    const suffix = '\r\nuser tail without newline';
    fs.writeFileSync(path.join(dir, 'AGENTS.md'), `${prefix}${start}\r\nOLD\r\n${end}${suffix}`);
    expect(helper(dir, 'write_agents_md_section "$2"').status).toBe(0);
    const first = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8');
    expect(first.startsWith(prefix + start + '\r\n')).toBe(true);
    expect(first.endsWith(end + suffix)).toBe(true);
    expect(first).not.toContain('OLD');
    expect(helper(dir, 'write_agents_md_section "$2"').status).toBe(0);
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8')).toBe(first);
  });
  test('leaves symlink targets untouched', () => {
    const dir = project();
    fs.writeFileSync(path.join(dir, 'team.md'), 'Shared instructions');
    fs.symlinkSync('team.md', path.join(dir, 'AGENTS.md'));
    expect(helper(dir, 'write_agents_md_section "$2"').status).toBe(1);
    expect(fs.lstatSync(path.join(dir, 'AGENTS.md')).isSymbolicLink()).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'team.md'), 'utf8')).toBe('Shared instructions');
  });
});

describe('registry checks all routing inputs', () => {
  test('detects map addition, change and removal', () => {
    const dir = project(); skill(dir); seal(dir);
    const map = path.join(dir, '.claude/skills/skill-map.md');
    fs.writeFileSync(map, '| demo | implement-task | |\n');
    expect(cli(dir, 'registry-check').stderr).toContain('added: @skill-map');
    seal(dir);
    fs.writeFileSync(map, '| demo | review-feature | |\n');
    expect(cli(dir, 'registry-check').status).toBe(1);
    expect(cli(dir, 'registry-check').stderr).toContain('changed: @skill-map');
    seal(dir); fs.unlinkSync(map);
    expect(cli(dir, 'registry-check').stderr).toContain('removed: @skill-map');
  });
  test('last removed skill stays stale until the empty registry is rebuilt', () => {
    const dir = project(); skill(dir); seal(dir);
    fs.rmSync(path.join(dir, '.claude/skills/demo'), {recursive:true});
    expect(cli(dir, 'registry-check').status).toBe(1);
    expect(cli(dir, 'registry-check').stderr).toContain('removed: demo');
    seal(dir);
    expect(cli(dir, 'registry-check').status).toBe(0);
  });
  test('new project with no registry is a valid no-op', () => {
    expect(cli(project(), 'registry-check').status).toBe(0);
  });
});

describe('both runtimes use installed project instructions', () => {
  test.each(['link', 'copy'])('%s installation resolves both entry points and bodies', mode => {
    const dir = project();
    const result = helper(dir, 'install_runtime_skills "$2" "$3"', mode);
    expect(result.status).toBe(0);
    const wrapper = path.join(dir, '.agents/skills/sdd-next/SKILL.md');
    const text = fs.readFileSync(wrapper, 'utf8');
    // Every referenced instruction path in the adapter must resolve after install.
    for (const match of text.matchAll(/`(\.claude\/[^`]+\.md)`/g)) {
      expect(fs.existsSync(path.join(dir, match[1]))).toBe(true);
    }
    expect(fs.existsSync(path.join(dir, '.claude/skills/sdd-next/SKILL.md'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, '.agents/skills/sdd-next/agents/openai.yaml'), 'utf8')).toContain('allow_implicit_invocation: false');
    expect(fs.readFileSync(path.join(dir, '.agents/skills/diagnose-bug/agents/openai.yaml'), 'utf8')).toContain('allow_implicit_invocation: true');
    expect(fs.lstatSync(path.join(dir, '.claude/skills/sdd-next')).isSymbolicLink()).toBe(mode === 'link');
    expect(helper(dir, 'install_runtime_skills "$2" "$3"', mode).status).toBe(0);
    expect(fs.readFileSync(wrapper, 'utf8')).toBe(text);
  });
  test('preserves a user Codex skill with a colliding name', () => {
    const dir = project();
    fs.mkdirSync(path.join(dir, '.agents/skills/sdd-next'), {recursive: true});
    const file = path.join(dir, '.agents/skills/sdd-next/SKILL.md');
    fs.writeFileSync(file, 'My custom workflow');
    expect(helper(dir, 'install_runtime_skills "$2" link').status).toBe(0);
    expect(fs.readFileSync(file, 'utf8')).toBe('My custom workflow');
  });
});

describe('acceptance gate', () => {
  function feature(specName = 'spec.md') {
    const dir = project();
    const feature = path.join(dir, 'specs/001-demo');
    fs.mkdirSync(feature, {recursive: true});
    fs.writeFileSync(path.join(feature, specName), '# Spec\n\n## Acceptance Criteria\n- [x] AC1: first\n- [ ] AC2: second\n\n## Tasks\n- [ ] unrelated task\n');
    fs.writeFileSync(path.join(feature, 'decisions.md'), '## Acceptance Evidence\n- AC1: test:first passed\n');
    return {dir, feature, spec: path.join(feature, specName)};
  }
  test.each(['spec.md', 'quick-spec.md'])('%s requires checked rows and evidence', name => {
    const {dir, feature: featureDir, spec} = feature(name);
    let result = cli(dir, 'acceptance-check', '001-demo');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('unchecked');
    expect(result.stderr).toContain('AC2');
    fs.writeFileSync(spec, fs.readFileSync(spec, 'utf8').replace('- [ ] AC2', '- [x] AC2'));
    expect(cli(dir, 'acceptance-check', '001-demo').status).toBe(1);
    fs.appendFileSync(path.join(featureDir, 'decisions.md'), '- AC2: test:second passed\n');
    expect(cli(dir, 'acceptance-check', '001-demo').status).toBe(0);
  });
  test('a prose-only spec cannot pass vacuously', () => {
    const {dir, spec} = feature(); fs.writeFileSync(spec, '# Spec\n');
    expect(cli(dir, 'acceptance-check', '001-demo').status).toBe(1);
  });
});

test('passing review receipts are blocked until acceptance is complete', () => {
  const dir = project();
  const feature = path.join(dir, 'specs/001-demo');
  fs.mkdirSync(feature, {recursive: true});
  fs.writeFileSync(path.join(feature, 'spec.md'), '## Acceptance Criteria\n- [ ] AC1: behavior\n');
  fs.writeFileSync(path.join(feature, 'decisions.md'), '## Acceptance Evidence\n- AC1: node test passed\n');
  let result = cli(dir, 'state-write', '001-demo', '--phase', 'reviewed', '--verdict', 'PASS');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('unchecked');
  expect(fs.existsSync(path.join(feature, '.sdd-state'))).toBe(false);
  fs.writeFileSync(path.join(feature, 'spec.md'), '## Acceptance Criteria\n- [x] AC1: behavior\n');
  result = cli(dir, 'state-write', '001-demo', '--phase', 'reviewed', '--verdict', 'PASS');
  // Acceptance passed; an unborn repository still cannot produce a receipt.
  expect(result.status).toBe(4);
  expect(result.stderr).toContain('HEAD');
});

test('doctor diagnoses a missing Codex adapter and malformed managed section', () => {
  const dir = project();
  expect(helper(dir, 'install_runtime_skills "$2" copy; write_agents_md_section "$2"').status).toBe(0);
  fs.unlinkSync(path.join(dir, '.agents/skills/sdd-next/SKILL.md'));
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), '<!-- sdd:skills:end -->\n<!-- sdd:skills:start -->\n');
  const result = cli(dir, 'doctor');
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('sdd-next — MISSING');
  expect(result.stdout).toContain('managed skill-routing section — MISSING');
});
