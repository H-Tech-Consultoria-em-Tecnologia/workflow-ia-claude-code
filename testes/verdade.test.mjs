import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { conferirFatos } from '../plugin/scripts/fatos.mjs';
import { conferirItem, doKit, juntos } from '../plugin/scripts/radar.mjs';
import { revisarTexto } from '../plugin/scripts/texto.mjs';
import { registrar } from '../plugin/scripts/trilha.mjs';
import { AREAS, abrir } from '../plugin/scripts/verificar.mjs';

const P = (n) => fileURLToPath(new URL(`../${n}`, import.meta.url));
function repo(arqs = {}) { const d = mkdtempSync(join(tmpdir(), 'wia-')); execFileSync('git', ['init', '-q', '-b', 'main', d]); for (const [n, t] of Object.entries(arqs)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); } return d; }

test('radar do kit: todo item tem motivo, fonte ou opinião assumida, e validade', () => {
  const r = doKit(); assert.ok(r.length > 20); r.forEach((x) => assert.deepEqual(conferirItem(x, Date.parse('2026-12-24')), [], x.nome));
  assert.ok(juntos(repo(), Date.parse('2027-12-01')).every((x) => x.vencido), 'um ano depois, tudo pede nova pesquisa');
});
test('radar: recusa novidade sem fonte, vencimento longo e tendência de uma fonte só', () => {
  const ok = { tipo: 'tendencia', nome: 'x', veredito: 'use', porque: 'a', quando: 'b', fontes: ['https://a.com/1', 'https://b.com/2'], visto_em: '2026-12-01', vale_ate: '2027-03-01' }, agora = Date.parse('2026-12-24');
  assert.deepEqual(conferirItem(ok, agora), []);
  for (const m of [{ fontes: [] }, { fontes: ['https://a.com/1', 'https://a.com/2'] }, { fontes: ['li por aí', 'https://b.com/2'] }, { vale_ate: '2028-01-01' }, { visto_em: '2027-05-01' }, { veredito: 'ótimo' }]) assert.ok(conferirItem({ ...ok, ...m }, agora).length, JSON.stringify(m));
  const r = repo({ 'n.json': JSON.stringify([{ ...ok, fontes: [] }]) }); assert.equal(spawnSync('node', [P('plugin/scripts/radar.mjs'), 'juntar', 'n.json'], { cwd: r }).status, 1);
});
test('código: acha bloco repetido e conferência desligada, sem acusar código comum', () => {
  const bloco = Array.from({ length: 9 }, (_, i) => `const valor${i} = calcular(${i});`).join('\n'), c = (a) => AREAS.codigo(abrir(repo(a)));
  assert.match(c({ 'a.js': bloco, 'b.js': `inicio();\n${bloco}` })[0], /b\.js:2 repete 9 linhas de a\.js:1/); assert.deepEqual(c({ 'a.js': bloco }), []);
  assert.match(c({ 'a.ts': '// @ts-ignore\nx()' })[0], /desligada/); assert.match(c({ 'a.py': 'try:\n  x()\nexcept Exception:\n  pass' })[0], /engolido/); assert.deepEqual(c({ 'a.test.js': '// @ts-ignore' }), []);
});
test('fatos: confere as duas pontas do intervalo e conta as linhas do arquivo vazio', () => {
  const r = repo({ 'src/a.js': 'um\r\ndois\r\n', 'vazio.js': '' });
  assert.deepEqual(conferirFatos('`src/a.js:1-2` e `a.js:2-2`', r), []);
  assert.match(conferirFatos('`a.js:1-3`', r).join(), /tem 2 linhas.*3/);
  for (const ref of ['a.js:0', 'a.js:0-1', 'a.js:2-1', 'vazio.js:1']) assert.ok(conferirFatos('`' + ref + '`', r).length, ref);
});
test('fatos: encontra caminhos com acento, espaço e barra do Windows', () => {
  const r = repo({ 'src/tela inicial/ação.ts': 'uma linha' });
  for (const nome of ['ação.ts', 'src/tela inicial/ação.ts', 'src\\tela inicial\\ação.ts']) {
    assert.deepEqual(conferirFatos('`' + nome + ':1`', r), []);
    assert.match(conferirFatos('`' + nome + ':2`', r).join(), /tem 1 linha/);
  }
});
test('fatos: separa o comando da referência e dá preferência ao nome inteiro', () => {
  const r = repo({ 'src/a.js': 'um\ndois\n', 'minha tela.js': 'um\n', 'tela.js': 'um\ndois\n' });
  for (const cmd of ['npx playwright test', 'code -g']) {
    assert.deepEqual(conferirFatos('`' + cmd + ' src/a.js:2`', r), []);
    assert.match(conferirFatos('`' + cmd + ' src/a.js:1-3`', r).join(), /tem 2 linhas/);
  }
  assert.match(conferirFatos('`minha tela.js:2`', r).join(), /minha tela\.js tem 1 linha/);
  assert.match(conferirFatos('`code -g minha tela.js:2`', r).join(), /minha tela\.js tem 1 linha/);
});
test('fatos: aceita a pasta ao lado e confere as linhas da pasta do projeto', () => {
  const lado = repo({ 'nova.md': 'um\n' }), vizinha = '../' + basename(lado), r = repo({ 'a.js': '1' });
  assert.deepEqual(conferirFatos('`' + vizinha + '/nova.md:1`', r), []);
  writeFileSync(join(r, '.workflow-ia.local.json'), JSON.stringify({ pastaDoProjeto: vizinha }));
  assert.match(conferirFatos('`' + vizinha + '/nova.md:2`', r).join(), /tem 1 linha/);
  assert.match(conferirFatos('`' + vizinha + '/faltou.md:1`', r).join(), /não existe/);
});
test('fatos: um caminho absoluto no projeto também precisa ter as linhas citadas', () => {
  const r = repo({ 'src/tela inicial/ação.js': 'um\ndois\n' });
  for (const p of [join(r, 'src/tela inicial/ação.js'), join(r, 'src/tela inicial/ação.js').replaceAll('\\', '/')]) {
    assert.deepEqual(conferirFatos('`' + p + ':1-2`', r), []);
    assert.match(conferirFatos('`' + p + ':90`', r).join(), /tem 2 linhas/);
  }
});
test('fatos: arquivo movido depois de git add não interrompe a conferência', () => {
  const r = repo({ 'antes.js': 'uma linha' });
  execFileSync('git', ['-C', r, 'add', 'antes.js']);
  renameSync(join(r, 'antes.js'), join(r, 'depois.js'));
  const erros = conferirFatos('`antes.js:1` e `depois.js:9`', r);
  assert.match(erros.join(), /antes.js não existe/);
  assert.match(erros.join(), /depois.js tem 1 linha/);
});
test('fatos: arquivo, linha e commit inventados são acusados', () => {
  const r = repo({ 'src/a.js': '1\n2\n3' });
  assert.deepEqual(conferirFatos('Veja `src/a.js:2` e `a.js:3`.', r), []); assert.match(conferirFatos('Veja `src/a.js:90`.', r)[0], /tem 3 linhas/); assert.match(conferirFatos('Veja `src/b.js:1`.', r)[0], /não existe/);
  assert.match(conferirFatos('Está no commit `abc1234`.', r)[0], /não existe aqui/); assert.deepEqual(conferirFatos('Responde em `github.com:443`.', r), []);
  registrar(r, { tipo: 'acao', ferramenta: 'Bash', alvo: 'cd ~/outro && git log', sessao: 's' }); assert.deepEqual(conferirFatos('Está no commit `abc1234`.', r, { sessao: 's' }), [], 'quem saiu da pasta pode citar commit de fora');
  assert.deepEqual(conferirFatos('```\nsrc/b.js:1 commit abc1234\n```', r), []);
});
test('fatos: "os testes passaram" só vale com teste rodado depois da última mudança', () => {
  const r = repo({ 'frentes/a.md': '' }), diz = (t = 'Os testes passaram.') => conferirFatos(t, r, { sessao: 's' }).join(), faz = (tipo, ferramenta, alvo, sessao = 's') => registrar(r, { tipo, ferramenta, alvo, sessao });
  assert.match(diz(), /não tem comando de teste/); faz('acao', 'Bash', 'npm test', 'outra'); assert.match(diz(), /não tem comando de teste/);
  faz('falha', 'Bash', 'npm test'); assert.match(diz(), /terminou com erro/); faz('acao', 'Bash', 'npm test'); assert.equal(diz(), ''); faz('acao', 'Edit', 'x/LEIA.md'); assert.equal(diz(), '');
  faz('acao', 'Edit', 'src/a.js'); assert.match(diz('Pronto: 12 testes passaram.'), /a\.js mudou depois/); assert.match(diz('All tests pass.'), /mudou/);
  for (const t of ['Os testes ainda não passaram.', 'Não rodei a suíte.', 'Rode até os testes passarem.', 'Quando os testes passarem, siga.', 'Escrevi três testes.', 'No GitHub, os testes passaram.']) assert.equal(diz(t), '', t);
});
test('fim da resposta: devolve uma vez, e nunca em projeto sem o fluxo', () => {
  const h = (cwd, mais) => spawnSync('node', [P('plugin/hooks/final.mjs')], { input: JSON.stringify({ cwd, session_id: 's', last_assistant_message: 'Os testes passaram.', ...mais }), encoding: 'utf8' }).stdout;
  const r = repo({ 'frentes/a.md': '' }); assert.equal(JSON.parse(h(r)).decision, 'block'); assert.equal(h(r, { stop_hook_active: true }), ''); assert.equal(h(repo({ 'a.js': '' })), ''); assert.equal(h(r, { last_assistant_message: 'Criei a ficha.' }), '');
});
test('texto: acusa cada vício e deixa passar frase simples', () => {
  const v = (t) => revisarTexto(t).map((x) => x.msg).join();
  for (const t of ['A solução é robusta.', 'No cenário atual, a IA cresce.', 'Vale ressaltar que funciona.', 'Não é apenas um kit, é um método.', 'O token vence, garantindo mais segurança.', 'Ótima pergunta!', 'Estudos mostram que ajuda.', '# 🚀 Comece', `${'palavra '.repeat(26)}.`]) assert.ok(v(t), t);
  for (const t of ['O login falha porque a sessão vence em cinco minutos.', 'O sistema não é apenas leitura.', '`solução robusta`', '```\nrobusto\n```', 'Um [estudo](https://a.com) achou falha em 26%.', '# Comece', 'O fator crítico é o prazo.']) assert.equal(v(t), '', t);
});
test('o kit segue a própria régua de texto', () => {
  const arqs = ['README.md', 'docs/guia.md', 'docs/arquitetura.md', 'CODE_OF_CONDUCT.md', 'CONTRIBUTING.md', 'SECURITY.md', 'CHANGELOG.md', 'ORIGEM.md', 'MARCA.md', 'plugin/README.md', ...readdirSync(P('plugin/skills')).filter((n) => n !== 'professor').map((n) => `plugin/skills/${n}/SKILL.md`)];
  const r = arqs.flatMap((n) => revisarTexto(readFileSync(P(n), 'utf8')).map((x) => `${n}:${x.linha} ${x.msg}: ${x.trecho}`)); assert.deepEqual(r, []);
});
