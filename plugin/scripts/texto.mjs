#!/usr/bin/env node
// Texto: aponta frase longa, enfeite e vício de escrita de IA em português. Copyright 2026 H.Tech. Apache-2.0.
// Uso: texto.mjs <arquivo.md>...   São sinais. Texto limpo pode ser falso: confira os fatos antes.
import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const VICIOS = [
  ['palavra inflada; ponha o fato no lugar', /(?<!\p{L})(cruciais|crucial|robust[oa]s?|inovador[ae]?s?|revolucionári[oa]s?|poderos[oa]s?|holístic[oa]s?|disruptiv[oa]s?|de ponta|de forma eficaz|sem precedentes|divisor de águas|vasta gama|potencializ\p{L}+|alavanc\p{L}+|desbloque(?:ie|ar) (?:o|seu|todo)\p{L}*)(?!\p{L})/giu],
  ['abertura que não diz nada; comece pelo fato', /(^|\n|[.!?]\s)(no cenário atual|no mundo (?:de hoje|atual|digital)|nos dias de hoje|em um mundo|vale (?:ressaltar|destacar|lembrar) que|é importante (?:ressaltar|destacar|notar|lembrar)|cabe (?:ressaltar|destacar)|em (?:suma|resumo|última análise)|dito isso)(?!\p{L})/giu],
  ['contraste de efeito; diga direto o que é', /(?<!\p{L})não (?:é|se trata) (?:apenas|só|somente|de)(?!\p{L})[^.!?\n]{1,70}(?:,|;|:|—)\s*(?:mas(?: também)?|é|trata-se)(?!\p{L})/giu],
  ['comentário pendurado no fim; vire frase com fato ou corte', /,\s*(?:garantindo|proporcionando|permitindo|possibilitando|assegurando|promovendo|reforçando|destacando|evidenciando|refletindo|contribuindo)(?!\p{L})[^.!?\n]*[.!?]/giu],
  ['conversa de assistente', /(?<!\p{L})(ótima pergunta|excelente pergunta|espero (?:que isso )?(?:ter )?ajud\p{L}+|fico à disposição|vamos mergulhar|mergulhe)(?!\p{L})/giu],
  ['autoridade sem nome; diga quem', /(?<!\p{L})(especialistas (?:afirmam|dizem|apontam)|estudos (?:mostram|apontam|indicam)|pesquisas (?:mostram|apontam|indicam)|sabe-se que)(?!\p{L})(?![^.\n]*https?:)/giu],
];
const LIMITE = 25;
export function revisarTexto(bruto) {
  const achados = [], tapar = (t) => t.replace(/[^\n]/g, ' ');
  const t = bruto.replace(/^---\n[\s\S]*?\n---\n/, tapar).replace(/```[\s\S]*?(```|$)/g, tapar).replace(/<!--[\s\S]*?-->/g, tapar).replace(/`[^`\n]*`/g, (m) => 'x'.padEnd(m.length, 'x')).replace(/\]\([^)\n]*\)/g, (m) => `]${' '.repeat(m.length - 1)}`);
  const linha = (i) => t.slice(0, i).split('\n').length;
  for (const [msg, re] of VICIOS) for (const m of t.matchAll(re)) achados.push({ linha: linha(m.index + (m[1]?.trim() === '' ? m[1].length : 0)), msg, trecho: m[0].trim().slice(0, 60) });
  t.split('\n').forEach((l, i) => {
    if (/^\s*(\||#|>?\s*\*\*In English)/.test(l)) { if (/^#+\s*\p{Extended_Pictographic}/u.test(l)) achados.push({ linha: i + 1, msg: 'enfeite no título', trecho: l.trim().slice(0, 60) }); return; }
    for (const f of l.replace(/^\s*(?:[-*]|\d+\.|>)\s+/, '').split(/(?<=[.!?:;])\s+/)) { const n = (f.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []).length; if (n > LIMITE) achados.push({ linha: i + 1, msg: `frase com ${n} palavras; o limite é ${LIMITE}`, trecho: f.trim().slice(0, 60) }); }
    if ((l.match(/—/g) || []).length > 1) achados.push({ linha: i + 1, msg: 'travessão demais na mesma linha', trecho: l.trim().slice(0, 60) });
  });
  return achados.sort((a, b) => a.linha - b.linha);
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const arqs = process.argv.slice(2); let n = 0;
  if (!arqs.length) { console.error('Uso: texto.mjs <arquivo.md>...'); process.exitCode = 2; }
  for (const a of arqs) for (const x of revisarTexto(readFileSync(a, 'utf8'))) { n++; console.log(`${a}:${x.linha} ${x.msg}: "${x.trecho}"`); }
  if (arqs.length) { if (!n) console.log('Nenhum vício conhecido. Falta alguém ler e dizer o que entendeu.'); process.exitCode = n ? 1 : 0; }
}
