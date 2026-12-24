// Portão humano: o que só anda com uma frase digitada pela pessoa. Copyright 2026 H.Tech. Apache-2.0.
import { createHash, randomInt } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { comTrava, pastaDeEstado } from './trilha.mjs';

export const PRAZO = 10 * 60 * 1000;
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PESSOA = "(\\p{L}[\\p{L} .'-]{1,59})";
const FRASES = [
  ['aceite', new RegExp(`^aceito ([a-z0-9][a-z0-9-]*) como ${PESSOA}$`, 'iu')],
  ['liberacao', new RegExp(`^libero ([a-z0-9]{5}) como ${PESSOA}$`, 'iu')],
  ['skill', new RegExp(`^aprovo skill ([a-z0-9][a-z0-9-]*) como ${PESSOA}$`, 'iu')],
  ['instrucoes', new RegExp(`^aprovo (instru[cç][oõ]es) como ${PESSOA}$`, 'iu')],
  ['decisao', new RegExp(`^decido (trilha|revis[aã]o) ([a-z0-9][a-z0-9-]*) como ${PESSOA}: (.{3,300})$`, 'iu')],
];
/** Só vale quando a mensagem inteira é a frase. Recado de outro agente chega embrulhado e não casa. */
export function lerFrase(texto) {
  const t = texto.replace(/<(ide_\w+)>[\s\S]*?<\/\1>/g, '').trim();
  for (const [tipo, re] of FRASES) { const m = t.match(re); if (m) return { tipo, partes: m.slice(1).map((x) => x.trim()) }; }
  return null;
}
export const pareceFrase = (texto) => /\b(aceito [a-z0-9-]+ como|libero [a-z0-9]{5} como|aprovo (skill [a-z0-9-]+|instru[cç][oõ]es) como|decido (trilha|revis[aã]o) [a-z0-9-]+ como)\s/iu.test(texto);

const arq = (raiz) => join(pastaDeEstado(raiz), 'pendentes.json');
const lerTudo = (raiz) => { const p = arq(raiz); const d = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {}; for (const k of Object.keys(d)) if (Date.now() - d[k].em > PRAZO) delete d[k]; return d; };
const gravar = (raiz, d) => writeFileSync(arq(raiz), JSON.stringify(d, null, 2));
export const marca = (...partes) => createHash('sha256').update(JSON.stringify(partes)).digest('hex');

/** Já liberada? Gasta a liberação e devolve o código. Senão, abre um pedido. */
export function passar(raiz, id) {
  return comTrava(raiz, () => {
    const d = lerTudo(raiz);
    const achou = Object.entries(d).find(([, x]) => x.id === id);
    if (achou?.[1].pessoa) { delete d[achou[0]]; gravar(raiz, d); return { liberada: true, codigo: achou[0], pessoa: achou[1].pessoa }; }
    const codigo = achou?.[0] || Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
    d[codigo] = { id, em: Date.now() }; gravar(raiz, d);
    return { liberada: false, codigo };
  });
}
export function liberar(raiz, codigo, pessoa) {
  return comTrava(raiz, () => {
    const d = lerTudo(raiz), c = codigo.toUpperCase();
    if (!d[c]) return false;
    d[c] = { ...d[c], pessoa, em: Date.now() }; gravar(raiz, d);
    return true;
  });
}
