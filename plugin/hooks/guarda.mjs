#!/usr/bin/env node
// Guarda: lê o pedido da IA antes de ele rodar e decide entre deixar, perguntar e barrar.
// Copyright 2026 H.Tech. Apache-2.0. Falha interna não trava o trabalho: avisa e deixa passar.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharSegredos, arquivoDeSegredo } from '../scripts/segredos.mjs';

/** Separa uma linha de shell em comandos, respeitando aspas. Texto entre aspas nunca vira comando. */
export function separar(linha) {
  const cmds = [];
  let atual = [], pal = '', tem = false, aspas = null;
  const fechaPal = () => { if (tem) atual.push(pal); pal = ''; tem = false; };
  const fechaCmd = () => { fechaPal(); if (atual.length) cmds.push(atual); atual = []; };
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === aspas) aspas = null;
      else if (c === '\\' && aspas === '"' && /["\\$`]/.test(linha[i + 1] || '')) pal += linha[++i];
      else pal += c;
    } else if (c === '"' || c === "'") { aspas = c; tem = true; }
    else if (c === '\\') { if (linha[i + 1] === '\n') i++; else { pal += linha[++i] ?? ''; tem = true; } }
    else if (/[;&|\n()]/.test(c)) fechaCmd();
    else if (/\s/.test(c)) fechaPal();
    else { pal += c; tem = true; }
  }
  fechaCmd();
  return cmds.flatMap((c) => {
    let p = c;
    while (p.length && (/^[A-Za-z_]\w*=/.test(p[0]) || ['sudo', 'env', 'command', 'time', 'nohup'].includes(p[0]))) p = p.slice(1);
    if (/^(ba|z|da)?sh$/.test(p[0] || '')) { const i = p.findIndex((x) => /^-[a-z]*c$/.test(x)); if (i > 0 && p[i + 1]) return separar(p[i + 1]); }
    return p.length ? [p] : [];
  });
}

const barrar = (motivo) => ({ decisao: 'deny', motivo });
const perguntar = (motivo) => ({ decisao: 'ask', motivo });
const curta = (args, letra) => args.some((a) => /^-[A-Za-z]+$/.test(a) && a.includes(letra));

function semGlobais(p) { // git -C pasta commit => commit
  let i = 1;
  while (i < p.length && p[i].startsWith('-')) i += ['-C', '-c', '--git-dir', '--work-tree'].includes(p[i]) ? 2 : 1;
  return p.slice(i);
}

