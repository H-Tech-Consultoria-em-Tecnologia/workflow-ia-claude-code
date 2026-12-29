import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { julgarComando, julgarEdicao, pacotesNovos, separar } from '../plugin/hooks/guarda.mjs';
import { TRILHAS, aceitar, conferir, impressao, sinaisDeRisco } from '../plugin/scripts/ficha.mjs';
import { quebrar } from '../plugin/scripts/quebrar.mjs';
import { examinar, relatorio } from '../plugin/scripts/raio-x.mjs';
import { AREAS, abrir, medirBusca } from '../plugin/scripts/verificar.mjs';

const S = (n) => fileURLToPath(new URL(`../plugin/${n}`, import.meta.url));
const CHAVE = ['AKIA', 'ABCDEFGHIJKLMNOP'].join('');
function repo(arqs = {}) {
  const d = mkdtempSync(join(tmpdir(), 'wia-'));
  execFileSync('git', ['init', '-q', '-b', 'main', d]);
  por(d, arqs);
  return d;
}
function por(d, arqs) { for (const [n, t] of Object.entries(arqs)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); } }
const versionar = (d) => { execFileSync('git', ['-C', d, 'add', '-A']); return d; };
const area = (a, arqs) => AREAS[a](abrir(repo(arqs)));
const d = (c, o) => julgarComando(c, o)?.decisao ?? 'passa';

