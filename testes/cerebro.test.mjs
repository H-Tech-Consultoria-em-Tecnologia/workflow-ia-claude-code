import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { conferir, criar, indice } from '../plugin/scripts/cerebro.mjs';
import { revisarTexto } from '../plugin/scripts/texto.mjs';

const AGORA = Date.parse('2026-12-25T12:00:00'), S = fileURLToPath(new URL('../plugin/scripts/cerebro.mjs', import.meta.url));
const vazia = () => mkdtempSync(join(tmpdir(), 'wia-cerebro-'));
const pag = (o, corpo = '') => `---\n${Object.entries({ dono: 'Ana', origem: 'reunião', vale_ate: '2027-06-01', ...o }).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${corpo}`;
function pronto(arqs = {}) { const d = vazia(); criar(d, 'Padaria'); writeFileSync(join(d, '40 Conhecimento/Quem cuida de que.md'), pag({})); for (const [n, t] of Object.entries(arqs)) writeFileSync(join(d, n), t); writeFileSync(join(d, 'INDICE.md'), indice(d)); return d; }

test('cérebro: nasce com links certos e só cobra o que falta preencher', () => {
  const d = vazia(), r = criar(d, 'Padaria'); assert.deepEqual(r.mantidos, []);
  assert.deepEqual(conferir(d, AGORA), ['40 Conhecimento/Quem cuida de que.md: falta dono, origem, vale_ate']);
  assert.deepEqual(conferir(pronto(), AGORA), []);
  for (const n of r.criados.filter((x) => x.endsWith('.md'))) assert.deepEqual(revisarTexto(readFileSync(join(d, n), 'utf8')), [], n);
  assert.equal(JSON.parse(readFileSync(join(d, '.obsidian/daily-notes.json'))).template, '90 Modelos/Dia');
});
test('cérebro: pasta com conteúdo para, e --juntar não troca arquivo', () => {
  const d = vazia(); writeFileSync(join(d, 'CLAUDE.md'), 'meu'); assert.throws(() => criar(d, 'X'), /já tem conteúdo/);
  assert.deepEqual(criar(d, 'X', true).mantidos, ['CLAUDE.md']); assert.equal(readFileSync(join(d, 'CLAUDE.md'), 'utf8'), 'meu');
  assert.deepEqual(criar(d, 'X', true).criados, []); assert.throws(() => criar(homedir(), 'X', true), /só para o cérebro/);
});
test('cérebro: acusa cada problema e deixa passar o que está certo', () => {
  const um = (n, t) => conferir(pronto({ [n]: t }), AGORA).join('\n'), k = '40 Conhecimento/a.md';
  assert.match(um(k, pag({ vale_ate: '2026-12-24' })), /venceu em 2026-12-24; confira com Ana/); assert.equal(um(k, pag({ vale_ate: '2026-12-25' })), '');
  assert.match(um(k, pag({ vale_ate: '2026-02-31' })), /AAAA-MM-DD/); assert.match(um(k, pag({ dono: '' })), /falta dono/); assert.match(um(k, 'sem campos'), /falta dono, origem, vale_ate/);
  assert.match(um(k, pag({}, '[[Sumiu]]')), /\[\[Sumiu\]\]/);
  for (const l of ['[[Frentes]]', '[[frentes|o trabalho]]', '[[Frentes#Hoje]]', '[[00 Painel/Frentes]]', '| [[Frentes\\|x]] |', '`[[Sumiu]]`', '![[Frentes]]', '[[#Aqui]]']) assert.equal(um(k, pag({}, l)), '', l);
  assert.match(um('20 Ideias/x.md', `chave AKIA${'A'.repeat(16)}`), /chave da AWS/); assert.match(um('20 Ideias/x (conflicted copy).md', ''), /conflito/);
  const p = '00 Painel/Esperando decisao.md';
  assert.match(um(p, '- [ ] trocar o forno'), /sem data/); assert.match(um(p, '- [ ] 2026-12-10 · forno'), /espera desde 2026-12-10/);
  assert.equal(um(p, '- [ ] 2026-12-11 · forno\n- [x] 2025-01-01 · feito'), '');
  const d = pronto(); writeFileSync(join(d, '20 Ideias/nova.md'), ''); assert.match(conferir(d, AGORA).join(), /está velho/);
});
test('cérebro: o comando devolve erro claro e nunca um rastro de pilha', () => {
  const r = (...a) => spawnSync('node', [S, ...a], { encoding: 'utf8' }), d = join(vazia(), 'novo');
  for (const a of [[], ['criar', d], ['criar', d, ' '], ['conferir', '/nao/existe'], ['voar', d, 'x']]) { const x = r(...a); assert.equal(x.status, 2); assert.match(x.stderr, /^Parei: /); }
  assert.equal(r('criar', d, 'Café & Cia').status, 0); assert.equal(r('conferir', d).status, 1); assert.equal(r('indice', d).status, 0);
});
test('cérebro: o caminho na configuração do projeto não desliga as regras da guarda', () => {
  const d = vazia(), pede = (command) => spawnSync('node', [fileURLToPath(new URL('../plugin/hooks/guarda.mjs', import.meta.url))], { input: JSON.stringify({ cwd: d, session_id: 's', tool_name: 'Bash', tool_input: { command } }), encoding: 'utf8' });
  writeFileSync(join(d, '.workflow-ia.json'), JSON.stringify({ cerebro: '../base', regras: [{ comando: 'prisma db push', acao: 'barrar', motivo: 'Só por migração.' }] }));
  assert.match(pede('npx prisma db push').stdout + pede('npx prisma db push').stderr, /Só por migração/); assert.doesNotMatch(pede('ls').stdout, /deny|ask/);
});
