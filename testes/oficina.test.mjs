import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { comparar, lerRodadas, placar } from '../plugin/scripts/avaliar.mjs';
import { carimbar, conferir, gerar, vencidas } from '../plugin/scripts/docs.mjs';
import { impressao } from '../plugin/scripts/ficha.mjs';
import { criar } from '../plugin/scripts/fundacao.mjs';
import { barra, desenhar } from '../plugin/scripts/statusline.mjs';
import { AREAS, abrir } from '../plugin/scripts/verificar.mjs';

const S = (n) => fileURLToPath(new URL(`../plugin/${n}`, import.meta.url)), nu = (t) => t.replace(/\x1b\[[0-9;]*m/g, '');
const por = (d, a) => { for (const [n, t] of Object.entries(a)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); } return d; };
const repo = (a = {}) => { const d = mkdtempSync(join(tmpdir(), 'wia-')); execFileSync('git', ['init', '-q', '-b', 'main', d]); return por(d, a); };
const g = (d, ...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.hooksPath=/dev/null', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const area = (a, arqs) => AREAS[a](abrir(repo(arqs)));

test('cache: chamada sem marca, data no começo e cache sem medida', () => {
  const bom = 'const r = await claude.messages.create({ model: "claude-x", system: [{ text: REGRAS, cache_control: { type: "ephemeral" } }] }); medir(r.usage.cache_read_input_tokens);';
  assert.deepEqual(area('cache', { 'a.js': bom, 'b.js': 'fila.messages.create({ texto })' }), []);
  assert.match(area('cache', { 'a.js': 'anthropic.messages.create({ system: "x" })' }).join(), /sem cache_control/);
  assert.match(area('cache', { 'a.js': bom.replace('text: REGRAS', 'text: `${new Date()}`') }).join(), /nunca acerta/);
  assert.match(area('cache', { 'a.py': 'anthropic.messages.create(cache_control=x)' }).join(), /ninguém sabe/);
});
test('dados: tabela sem linha, linha vazia, dado pessoal sem classe e tabela que saiu', () => {
  const cab = '| Tabela | O que guarda | Classe | Por que guarda | Dono | Guarda por | Quem vê |\n|---|---|---|---|---|---|---|\n', sql = 'CREATE TABLE IF NOT EXISTS clientes (id int, email text); -- CREATE TABLE falsa (x int);';
  const com = (classe, dono = 'Ana') => ({ 'm/1.sql': sql, 'docs/dados.md': `${cab}| \`clientes\` | cadastro | ${classe} | entregar | ${dono} | 2 anos | atendimento |\n` });
  assert.deepEqual(area('dados', { 'a.js': '1' }), []); assert.deepEqual(area('dados', com('Pessoal')), []);
  assert.match(area('dados', { 'm/1.sql': sql }).join(), /falta o arquivo/); assert.match(area('dados', com('Interno')).join(), /email.*não está marcada/);
  assert.match(area('dados', com('Pessoal', '')).join(), /sem dono/);
  assert.match(area('dados', { ...com('Pessoal'), 'm/2.sql': 'create table "Pedidos"(id int);' }).join(), /pedidos, que não está/);
  assert.match(area('dados', { ...com('Pessoal'), 'm/2.sql': 'drop table clientes; create table x(id int)' }).join(), /clientes, que não achei/);
  assert.match(area('dados', { ...com('Interno'), 'm/1.sql': 'create table clientes(id int);', 'm/2.sql': 'alter table clientes add column cpf text;' }).join(), /cpf/);
  assert.match(area('dados', { 'schema.prisma': 'model Cliente {\n  email String\n}\n' }).join(), /1 tabela/);
});
test('ficha: mudança em outro projeto do mesmo repositório não vira risco deste', () => {
  const d = repo({ 'loja/frentes/x.md': 'x', 'outro/migrations/1.sql': 'x' }), f = (n) => spawnSync('node', [S('scripts/ficha.mjs'), ...n], { cwd: join(d, 'loja'), encoding: 'utf8' });
  f(['nova', 'cor']); const p = join(d, 'loja/frentes/cor.md'); writeFileSync(p, readFileSync(p, 'utf8').replace('- Escolha:', '- Escolha: rápida').replace('- Motivo:', '- Motivo: só cor'));
  assert.doesNotMatch(f(['conferir', 'cor', 'trilha']).stdout, /risco/); por(d, { 'loja/migrations/1.sql': 'x' }); const r = f(['conferir', 'cor', 'trilha']); assert.match(r.stdout + r.stderr, /risco/);
});
test('git: branch grande, pasta solta e falta de cópia remota', () => {
  const d = repo({ 'a.txt': '1' }); assert.deepEqual(AREAS.git(abrir(d)), []);
  g(d, 'add', '-A'); g(d, 'commit', '-qm', 'a'); assert.match(AREAS.git(abrir(d)).join(), /não tem cópia remota/);
  g(d, 'remote', 'add', 'origin', 'https://exemplo.invalid/x.git'); assert.deepEqual(AREAS.git(abrir(d)), []);
  g(d, 'switch', '-qc', 'feat/x'); por(d, { 'b.txt': 'l\n'.repeat(500) }); g(d, 'add', '-A'); execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'b'], { env: { ...process.env, GIT_COMMITTER_DATE: '2020-01-01T00:00:00Z' } });
  const a = AREAS.git(abrir(d)).join(); assert.match(a, /acrescenta 500 linhas/); assert.match(a, /feat\/x está parada/);
  const w = `${d}-w`; g(d, 'worktree', 'add', '-q', w, 'main'); por(w, { 'c.txt': '1' }); assert.match(AREAS.git(abrir(d)).join(), /alteração sem commit/);
});
test('rust: queda, dinheiro quebrado, consulta montada e teste fora da conta', () => {
  const cfg = { 'Cargo.toml': '[workspace.lints.clippy]\nall = "deny"\n', 'rust-toolchain.toml': 'x' };
  assert.deepEqual(area('rust', { ...cfg, 'src/a.rs': 'pub fn a() {} // .unwrap()\n// SAFETY: conferido\nunsafe { x() }\n#[cfg(test)]\nmod t { fn b() { x.unwrap(); } }' }), []);
  for (const [c, re] of [['x.unwrap();', /cai aqui/], ['struct A { valor_total: f64 }', /ponto flutuante/], ['sqlx::query(&format!("a {b}"))', /montada/], ['#[allow(dead_code)]', /desligado/], ['unsafe { x() }', /SAFETY/]]) assert.match(area('rust', { ...cfg, 'src/a.rs': c }).join(), re, c);
  assert.match(area('rust', { 'Cargo.toml': '[package]', 'src/a.rs': '' }).join(), /lints.*toolchain/);
});
test('avaliar: placar, aviso de avaliação fraca e comparação', () => {
  const l = (caso, passou, x = {}) => JSON.stringify({ caso, grupo: 'regressao', espera: 'faz', passou, ...x });
  const fraca = placar(lerRodadas([l('a', true), l('b', false)].join('\n'))); assert.deepEqual(fraca.quebrou, ['b']);
  for (const re of [/comece com 20/, /só um lado/, /menos de 3/, /reserva/, /b nunca passou/]) assert.match(fraca.avisos.join('\n'), re);
  const boa = []; for (let i = 0; i < 20; i++) for (let r = 1; r <= 3; r++) boa.push(l(`c${i}`, !(i === 19 && r === 1), { rodada: r, grupo: i < 12 ? 'regressao' : i < 16 ? 'reserva' : 'capacidade', espera: i % 2 ? 'faz' : 'nao-faz' }));
  const p = placar(lerRodadas(boa.join('\n'))); assert.deepEqual(p.avisos, []); assert.deepEqual(p.quebrou, []); assert.deepEqual(p.instaveis, ['c19 (67%)']);
  const c = comparar(lerRodadas([l('a', true), l('b', false), l('z', true)].join('\n')), lerRodadas([l('a', false), l('b', true), l('n', true)].join('\n')));
  assert.deepEqual([c.piorou[0].caso, c.melhorou[0].caso, c.sumiu[0], c.novo[0]], ['a', 'b', 'z', 'n']);
  for (const ruim of ['x', '{"caso":"a"}', l('a', true, { grupo: 'x' }), l('a', true, { espera: 'x' }), '', [l('a', true, { rodada: 1 }), l('a', true, { rodada: 1 })].join('\n')]) assert.throws(() => lerRodadas(ruim), Error, ruim);
  assert.equal(spawnSync('node', [S('scripts/avaliar.mjs'), 'placar', 'nao-existe']).status, 2);
});
test('docs: uma porcentagem no nome não esconde o próximo link quebrado', () => {
  const d = repo({ 'docs/guia.md': '[taxa](100%.md) [outra](ausente.md)', 'docs/100%.md': '' });
  const r = spawnSync(process.execPath, [S('scripts/docs.mjs'), 'conferir'], { cwd: d, encoding: 'utf8' });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /ausente\.md/);
  assert.doesNotMatch(r.stdout, /100%/);
});
test('docs: distingue o sinal de número no arquivo da âncora e avisa se a codificação falhar', () => {
  const d = repo({ 'docs/guia.md': '[leia](Guia%20de%20a%C3%A7%C3%A3o%23A.md#inicio) [erro](%FF.md) [outra](fim.md)', 'docs/Guia de ação#A.md': '' });
  const avisos = conferir(d);
  assert.equal(avisos.length, 2);
  assert.match(avisos[0], /%FF.md/);
  assert.match(avisos[1], /fim.md/);
});
test('docs: exemplos de marcas não vigiam arquivos nem recebem carimbo', () => {
  const d = repo({ 'docs/guia.md': 'Exemplo: `<!-- vigia: src/conta, api/rotas.ts -->`.' });
  assert.deepEqual(conferir(d), []);
  assert.throws(() => carimbar(d, 'docs/guia.md', 'Ana'), /não diz o que vigia/);
});
test('docs: ignora cercas em listas e citações sem esconder o link seguinte', () => {
  for (const margem of ['    ', '\t', '> ', '> > ', '  > \t']) {
    const exemplo = ['```md', '[exemplo](nada.md)', '<!-- vigia: falso.js -->', '```'].map((l) => margem + l).join('\n');
    const d = repo({ 'docs/x.md': '- Passo:\n\n' + exemplo + '\n\n[real](depois.md)\n' });
    assert.deepEqual(conferir(d), ['docs/x.md aponta para depois.md, que não existe'], JSON.stringify(margem));
  }
});
test('docs: uma cerca citada não fecha o exemplo ao redor nem esconde a página depois da citação', () => {
  const pagina = ['```md', '> ```', '[exemplo](ignorar.md)', '```', '[real](um.md)', '> ~~~', '> [exemplo](ignorar.md)', '', '[real](dois.md)'].join('\n');
  assert.deepEqual(conferir(repo({ 'x.md': pagina })), ['x.md aponta para um.md, que não existe', 'x.md aponta para dois.md, que não existe']);
});
test('docs: a cerca pode terminar com mais sinais ou seguir até o fim da página', () => {
  const pagina = '~~~md\n<!-- vigia: falso.js -->\n~~~~\n[real](falta.md)\n```md\n<!-- vivo:versao -->\nexemplo\n<!-- /vivo -->';
  const d = repo({ 'README.md': pagina });
  assert.deepEqual(conferir(d), ['README.md aponta para falta.md, que não existe']);
  assert.deepEqual(gerar(d), []);
  assert.equal(readFileSync(join(d, 'README.md'), 'utf8'), pagina);
});
test('docs: gerar e carimbar preservam o exemplo e atualizam só as marcas reais', () => {
  const exemplo = ['```md', '<!-- vigia: falso.js -->', '<!-- conferido: 123456789abc em 2026-01-01 por Ana -->',
    '<!-- vivo:versao -->', 'exemplo', '<!-- /vivo -->', '```', '~~~md', '<!-- vivo:inexistente -->', '[link](ignorar.md)', '~~~', ''].join('\r\n');
  const d = repo({ 'a.js': '1', 'CHANGELOG.md': '## 1.2.3', 'docs/guia.md': exemplo + '<!-- vigia: a.js -->\r\n<!-- vivo:versao -->\r\n<!-- /vivo -->\r\n' });
  assert.deepEqual(gerar(d), ['docs/guia.md']);
  carimbar(d, 'docs/guia.md', 'Bia');
  carimbar(d, 'docs/guia.md', 'Caio');
  const t = readFileSync(join(d, 'docs/guia.md'), 'utf8');
  assert.ok(t.startsWith(exemplo));
  assert.match(t.slice(exemplo.length), /por Caio -->\r\n<!-- vivo:versao -->\r\nVersão 1\.2\.3\./);
  assert.doesNotMatch(t, /por Bia/);
  assert.deepEqual(conferir(d), []);
  por(d, { 'a.js': '2' });
  assert.match(vencidas(d).join(), /a.js mudou/);
});
test('docs: bloco se refaz, página vigia o código e o gerado não vence a prova', () => {
  const d = repo({ 'package.json': '{"scripts":{"test":"node --test"}}', 'src/a.js': '1', 'docs/x.md': '<!-- vigia: src -->\n[a](../src/a.js) `[b](nada.md)`\n<!-- vivo:comandos -->\n<!-- /vivo -->\n', '.workflow-ia.json': '{"docs":"vivas"}' });
  assert.match(conferir(d).join(), /bloco velho/); const antes = impressao(d);
  const gancho = () => spawnSync('node', [S('hooks/docs.mjs')], { input: JSON.stringify({ cwd: d }), encoding: 'utf8' }).stdout;
  assert.match(gancho(), /atualizei docs\/x\.md/); assert.match(readFileSync(join(d, 'docs/x.md'), 'utf8'), /npm run test/); assert.equal(impressao(d), antes); assert.deepEqual(gerar(d), []);
  assert.match(vencidas(d).join(), /nunca foi conferida/); carimbar(d, 'docs/x.md', 'Ana'); assert.deepEqual(conferir(d), []); assert.equal(gancho(), '');
  por(d, { 'src/a.js': '2' }); assert.match(vencidas(d).join(), /pode estar velha/); assert.notEqual(impressao(d), antes);
  carimbar(d, 'docs/x.md', 'Ana'); assert.equal(readFileSync(join(d, 'docs/x.md'), 'utf8').match(/conferido:/g).length, 1);
  rmSync(join(d, 'src/a.js')); assert.match(conferir(d).join(), /vigia src, que não existe/); assert.match(conferir(d).join(), /aponta para/);
  assert.throws(() => carimbar(d, '../fora.md', 'Ana')); por(d, { '.workflow-ia.json': '{}' }); assert.equal(gancho(), '', 'desligado, não mexe');
});
test('fundação: cria, não escreve por cima e nasce passando nas conferências', () => {
  const d = repo({ 'README.md': 'meu' }), r = criar(d, 'Padaria Sol', { junto: true, dia: '2026-12-25' });
  assert.deepEqual(r.mantidos, ['README.md']); assert.equal(readFileSync(join(d, 'README.md'), 'utf8'), 'meu'); assert.ok(existsSync(join(d, '.gitignore')) && existsSync(join(d, 'decisoes/2026-12-25-arquitetura.md')));
  for (const x of r.feitos) assert.doesNotMatch(readFileSync(join(d, x), 'utf8'), /\{\{/, x);
  for (const a of ['arquitetura', 'memoria', 'contexto-tokens', 'dados']) assert.deepEqual(AREAS[a](abrir(d)), [], a);
  assert.deepEqual(conferir(d).filter((x) => !/nunca foi conferida/.test(x)), []); assert.deepEqual(criar(d, 'Padaria Sol', { junto: true, dia: '2026-12-25' }).feitos, []);
  const s = repo(), { base } = criar(s, 'Sol', { rust: true, dia: '2026-12-25' }); assert.ok(base.endsWith('-projeto') && existsSync(join(base, 'memoria/INDICE.md')) && !existsSync(join(s, 'decisoes'))); assert.deepEqual(AREAS.arquitetura(abrir(base)), []); assert.deepEqual(AREAS.rust(abrir(s)), []); assert.equal(AREAS.dados(abrir(s)).length, 2, 'dono e prazo ficam para a pessoa');
  assert.throws(() => criar(s, 'Sol', { rust: true })); assert.throws(() => criar(s, 'a\nb'));
});
test('statusline: desenha, aguenta falta de dado e não mostra conta', () => {
  const t = 1e12, e = { cwd: '/p/loja', model: { display_name: 'M' }, email: 'ana@x.com', context_window: { used_percentage: 85, total_input_tokens: 170000, context_window_size: 200000 }, prompt_cache: { warm: true, hit_ratio: 0.9, expires_at: 1e9 + 600, misses: 2, last_miss_cause: { causes: ['ttl_expired_5m'] } }, rate_limits: { five_hour: { used_percentage: 10, resets_at: 1e9 + 7200 } } };
  const x = nu(desenhar(e, { agora: t, galho: 'm\x1b[31main' })); assert.match(x, /loja · ⎇ m\[31main · M/); assert.match(x, /85%  170k de 200k/); assert.match(x, /90%  quente por 10min · 2 perda\(s\): ficou parado/); assert.match(x, /renova em 2h00/); assert.match(x, /contexto cheio/); assert.doesNotMatch(x, /ana@/);
  assert.match(nu(desenhar({})), /esperando a primeira/); assert.equal(barra(0).join('').length, 10); assert.equal(barra(100).join(''), '█'.repeat(10)); for (const p of [1, 33, 99, 150]) assert.equal(barra(p).join('').length, 10);
});
test('statusline: instala, respeita a que existe e volta ao que era', () => {
  const d = mkdtempSync(join(tmpdir(), 'wia-casa-')), p = join(d, 'settings.json'), env = { ...process.env, CLAUDE_CONFIG_DIR: d };
  const f = (...a) => spawnSync('node', [S('scripts/statusline.mjs'), ...a], { env, encoding: 'utf8', input: '{"cwd":"."}' }), original = { model: 'x', statusLine: { type: 'command', command: 'minha' } };
  writeFileSync(p, JSON.stringify(original)); assert.equal(f('instalar').status, 2); assert.deepEqual(JSON.parse(readFileSync(p, 'utf8')), original);
  assert.equal(f('instalar', '--trocar').status, 0); assert.equal(f('instalar').status, 0, 'atualizar não pede troca'); const s = JSON.parse(readFileSync(p, 'utf8')); assert.equal(s.model, 'x');
  assert.match(spawnSync(s.statusLine.command, { shell: true, input: '{"cwd":".","model":{"id":"m"}}', encoding: 'utf8' }).stdout, /contexto/, 'a cópia roda sozinha');
  assert.equal(f('remover').status, 0); assert.deepEqual(JSON.parse(readFileSync(p, 'utf8')), original); assert.ok(!existsSync(join(d, 'workflow-ia-statusline.mjs'))); assert.equal(f('remover').status, 2);
  writeFileSync(p, '{ quebrado'); assert.equal(f('instalar').status, 2); assert.equal(readFileSync(p, 'utf8'), '{ quebrado');
});
test('pasta do projeto: a spec nasce fora, e o repositório do código fica limpo', () => {
  const pai = mkdtempSync(join(tmpdir(), 'wia-pai-')), d = join(pai, 'loja'), casa = join(pai, 'loja-projeto'); execFileSync('git', ['init', '-q', '-b', 'main', d]); por(d, { 'a.js': '1', '.gitignore': 'x\n' }); g(d, 'add', '-A'); g(d, 'commit', '-qm', 'a');
  const f = (cwd, ...a) => spawnSync('node', [S('scripts/ficha.mjs'), ...a], { cwd, encoding: 'utf8' }), codigo = impressao(d);
  assert.equal(f(d, 'nova', 'sinal').status, 0); assert.ok(existsSync(join(casa, 'frentes/sinal.md'))); assert.equal(g(d, 'status', '--porcelain'), '', 'nada novo no repositório');
  f(d, 'erro', 'soma', 'contou em dobro'); assert.ok(existsSync(join(casa, 'memoria/erros-da-ia.md'))); assert.equal(g(d, 'status', '--porcelain'), ''); assert.equal(impressao(d), codigo);
  g(d, 'worktree', 'add', '-q', join(pai, 'loja-b'), '-b', 'b'); assert.match(f(join(pai, 'loja-b'), 'estado').stdout, /sinal: parou/); assert.ok(!existsSync(join(pai, 'loja-b-projeto')));
  por(d, { 'docs/x.md': '<!-- vivo:frentes -->\n<!-- /vivo -->\n<!-- vivo:decisoes -->\n<!-- /vivo -->\n' }); por(casa, { 'decisoes/2026-01-01-x.md': '- Decisão: SEGREDO' }); gerar(d); assert.doesNotMatch(readFileSync(join(d, 'docs/x.md'), 'utf8'), /SEGREDO|sinal/);
  assert.match(AREAS.projeto(abrir(d)).join(), /cópia remota.*sem commit/); por(d, { 'frentes/y.md': 'x' }); assert.match(AREAS.projeto(abrir(d)).join(), /mova para a pasta/);
});
test('pasta do projeto: leva o que já existia, aceita outra pasta e recusa lugar errado', () => {
  const pai = mkdtempSync(join(tmpdir(), 'wia-pai-')), d = join(pai, 'loja'); execFileSync('git', ['init', '-q', d]); por(d, { 'frentes/velha.md': 'x', 'memoria/INDICE.md': 'y' });
  const f = (...a) => spawnSync('node', [S('scripts/ficha.mjs'), ...a], { cwd: d, encoding: 'utf8' });
  f('nova', 'nova'); assert.ok(existsSync(join(d, 'frentes/nova.md')), 'quem já guarda no código não é mudado sem pedir');
  assert.equal(f('projeto', 'dentro').status, 2); por(pai, { 'ocupada/z.txt': 'z' }); assert.equal(f('projeto', '../ocupada').status, 2); assert.ok(existsSync(join(d, 'frentes/velha.md')));
  assert.equal(f('projeto', '../time').status, 0); for (const n of ['frentes/velha.md', 'frentes/nova.md', 'memoria/INDICE.md']) assert.ok(existsSync(join(pai, 'time', n)) && !existsSync(join(d, n)), n);
  por(d, { '.workflow-ia.local.json': '{"pastaDoProjeto":"../sumiu"}' }); const r = f('nova', 'z'); assert.equal(r.status, 2); assert.match(r.stderr, /não achei a pasta/); assert.ok(!existsSync(join(d, 'frentes')));
});
test('scripts: funcionam quando a pasta do plugin está atrás de um atalho', (t) => {
  const d = mkdtempSync(join(tmpdir(), 'wia-atalho-')), a = join(d, 'plugin com espaço');
  symlinkSync(S('.'), a, process.platform === 'win32' ? 'junction' : 'dir');
  t.after(() => unlinkSync(a));
  for (const n of readdirSync(S('scripts')).filter((n) => /process\.argv\[1\]/.test(readFileSync(S(`scripts/${n}`), 'utf8')))) {
    const r = spawnSync('node', [join(a, 'scripts', n)], { cwd: d, encoding: 'utf8', input: '{}' }); assert.ok((r.stdout + r.stderr).trim(), `${n} ficou calado`);
  }
  const g1 = spawnSync('node', [join(a, 'hooks/guarda.mjs')], { cwd: repo(), encoding: 'utf8', input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git push --force origin main' }, session_id: 'x' }) });
  assert.match(g1.stdout + g1.stderr, /deny|barrad|force/i, 'a guarda também age');
});