test('guarda: barra juntar e aprovar PR', () => {
  for (const c of ['gh pr merge 1', 'cd x && gh pr merge 1 --squash', 'GH_TOKEN=a gh pr merge 2', 'bash -c "gh pr merge 1"', 'gh api -X PUT repos/a/b/pulls/3/merge', 'gh pr review 1 --approve', 'gh pr review 1 -a']) assert.equal(d(c), 'deny', c);
  assert.equal(d('gh pr merge 1', { merge: 'liberar' }), 'portao');
});
test('guarda: não confunde texto com comando', () => {
  for (const c of ['echo "gh pr merge 1"', "git commit -m 'fala de git push --force'", 'gh pr view 1', 'gh pr create --title "merge"', 'git push origin minha-branch', 'rm -rf node_modules', 'git status']) assert.equal(d(c), 'passa', c);
  assert.deepEqual(separar('a "b; c" | d'), [['a', 'b; c'], ['d']]);
});
test('guarda: push, limpeza e banco', () => {
  assert.equal(d('git push --force'), 'deny'); assert.equal(d('git push origin +a:b'), 'deny');
  assert.equal(d('git push --force-with-lease origin x'), 'ask'); assert.equal(d('git -C /x push origin HEAD:main'), 'portao');
  assert.equal(d('git push', { git: () => 'main\n' }), 'portao');
  assert.equal(d('git push origin HEAD', { git: () => 'main\n' }), 'portao');
  assert.equal(d('git reset --hard'), 'ask'); assert.equal(d('git clean -fd'), 'ask'); assert.equal(d('git commit --no-verify -m a'), 'ask');
  assert.equal(d('rm -rf ~'), 'deny'); assert.equal(d('rm -fr /'), 'deny'); assert.equal(d('psql -c "drop table clientes"'), 'ask');
});
test('guarda: segredo no commit, pelo programa inteiro', () => {
  const r = repo({ 'a.js': `const k = "${CHAVE}"` });
  const pedir = (command) => spawnSync('node', [S('hooks/guarda.mjs')], { input: JSON.stringify({ tool_name: 'Bash', cwd: r, tool_input: { command } }), encoding: 'utf8' });
  const x = pedir('git add -A && git commit -m a');
  assert.equal(JSON.parse(x.stdout).hookSpecificOutput.permissionDecision, 'deny');
  assert.ok(!x.stdout.includes(CHAVE));
  versionar(r); assert.match(pedir('git commit -m a').stdout, /deny/);
  por(r, { 'a.js': 'const k = process.env.K' }); versionar(r); assert.equal(pedir('git commit -m a').stdout, '');
  assert.equal(spawnSync('node', [S('hooks/guarda.mjs')], { input: 'lixo', encoding: 'utf8' }).status, 2, 'guarda com defeito trava');
});
test('guarda: teste enfraquecido e aceite pela IA', () => {
  const t = "test('a', () => { assert.equal(1, 1); assert.ok(x) })";
  assert.equal(julgarEdicao('/r/a.test.js', t, t.replace('test(', 'test.skip(')).decisao, 'ask');
  assert.equal(julgarEdicao('/r/a.test.js', t, t.replace('; assert.ok(x)', '')).decisao, 'ask');
  assert.equal(julgarEdicao('/r/a.test.js', t, `${t}\n${t}`), null);
  assert.equal(julgarEdicao('/r/a.test.js', '', t), null);
  assert.equal(julgarEdicao('/r/frentes/a.md', '- Aceito por:\n- Data:', '- Aceito por: Ana\n- Data:').decisao, 'deny');
  assert.equal(julgarEdicao('/r/frentes/a.md', '- Aceito por:\n- Data:', '- Aceito por:\n- Data:\nx'), null);
});
test('ficha: percorre os sete passos e a prova vence quando o código muda', () => {
  const r = repo({ 'soma.js': '1', 'soma.test.js': 'ok', 'guia.md': 'guia', '.workflow-ia.json': '{"pastaDoProjeto":false}' });
  const f = (...a) => spawnSync('node', [S('scripts/ficha.mjs'), ...a], { cwd: r, encoding: 'utf8' });
  assert.equal(f('nova', 'caixa').status, 0); assert.equal(f('nova', 'caixa').status, 1); assert.equal(f('nova', '../x').status, 2);
  const arq = join(r, 'frentes/caixa.md');
  const troca = (p) => { let t = readFileSync(arq, 'utf8'); for (const [k, v] of Object.entries(p)) { assert.ok(t.includes(`- ${k}:`), k); t = t.replace(new RegExp(`^- ${k.replace(/[()]/g, '\\$&')}:.*$`, 'm'), () => `- ${k}: ${v}`); } writeFileSync(arq, t); };
  const para = () => conferir(readFileSync(arq, 'utf8'), r)?.passo ?? 'fim';
  assert.equal(para(), 'trilha');
  troca({ Escolha: 'normal', Motivo: 'regra nova' }); assert.equal(para(), 'campo');
  troca({ Pessoa: 'Ana', Tarefa: 'fechar o caixa', 'Número de hoje': '40 min', 'Como foi medido': 'relógio' }); assert.equal(para(), 'lembrar');
  troca({ Reaproveita: 'nada encontrado em memoria/' }); assert.equal(para(), 'especificar');
  troca({ Problema: 'demora', Fim: '2027-02-30', 'Número-alvo': '10 min', 'Fica fora': 'nota fiscal', 'Perguntas abertas': 'nenhuma', R1: 'soma certa' }); assert.equal(para(), 'especificar');
  troca({ Fim: '2027-02-20' }); assert.equal(para(), 'delegar');
  troca({ 'P1 (R1)': 'somar · modelo: médio · teste: soma.test.js', 'Falhou antes': 'esperava 2, veio 1' }); assert.equal(para(), 'provar');
  assert.equal(f('rodar', 'caixa', '--', 'false').status, 1);
  assert.equal(f('rodar', 'caixa', '--', 'true').status, 0);
  assert.match(conferir(readFileSync(arq, 'utf8'), r).erros.join(), /quebra de propósito.*quem não escreveu/s);
  assert.equal(f('quebrar', 'caixa', 'soma.js', '--', 'true').status, 1);
  troca({ 'Quebra explicada': 'não há condição no arquivo' });
  assert.equal(f('quebrar', 'caixa', 'soma.js', '--', process.execPath, '-e', 'process.exit(2)').status, 2);
  assert.match(conferir(readFileSync(arq, 'utf8'), r).erros.join(), /falta a quebra de propósito/, 'a explicação não vale para quebra inconclusiva');
  assert.equal(f('quebrar', 'caixa', 'soma.js', '--', 'true').status, 1);
  assert.equal(f('revisar', 'caixa', 'volta', 'soma errada').status, 0); assert.match(conferir(readFileSync(arq, 'utf8'), r).erros.join(), /devolveu/);
  assert.equal(f('revisar', 'caixa', 'aprovada', 'conferi R1').status, 0);
  troca({ 'Concluiu sem ajuda': 'sim', 'Número depois': '9 min' }); assert.equal(para(), 'assinar');
  troca({ 'Aceito por': 'Claude', Data: '2027-02-10', 'Muda para quem usa': 'soma sozinho', 'Pior caso': 'avisa o pedido', 'Como volta': 'usa o caderno' }); assert.equal(para(), 'assinar');
  troca({ 'Aceito por': 'Ana' }); assert.equal(para(), 'assinar', 'nome escrito à mão não vale');
  assert.deepEqual(aceitar(r, 'caixa', 'Ana'), []); assert.equal(para(), 'ensinar');
  troca({ Guia: 'guia.md', 'Lição': 'medir antes', Destino: 'ficou no projeto' }); assert.equal(para(), 'fim');
  const antes = impressao(r); por(r, { 'soma.js': '2' }); assert.notEqual(impressao(r), antes); assert.equal(para(), 'fim', 'o aceite vale para o código aceito');
  troca({ 'Aceito por': '' }); assert.equal(para(), 'provar', 'sem aceite, a prova vence');
});
test('ficha: se o código muda durante o teste, nem a saída zero vale de prova', () => {
  const r = repo({ 'soma.js': '1', '.gitignore': 'cache.tmp\n', 'frentes/caixa.md': '## Trilha\n- Escolha: rápida\n- Motivo: texto\n## Especificar\n- Problema: erro\n- Fica fora: resto\n- R1: título\n## Provar\n- Testes:\n' });
  const rodar = (js) => spawnSync(process.execPath, [S('scripts/ficha.mjs'), 'rodar', 'caixa', '--', process.execPath, '-e', js], { cwd: r, encoding: 'utf8' });
  const prova = () => conferir(readFileSync(join(r, 'frentes/caixa.md'), 'utf8'), r, 'provar');
  assert.equal(rodar("require('node:fs').writeFileSync('cache.tmp', '1')").status, 0); assert.equal(prova(), null);
  const x = rodar("require('node:fs').writeFileSync('soma.js', '2')");
  assert.equal(x.status, 2); assert.match(x.stderr, /mudou durante.*soma\.js/); assert.equal(prova().passo, 'provar');
  assert.equal(readFileSync(join(r, 'soma.js'), 'utf8'), '2');
  const relatorio = rodar("require('node:fs').writeFileSync('relatório.md', 'resultado interno')");
  assert.match(relatorio.stderr, /relatório\.md/); assert.doesNotMatch(relatorio.stderr, /resultado interno/);
  const privado = rodar("require('node:fs').writeFileSync('.env.local', 'simulação')");
  assert.match(privado.stderr, /arquivo privado/); assert.doesNotMatch(privado.stderr, /\.env|simulação/);
  assert.equal(rodar('process.exit(0)').status, 0); assert.equal(prova(), null);
});
test('raio-x: nunca dá Bem só pela presença de teste ou de guarda', () => {
  const casa = mkdtempSync(join(tmpdir(), 'casa-'));
  const vazio = examinar(versionar(repo({ 'a.txt': 'a' })), casa);
  assert.equal(vazio.length, 7); assert.equal(vazio[1].resultado, 'Atenção'); assert.equal(vazio[2].resultado, 'Atenção'); assert.match(vazio[3].nome, /nenhuma encontrada/);
  por(casa, { 'settings.json': JSON.stringify({ enabledPlugins: { 'workflow-ia@htech': true } }) });
  const cheio = examinar(versionar(repo({ 'a.test.js': 'x', '.env': 'A=1', 'b.js': CHAVE })), casa);
  assert.equal(cheio[1].resultado, 'Não deu para ver'); assert.equal(cheio[2].resultado, 'Não deu para ver'); assert.equal(cheio[3].resultado, 'Atenção');
  assert.ok(!relatorio(cheio).includes(CHAVE)); assert.equal(examinar(casa, casa), null);
});
test('trilha: a rápida é curta e o risco obriga a cuidadosa', () => {
  const r = repo({ 'a.txt': 'a' });
  const base = (escolha, r1, extra = '') => `## Trilha\n- Escolha: ${escolha}\n- Motivo: x\n${extra}## Especificar\n- Problema: texto\n- Fica fora: resto\n- R1: ${r1}\n`;
  assert.equal(conferir(base('rápida', 'muda o título'), r, 'especificar'), null);
  assert.equal(conferir(base('rápida', 'muda o título'), r).passo, 'provar');
  assert.match(conferir(base('rápida', 'muda a cobrança do cartão'), r, 'especificar').erros[0], /cobrança, cartão/);
  assert.equal(conferir(base('rápida', 'muda a cobrança', '- Trilha menor aceita por: Ana, só o texto\n'), r, 'especificar'), null);
  por(r, { 'src/auth/x.js': '1' }); assert.equal(conferir(base('rápida', 'muda o título'), r, 'especificar').passo, 'trilha');
  assert.deepEqual(sinaisDeRisco('quero que o cliente remarque o horário e pague a taxa'), ['pague', 'taxa']);
  assert.deepEqual(sinaisDeRisco('a pagina cobre a lista e mostra a página'), []);
  assert.deepEqual(sinaisDeRisco('administrar o tokenizador e a experiência'), ['administrar']);
  const cuidadosa = `## Trilha\n- Escolha: cuidadosa\n- Motivo: x\n`;
  assert.ok(TRILHAS.cuidadosa.includes('seguranca') && !TRILHAS.normal.includes('seguranca')); assert.equal(conferir(cuidadosa, r).passo, 'campo');
});
test('quebra de propósito: separa teste forte de teste fraco e devolve o arquivo', () => {
  const cod = 'export const maior = (a) => {\n  if (a >= 18) return true;\n  return false;\n};\n';
  const r = repo({ 'm.mjs': cod, 'forte.mjs': "import a from 'node:assert';import { maior } from './m.mjs';a.equal(maior(18), true);a.equal(maior(17), false);", 'fraco.mjs': "import { maior } from './m.mjs';maior(18);" });
  const forte = quebrar(r, 'm.mjs', ['node', 'forte.mjs']); assert.ok(forte.total >= 2); assert.deepEqual(forte.passaram, []);
  const fraco = quebrar(r, 'm.mjs', ['node', 'fraco.mjs']); assert.equal(fraco.passaram.length, fraco.total);
  assert.equal(readFileSync(join(r, 'm.mjs'), 'utf8'), cod);
  assert.throws(() => quebrar(r, '../x', ['true'])); assert.throws(() => quebrar(r, 'm.mjs', ['false']), /já falha/);
  por(r, { 'm.mjs.antes-da-quebra': cod }); assert.throws(() => quebrar(r, 'm.mjs', ['true']), /interrompida/);
});
test('quebra de propósito: respeita os códigos de falha de cada executor', () => {
  const original = 'module.exports = true;\n', r = repo({ 'm.js': original });
  const rodar = (codigo) => quebrar(r, 'm.js', [process.execPath, '-e', `if (!require('./m.js')) process.exit(${codigo})`]);
  for (const n of [1, 2, 100, 101, 125]) assert.deepEqual(rodar(n), { total: 1, passaram: [] }, `saída ${n}`);
  for (const n of [126, 127, 130, 255]) assert.throws(() => rodar(n), new RegExp(`código ${n}`));
  assert.equal(readFileSync(join(r, 'm.js'), 'utf8'), original);
  assert.ok(!readdirSync(r).includes('m.js.antes-da-quebra'));
});
test('ficha: errar o nome do arquivo não apaga uma quebra já comprovada', () => {
  const r = repo({ 'm.js': 'module.exports = true;', 'frentes/caixa.md': '## Provar\n- Quebra:\n' });
  const rodar = (alvo) => spawnSync(process.execPath, [S('scripts/ficha.mjs'), 'quebrar', 'caixa', alvo, '--', process.execPath, '-e', "if (!require('./m.js')) process.exit(1)"], { cwd: r, encoding: 'utf8' });
  assert.equal(rodar('m.js').status, 0);
  const ficha = join(r, 'frentes/caixa.md'), anterior = readFileSync(ficha, 'utf8');
  assert.match(anterior, /1 de 1 percebidas/);
  const erro = rodar('mm.js');
  assert.equal(erro.status, 2); assert.match(erro.stderr, /mm\.js/);
  assert.equal(readFileSync(ficha, 'utf8'), anterior);
});
test('quebra de propósito: o prazo vencido não conta como detecção e o original volta', () => {
  const cod = 'module.exports = true;\r\n', r = repo({ 'm.js': cod });
  const teste = [process.execPath, '-e', "if (!require('./m.js')) setInterval(() => {}, 1000)"];
  assert.throws(() => quebrar(r, 'm.js', teste, 2000), /m\.js:1.*prazo/);
  assert.equal(readFileSync(join(r, 'm.js'), 'utf8'), cod);
  assert.ok(!readdirSync(r).includes('m.js.antes-da-quebra'));
  assert.throws(() => quebrar(r, 'm.js', [join(r, 'nao-existe')]), /ENOENT/);
});
test('ficha: erro de execução ou mudança durante a quebra invalida o resultado anterior', () => {
  const cod = 'module.exports = true;', r = repo({ 'm.js': cod, 'frentes/caixa.md': '## Provar\n- Quebra:\n' });
  const rodar = (js) => spawnSync(process.execPath, [S('scripts/ficha.mjs'), 'quebrar', 'caixa', 'm.js', '--', process.execPath, '-e', "if (!require('./m.js')) { " + js + ' }'], { cwd: r, encoding: 'utf8' });
  const ficha = () => readFileSync(join(r, 'frentes/caixa.md'), 'utf8');
  assert.equal(rodar('process.exit(1)').status, 0); assert.match(ficha(), /1 de 1 percebidas/);
  const erro = rodar('process.exit(126)');
  assert.equal(erro.status, 2); assert.match(erro.stderr, /m\.js:1.*código 126/); assert.doesNotMatch(ficha(), /percebidas/);
  const mudou = rodar("require('node:fs').writeFileSync('outro.js', '2'); process.exit(1)");
  assert.equal(mudou.status, 2); assert.match(mudou.stderr, /mudou durante.*outro\.js/); assert.doesNotMatch(ficha(), /percebidas/);
  assert.equal(readFileSync(join(r, 'm.js'), 'utf8'), cod);
});
test('guarda: pacote novo pergunta, pacote do projeto passa', () => {
  const o = { conhecidos: '{"dependencies":{"react":"1"}}' };
  for (const c of ['npm install react-codeshift', 'pnpm add -D xpto', 'pip install abc==1.0', 'python -m pip install abc', 'uv pip install abc', 'cargo add xpto', 'npm i @a/b@1']) assert.equal(d(c, o), 'ask', c);
  for (const c of ['npm install', 'npm ci', 'npm install react@19', 'pip install -r requirements.txt', 'pip install -e .', 'npm run add', 'cargo build']) assert.equal(d(c, o), 'passa', c);
  assert.deepEqual(pacotesNovos(['npm', 'i', '@a/b@1']), ['@a/b']);
});
test('o fluxo aprende: erro repetido pede regra, e a regra vale na guarda', () => {
  const r = repo(); const f = (...a) => spawnSync('node', [S('scripts/ficha.mjs'), ...a], { cwd: r, encoding: 'utf8' });
  assert.match(f('erro', 'banco', 'mudou a tabela direto').stdout, /Anotado/); assert.match(f('erro', 'banco', 'de novo').stdout, /2ª vez/);
  por(r, { '.workflow-ia.json': JSON.stringify({ regras: [{ comando: '(' }, { comando: 'db push', acao: 'barrar', motivo: 'Só por migração.' }, { arquivo: 'gerado\\.js$', motivo: 'Arquivo gerado.' }] }) });
  const g = (tool_name, tool_input) => spawnSync('node', [S('hooks/guarda.mjs')], { input: JSON.stringify({ tool_name, cwd: r, tool_input }), encoding: 'utf8' }).stdout;
  assert.match(g('Bash', { command: 'npx prisma db push' }), /"deny".*Só por migração/); assert.match(g('Write', { file_path: join(r, 'gerado.js'), content: 'x' }), /"ask".*gerado/); assert.equal(g('Bash', { command: 'ls' }), '');
});
test('começo da conversa: só fala quando há frente aberta', () => {
  const r = repo(); const h = () => spawnSync('node', [S('hooks/retomar.mjs')], { cwd: r, env: { ...process.env, CLAUDE_PROJECT_DIR: r }, encoding: 'utf8' }).stdout;
  assert.equal(h(), ''); por(r, { 'frentes/caixa.md': '- Aceito por:\n- Data:' }); assert.match(h(), /caixa/); por(r, { 'frentes/caixa.md': '- Aceito por: Ana' }); assert.equal(h(), '');
});
const CASOS = {
  seguranca: [{ 'a.js': 'x', '.env.example': 'A=' }, { 'a.js': CHAVE }],
  arquitetura: [{ 'decisoes/1.md': '- Decisão: a\n- Alternativa recusada: b\n- Custo de voltar atrás: c\n- Rever quando: d' }, { 'decisoes/1.md': '- Decisão: a' }],
  'ux-ui': [{ 'a.html': '<img src="a" alt="b"><button>x</button>' }, { 'a.html': '<img src="a">' }],
  testes: [{ 'a.test.js': 'assert.ok(1)' }, { 'a.test.js': 'test.only("a", () => assert.ok(1))' }],
  codigo: [{ 'a.js': 'f(1);\ntry { g() } catch (e) { log(e) }' }, { 'a.js': 'try { g() } catch {}' }],
  infraestrutura: [{ 'OPERACAO.md': '- Voltar atrás: a\n- Backup testado em: b\n- Limite de memória: c\n- Custo por mês: d', Dockerfile: 'FROM node:26\nUSER node\n' }, { Dockerfile: 'FROM node\n' }],
  observabilidade: [{ 'MEDIR.md': '- Erro: a\n- Queda: b\n- Uso: c\n- Quem recebe o aviso: d\n- Quem olha toda semana: e', 'a.js': 'try {} catch (e) { log(e) }' }, { 'a.js': 'try {} catch (e) {}' }],
  'contexto-tokens': [{ 'CLAUDE.md': 'curto' }, { 'CLAUDE.md': 'x '.repeat(6000) }],
  memoria: [{ 'memoria/INDICE.md': '[a](a.md)', 'memoria/a.md': 'oi' }, { 'memoria/INDICE.md': '[a](sumiu.md)', 'memoria/b.md': '- Vale até: 2020-01-01' }],
};
for (const [a, [bom, ruim]] of Object.entries(CASOS)) test(`verificação de ${a}: um acerto e um erro provocado`, () => { assert.deepEqual(area(a, bom), []); assert.ok(area(a, ruim).length); });
test('verificação de rag: conta acerto, erro e página proibida', () => {
  const m = medirBusca([{ pergunta: 'a', certa: ['x'], achou: ['x'] }, { pergunta: 'b', certa: ['x'], achou: ['1', '2', '3', '4', '5', 'x'], proibida: ['1'] }]);
  assert.deepEqual([m.primeira, m.entreCinco, m.proibidas, m.erradas], [1, 1, 1, ['b']]);
});
test('o guia publica o peso medido e cada skill cabe em 80 linhas', () => {
  const pasta = fileURLToPath(new URL('../plugin/skills/', import.meta.url));
  const textos = readdirSync(pasta).map((n) => readFileSync(join(pasta, n, 'SKILL.md'), 'utf8'));
  assert.equal(textos.length, 35);
  assert.equal(textos.filter((t) => !t.includes('user-invocable: false')).length, 12);
  textos.forEach((t) => assert.ok(t.split('\n').length <= 80));
  const fixo = Math.ceil(textos.map((t) => t.split('---')[1]).join('').length / 4);
  const media = Math.round(textos.join('').length / 4 / textos.length);
  const leia = readFileSync(new URL('../docs/guia.md', import.meta.url), 'utf8');
  assert.ok(leia.includes(`cerca de ${fixo} tokens`) && leia.includes(`em média, ${media} e`), `medido: ${fixo} e ${media}`);
});
test('o exemplo passa nos sete passos com o carimbo em dia', () => {
  const r = fileURLToPath(new URL('../exemplo/', import.meta.url));
  const ficha = readFileSync(join(r, 'frentes/encomendas.md'), 'utf8');
  assert.equal(conferir(ficha, r), null); assert.ok(ficha.includes(`Aceito por: Dona Lia · código ${impressao(r)} `), 'o exemplo mudou depois do aceite');
});
