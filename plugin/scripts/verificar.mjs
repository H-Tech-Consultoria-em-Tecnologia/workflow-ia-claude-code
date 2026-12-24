#!/usr/bin/env node
// Verificações por área. Só leitura, sem rede. Copyright 2026 H.Tech. Apache-2.0.
//   verificar.mjs <area> [pasta]      sai com 1 quando há achado
//   verificar.mjs rag <casos.jsonl>   cada linha: {"pergunta","certa":["pagina"],"achou":["pagina",...],"proibida":["pagina"]}
// São sinais: apontam onde olhar. Zero achado não prova que a área está boa.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharSegredos, arquivoDeSegredo } from './segredos.mjs';

const PULAR = new Set(['node_modules', '.git', 'dist', 'build', 'target', '.next', '.venv', 'venv', 'vendor']);
export function abrir(raiz) {
  let nomes = null;
  try { nomes = execFileSync('git', ['-C', raiz, 'ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean); } catch { /* pasta sem git */ }
  if (!nomes) {
    nomes = [];
    (function andar(d) { for (const e of readdirSync(d, { withFileTypes: true })) { if (PULAR.has(e.name)) continue; const p = join(d, e.name); if (e.isDirectory()) andar(p); else if (e.isFile()) nomes.push(relative(raiz, p).split('\\').join('/')); } })(raiz);
  }
  nomes = [...new Set(nomes)].filter((n) => !n.split('/').some((x) => PULAR.has(x)));
  const ler = (n) => { try { const p = join(raiz, n); return statSync(p).size < 1 << 20 ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
  return { raiz, nomes, ler, de: (re) => nomes.filter((n) => re.test(n)) };
}
const linhaDe = (t, i) => t.slice(0, i).split('\n').length;
const varrer = (r, arqs, re, msg) => arqs.flatMap((n) => { const t = r.ler(n); return [...t.matchAll(re)].map((m) => `${n}:${linhaDe(t, m.index)} ${msg}`); });
const camposDe = (t) => Object.fromEntries([...t.matchAll(/^- ([^:\n]+):[ \t]*(.*)$/gm)].map((m) => [m[1].trim(), m[2].trim()]));
const faltam = (r, arq, campos) => { if (!r.nomes.includes(arq)) return [`falta o arquivo ${arq}`]; const c = camposDe(r.ler(arq)); return campos.filter((k) => !c[k]).map((k) => `${arq}: falta "${k}"`); };
const CODIGO = /\.([cm]?[jt]sx?|vue|svelte|py|rs|go|java|kt|cs|rb|php)$/;
const TESTE = /(\.(test|spec)\.[cm]?[jt]sx?|_test\.(py|go|rs)|(^|\/)test_[^/]+\.py)$/;
export const tokens = (t) => Math.ceil(t.length / 4); // estimativa grosseira, serve para comparar

export const AREAS = {
  seguranca(r) {
    const a = r.nomes.filter(arquivoDeSegredo).map((n) => `${n} parece arquivo de segredo e não está ignorado pelo git`);
    for (const n of r.nomes) { const t = acharSegredos(r.ler(n)); if (t.length) a.push(`${n} tem padrão de ${t.join(', ')}`); }
    return a;
  },
  arquitetura(r) {
    const d = r.de(/^decisoes\/[^/]+\.md$/);
    if (!d.length) return ['não há decisão registrada em decisoes/'];
    return d.flatMap((n) => faltam(r, n, ['Decisão', 'Alternativa recusada', 'Custo de voltar atrás', 'Rever quando']));
  },
  'ux-ui'(r) {
    const telas = r.de(/\.(html|jsx|tsx|vue|svelte)$/), estilos = r.de(/\.(css|scss|html|jsx|tsx|vue|svelte)$/);
    return [
      ...varrer(r, telas, /<img\b(?![^>]*\balt\s*=)[^>]*>/gi, 'imagem sem texto alternativo'),
      ...varrer(r, telas, /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0)?\b/gi, 'a página impede a pessoa de aumentar a letra'),
      ...varrer(r, estilos, /outline\s*:\s*(?:none|0)\b/gi, 'foco do teclado escondido; confira se há outro no lugar'),
      ...varrer(r, telas, /<div\b[^>]*\bonclick\s*=/gi, 'div que funciona como botão; o teclado não chega nela'),
    ];
  },
  testes(r) {
    const t = r.de(TESTE);
    if (!t.length) return ['não achei arquivo de teste'];
    return [
      ...varrer(r, t, /\b(?:it|test|describe)\.(?:only|skip)\b|@pytest\.mark\.skip|\bt\.Skip\(/g, 'teste desligado ou isolado'),
      ...t.filter((n) => !/\b(assert|expect|should|require)/i.test(r.ler(n))).map((n) => `${n} não confere nada`),
    ];
  },
  codigo(r) {
    const arqs = r.de(CODIGO).filter((n) => !TESTE.test(n) && !/\.(gen|generated|min|d)\.\w+$|(^|\/)(migrations?|gen|generated)\//.test(n)), a = [], N = 8, vistos = new Map(), pares = new Map();
    for (const n of arqs) {
      const l = r.ler(n).split('\n').map((t, i) => [t.trim(), i + 1]).filter(([t]) => t.length > 3 && !/^(\/\/|#|\*|\/\*|import\b|from\b|use\b|export \* )/.test(t));
      for (let i = 0; i + N <= l.length; i++) {
        const k = l.slice(i, i + N).map(([t]) => t).join('\n'), v = vistos.get(k);
        if (!v) { vistos.set(k, { n, linha: l[i][1] }); continue; }
        if (v.n === n && Math.abs(v.linha - l[i][1]) < N) continue;
        const par = `${v.n}\0${n}`; if (!pares.has(par)) pares.set(par, { de: `${v.n}:${v.linha}`, em: `${n}:${l[i][1]}`, vezes: 0 }); pares.get(par).vezes++;
      }
    }
    for (const p of [...pares.values()].sort((x, y) => y.vezes - x.vezes).slice(0, 15)) a.push(`${p.em} repete ${N + p.vezes - 1} linhas de ${p.de}; a mesma regra em dois lugares um dia diverge`);
    return [...a,
      ...varrer(r, arqs, /catch\s*(?:\([^)]*\))?\s*\{\s*\}|except[^:\n]*:\s*\n?\s*pass\b/g, 'erro engolido; quem usa não fica sabendo'),
      ...varrer(r, arqs, /@ts-(?:ignore|nocheck)\b|\/[/*]\s*eslint-disable(?!-next-line \S+ --)|#\s*type:\s*ignore|#\s*noqa\b/g, 'conferência desligada; conserte ou escreva o motivo'),
      ...varrer(r, arqs, /\b(?:TODO|FIXME)\b[: (][^\n]*(?:implement|depois|later|mock|fake)|throw new Error\(['"](?:not implemented|não implementado)/gi, 'parte que ficou por fazer'),
    ];
  },
  infraestrutura(r) {
    const docker = r.de(/(^|\/)Dockerfile[^/]*$/);
    return [
      ...faltam(r, 'OPERACAO.md', ['Voltar atrás', 'Backup testado em', 'Limite de memória', 'Custo por mês']),
      ...varrer(r, docker, /^FROM\s+(?:\S+:latest|[^\s:@]+)(?=\s*$)/gim, 'imagem sem versão fixa'),
      ...docker.filter((n) => !/^USER\s+(?!root\b|0\b)\S+/im.test(r.ler(n))).map((n) => `${n} roda como root`),
    ];
  },
  observabilidade(r) {
    return [
      ...faltam(r, 'MEDIR.md', ['Erro', 'Queda', 'Uso', 'Quem recebe o aviso', 'Quem olha toda semana']),
      ...varrer(r, r.de(CODIGO).filter((n) => !TESTE.test(n)), /catch\s*(?:\([^)]*\))?\s*\{\s*\}|except[^:\n]*:\s*\n?\s*pass\b/g, 'erro engolido sem registro'),
    ];
  },
  'contexto-tokens'(r) {
    const a = [], vistas = new Map();
    for (const n of r.de(/(^|\/)(CLAUDE|AGENTS|GEMINI)\.md$/)) {
      const t = r.ler(n);
      if (tokens(t) > 2500) a.push(`${n} tem cerca de ${tokens(t)} tokens e entra em toda conversa; mova o detalhe para arquivo lido sob demanda`);
      t.split('\n').forEach((l, i) => { const k = l.trim(); if (k.length < 50) return; if (vistas.has(k)) a.push(`${n}:${i + 1} repete a regra de ${vistas.get(k)}`); else vistas.set(k, `${n}:${i + 1}`); });
    }
    return a;
  },
  memoria(r) {
    const notas = r.de(/^memoria\/.+\.md$/), a = [];
    if (!r.nomes.includes('memoria/INDICE.md')) return ['falta o arquivo memoria/INDICE.md'];
    const citadas = new Set();
    for (const n of notas) {
      const t = r.ler(n);
      for (const m of t.matchAll(/\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g)) {
        if (/^https?:/.test(m[1])) continue;
        const alvo = relative(r.raiz, resolve(r.raiz, dirname(n), m[1])).split('\\').join('/');
        if (!existsSync(join(r.raiz, alvo))) a.push(`${n}:${linhaDe(t, m.index)} aponta para uma página que não existe: ${m[1]}`);
        if (n === 'memoria/INDICE.md') citadas.add(alvo);
      }
      const v = t.match(/^- Vale até:[ \t]*(\d{4}-\d{2}-\d{2})/m);
      if (v && v[1] < new Date().toISOString().slice(0, 10)) a.push(`${n} venceu em ${v[1]}`);
      if (acharSegredos(t).length) a.push(`${n} guarda segredo`);
    }
    for (const n of notas) if (n !== 'memoria/INDICE.md' && !citadas.has(n)) a.push(`${n} não está no índice`);
    return a;
  },
};

export function medirBusca(linhas) {
  const m = { perguntas: linhas.length, primeira: 0, entreCinco: 0, proibidas: 0, erradas: [] };
  for (const c of linhas) {
    if (!Array.isArray(c.certa) || !Array.isArray(c.achou)) throw new Error('cada linha precisa de "certa" e "achou" como listas');
    const cinco = c.achou.slice(0, 5);
    if (c.certa.includes(cinco[0])) m.primeira++;
    if (cinco.some((p) => c.certa.includes(p))) m.entreCinco++; else m.erradas.push(c.pergunta);
    if (c.achou.some((p) => (c.proibida || []).includes(p))) m.proibidas++;
  }
  return m;
}

function principal([area, alvo = '.']) {
  if (area === 'rag') {
    if (!existsSync(alvo) || !statSync(alvo).isFile()) { console.error('Diga o arquivo: verificar.mjs rag casos.jsonl'); process.exitCode = 2; return; }
    const m = medirBusca(readFileSync(alvo, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)));
    console.log(`Página certa em primeiro: ${m.primeira} de ${m.perguntas}\nPágina certa entre as cinco: ${m.entreCinco} de ${m.perguntas}\nPerguntas que trouxeram página proibida: ${m.proibidas}`);
    m.erradas.forEach((p) => console.log(`- não achou: ${p}`));
    process.exitCode = m.erradas.length || m.proibidas || !m.perguntas ? 1 : 0;
    return;
  }
  if (!Object.hasOwn(AREAS, area || '')) { console.error(`Uso: verificar.mjs <${[...Object.keys(AREAS), 'rag'].join('|')}> [pasta]`); process.exitCode = 2; return; }
  const achados = AREAS[area](abrir(resolve(alvo)));
  console.log(achados.length ? `${achados.length} ponto(s) para olhar em ${area}:\n${achados.map((x) => `- ${x}`).join('\n')}` : `Nenhum sinal de problema em ${area}. Siga com a parte que só uma pessoa confere.`);
  process.exitCode = achados.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal(process.argv.slice(2));
