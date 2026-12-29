import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const S = (n) => fileURLToPath(new URL(`../plugin/${n}`, import.meta.url));
const por = (d, arqs) => { for (const [n, t] of Object.entries(arqs)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); } };
const git = (d, ...a) => execFileSync('git', ['-C', d, '-c', 'user.name=a', '-c', 'user.email=a@a', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8' });
const FICHA = `# Frente: soma
## Trilha
- Escolha: normal
- Motivo: regra nova
## Campo
- Pessoa: Ana
- Tarefa: somar as encomendas
- Número de hoje: 40 min
- Como foi medido: relógio
## Lembrar
- Reaproveita: nada encontrado em memoria/
## Especificar
- Problema: Ana soma à mão
- Fim: 2027-01-30
- Número-alvo: 5 min
- Fica fora: nota fiscal
- Perguntas abertas: nenhuma
- R1: mostra 12 para 5 e 7
## Delegar
- P1 (R1):
- Falhou antes:
## Provar
- Testes:
- Quebra:
- Quebra explicada:
- Revisão:
- Concluiu sem ajuda:
- Número depois:
`;
const SOZINHO = '\n## Sozinho\n- Pode decidir: nome interno\n- Só a pessoa: preço\n- Teste: node --test soma.test.js\n';
function projeto(ficha = FICHA + SOZINHO) {
  const d = mkdtempSync(join(tmpdir(), 'wia-'));
  execFileSync('git', ['init', '-q', '-b', 'feat', d]);
  por(d, { '.workflow-ia.json': '{"pastaDoProjeto":false}', 'soma.js': 'exports.soma = (a, b) => a + b;\n', 'soma.test.js': "require('node:test')('soma', () => require('node:assert').equal(require('./soma.js').soma(5, 7), 12));\n", 'frentes/soma.md': ficha });
  git(d, 'add', '-A'); git(d, 'commit', '-qm', 'começo');
  return d;
}
const env = { ...process.env, CLAUDE_CODE_SESSION_ID: 's1' }; delete env.NODE_TEST_CONTEXT;
const roda = (d, n, ...a) => { const r = spawnSync('node', [S(`scripts/${n}.mjs`), ...a], { cwd: d, env, encoding: 'utf8' }); return { cod: r.status, sai: r.stdout + r.stderr }; };
const turno = (d, ...a) => roda(d, 'sozinho', ...a);
const daqui = (min) => new Date(Date.now() + min * 60000).toTimeString().slice(0, 5);
const gancho = (n, e) => { const r = spawnSync('node', [S(`hooks/${n}.mjs`)], { input: JSON.stringify(e), env, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout ? JSON.parse(r.stdout) : null; };
const ia = (cwd, tool_name, tool_input) => gancho('guarda', { cwd, tool_name, tool_input, session_id: 's1' })?.hookSpecificOutput;
const mexeNoTurno = (d, o) => { const p = join(d, '.workflow-ia/sozinho.json'); writeFileSync(p, JSON.stringify({ ...JSON.parse(readFileSync(p, 'utf8')), ...o })); };

test('sozinho: só começa com escopo fechado, branch própria e teste passando', () => {
  const nao = (d, re, ...a) => { const r = turno(d, 'preparar', 'soma', ...a); assert.equal(r.cod, 1, r.sai); assert.match(r.sai, re); };
  const semEscopo = projeto(FICHA); nao(semEscopo, /falta "Pode decidir"/); assert.match(readFileSync(join(semEscopo, 'frentes/soma.md'), 'utf8'), /## Sozinho\n- Pode decidir:/);
  nao(projeto(FICHA.replace('abertas: nenhuma', 'abertas: e o frete?') + SOZINHO), /pergunta aberta/);
  nao(projeto(FICHA.replace('normal', 'rápida').replace('abertas: nenhuma', 'abertas: e o frete?') + SOZINHO), /pergunta aberta/);
  const d = projeto();
  git(d, 'branch', '-m', 'main'); nao(d, /branch/); git(d, 'branch', '-m', 'feat');
  por(d, { 'novo.js': '1' }); nao(d, /sem commit/); execFileSync('git', ['-C', d, 'clean', '-fdq']);
  nao(d, /12 horas/, '--ate', daqui(13 * 60)); nao(d, /é uma hora/, '--ate', '25:00'); nao(d, /1 a 999/, '--turnos', '0');
  por(d, { 'soma.js': 'exports.soma = () => 0;\n' }); git(d, 'commit', '-qam', 'quebra'); nao(d, /já falha antes/);
  nao(projeto(FICHA + SOZINHO.replace('node --test soma.test.js', 'npm publish')), /depende de você/);
});
test('sozinho: devolve a frase do /goal, e pergunta vira recusa anotada', () => {
  const d = projeto();
  assert.equal(ia(d, 'AskUserQuestion', { questions: [] }), undefined);
  assert.equal(ia(d, 'Bash', { command: 'git reset --hard' }).permissionDecision, 'ask');
  const r = turno(d, 'preparar', 'soma', '--ate', daqui(60), '--turnos', '7');
  assert.equal(r.cod, 0, r.sai); assert.match(r.sai, /\/goal Conclua a frente soma .*7 turnos/);
  for (const [t, i] of [['AskUserQuestion', { questions: [{ question: 'qual cor?' }] }], ['ExitPlanMode', {}], ['Bash', { command: 'git reset --hard' }], ['Bash', { command: 'npm install pacote-novo' }]]) {
    const x = ia(d, t, i); assert.equal(x.permissionDecision, 'deny', t); assert.match(x.permissionDecisionReason, /siga em outra parte/);
  }
  const pub = ia(d, 'Bash', { command: 'npm publish' }); assert.equal(pub.permissionDecision, 'deny'); assert.ok(!/libero [A-Z0-9]{5}/.test(pub.permissionDecisionReason));
  assert.equal(ia(d, 'Bash', { command: 'git status' }), undefined);
  assert.match(turno(d, 'relatorio').sai, /qual cor\?/);
  turno(d, 'fim'); assert.equal(ia(d, 'Bash', { command: 'git reset --hard' }).permissionDecision, 'ask');
});
test('sozinho: o turno da pasta principal vale na pasta de worktree', () => {
  const d = projeto(), w = join(mkdtempSync(join(tmpdir(), 'wia-')), 'w');
  assert.equal(turno(d, 'preparar', 'soma', '--ate', daqui(60)).cod, 0); git(d, 'worktree', 'add', '-q', '-b', 'outra', w);
  assert.equal(ia(w, 'Bash', { command: 'git reset --hard' }).permissionDecision, 'deny');
});
test('sozinho: conferir diz o que falta, a trava, a hora e o fim', () => {
  const d = projeto(), c = () => turno(d, 'conferir', 'soma');
  assert.equal(turno(d, 'anotar', 'espera', 'x').cod, 1); assert.equal(c().cod, 2);
  turno(d, 'preparar', 'soma', '--ate', daqui(60));
  assert.match(c().sai, /^CONTINUE.*\n- delegar/s);
  turno(d, 'anotar', 'trava', 'falta a senha de teste'); assert.match(c().sai, /^ESPERA A PESSOA: falta a senha/);
  mexeNoTurno(d, { ate: Date.now() - 1000 }); assert.match(c().sai, /^HORA DE PARAR/);
  const f = join(d, 'frentes/soma.md');
  writeFileSync(f, readFileSync(f, 'utf8').replace('- P1 (R1):', '- P1 (R1): somar · teste: soma.test.js').replace('- Falhou antes:', '- Falhou antes: esperava 12'));
  assert.equal(roda(d, 'ficha', 'rodar', 'soma', '--', 'node', '--test', 'soma.test.js').cod, 0);
  roda(d, 'ficha', 'quebrar', 'soma', 'soma.js', '--', 'node', '--test', 'soma.test.js');
  assert.match(c().sai, /provar: falta o parecer/);
  roda(d, 'ficha', 'revisar', 'soma', 'aprovada', 'li tudo'); 
  assert.match(c().sai, /^TERMINOU/, 'uso real e número depois ficam para a pessoa');
  por(d, { 'soma.js': 'exports.soma = (a, b) => b + a;\n' }); assert.match(c().sai, /mudança sem commit/);
});
test('sozinho: na hora combinada para uma vez, e só a conversa do turno', () => {
  const d = projeto(); turno(d, 'preparar', 'soma', '--ate', daqui(60));
  const fim = (session_id) => gancho('final', { cwd: d, session_id, last_assistant_message: 'oi' });
  assert.equal(fim('s1'), null); mexeNoTurno(d, { ate: Date.now() - 1000 });
  assert.equal(gancho('diario', { cwd: d, session_id: 's1', tool_name: 'Bash', tool_input: { command: 'ls' } }), null, 'ainda há quinze minutos');
  assert.equal(fim('outra'), null); assert.equal(fim('s1').continue, false); assert.equal(fim('s1'), null);
  mexeNoTurno(d, { ate: Date.now() - 16 * 60000, fim: undefined });
  assert.equal(gancho('diario', { cwd: d, session_id: 's1', tool_name: 'Bash', tool_input: { command: 'ls' } }).continue, false);
  assert.match(turno(d, 'relatorio').sai, /Não terminou.*chegou a hora|chegou a hora.*Não terminou/s);
});
test('sozinho: a volta da pessoa oferece o relatório', () => {
  const d = projeto(), h = () => spawnSync('node', [S('hooks/retomar.mjs')], { input: JSON.stringify({ cwd: d, session_id: 's2' }), env, encoding: 'utf8' }).stdout;
  assert.ok(!/ninguém na tela/.test(h())); turno(d, 'preparar', 'soma', '--ate', daqui(60)); assert.match(h(), /ninguém na tela em soma/);
});
