#!/usr/bin/env node
// Verificações por área. Só leitura, sem rede. Copyright 2026 H.Tech. Apache-2.0.
//   verificar.mjs <area> [pasta]      sai com 1 quando há achado
//   verificar.mjs rag <casos.jsonl>   cada linha: {"pergunta","certa":["pagina"],"achou":["pagina",...],"proibida":["pagina"]}
// São sinais: apontam onde olhar. Zero achado não prova que a área está boa.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharSegredos, arquivoDeSegredo } from './segredos.mjs';
import { pastaDeTrabalho } from './trilha.mjs';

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

const execOk = (raiz, n) => { try { execFileSync('git', ['-C', raiz, 'ls-files', '--error-unmatch', n], { stdio: 'ignore' }); return true; } catch { return false; } };
const PESSOAL = /\b(?:cpf|rg|e?_?mail|telefone|phone|celular|whatsapp|nascimento|birth_?date|endereco|address|senha|password(?:_hash)?|ip_address|genero|gender|raca|religiao|saude)\b/gi;
export function tabelasDe(r) {
  const t = new Map();
  const por = (nome, onde, corpo) => { const k = nome.replace(/["`[\]]/g, '').toLowerCase(); t.set(k, { onde, corpo: (t.get(k)?.corpo || '') + corpo }); };
  for (const n of r.de(/\.sql$|(^|\/)schema\.prisma$/).sort()) {
    const s = r.ler(n).replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '');
    if (n.endsWith('.prisma')) { for (const m of s.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) por(m[1], n, m[2]); continue; }
    for (const m of s.matchAll(/\b(create|drop)\s+(?:unlogged\s+)?table\s+(?:if\s+(?:not\s+)?exists\s+)?([\w."`[\]]+)([^;]*)|\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?([\w."`[\]]+)([^;]*)/gi)) {
      if (m[1]?.toLowerCase() === 'drop') t.delete(m[2].replace(/["`[\]]/g, '').toLowerCase());
      else if (m[2]) por(m[2], n, m[3]);
      else if (t.has(m[4].replace(/["`[\]]/g, '').toLowerCase())) por(m[4], n, m[5]);
    }
  }
  return t;
}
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
  cache(r) {
    const arqs = r.de(CODIGO).filter((n) => !TESTE.test(n) && /\bmessages\s*\.\s*(?:create|stream)\s*\(/.test(r.ler(n)) && /anthropic|claude-/i.test(r.ler(n))), a = [];
    for (const n of arqs) if (!/cache_control|cacheControl/.test(r.ler(n))) a.push(`${n} chama o modelo sem cache_control; confira se o começo do pedido se repete`);
    a.push(...varrer(r, arqs, /\bsystem\b\s*[:=][^\n]{0,300}(?:new Date\(|Date\.now\(|datetime\.(?:now|utcnow)\(|randomUUID\(|uuid4\()/g, 'data, hora ou código sorteado no começo do pedido; o cache nunca acerta'));
    if (arqs.some((n) => /cache_control|cacheControl/.test(r.ler(n))) && !r.de(CODIGO).some((n) => /cache_read_input_tokens|cacheReadInputTokens/.test(r.ler(n)))) a.push('o projeto usa cache e não lê cache_read_input_tokens; ninguém sabe se ele acerta');
    return a;
  },
  dados(r) {
    const tabelas = tabelasDe(r), nome = 'docs/dados.md', a = [];
    if (!tabelas.size) return [];
    if (!r.nomes.includes(nome)) return [`há ${tabelas.size} tabela(s) e falta o arquivo ${nome}`];
    const linhas = new Map(r.ler(nome).split('\n').filter((l) => /^\|\s*`/.test(l)).map((l) => { const c = l.split('|').slice(1, -1).map((x) => x.trim()); return [c[0].replace(/`/g, '').toLowerCase(), c]; }));
    for (const [t, { onde, corpo }] of tabelas) {
      const c = linhas.get(t); if (!c) { a.push(`${onde} cria a tabela ${t}, que não está em ${nome}`); continue; }
      const vazias = ['o que guarda', 'classe', 'por que guarda', 'dono', 'guarda por', 'quem vê'].filter((_, i) => !c[i + 1]);
      if (vazias.length) a.push(`${nome}: ${t} está sem ${vazias.join(', ')}`);
      const pessoal = [...new Set([...corpo.matchAll(PESSOAL)].map((m) => m[0].toLowerCase()))];
      if (pessoal.length && !/pessoal|sens[ií]vel/i.test(c[2] || '')) a.push(`${onde}: ${t} tem ${pessoal.join(', ')} e não está marcada como dado pessoal`);
    }
    for (const t of linhas.keys()) if (!tabelas.has(t)) a.push(`${nome} descreve a tabela ${t}, que não achei no código`);
    return a;
  },
  git(r) {
    const g = (...x) => { try { return execFileSync('git', ['-C', r.raiz, ...x], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } }, a = [];
    const base = ['main', 'master'].find((b) => g('rev-parse', '--verify', '-q', b));
    if (base) {
      if (!g('remote')) a.push('o repositório não tem cópia remota; o trabalho só existe nesta máquina');
      for (const l of g('for-each-ref', '--no-merged', base, '--format=%(refname:short)|%(committerdate:unix)', 'refs/heads').split('\n').filter(Boolean)) {
        const [b, em] = l.split('|'), dias = Math.floor((Date.now() / 1000 - em) / 86400);
        if (dias > 7) a.push(`a branch ${b} está parada há ${dias} dias; junte, divida ou feche`);
      }
      const n = g('diff', '--numstat', `${base}...HEAD`).split('\n').filter((l) => l && !/lock(\.ya?ml|\.json|b)?$|\.(svg|snap)$/i.test(l)).reduce((x, l) => x + (Number(l.split('\t')[0]) || 0), 0);
      if (n > 400) a.push(`esta branch acrescenta ${n} linhas; acima de 400, a revisão perde qualidade`);
    }
    for (const w of g('worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).slice(1).map((l) => l.slice(9))) {
      if (g('-C', w, 'status', '--porcelain')) a.push(`a pasta de trabalho ${w} tem alteração sem commit`);
    }
    if (g('tag') && !r.de(/^CHANGELOG\.md$/i).length) a.push('há versão marcada e falta o CHANGELOG.md');
    return a;
  },
  projeto(r) {
    let base; try { base = pastaDeTrabalho(r.raiz); } catch (e) { return [e.message]; }
    if (base === r.raiz) return r.de(/^(frentes|decisoes|memoria)\//).length ? ['spec, decisão e memória estão junto do código; para tirar, use ficha.mjs projeto'] : [];
    const g = (d, ...x) => { try { return execFileSync('git', ['-C', d, ...x], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } }, topo = g(base, 'rev-parse', '--show-toplevel'), a = [];
    for (const n of r.de(/^(frentes|decisoes|memoria|specs?)\//)) a.push(`${n} está no repositório do código; mova para a pasta do projeto`);
    if (!topo) a.push('a pasta do projeto não é um repositório git; o trabalho não tem histórico');
    else if (topo === g(r.raiz, 'rev-parse', '--show-toplevel')) a.push('a pasta do projeto está no mesmo repositório do código');
    else { if (!g(base, 'remote')) a.push('a pasta do projeto não tem cópia remota; publique num repositório privado'); if (g(base, 'status', '--porcelain')) a.push('a pasta do projeto tem alteração sem commit'); }
    if (r.nomes.includes('.workflow-ia.local.json') && execOk(r.raiz, '.workflow-ia.local.json')) a.push('.workflow-ia.local.json está no commit; ele é desta máquina');
    return a;
  },
  rust(r) {
    const arqs = r.de(/\.rs$/).filter((n) => !/(^|\/)(tests|benches|examples|target)\/|(^|\/)(build|main|tests)\.rs$/.test(n)), raiz = r.nomes.includes('Cargo.toml') ? r.ler('Cargo.toml') : '', a = [];
    if (!arqs.length) return ['não achei código em Rust'];
    const semTeste = { ...r, ler: (n) => r.ler(n).split(/#\[cfg\(test\)\]/)[0].replace(/\/\/[^\n]*/g, (m) => (/SAFETY/.test(m) ? m : '')) };
    a.push(...varrer(semTeste, arqs, /\.unwrap\(\)|\.expect\(|\b(?:panic|todo|unimplemented)!\s*\(/g, 'o programa cai aqui em vez de devolver erro'));
    a.push(...varrer(semTeste, arqs, /\b(?:pre[cç]o|valor|saldo|total|price|amount|balance)\w*\s*:\s*(?:Option<)?f(?:32|64)\b/gi, 'dinheiro em ponto flutuante; use inteiro na menor unidade'));
    a.push(...varrer(semTeste, arqs, /\bquery(?:_as|_scalar)?(?:::<[^(]*>)?\(\s*&?format!/g, 'consulta montada com texto; passe o valor como parâmetro'));
    a.push(...varrer(semTeste, arqs, /#\[allow\(/g, 'aviso desligado; conserte ou use expect com o motivo'));
    a.push(...varrer(semTeste, arqs, /(?<!SAFETY[^\n]*\n\s*)\bunsafe\s*\{/g, 'bloco unsafe sem comentário SAFETY logo acima'));
    if (raiz && !/^\[(?:workspace\.)?lints\b/m.test(raiz)) a.push('Cargo.toml não define lints; a regra fica só na boa vontade');
    if (!r.de(/^rust-toolchain(\.toml)?$/).length) a.push('falta rust-toolchain.toml; cada máquina compila com uma versão');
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
  let onde = resolve(alvo);
  if (['arquitetura', 'memoria'].includes(area)) try { onde = pastaDeTrabalho(onde); } catch (e) { console.error(`Não conferi: ${e.message}.`); process.exitCode = 2; return; }
  const achados = AREAS[area](abrir(onde));
  console.log(achados.length ? `${achados.length} ponto(s) para olhar em ${area}:\n${achados.map((x) => `- ${x}`).join('\n')}` : `Nenhum sinal de problema em ${area}. Siga com a parte que só uma pessoa confere.`);
  process.exitCode = achados.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
