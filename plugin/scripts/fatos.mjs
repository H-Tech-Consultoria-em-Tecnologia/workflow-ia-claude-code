#!/usr/bin/env node
// Fatos: compara o que um texto afirma com o que existe no projeto e com o que a trilha registrou.
// Copyright 2026 H.Tech. Apache-2.0. Uso: fatos.mjs <arquivo.md>   Sem rede: link não é aberto.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharRaiz, lerTrilha } from './trilha.mjs';

const TESTE = /\b(test|tests|vitest|jest|pytest|playwright|nextest|rspec|phpunit)\b|ficha\.mjs["']?\s+rodar\b/;
const CODIGO = /\.([cm]?[jt]sx?|vue|svelte|py|rs|go|java|kt|cs|rb|php|sql|css|scss)$/;
const DIZ_QUE_PASSOU = /\b(?:todos\s+)?(?:os\s+)?(?:\d+\s+)?(?:testes?|su[ií]te|tests?)\b(?:\s+\p{L}+){0,3}\s+(?:passa(?:m|ram)?|passou|pass(?:ed|ing)?|verdes?|ok)(?!\p{L})|\b\d+\s+(?:de|\/)\s+\d+\s+(?:testes?\s+)?(?:passa(?:m|ram)|tests? pass)/iu;
const NEGA = /\b(não|nunca|sem|falta|ainda|quando|se|até|depois que|antes que|para que|rode|rodar|not|until|if|when)\b/iu;

/** Texto dentro de bloco de código é exemplo, e não afirmação. */
const prosa = (t) => t.replace(/```[\s\S]*?(```|$)/g, '\n');
export function conferirFatos(texto, raiz, { sessao } = {}) {
  const errados = [], limpo = prosa(texto);
  const git = (...a) => spawnSync('git', ['-C', raiz, ...a], { encoding: 'utf8' });
  const lista = (git('ls-files', '-co', '--exclude-standard').stdout || '').split('\n').filter(Boolean);
  const daqui = (x) => !sessao || x.sessao === sessao, { itens } = lerTrilha(raiz), meus = itens.filter(daqui);
  // Quem trabalhou em outra pasta pode citar arquivo e commit de lá.
  const saiu = Boolean(sessao) && meus.some((x) => /^(Bash|PowerShell)$/.test(x.ferramenta) && /\bcd\s+["']?(?:\/|~|\$|\.\.)|\bgit\s+-C\b|--repo\b/.test(x.alvo || ''));
  if (!saiu) for (const [, nome, linha] of limpo.matchAll(/`([\w@./()[\]-]*[\w)\]-]\.[A-Za-z]\w{0,5}):(\d+)(?:-\d+)?`/g)) {
    if (/^[^/]+\.(com|br|org|net|io|dev|app|local|tech|technology)$/i.test(nome)) continue; // endereço com porta
    const alvos = existsSync(resolve(raiz, nome)) ? [nome] : lista.filter((n) => n === nome || n.endsWith(`/${nome}`));
    if (!alvos.length) { errados.push(`o arquivo ${nome} não existe`); continue; }
    const maior = Math.max(...alvos.map((n) => { const p = resolve(raiz, n); return statSync(p).isFile() ? readFileSync(p, 'utf8').replace(/\n$/, '').split('\n').length : 0; }));
    if (+linha > maior) errados.push(`${nome} tem ${maior} linhas, e o texto cita a ${linha}`);
  }
  if (lista.length && !saiu) for (const [, h] of limpo.matchAll(/\bcommit\s+`?([0-9a-f]{7,40})`?/gi)) if (/\d/.test(h) && git('cat-file', '-e', `${h}^{commit}`).status !== 0) errados.push(`o commit ${h} não existe aqui`);
  const frase = limpo.split(/(?<=[.!?])\s+|\n/).find((f) => DIZ_QUE_PASSOU.test(f) && !NEGA.test(f) && !/\b(CI|GitHub|Actions|pipeline)\b/i.test(f));
  if (frase) {
    const testes = meus.filter((x) => ['acao', 'falha'].includes(x.tipo) && /^(Bash|PowerShell)$/.test(x.ferramenta) && TESTE.test(x.alvo || '')), ultimo = testes.at(-1);
    const mexeu = ultimo && meus.find((x) => x.n > ultimo.n && x.tipo === 'acao' && /^(Edit|Write|MultiEdit)$/.test(x.ferramenta) && CODIGO.test(x.alvo || ''));
    if (!ultimo) errados.push('diz que os testes passaram, e a trilha não tem comando de teste nesta conversa; se rodou por outro nome, diga qual');
    else if (ultimo.tipo === 'falha') errados.push('diz que os testes passaram, e o último teste terminou com erro');
    else if (mexeu) errados.push(`diz que os testes passaram, mas ${basename(mexeu.alvo)} mudou depois do último teste`);
  }
  return [...new Set(errados)];
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const p = process.argv[2];
  if (!p || !existsSync(p)) { console.error('Uso: fatos.mjs <arquivo.md>'); process.exitCode = 2; } else {
    const e = conferirFatos(readFileSync(p, 'utf8'), acharRaiz());
    console.log(e.length ? e.map((x) => `- ${x}`).join('\n') : 'Os arquivos, linhas e commits citados existem. Números, links e causas ainda pedem conferência.'); process.exitCode = e.length ? 1 : 0;
  }
}
