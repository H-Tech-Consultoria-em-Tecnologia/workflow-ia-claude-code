#!/usr/bin/env node
// Fatos: compara o que um texto afirma com o que existe no projeto e com o que a trilha registrou.
// Copyright 2026 H.Tech. Apache-2.0. Uso: fatos.mjs <arquivo.md>   Sem rede: link não é aberto.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharRaiz, lerTrilha, pastaDeTrabalho } from './trilha.mjs';

const TESTE = /\b(test|tests|vitest|jest|pytest|playwright|nextest|rspec|phpunit)\b|ficha\.mjs["']?\s+rodar\b/;
const CODIGO = /\.([cm]?[jt]sx?|vue|svelte|py|rs|go|java|kt|cs|rb|php|sql|css|scss)$/;
const DIZ_QUE_PASSOU = /\b(?:todos\s+)?(?:os\s+)?(?:\d+\s+)?(?:testes?|su[ií]te|tests?)\b(?:\s+\p{L}+){0,3}\s+(?:passa(?:m|ram)?|passou|pass(?:ed|ing)?|verdes?|ok)(?!\p{L})|\b\d+\s+(?:de|\/)\s+\d+\s+(?:testes?\s+)?(?:passa(?:m|ram)|tests? pass)/iu;
const NEGA = /\b(não|nunca|sem|falta|ainda|quando|se|até|depois que|antes que|para que|rode|rodar|not|until|if|when)\b/iu;

function dentro(base, caminho) {
  const rel = relative(base, caminho);
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep);
}

// Um arquivo pode continuar no índice do Git depois que a pessoa o moveu.
function linhas(raiz, nome) {
  try {
    const p = realpathSync(resolve(raiz, nome));
    if (!statSync(p).isFile()) return -1;
    // O arquivo ao lado pode existir. Só leia o conteúdo nas duas pastas do projeto.
    if (!dentro(raiz, p)) {
      let pasta;
      try { pasta = realpathSync(pastaDeTrabalho(raiz)); } catch { return null; }
      if (!dentro(pasta, p)) return null;
    }
    const t = readFileSync(p, 'utf8');
    return t ? t.replace(/\n$/, '').split('\n').length : 0;
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return -1;
    throw e;
  }
}

/** Texto dentro de bloco de código é exemplo, e não afirmação. */
const prosa = (t) => t.replace(/```[\s\S]*?(```|$)/g, '\n');
export function conferirFatos(texto, raiz, { sessao } = {}) {
  const errados = [], limpo = prosa(texto), base = realpathSync(raiz);
  const git = (...a) => spawnSync('git', ['-C', raiz, ...a], { encoding: 'utf8' });
  const lista = (git('ls-files', '-co', '--exclude-standard', '-z').stdout || '').split('\0').filter(Boolean);
  const daqui = (x) => !sessao || x.sessao === sessao, { itens } = lerTrilha(raiz), meus = itens.filter(daqui);
  // Quem trabalhou em outra pasta pode citar arquivo e commit de lá.
  const saiu = Boolean(sessao) && meus.some((x) => /^(Bash|PowerShell)$/.test(x.ferramenta) && /\bcd\s+["']?(?:\/|~|\$|\.\.)|\bgit\s+-C\b|--repo\b/.test(x.alvo || ''));
  const procurar = (nome) => existsSync(resolve(base, nome)) ? [nome] : lista.filter((n) => n === nome || n.endsWith(`/${nome}`));
  if (!saiu) for (const [, caminho, inicio, fim = inicio] of limpo.matchAll(/`((?:[a-zA-Z]:[/\\])?[\p{L}\p{M}\p{N}_@./\\()[\] -]+\.[A-Za-z]\w{0,5}):(\d+)(?:-(\d+))?`/gu)) {
    let nome = caminho.replaceAll('\\', '/');
    if (/^[^/]+\.(com|br|org|net|io|dev|app|local|tech|technology)$/i.test(nome)) continue; // endereço com porta
    if (nome.startsWith('//') || (/^[A-Za-z]:\//.test(nome) && !isAbsolute(nome))) continue;
    let alvos = procurar(nome);
    // Só se o caminho inteiro não existir, tente o argumento no fim de um comando.
    if (!alvos.length && nome.includes(' ') && !isAbsolute(nome)) {
      // O próprio argumento pode ter espaços. Prefira o nome mais longo que o Git conhece.
      const completo = lista.reduce((melhor, n) => n.length > melhor.length && nome.endsWith(' ' + n) ? n : melhor, '');
      const ultimo = completo || nome.slice(nome.lastIndexOf(' ') + 1);
      if (!ultimo.startsWith('//')) {
        alvos = procurar(ultimo);
        if (alvos.length) nome = ultimo;
      }
    }
    const tamanhos = alvos.map((n) => linhas(base, n));
    if (tamanhos.length && tamanhos.every((n) => n === null)) continue;
    const maior = tamanhos.reduce((max, n) => Math.max(max, n ?? -1), -1);
    if (maior < 0) errados.push(`o arquivo ${nome} não existe`);
    else if (+inicio < 1 || +fim < +inicio) errados.push(`intervalo de linhas inválido em ${nome}:${inicio}-${fim}`);
    else if (+fim > maior) errados.push(`${nome} tem ${maior} ${maior === 1 ? 'linha' : 'linhas'}, e o texto cita a ${fim}`);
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
