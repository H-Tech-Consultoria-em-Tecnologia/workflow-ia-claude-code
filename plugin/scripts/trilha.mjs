#!/usr/bin/env node
// Trilha: diário encadeado do que a IA fez e do que a pessoa decidiu. Copyright 2026 H.Tech. Apache-2.0.
//   trilha.mjs linha [frente]   mostra os registros em ordem
//   trilha.mjs auditar          confere a trilha, os aceites, as liberações e as skills
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, renameSync, rmdirSync, statSync, writeFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { esconderSegredos } from './segredos.mjs';

const MARCAS = ['.workflow-ia.json', '.workflow-ia.local.json', '.workflow-ia', 'frentes'];
/** Sobe da pasta atual até achar o projeto. Não passa da raiz do git. */
export function acharRaiz(cwd = process.cwd()) {
  for (let p = resolve(cwd); ; p = dirname(p)) {
    if (MARCAS.some((m) => existsSync(join(p, m)))) return p;
    if (existsSync(join(p, '.git')) || dirname(p) === p) return existsSync(join(p, '.git')) ? p : resolve(cwd);
  }
}
export const participa = (raiz) => MARCAS.some((m) => existsSync(join(raiz, m)));

/** Numa pasta de git worktree, devolve a pasta principal do repositório: as duas dividem o mesmo trabalho. */
export function principalDe(raiz) {
  const g = join(raiz, '.git');
  try { return statSync(g).isFile() ? resolve(raiz, readFileSync(g, 'utf8').match(/^gitdir:\s*(.+?)[\\/]\.git[\\/]worktrees[\\/]/m)?.[1] || '.') : raiz; } catch { return raiz; }
}
/** O caminho escolhido no projeto: texto, false (guardar junto do código) ou undefined (ninguém escolheu). */
function escolhido(raiz) {
  for (const d of new Set([raiz, principalDe(raiz)])) for (const n of ['.workflow-ia.local.json', '.workflow-ia.json']) {
    const p = join(d, n); if (!existsSync(p)) continue;
    let o; try { o = JSON.parse(readFileSync(p, 'utf8')).pastaDoProjeto; } catch { throw new Error(`${n} não é um JSON válido`); }
    if (o === false) return { valor: false };
    if (o !== undefined) { if (typeof o !== 'string' || !o) throw new Error(`"pastaDoProjeto" em ${n} é um caminho ou false`); return { valor: resolve(d, o), onde: n }; }
  }
  return {};
}
const fora = (raiz, d) => { const r = relative(resolve(raiz), resolve(d)); return !!r && (r.startsWith('..') || resolve(r) === r); };
/** Onde moram ficha, decisão e memória: na pasta do projeto, ao lado do código, ou no próprio repositório. */
export function pastaDeTrabalho(raiz) {
  const { valor, onde } = escolhido(raiz); if (!valor) return raiz;
  if (!fora(raiz, valor)) throw new Error('a pasta do projeto precisa ficar fora do repositório do código');
  if (!existsSync(valor)) throw new Error(`não achei a pasta do projeto em ${valor}; crie a pasta ou corrija ${onde}`);
  return valor;
}
export const foraDaqui = (raiz) => typeof escolhido(raiz).valor === 'string';
const INTERNAS = ['frentes', 'decisoes', 'memoria'];
/** Cria a pasta do projeto ao lado do repositório e aponta para ela sem deixar arquivo no commit. */
export function criarPastaDoProjeto(raiz, pedida) {
  const casa = principalDe(raiz), d = resolve(casa, pedida || `../${basename(casa)}-projeto`), leia = join(d, 'README.md');
  if (!fora(casa, d)) throw new Error('a pasta do projeto precisa ficar fora do repositório do código');
  if (existsSync(d) && readdirSync(d).length && !(existsSync(leia) && readFileSync(leia, 'utf8').includes('<!-- workflow-ia: pasta do projeto -->'))) throw new Error(`${d} já existe e tem outra coisa dentro; escolha outra com "ficha.mjs projeto <pasta>"`);
  for (const n of INTERNAS) if (existsSync(join(raiz, n)) && existsSync(join(d, n))) throw new Error(`${n}/ existe nos dois lugares; junte à mão`);
  mkdirSync(d, { recursive: true });
  if (!existsSync(leia)) writeFileSync(leia, `# ${basename(casa)}: pasta do projeto\n\n<!-- workflow-ia: pasta do projeto -->\n\nSpec, prova, decisão e memória moram aqui. O repositório do código fica só com o produto.\n\n| Pasta | O que guarda |\n|---|---|\n| \`frentes/\` | A spec e a prova de cada trabalho |\n| \`decisoes/\` | O que foi decidido e recusado |\n| \`memoria/\` | O que o time e a IA aprenderam |\n\nPara dividir com o time, publique esta pasta num repositório privado.\n`);
  if (!existsSync(join(d, '.git'))) try { execFileSync('git', ['init', '-q', d], { stdio: 'ignore' }); } catch { /* sem git, a pasta serve igual */ }
  for (const n of INTERNAS) if (existsSync(join(raiz, n))) renameSync(join(raiz, n), join(d, n));
  const p = join(casa, '.workflow-ia.local.json'), cfg = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
  writeFileSync(p, `${JSON.stringify({ ...cfg, pastaDoProjeto: relative(casa, d).split('\\').join('/') }, null, 2)}\n`);
  const git = join(casa, '.git');
  if (existsSync(git) && statSync(git).isDirectory()) {
    const x = join(git, 'info', 'exclude'), t = existsSync(x) ? readFileSync(x, 'utf8') : ''; mkdirSync(dirname(x), { recursive: true });
    const falta = ['.workflow-ia.local.json', '.workflow-ia/'].filter((l) => !t.split(/\r?\n/).includes(l)); if (falta.length) writeFileSync(x, `${t}${t && !t.endsWith('\n') ? '\n' : ''}${falta.join('\n')}\n`);
  }
  return d;
}
/** O padrão: quem ainda não escolheu nem guarda fichas no código ganha a pasta do projeto. */
export function garantirTrabalho(raiz) {
  const { valor } = escolhido(raiz);
  if (valor !== undefined || INTERNAS.some((n) => existsSync(join(raiz, n))) || !existsSync(join(raiz, '.git'))) return pastaDeTrabalho(raiz);
  return criarPastaDoProjeto(raiz);
}

