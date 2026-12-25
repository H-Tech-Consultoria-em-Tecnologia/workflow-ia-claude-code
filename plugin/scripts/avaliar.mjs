#!/usr/bin/env node
// Lê o resultado de uma avaliação de IA e diz se dá para confiar nele. Sem rede e sem IA. Copyright 2026 H.Tech. Apache-2.0.
//   avaliar.mjs placar <rodadas.jsonl>             sai com 1 quando a avaliação é fraca ou a regressão falhou
//   avaliar.mjs comparar <antes.jsonl> <depois.jsonl>   sai com 1 quando algum caso piorou
// Cada linha: {"caso":"devolucao-1","grupo":"regressao|capacidade|reserva","espera":"faz|nao-faz","rodada":1,"passou":true}
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const GRUPOS = ['regressao', 'capacidade', 'reserva'], pct = (n) => `${Math.round(n * 100)}%`;
export function lerRodadas(texto) {
  const casos = new Map(), vistas = new Set();
  texto.split('\n').forEach((l, i) => {
    if (!l.trim()) return;
    let x; try { x = JSON.parse(l); } catch { throw new Error(`linha ${i + 1}: não é JSON`); }
    if (!x.caso || typeof x.passou !== 'boolean') throw new Error(`linha ${i + 1}: precisa de "caso" e de "passou" com true ou false`);
    if (!GRUPOS.includes(x.grupo)) throw new Error(`linha ${i + 1}: "grupo" é ${GRUPOS.join(', ')}`);
    if (!['faz', 'nao-faz'].includes(x.espera)) throw new Error(`linha ${i + 1}: "espera" é faz ou nao-faz`);
    const c = casos.get(x.caso) || { caso: x.caso, grupo: x.grupo, espera: x.espera, rodadas: [] }, chave = `${x.caso}\0${x.rodada}`;
    if (c.grupo !== x.grupo || c.espera !== x.espera) throw new Error(`linha ${i + 1}: o caso ${x.caso} mudou de grupo ou de espera`);
    if (x.rodada !== undefined && vistas.has(chave)) throw new Error(`linha ${i + 1}: a rodada ${x.rodada} de ${x.caso} já apareceu`);
    vistas.add(chave); c.rodadas.push(x.passou); casos.set(x.caso, c);
  });
  if (!casos.size) throw new Error('o arquivo não tem nenhum caso');
  return [...casos.values()].map((c) => ({ ...c, taxa: c.rodadas.filter(Boolean).length / c.rodadas.length }));
}
export function placar(casos) {
  const de = (g) => casos.filter((c) => c.grupo === g), avisos = [];
  const linhas = GRUPOS.filter((g) => de(g).length).map((g) => { const c = de(g); return { grupo: g, casos: c.length, media: c.reduce((s, x) => s + x.taxa, 0) / c.length, sempre: c.filter((x) => x.taxa === 1).length, alguma: c.filter((x) => x.taxa > 0).length }; });
  const lado = (e) => casos.filter((c) => c.espera === e).length;
  if (casos.length < 20) avisos.push(`são ${casos.length} casos; comece com 20 tirados de erro real`);
  if (!lado('nao-faz') || !lado('faz')) avisos.push('só um lado foi testado; inclua caso em que a IA deve agir e caso em que não deve');
  if (casos.some((c) => c.rodadas.length < 3)) avisos.push('há caso com menos de 3 rodadas; a resposta varia, e uma rodada só engana');
  if (!de('reserva').length) avisos.push('falta o grupo reserva: casos que ninguém olha enquanto ajusta');
  const c = de('capacidade'); if (c.length && c.every((x) => x.taxa === 1)) avisos.push('capacidade em 100%: já não mostra melhora; passe esses casos para regressão e traga mais difíceis');
  casos.filter((x) => x.taxa === 0).forEach((x) => avisos.push(`${x.caso} nunca passou; confira se a tarefa e o corretor estão certos antes de culpar a IA`));
  return { linhas, avisos, instaveis: casos.filter((x) => x.taxa > 0 && x.taxa < 1).map((x) => `${x.caso} (${pct(x.taxa)})`), quebrou: de('regressao').filter((x) => x.taxa < 1).map((x) => x.caso) };
}
export function comparar(antes, depois) {
  const v = new Map(antes.map((c) => [c.caso, c])), d = new Map(depois.map((c) => [c.caso, c]));
  const mudou = depois.filter((c) => v.has(c.caso) && v.get(c.caso).taxa !== c.taxa).map((c) => ({ caso: c.caso, de: v.get(c.caso).taxa, para: c.taxa }));
  return { piorou: mudou.filter((x) => x.para < x.de), melhorou: mudou.filter((x) => x.para > x.de), sumiu: antes.filter((c) => !d.has(c.caso)).map((c) => c.caso), novo: depois.filter((c) => !v.has(c.caso)).map((c) => c.caso) };
}
function principal([acao, a, b]) {
  const ler = (n) => { if (!n || !existsSync(n)) throw new Error(`não achei o arquivo ${n || ''}`); return lerRodadas(readFileSync(n, 'utf8')); };
  try {
    if (acao === 'placar') {
      const p = placar(ler(a)), t = [];
      for (const l of p.linhas) t.push(`${l.grupo}: ${l.casos} caso(s), acerto médio ${pct(l.media)}; passam sempre ${l.sempre}, passam ao menos uma vez ${l.alguma}`);
      if (p.instaveis.length) t.push(`Às vezes passam: ${p.instaveis.join(', ')}`);
      if (p.quebrou.length) t.push(`REGRESSÃO: ${p.quebrou.join(', ')}`);
      p.avisos.forEach((x) => t.push(`- ${x}`));
      console.log(t.join('\n')); process.exitCode = p.avisos.length || p.quebrou.length ? 1 : 0;
    } else if (acao === 'comparar') {
      const c = comparar(ler(a), ler(b)), m = (x) => `${x.caso} (${pct(x.de)} para ${pct(x.para)})`, l = (n, x) => x.length && console.log(`${n}: ${x.join(', ')}`);
      l('Piorou', c.piorou.map(m)); l('Melhorou', c.melhorou.map(m)); l('Sumiu', c.sumiu); l('Novo', c.novo);
      if (![c.piorou, c.melhorou, c.sumiu, c.novo].some((x) => x.length)) console.log('Nenhuma mudança por caso.');
      console.log('Mudança pequena com poucas rodadas pode ser sorte. Repita antes de concluir.');
      process.exitCode = c.piorou.length || c.sumiu.length ? 1 : 0;
    } else throw new Error('uso: avaliar.mjs placar <arquivo> | comparar <antes> <depois>');
  } catch (e) { console.error(`Não avaliei: ${e.message}.`); process.exitCode = 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
