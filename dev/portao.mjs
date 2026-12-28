#!/usr/bin/env node
// Portão de publicação: nome proibido e texto igual ao de terceiros.
//   WIA_NOMES=<lista fora do repositório>  um termo por linha
//   WIA_REFERENCIAS=<pasta:pasta>          projetos com que o texto é comparado
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const LIMITE = 0.02, N = 6;
const arqs = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter((n) => n && existsSync(n) && n !== 'LICENSE');
const erros = [];
const { WIA_NOMES: lista, WIA_REFERENCIAS: refs } = process.env;
if (!lista || !existsSync(lista)) erros.push('defina WIA_NOMES com a lista de nomes');
else {
  // Cada linha: termo, ou termo | arquivos onde ele pode aparecer.
  const termos = readFileSync(lista, 'utf8').split('\n').map((l) => l.replace(/#.*/, '').split('|').map((x) => x.trim())).filter(([t]) => t && !/^(h\.?tech|workflow ia)$/i.test(t))
    .map(([t, onde = '']) => ({ livre: onde.split(',').map((x) => x.trim()).filter(Boolean), re: new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu') }));
  const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
  const passado = git('rev-list', '--objects', '--all').split('\n').map((l) => l.match(/^([0-9a-f]{40}) (.+)$/)).filter((m) => m && m[2] !== 'LICENSE' && git('cat-file', '-t', m[1]).trim() === 'blob');
  const alvos = [...arqs.map((n) => [n, n, readFileSync(n, 'utf8')]), ...passado.map(([, id, n]) => [`histórico ${id.slice(0, 7)} ${n}`, n, git('cat-file', 'blob', id)]), ['autoria e mensagens', 'mensagens', git('log', '--all', '--format=%an %ae %cn %ce %B')]];
  for (const [onde, nome, texto] of alvos) termos.forEach(({ re, livre }, i) => { if (re.test(`${nome}\n${texto}`) && !livre.includes(nome)) erros.push(`${onde}: tem o ${i + 1}º termo da lista`); });
  console.log(`nomes: ${termos.length} termos em ${arqs.length} arquivos e no histórico`);
}
// Linha de import e de arranque do Node é igual em qualquer projeto; ela fica fora dos dois lados da conta.
const semMoldura = (t) => t.replace(/^(#!.*|import .*|if \(process\.argv\[1\].*)$/gm, '');
const trechos = (t) => { const p = semMoldura(t).toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []; return new Set(p.slice(0, Math.max(0, p.length - N + 1)).map((_, i) => p.slice(i, i + N).join(' '))); };
if (!refs) erros.push('defina WIA_REFERENCIAS com os projetos de comparação');
else {
  const deFora = new Set(); let lidos = 0;
  const andar = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { if (['.git', 'node_modules'].includes(e.name)) continue; const p = join(d, e.name); if (e.isDirectory()) andar(p); else if (/\.(md|[cm]?[jt]s|sh|json)$/.test(e.name)) { lidos++; for (const x of trechos(readFileSync(p, 'utf8'))) deFora.add(x); } } };
  refs.split(':').forEach(andar);
  let maior = [0, ''];
  // hooks.json tem o formato fixado pelo Claude Code; não há texto nosso para comparar.
  for (const n of arqs.filter((x) => x !== 'plugin/hooks/hooks.json')) { const t = trechos(readFileSync(n, 'utf8')); if (t.size < 20) continue; const c = [...t].filter((x) => deFora.has(x)).length / t.size; if (c > maior[0]) maior = [c, n]; if (c > LIMITE) erros.push(`${n}: ${(c * 100).toFixed(1)}% dos trechos já existem fora`); }
  if (!lidos) erros.push('as referências não têm arquivo para comparar');
  console.log(`originalidade: ${lidos} arquivos de fora; maior semelhança ${(maior[0] * 100).toFixed(1)}% ${maior[1]}`);
}
erros.forEach((e) => console.error(`- ${e}`));
process.exitCode = erros.length ? 1 : 0;
