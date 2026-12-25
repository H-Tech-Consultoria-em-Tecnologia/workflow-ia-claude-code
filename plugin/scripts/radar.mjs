#!/usr/bin/env node
// Radar: práticas e bases com veredito, fonte e validade. Não usa a rede; quem pesquisa é a skill. Copyright 2026 H.Tech. Apache-2.0.
//   radar.mjs ver [pratica|stack|tendencia] [palavra]   mostra o radar do kit com o do projeto por cima
//   radar.mjs juntar <arquivo.json>           confere os itens e grava em memoria/radar.json
import { existsSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharRaiz, garantirTrabalho, pastaDeTrabalho } from './trilha.mjs';

const VEREDITOS = ['use', 'teste', 'espere', 'evite'], TIPOS = ['pratica', 'stack', 'tendencia'];
const DIA = 864e5, data = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? Date.parse(`${s}T00:00:00Z`) : NaN);
export const doKit = () => JSON.parse(readFileSync(new URL('../referencias/radar.json', import.meta.url), 'utf8'));

export function conferirItem(x, agora = Date.now()) {
  const e = [];
  if (!TIPOS.includes(x.tipo)) e.push(`"tipo" é ${TIPOS.join(', ')}`);
  if (!VEREDITOS.includes(x.veredito)) e.push(`"veredito" é ${VEREDITOS.join(', ')}`);
  for (const c of ['nome', 'porque', 'quando']) if (!x[c]) e.push(`falta "${c}"`);
  const f = Array.isArray(x.fontes) ? x.fontes : [];
  if (!f.every((u) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(u))) e.push('fonte precisa ser um endereço https');
  if (!f.length && !x.opiniao) e.push('sem fonte; ache uma ou diga em "opiniao" de quem é a escolha');
  if (x.tipo === 'tendencia' && x.veredito === 'use' && new Set(f.map((u) => u.split('/')[2])).size < 2) e.push('tendência só vira "use" com duas fontes de lugares diferentes');
  const v = data(x.visto_em), a = data(x.vale_ate);
  if (Number.isNaN(v) || v > agora + DIA) e.push('"visto_em" precisa da data em que a fonte foi aberta');
  if (Number.isNaN(a) || a <= v || a - v > 190 * DIA) e.push('"vale_ate" fica até seis meses depois');
  return e;
}
export function juntos(raiz, agora = Date.now()) {
  const p = join(pastaDeTrabalho(raiz), 'memoria', 'radar.json'), casa = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [];
  const m = new Map(doKit().map((x) => [x.nome, x])); for (const x of casa) m.set(x.nome, { ...x, daqui: true });
  return [...m.values()].map((x) => ({ ...x, vencido: data(x.vale_ate) < agora }));
}

function principal([cmd, a, b]) {
  const raiz = acharRaiz();
  if (cmd === 'juntar' && a) {
    const novos = [JSON.parse(readFileSync(a, 'utf8'))].flat(), ruins = novos.flatMap((x) => conferirItem(x).map((m) => `${x.nome || 'item sem nome'}: ${m}`));
    if (ruins.length) { console.error(ruins.map((x) => `- ${x}`).join('\n')); process.exitCode = 1; return; }
    const p = join(pastaDeTrabalho(raiz), 'memoria', 'radar.json'), m = new Map((existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : []).map((x) => [x.nome, x]));
    novos.forEach((x) => m.set(x.nome, x)); mkdirSync(join(garantirTrabalho(raiz), 'memoria'), { recursive: true }); writeFileSync(p, `${JSON.stringify([...m.values()], null, 2)}\n`);
    console.log(`${novos.length} item(ns) no radar do projeto.`); return;
  }
  if (cmd !== 'ver') { console.error('Uso: radar.mjs ver [pratica|stack|tendencia] [palavra] | juntar <arquivo.json>'); process.exitCode = 2; return; }
  const tipo = TIPOS.includes(a) ? a : null, palavra = (tipo ? b : a)?.toLowerCase();
  const l = juntos(raiz).filter((x) => (!tipo || x.tipo === tipo) && (!palavra || `${x.nome} ${x.porque} ${x.quando}`.toLowerCase().includes(palavra))).sort((x, y) => VEREDITOS.indexOf(x.veredito) - VEREDITOS.indexOf(y.veredito));
  for (const x of l) console.log(`${x.vencido ? '[VENCIDO, pesquise de novo] ' : ''}${x.veredito.toUpperCase()} · ${x.nome}\n  Por quê: ${x.porque}\n  Quando: ${x.quando}\n  ${x.opiniao ? `Opinião: ${x.opiniao}\n  ` : ''}Visto em ${x.visto_em}${x.fontes.length ? `: ${x.fontes.join(' , ')}` : ''}`);
  if (!l.length) console.log('Nada no radar sobre isso. Pesquise e junte com fonte.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
