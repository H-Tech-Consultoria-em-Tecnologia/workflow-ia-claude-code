#!/usr/bin/env node
// Documentação que acompanha o código. Sem rede. Copyright 2026 H.Tech. Apache-2.0.
//   docs.mjs gerar                       refaz os blocos <!-- vivo:nome --> ... <!-- /vivo -->
//   docs.mjs conferir                    sai com 1 quando há bloco velho, página vencida ou link quebrado
//   docs.mjs carimbar <pagina> <nome>    registra que a página foi relida contra os arquivos que ela vigia
// Uma página vigia arquivos com <!-- vigia: src/conta, api/rotas.ts -->
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { semFimDeLinha } from './segredos.mjs';
import { acharRaiz, foraDaqui } from './trilha.mjs';
import { abrir, tabelasDe } from './verificar.mjs';

const VIVO = /(<!-- vivo:([a-z]+) -->\r?\n)([\s\S]*?)(<!-- \/vivo -->)/g, VIGIA = /<!-- vigia: ([^>]+?) -->/, CARIMBO = /<!-- conferido: ([0-9a-f]{12}) em (\d{4}-\d{2}-\d{2}) por ([^>]+?) -->/;
const campo = (t, k) => t.match(new RegExp(`^- ${k}:[ \\t]*(.+)$`, 'm'))?.[1].trim() || '', cel = (t) => String(t).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const tabela = (cab, linhas, vazio) => (linhas.length ? [`| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`, ...linhas.map((l) => `| ${l.map(cel).join(' | ')} |`)].join('\n') : vazio);