export function pastaDeEstado(raiz) {
  const p = join(raiz, '.workflow-ia');
  if (!existsSync(p)) mkdirSync(p, { recursive: true });
  if (!existsSync(join(p, '.gitignore'))) writeFileSync(join(p, '.gitignore'), '# Fica nesta máquina: pode citar caminho e comando seu.\ntrilha.jsonl\npendentes.json\nsozinho.json\natual\ntrava/\n');
  return p;
}

/** Uma escrita por vez, porque a IA pode rodar ferramentas em paralelo. */
export function comTrava(raiz, fazer) {
  const t = join(pastaDeEstado(raiz), 'trava');
  for (let i = 0; ; i++) {
    try { mkdirSync(t); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - statSync(t).mtimeMs > 10000) { rmdirSync(t); continue; } } catch { continue; }
      if (i > 300) throw new Error('a trilha está ocupada');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
  try { return fazer(); } finally { try { rmdirSync(t); } catch { /* já saiu */ } }
}

const resumo = (anterior, dados) => createHash('sha256').update(anterior).update(JSON.stringify(dados)).digest('hex');
function ultimaLinha(p) {
  if (!existsSync(p)) return null;
  const fd = openSync(p, 'r');
  try {
    const fim = fstatSync(fd).size, n = Math.min(fim, 65536), b = Buffer.alloc(n);
    readSync(fd, b, 0, n, fim - n);
    const l = b.toString('utf8').trimEnd().split('\n').pop();
    return l ? JSON.parse(l) : null;
  } finally { closeSync(fd); }
}

export function registrar(raiz, evento) {
  return comTrava(raiz, () => {
    const p = join(pastaDeEstado(raiz), 'trilha.jsonl');
    const ultimo = ultimaLinha(p);
    let frente; try { frente = readFileSync(join(raiz, '.workflow-ia', 'atual'), 'utf8').trim() || undefined; } catch { /* sem frente */ }
    const dados = { n: (ultimo?.n || 0) + 1, quando: new Date().toISOString(), frente, ...evento };
    for (const c of ['alvo', 'motivo']) if (dados[c]) dados[c] = esconderSegredos(String(dados[c])).slice(0, 1500);
    const limpo = JSON.parse(JSON.stringify(dados));
    const hash = resumo(ultimo?.hash || '', limpo);
    appendFileSync(p, `${JSON.stringify({ ...limpo, hash })}\n`);
    return hash.slice(0, 12);
  });
}

