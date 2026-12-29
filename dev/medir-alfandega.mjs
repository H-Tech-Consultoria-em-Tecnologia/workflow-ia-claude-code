#!/usr/bin/env node
// Mede alarme falso da alfândega em skills conhecidas. Só lê; não baixa nem roda nada delas.
//   node dev/medir-alfandega.mjs <repositório já baixado> [<outro>...]
import { lstatSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { olhar } from '../plugin/scripts/alfandega.mjs';

const repos = process.argv.slice(2).map((p) => resolve(p));
if (!repos.length) { console.error('Uso: node dev/medir-alfandega.mjs <repositório> [<outro>...]'); process.exit(2); }
function* skills(p, nivel = 0) {
  const l = readdirSync(p);
  if (nivel && l.includes('SKILL.md')) { yield p; return; }
  for (const n of l) if (nivel < 14 && !['.git', 'node_modules'].includes(n) && lstatSync(join(p, n)).isDirectory()) yield* skills(join(p, n), nivel + 1);
}
const conta = { barra: 0, leia: 0, texto: 0 }, motivos = {}, graves = [];
for (const base of repos) for (const s of skills(base)) {
  const r = olhar(s); conta[r.nivel]++;
  for (const m of new Set(r.achados.map((a) => `${a.nivel}: ${a.motivo.replace(/\d+/g, 'N').replace(/\(.*?\)/, '')}`))) motivos[m] = (motivos[m] || 0) + 1;
  if (r.nivel === 'barra') graves.push(`${s}: ${r.achados.filter((a) => a.nivel === 'barra').map((a) => `${a.arquivo}:${a.linha} ${a.motivo}`).join('; ')}`);
}
console.log(`${conta.barra + conta.leia + conta.texto} skills: ${conta.barra} "não instale", ${conta.leia} "leia antes", ${conta.texto} só texto`);
for (const [m, n] of Object.entries(motivos).sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(5), m);
if (graves.length) console.log(`\nConfira um por um se é alarme falso:\n${graves.join('\n')}`);