// O que está na pasta do projeto é interno: a documentação do código nunca copia de lá.
const FORA = 'Fica na pasta do projeto, fora do repositório.';
export const BLOCOS = {
  mapa(r) {
    const m = new Map(); for (const n of r.nomes) { const p = n.split('/'); if (p.length > 1 && !p[0].startsWith('.')) m.set(p[0], (m.get(p[0]) || 0) + 1); }
    const fala = (d) => r.ler(`${d}/README.md`).split('\n').find((l) => l.trim() && !/^[#<![|]/.test(l.trim())) || '';
    return tabela(['Pasta', 'Arquivos', 'Para quê'], [...m].sort().map(([d, n]) => [`\`${d}/\``, n, fala(d) || 'sem descrição; escreva a primeira linha do README dela']), 'Ainda não há pastas.');
  },
  comandos(r) {
    const l = [];
    for (const n of r.de(/(^|\/)package\.json$/)) try { for (const [k, v] of Object.entries(JSON.parse(r.ler(n)).scripts || {})) l.push([`\`npm run ${k}\``, `\`${dirname(n)}\``, `\`${v}\``]); } catch { /* arquivo com defeito */ }
    for (const n of r.de(/(^|\/)(Makefile|justfile)$/)) for (const m of r.ler(n).matchAll(/^([a-z][\w-]*)[^:=\n]*:(?!=)/gm)) l.push([`\`${/just/.test(n) ? 'just' : 'make'} ${m[1]}\``, `\`${dirname(n)}\``, '']);
    if (r.nomes.includes('Cargo.toml')) l.push(['`cargo test --workspace`', '`.`', 'testes'], ['`cargo clippy --workspace --all-targets`', '`.`', 'regras de código']);
    return tabela(['Comando', 'Onde', 'O que roda'], l, 'Ainda não há comandos.');
  },
  decisoes: (r) => (foraDaqui(r.raiz) ? FORA : tabela(['Data', 'Decisão', 'Rever quando'], r.de(/(^|\/)decisoes\/\d{4}-\d{2}-\d{2}[^/]*\.md$/).sort().reverse().map((n) => [n.match(/\d{4}-\d{2}-\d{2}/)[0], campo(r.ler(n), 'Decisão') || n, campo(r.ler(n), 'Rever quando')]), 'Ainda não há decisões.')),
  frentes: (r) => (foraDaqui(r.raiz) ? FORA : tabela(['Trabalho', 'Estado'], r.de(/^frentes\/[^/]+\.md$/).sort().map((n) => { const a = campo(r.ler(n), 'Aceito por'); return [n.slice(8, -3), a ? `aceito por ${a.split(' · ')[0]}` : 'aberto']; }), 'Ainda não há trabalhos.')),
  tabelas: (r) => tabela(['Tabela', 'Criada em'], [...tabelasDe(r)].sort().map(([t, x]) => [`\`${t}\``, `\`${x.onde}\``]), 'Ainda não há tabelas.'),
  versao: (r) => { const m = r.ler('CHANGELOG.md').match(/^## \[?(\d+\.\d+\.\d+)/m); return m ? `Versão ${m[1]}.` : 'Ainda não há versão publicada.'; },
};
const paginas = (r) => r.de(/\.md$/).filter((n) => !/(^|\/)(_|modelos\/)/.test(n));
export function impressaoDosVigiados(r, lista) {
  const alvos = lista.split(',').map((x) => x.trim().replace(/\/$/, '')).filter(Boolean), h = createHash('sha256'), faltam = [];
  for (const a of alvos) {
    const n = r.nomes.filter((x) => (x === a || x.startsWith(`${a}/`)) && existsSync(join(r.raiz, x))).sort(); if (!n.length) faltam.push(a);
    for (const x of n) h.update(`${x}\0`).update(semFimDeLinha(readFileSync(join(r.raiz, x)))).update('\0');
  }
  return { marca: h.digest('hex').slice(0, 12), faltam };
}
// Esconde exemplos sem deslocar as marcas reais. Assim a escrita preserva o texto original.
function semExemplos(t) {
  let cerca = '', nivel = 0;
  const ocultar = (s) => ' '.repeat(s.length);
  return t.replace(/[^\r\n]+/g, (linha) => {
    const margem = linha.match(/^[ \t>]*/)[0], citacoes = margem.split('>').length - 1;
    const marca = linha.slice(margem.length).match(/^(`{3,}|~{3,})(.*)$/);
    if (citacoes < nivel) cerca = ''; // a citação terminou antes de fechar a cerca
    if (cerca) {
      if (citacoes === nivel && marca && marca[1].startsWith(cerca) && !marca[2].trim()) cerca = '';
      return ocultar(linha);
    }
    if (marca && !(marca[1][0] === '`' && marca[2].includes('`'))) {
      cerca = marca[1]; nivel = citacoes;
      return ocultar(linha);
    }
    return linha.replace(/(`+).*?\1/g, ocultar);
  });
}
function refazer(r, t, visivel = semExemplos(t)) {
  let texto = '', pos = 0;
  for (const m of visivel.matchAll(VIVO)) {
    const [, ini, nome, , fim] = m;
    if (!Object.hasOwn(BLOCOS, nome)) continue;
    texto += t.slice(pos, m.index) + ini + BLOCOS[nome](r) + '\n' + fim;
    pos = m.index + m[0].length;
  }
  return texto + t.slice(pos);
}
export function gerar(raiz) {
  const r = abrir(raiz), mudou = [];
  for (const n of paginas(r)) { const t = r.ler(n); if (!t.includes('<!-- vivo:')) continue; const nl = t.includes('\r\n'), a = t.replace(/\r\n/g, '\n'), b = refazer(r, a); if (a !== b) { writeFileSync(join(raiz, n), nl ? b.replace(/\n/g, '\r\n') : b); mudou.push(n); } }
  return mudou;
}
export function vencidas(raiz, r = abrir(raiz)) {
  return paginas(r).flatMap((n) => {
    const t = semExemplos(r.ler(n)), v = t.match(VIGIA); if (!v) return [];
    const { marca, faltam } = impressaoDosVigiados(r, v[1]), c = t.match(CARIMBO);
    return [...faltam.map((x) => `${n} vigia ${x}, que não existe`), ...(!c ? [`${n} nunca foi conferida contra o código`] : c[1] !== marca ? [`${n} pode estar velha: ${v[1]} mudou depois de ${c[2]}`] : [])];
  });
}
export function conferir(raiz) {
  const r = abrir(raiz), a = vencidas(raiz, r);
  for (const n of paginas(r)) {
    const t = r.ler(n).replace(/\r\n/g, '\n'), visivel = semExemplos(t);
    for (const m of visivel.matchAll(VIVO)) if (!Object.hasOwn(BLOCOS, m[2])) a.push(`${n} pede o bloco "${m[2]}", que não existe`);
    if (refazer(r, t, visivel) !== t) a.push(`${n} tem bloco velho; rode docs.mjs gerar`);
    for (const m of visivel.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      const alvo = m[1];
      if (/^[a-z][a-z+.-]*:/i.test(alvo) || /^[\\/]{2}/.test(alvo)) continue;
      // A âncora já saiu. Um % literal pode conviver com espaços e acentos codificados.
      let caminho;
      try { caminho = decodeURIComponent(alvo.replace(/%(?![\da-f]{2})/gi, '%25')); }
      catch { a.push(`${n} aponta para ${alvo}, com codificação inválida`); continue; }
      if (/%(?:2f|5c|00)/i.test(alvo)) { a.push(`${n} aponta para ${alvo}, com caractere inválido no caminho`); continue; }
      if (!existsSync(resolve(raiz, dirname(n), caminho))) a.push(`${n} aponta para ${alvo}, que não existe`);
    }
  }
  return a;
}
export function carimbar(raiz, pagina, pessoa) {
  const p = resolve(raiz, pagina || ''), n = relative(raiz, p).split('\\').join('/'); if (n.startsWith('..') || !existsSync(p) || !n.endsWith('.md')) throw new Error(`não achei a página ${pagina}`);
  if (!pessoa || /[<>]/.test(pessoa)) throw new Error('diga quem releu a página');
  const t = readFileSync(p, 'utf8'), visivel = semExemplos(t), v = visivel.match(VIGIA); if (!v) throw new Error(`${n} não diz o que vigia`);
  const { marca, faltam } = impressaoDosVigiados(abrir(raiz), v[1]); if (faltam.length) throw new Error(`não existe: ${faltam.join(', ')}`);
  const c = `<!-- conferido: ${marca} em ${new Date().toISOString().slice(0, 10)} por ${pessoa} -->`;
  const anterior = visivel.match(CARIMBO), pos = anterior?.index ?? v.index + v[0].length;
  const quebra = anterior ? '' : t.includes('\r\n') ? '\r\n' : '\n';
  writeFileSync(p, t.slice(0, pos) + quebra + c + t.slice(pos + (anterior?.[0].length ?? 0))); return n;
}
function principal([acao, a, ...b]) {
  const raiz = acharRaiz(process.cwd());
  try {
    if (acao === 'gerar') { const m = gerar(raiz); console.log(m.length ? `Atualizei: ${m.join(', ')}` : 'Os blocos já estavam em dia.'); }
    else if (acao === 'conferir') { const e = conferir(raiz); console.log(e.length ? e.map((x) => `- ${x}`).join('\n') : 'Documentação em dia.'); process.exitCode = e.length ? 1 : 0; }
    else if (acao === 'carimbar') console.log(`Conferida: ${carimbar(raiz, a, b.join(' '))}`);
    else throw new Error('uso: docs.mjs gerar | conferir | carimbar <pagina> <nome>');
  } catch (e) { console.error(`Não fiz: ${e.message}.`); process.exitCode = 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
