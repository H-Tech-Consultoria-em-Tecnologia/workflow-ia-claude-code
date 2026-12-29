import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { conhecer } from '../plugin/scripts/conhecer.mjs';

const por = (d, arqs) => { for (const [n, t] of Object.entries(arqs)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); } };
function repo() { const d = mkdtempSync(join(tmpdir(), 'wia-')); execFileSync('git', ['init', '-q', '-b', 'main', d]); return d; }
let v = 0;
const commit = (d, msg, arqs) => { por(d, Object.fromEntries(arqs.map((a) => [a, `${a} ${v++}`]))); execFileSync('git', ['-C', d, 'add', '-A']); execFileSync('git', ['-C', d, '-c', 'user.name=Fulana de Tal', '-c', 'user.email=fulana@exemplo.com', 'commit', '-q', '--no-gpg-sign', '-m', msg], { env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' } }); };

test('conhecer: acha a base, os comandos e as áreas sensíveis', () => {
  const r = repo(); por(r, { 'package.json': JSON.stringify({ scripts: { test: 'vitest', deploy: 'x' }, dependencies: { next: '1' }, devDependencies: { vitest: '1' } }), 'api/pyproject.toml': '[project]\ndependencies = ["fastapi"]', 'src/auth/login.ts': 'x', 'img/clientes/logo.svg': 'x', 'db/migrations/1.sql': 'x', '.env': 'A=1', 'node_modules/x/package.json': '{"dependencies":{"react":"1"}}' });
  por(r, { '.gitignore': 'node_modules\n.env\n' }); execFileSync('git', ['-C', r, 'add', '-A']);
  const x = conhecer(r); assert.deepEqual(x.bases, ['FastAPI', 'Next.js', 'Vitest']); assert.ok(x.comandos.includes('package.json: test, deploy'));
  assert.deepEqual(x.sensiveis.map((s) => s.area).sort(), ['banco', 'login e permissão']);
});
test('conhecer: aponta onde se conserta de novo, o que se desfez e o que anda junto', () => {
  const r = repo(); commit(r, 'começo', ['a.js', 'a.test.js', 'b.js', 'esquema.sql', 'tipos.ts', 'package-lock.json']);
  for (let i = 0; i < 3; i++) commit(r, `fix: conta do caixa ${i}`, ['a.js', 'a.test.js', 'package-lock.json']);
  commit(r, 'feat: c', ['a.js', 'a.test.js']); commit(r, 'fix: um só', ['b.js']); for (let i = 0; i < 4; i++) commit(r, `feat: campo ${i}`, ['esquema.sql', 'tipos.ts']);
  commit(r, 'Revert "feat: campo 3"', ['tipos.ts']); commit(r, 'feat: prefixo não é conserto', ['b.js']);
  const x = conhecer(r);
  assert.deepEqual(x.consertos.map((c) => [c.arquivo, c.vezes]), [['a.js', 3], ['a.test.js', 3]]); assert.equal(x.consertos[0].commits.length, 3); assert.match(x.consertos[0].commits[0], /^[0-9a-f]{7,} fix: conta do caixa/);
  assert.equal(x.desfeitos.length, 1); assert.deepEqual(x.juntos.map((j) => j.par), [['esquema.sql', 'tipos.ts']]);
});
test('conhecer: não mostra pessoa nem segredo, e diz quando o retrato envelheceu', () => {
  const r = repo(), chave = ['AKIA', 'ABCDEFGHIJKLMNOP'].join(''); for (let i = 0; i < 3; i++) commit(r, `fix: troca ${chave} de fulana@exemplo.com`, ['a.js']);
  const roda = () => spawnSync('node', [fileURLToPath(new URL('../plugin/scripts/conhecer.mjs', import.meta.url))], { cwd: r, encoding: 'utf8' }).stdout;
  let s = roda(); assert.ok(!s.includes(chave) && !/fulana/i.test(s), s); assert.match(s, /Retrato: ainda não existe/);
  const h = execFileSync('git', ['-C', r, 'rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim(); por(r, { 'memoria/projeto.md': `# Retrato\n\nFeito no commit ${h}.\n` }); assert.match(roda(), /Retrato: em dia/);
  for (let i = 0; i < 51; i++) execFileSync('git', ['-C', r, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--no-gpg-sign', '--allow-empty', '-m', 'x'], { env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' } });
  assert.match(roda(), /51 commits atrás/);
});
test('conhecer: projeto vazio ou sem git não quebra', () => {
  const x = conhecer(repo()); assert.deepEqual([x.commits, x.consertos, x.juntos], [0, [], []]); assert.equal(conhecer(mkdtempSync(join(tmpdir(), 'wia-'))).git, false);
});