const INSTALA = { npm: ['install', 'i', 'add'], pnpm: ['add', 'install', 'i'], yarn: ['add'], bun: ['add', 'install'], pip: ['install'], pip3: ['install'], uv: ['add'], poetry: ['add'], cargo: ['add', 'install'], go: ['get', 'install'], gem: ['install'], composer: ['require'] };
/** Nomes de pacote que o comando quer trazer. Instalar o que já está no projeto não conta. */
export function pacotesNovos(p) {
  if (p[0] === 'uv' && p[1] === 'pip') p = p.slice(1);
  if (/^python3?$/.test(p[0]) && p[1] === '-m' && p[2] === 'pip') p = p.slice(2);
  const i = p.findIndex((x, k) => k > 0 && !x.startsWith('-'));
  if (!Object.hasOwn(INSTALA, p[0]) || !INSTALA[p[0]].includes(p[i])) return [];
  const nomes = [];
  for (let k = i + 1; k < p.length; k++) {
    if (['-r', '--requirement', '-c', '--constraint', '-e', '--editable', '--features', '-F', '--filter', '--path', '--index-url', '-i', '--registry', '--prefix', '--group', '--version'].includes(p[k])) { if (!(p[k] === '-i' && p[0] !== 'pip')) k++; continue; }
    if (p[k].startsWith('-') || /^[./~]/.test(p[k])) continue;
    nomes.push(p[k].replace(/(?<=.)(@|[=<>~!^[]).*$/, ''));
  }
  return nomes;
}

export function regrasDoProjeto(regras, onde, texto) {
  for (const r of Array.isArray(regras) ? regras : []) {
    if (!r?.[onde]) continue;
    try { if (new RegExp(r[onde], 'i').test(texto)) return (r.acao === 'barrar' ? barrar : perguntar)(`${r.motivo || 'Regra deste projeto.'} (regra do projeto)`); } catch { /* expressão inválida não trava o trabalho */ }
  }
  return null;
}

export function julgarComando(linha, { git = () => '', lerNovo = () => '', merge = 'barrar', regras = [], conhecidos = '' } = {}) {
  const cmds = separar(linha);
  const achados = [];
  const vaiAdicionar = cmds.some((p) => p[0] === 'git' && semGlobais(p)[0] === 'add');
  for (const p of cmds) {
    const daCasa = regrasDoProjeto(regras, 'comando', p.join(' '));
    if (daCasa) achados.push(daCasa);
    const novos = pacotesNovos(p).filter((n) => !conhecidos.toLowerCase().includes(n.toLowerCase()));
    if (novos.length) achados.push(perguntar(`Pacote novo no projeto: ${novos.join(', ')}. A IA pode inventar nome, e alguém pode ter registrado o nome inventado. Confira na página oficial quem publica, desde quando e o repositório.`));
    if (p[0] === 'gh') {
      const api = p[1] === 'api' && p.some((a) => /pulls\/\d+\/merge\b/.test(a) || /mergePullRequest|enablePullRequestAutoMerge/.test(a));
      if ((p[1] === 'pr' && p[2] === 'merge') || api)
        achados.push((merge === 'perguntar' ? perguntar : barrar)('Juntar a PR é decisão de uma pessoa. Teste verde não diz se a regra de negócio está certa. Deixe a PR pronta e peça o aceite.'));
      if (p[1] === 'pr' && p[2] === 'review' && (p.includes('--approve') || curta(p.slice(3), 'a')))
        achados.push(barrar('Quem escreveu não aprova. A revisão precisa de uma pessoa.'));
    }
    if (p[0] === 'git') {
      const [sub, ...a] = semGlobais(p);
      if (a.includes('--no-verify') || (sub === 'commit' && curta(a, 'n'))) achados.push(perguntar('Este comando pula as conferências do repositório.'));
      if (sub === 'push') {
        if (a.includes('--force') || curta(a, 'f') || a.some((x) => /^\+/.test(x))) achados.push(barrar('Push forçado apaga trabalho de outra pessoa sem aviso.'));
        else if (a.some((x) => x.startsWith('--force-with-lease'))) achados.push(perguntar('Este push reescreve a história da branch remota.'));
        const refs = a.filter((x) => !x.startsWith('-')).slice(1);
        const alvo = refs.length ? refs.map((r) => r.replace(/^\+/, '').split(':').pop().replace('refs/heads/', '')) : [git('branch', '--show-current').trim()];
        if (alvo.map((r) => (r === 'HEAD' ? git('branch', '--show-current').trim() : r)).some((r) => /^(main|master|production|producao)$/.test(r)))
          achados.push(perguntar('Este push vai direto para a branch principal.'));
      }
      if ((sub === 'reset' && a.includes('--hard')) || (sub === 'clean' && (curta(a, 'f') || a.includes('--force')))) achados.push(perguntar('Este comando apaga alteração que não está em commit.'));
      if (sub === 'commit') {
        const nomes = git('diff', '--cached', '--name-only', '--diff-filter=d').split('\n');
        let texto = git('diff', '--cached', '-U0');
        if (vaiAdicionar || curta(a, 'a') || a.includes('--all')) { texto += git('diff', '-U0'); nomes.push(...git('diff', '--name-only', '--diff-filter=d').split('\n')); }
        if (vaiAdicionar) { const novos = git('ls-files', '-o', '--exclude-standard').split('\n').filter(Boolean); nomes.push(...novos); texto += novos.map((n) => lerNovo(n).split('\n').map((l) => `+${l}`).join('\n')).join('\n'); }
        const tipos = acharSegredos(texto.split('\n').filter((l) => l.startsWith('+')).join('\n'));
        const arqs = nomes.filter((n) => n && arquivoDeSegredo(n));
        if (tipos.length || arqs.length) achados.push(barrar(`O commit parece levar segredo: ${[...tipos, ...arqs].join(', ')}. Tire do commit e troque a chave se ela já saiu desta máquina.`));
      }
    }
    if (p[0] === 'rm' && (curta(p, 'r') || curta(p, 'R') || p.includes('--recursive'))) {
      const alvos = p.slice(1).filter((x) => !x.startsWith('-'));
      if (alvos.some((x) => /^(\/|~|\$HOME|\$\{HOME\})\/?\*?$/.test(x) || resolve(x) === homedir())) achados.push(barrar('Este comando apaga a pasta pessoal ou o disco.'));
    }
    if (/^(psql|mysql|sqlite3)$/.test(p[0]) && /\b(drop\s+(table|database|schema)|truncate)\b/i.test(p.join(' '))) achados.push(perguntar('Este comando apaga dados do banco. Há backup testado?'));
  }
  return achados.find((x) => x.decisao === 'deny') || achados[0] || null;
}

const contar = (t, re) => (t.match(re) || []).length;
export function julgarEdicao(arquivo, antes, depois) {
  const aceite = (t) => [...t.matchAll(/^- Aceito por:[ \t]*(.*)$/gm)].map((m) => m[1].trim()).filter(Boolean).join('|');
  if (/(^|[\\/])frentes[\\/][^\\/]+\.md$/.test(arquivo) && aceite(depois) && aceite(depois) !== aceite(antes))
    return perguntar('A IA quer preencher o aceite. Só confirme se a pessoa citada testou e aceitou.');
  if (!antes || !/(\.(test|spec)\.[cm]?[jt]sx?|_test\.(py|go|rs)|(^|[\\/])test_[^\\/]+\.py|(^|[\\/])(tests?|testes|__tests__)[\\/].+\.([cm]?[jt]sx?|py|rs|go))$/.test(arquivo)) return null;
  const desliga = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\bx(?:it|describe)\(|@pytest\.mark\.skip|#\[ignore\]|\bt\.Skip\(/g;
  const confere = /\b(?:assert\w*!?|expect)\s*[.(]|\bassert\s/g;
  if (contar(depois, desliga) > contar(antes, desliga)) return perguntar('A edição desliga um teste que existia. O certo costuma ser corrigir o código.');
  if (contar(depois, confere) < contar(antes, confere)) return perguntar('A edição tira conferência de um teste que existia. O certo costuma ser corrigir o código.');
  return null;
}

function principal() {
  const e = JSON.parse(readFileSync(0, 'utf8'));
  const t = e.tool_input || {};
  const cwd = e.cwd || process.cwd();
  let config = {};
  try { config = JSON.parse(readFileSync(join(cwd, '.workflow-ia.json'), 'utf8')) || {}; } catch { /* sem configuração */ }
  let r = null;
  if (e.tool_name === 'Bash') {
    const git = (...a) => { try { return execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
    const lerNovo = (n) => { try { const p = join(cwd, n); return statSync(p).size < 1 << 20 ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
    const conhecidos = ['package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'Gemfile', 'composer.json'].map(lerNovo).join('\n');
    r = julgarComando(t.command || '', { git, lerNovo, merge: config.merge, regras: config.regras, conhecidos });
  } else if (t.file_path) {
    const antes = existsSync(t.file_path) ? readFileSync(t.file_path, 'utf8') : '';
    let depois = t.content ?? antes;
    for (const x of t.edits || (t.old_string !== undefined ? [t] : [])) depois = x.replace_all ? depois.split(x.old_string).join(x.new_string) : depois.replace(x.old_string, () => x.new_string);
    r = julgarEdicao(t.file_path, antes, depois) || regrasDoProjeto(config.regras, 'arquivo', t.file_path);
  }
  if (r) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: r.decisao, permissionDecisionReason: `Workflow IA: ${r.motivo}` } }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { principal(); } catch (erro) { console.error(`Workflow IA: a guarda falhou e deixou passar (${erro.message}).`); }
}
