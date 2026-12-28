// Quebra de propósito: estraga uma linha por vez, roda o teste e devolve o arquivo como era. Copyright 2026 H.Tech. Apache-2.0.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const TROCAS = [[/===/, '!=='], [/!==/, '==='], [/(?<![=!<>])==(?!=)/, '!='], [/!=(?!=)/, '=='], [/<=/, '<'], [/>=/, '>'], [/&&/, '||'], [/\|\|/, '&&'], [/ \+ /, ' - '], [/ - /, ' + '], [/\btrue\b/i, (m) => (m === 'True' ? 'False' : 'false')], [/\bfalse\b/i, (m) => (m === 'False' ? 'True' : 'true')], [/\band\b/, 'or'], [/ < /, ' >= '], [/ > /, ' <= ']];

export function escolherQuebras(texto, maximo = 6) {
  const todas = [];
  texto.split('\n').forEach((l, i) => {
    if (/^\s*(\/\/|#|\*|\/\*|import\b|from\b|use\b|package\b)/.test(l)) return;
    for (const [de, para] of TROCAS) { const nova = l.replace(de, para); if (nova !== l) { todas.push({ linha: i, antes: l, nova }); break; } }
  });
  if (todas.length <= maximo) return todas;
  return Array.from({ length: maximo }, (_, k) => todas[Math.floor((k * todas.length) / maximo)]); // espalha pelo arquivo
}

// Um erro no nome acontece antes da execução e não invalida a prova anterior.
export class AlvoInvalido extends Error {}

export function quebrar(raiz, alvo, comando, prazo = 120000) {
  const p = resolve(raiz, alvo || '');
  if (!p.startsWith(resolve(raiz) + sep) || !existsSync(p) || !statSync(p).isFile()) throw new AlvoInvalido(`Não achei o arquivo ${alvo} dentro do projeto.`);
  if (!realpathSync(p).startsWith(realpathSync(raiz) + sep)) throw new AlvoInvalido('O arquivo aponta para fora do projeto.');
  const copia = `${p}.antes-da-quebra`;
  if (existsSync(copia)) throw new Error(`Uma quebra anterior foi interrompida. O original está em ${alvo}.antes-da-quebra; devolva-o antes de seguir.`);
  const rodar = (onde) => {
    const { status, error, signal } = spawnSync(comando[0], comando.slice(1), { cwd: raiz, stdio: 'ignore', timeout: prazo });
    if (error?.code === 'ETIMEDOUT') throw new Error(`${onde}: o teste passou do prazo de ${prazo} ms.`);
    if (error) throw new Error(`${onde}: não consegui executar o teste (${error.code}).`);
    if (signal) throw new Error(`${onde}: o teste foi interrompido por ${signal}.`);
    if (!Number.isInteger(status) || status < 0 || status > 125) throw new Error(`${onde}: o teste terminou com código ${status}. Não dá para confirmar a falha do teste.`);
    return status;
  };
  if (rodar(alvo) !== 0) throw new Error('O teste já falha sem quebra. Conserte antes.');
  const original = readFileSync(p);
  const linhas = original.toString('utf8').split('\n');
  const quebras = escolherQuebras(original.toString('utf8'));
  const passaram = [];
  writeFileSync(copia, original, { flag: 'wx' });
  try {
    for (const q of quebras) {
      writeFileSync(p, linhas.map((l, i) => (i === q.linha ? q.nova : l)).join('\n'));
      const onde = `${alvo}:${q.linha + 1}`;
      if (rodar(onde) === 0) passaram.push(`${onde} ${q.antes.trim()} → ${q.nova.trim()}`);
    }
  } finally { writeFileSync(p, original); rmSync(copia); }
  return { total: quebras.length, passaram };
}
