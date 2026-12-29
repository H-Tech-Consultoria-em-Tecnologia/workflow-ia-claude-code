import './sem-sobra.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lutimesSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const AQUI = new URL('.', import.meta.url), nova = (nome) => mkdtempSync(join(tmpdir(), `${nome}-`));
/** Roda um programa com a pasta temporária trocada e devolve o que ficou nela. */
function sobra(args, fora = nova('fora')) {
  const env = { ...process.env, TMPDIR: fora, TEMP: fora, TMP: fora }; delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, args, { env, encoding: 'utf8' });
  return { codigo: r.status, viu: r.stdout.trim(), ficou: readdirSync(fora).sort() };
}
const roteiro = join(nova('roteiro'), 'a.mjs');
writeFileSync(roteiro, `import ${JSON.stringify(new URL('sem-sobra.mjs', AQUI).href)};
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path';
writeFileSync(join(mkdtempSync(join(tmpdir(), 'x-')), 'a'), 'a');
console.log(readdirSync(dirname(tmpdir())).length + ' ' + readdirSync(tmpdir()).length);
if (process.argv[2] === 'falha') throw new Error('de propósito');
`);
test('todo arquivo de teste começa pela limpeza', () => {
  for (const a of readdirSync(AQUI).filter((x) => x.endsWith('.test.mjs'))) assert.equal(readFileSync(new URL(a, AQUI), 'utf8').match(/^import .*?;/m)[0], "import './sem-sobra.mjs';", `${a}: a primeira importação tem de ser esta, que apaga a pasta temporária`);
});
test('nada sobra quando o teste passa nem quando falha', () => {
  assert.deepEqual(sobra([roteiro, 'passa']), { codigo: 0, viu: '1 1', ficou: [] });
  assert.deepEqual(sobra([roteiro, 'falha']), { codigo: 1, viu: '1 1', ficou: [] });
});
test('a rodada seguinte apaga o que uma rodada morta deixou, e mais nada', () => {
  const fora = nova('fora'), morto = spawnSync(process.execPath, ['-e', '']).pid, guardada = nova('guardada');
  const cria = (nome, horas) => { const p = join(fora, nome), q = new Date(Date.now() - horas * 3_600_000); mkdirSync(p); writeFileSync(join(p, 'a'), 'a'); utimesSync(p, q, q); return nome; };
  cria(`wia-testes-${morto}-velha`, 2);
  const ficam = [cria(`wia-testes-${morto}-recente`, 0), cria(`wia-testes-${process.pid}-viva`, 2), cria('wia-de-outra-pessoa', 2)];
  const atalho = `wia-testes-${morto}-atalho`, ontem = new Date(Date.now() - 86_400_000); ficam.push(atalho);
  writeFileSync(join(guardada, 'a'), 'a'); symlinkSync(guardada, join(fora, atalho), 'junction'); lutimesSync(join(fora, atalho), ontem, ontem);
  assert.deepEqual(sobra([roteiro, 'passa'], fora).ficou, ficam.sort()); assert.deepEqual(readdirSync(guardada), ['a']);
});
test('o teste do exemplo também limpa o que cria', () => {
  const { codigo, ficou } = sobra([fileURLToPath(new URL('../exemplo/encomendas.test.mjs', AQUI))]);
  assert.deepEqual({ codigo, ficou }, { codigo: 0, ficou: [] });
});