export function lerTrilha(raiz) {
  const p = join(raiz, '.workflow-ia', 'trilha.jsonl');
  const itens = [];
  if (!existsSync(p)) return { itens, quebra: null };
  let anterior = '';
  for (const [i, l] of readFileSync(p, 'utf8').split('\n').filter(Boolean).entries()) {
    let x; try { x = JSON.parse(l); } catch { return { itens, quebra: i + 1 }; }
    const { hash, ...dados } = x;
    if (dados.n !== i + 1 || hash !== resumo(anterior, dados)) return { itens, quebra: i + 1 };
    anterior = hash; itens.push(x);
  }
  return { itens, quebra: null };
}

export async function auditar(raiz) {
  const { ler } = await import('./ficha.mjs');
  const { drift } = await import('./skills.mjs');
  const { itens, quebra } = lerTrilha(raiz);
  const conta = (t) => itens.filter((x) => x.tipo === t).length;
  const linhas = [];
  const por = (o, ok, texto) => linhas.push({ o, ok, texto });
  por('Trilha', quebra ? false : itens.length ? true : null, quebra ? `o registro ${quebra} foi alterado, apagado ou cortado` : itens.length ? `${itens.length} registros, em sequência` : 'nenhum registro nesta máquina');
  por('Ações', itens.length ? true : null, `${conta('acao')} feitas, ${conta('falha')} com erro, ${conta('barrada')} barradas, ${conta('pergunta')} com pergunta`);
  const liberadas = itens.filter((x) => x.tipo === 'liberacao'), usadas = itens.filter((x) => x.tipo === 'liberada-usada');
  const semDono = usadas.filter((u) => !liberadas.some((l) => l.codigo === u.codigo && l.n < u.n));
  por('Produção', semDono.length ? false : itens.length ? true : null, semDono.length ? `${semDono.length} ação sem liberação registrada` : `${liberadas.length} liberações, ${usadas.length} usadas`);
  const pasta = join(pastaDeTrabalho(raiz), 'frentes');
  for (const n of existsSync(pasta) ? readdirSync(pasta).filter((x) => x.endsWith('.md')) : []) {
    const nome = n.slice(0, -3), aceite = ler(readFileSync(join(pasta, n), 'utf8')).assinar?.['Aceito por'];
    if (!aceite) continue;
    const m = aceite.match(/^(.+?) · código ([0-9a-f]{12}) · trilha ([0-9a-f]{12})$/);
    const achou = m && itens.some((x) => x.tipo === 'aceite' && x.alvo === nome && x.pessoa === m[1] && x.codigo === m[2] && x.hash.startsWith(m[3]));
    por(`Aceite de ${nome}`, achou ? true : m && !itens.length ? null : false, achou ? `${m[1]}, no código ${m[2]}` : !m ? 'não foi feito pela frase da pessoa' : itens.length ? 'não aparece na trilha desta máquina' : 'feito em outra máquina; confira lá');
  }
  const d = drift(raiz);
  const ruins = d.filter((x) => x.estado !== 'em dia');
  por('Skills e instruções', ruins.length ? false : d.length ? true : null, ruins.length ? ruins.map((x) => `${x.nome}: ${x.estado}`).join('; ') : d.length ? `${d.length} em dia` : 'nenhuma no projeto');
  return linhas;
}

async function principal([cmd, frente]) {
  const raiz = acharRaiz();
  if (cmd === 'linha') {
    const { itens, quebra } = lerTrilha(raiz);
    for (const x of itens.filter((i) => !frente || i.frente === frente)) console.log([x.n, x.quando.slice(0, 16).replace('T', ' '), x.tipo, x.pessoa || x.agente || 'IA', x.ferramenta, x.alvo?.split('\n')[0].slice(0, 100), x.motivo?.slice(0, 80), x.commit].filter(Boolean).join(' · '));
    if (quebra) { console.error(`A sequência quebra no registro ${quebra}.`); process.exitCode = 1; }
  } else if (cmd === 'auditar') {
    const l = await auditar(raiz);
    console.log('| O que conferi | Situação | Detalhe |\n|---|---|---|');
    for (const x of l) console.log(`| ${x.o} | ${x.ok === null ? 'Não deu para ver' : x.ok ? 'Bem' : 'Atenção'} | ${x.texto.replace(/\|/g, '/')} |`);
    if (l.some((x) => x.ok === false)) process.exitCode = 1;
  } else { console.error('Uso: trilha.mjs linha [frente] | auditar'); process.exitCode = 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2)).catch((erro) => { console.error(erro.message); process.exitCode = 1; });
