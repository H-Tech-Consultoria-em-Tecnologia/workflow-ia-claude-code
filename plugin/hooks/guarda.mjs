#!/usr/bin/env node
// Guarda: lê o pedido da IA antes de ele rodar e decide entre deixar, perguntar e barrar.
// Copyright 2026 H.Tech. Apache-2.0. Se a própria guarda falhar, o comando não roda (onFailure: block).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { marca, pareceFrase, passar } from '../scripts/portao.mjs';
import { conectorSensivel, tocaProducao } from '../scripts/producao.mjs';
import { dePowerShell, palavras } from '../scripts/powershell.mjs';
import { acharSegredos, arquivoDeSegredo } from '../scripts/segredos.mjs';
import { drift } from '../scripts/skills.mjs';
import { ligado } from '../scripts/sozinho.mjs';
import { acharRaiz, participa, registrar } from '../scripts/trilha.mjs';

/** Tira do comando o texto entregue por <<. Devolve o que sobra, o que foi gravado e o que ainda roda. */
export function tirarTextos(linha) {
  const gravados = {}, rodam = [], programas = [], fora = [], linhas = linha.split('\n');
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i], marcas = [...l.matchAll(/(?<!<)<<(-?)\s*(["']?)([A-Za-z_]\w*)\2/g)];
    fora.push(marcas.length ? l.replace(/(?<!<)<<-?\s*(["']?)[A-Za-z_]\w*\1/g, '') : l);
    for (const [, tab, aspas, fim] of marcas) {
      const corpo = [];
      for (i++; i < linhas.length && (tab ? linhas[i].replace(/^\t+/, '') : linhas[i]) !== fim; i++) corpo.push(linhas[i]);
      const texto = corpo.join('\n'), destino = l.match(/>{1,2}\s*["']?([^\s"'|;&]+)/)?.[1] || l.match(/\btee\s+(?:-a\s+)?["']?([^\s"'|;&]+)/)?.[1];
      if (destino && !/^\/dev\//.test(destino)) gravados[destino] = texto;
      if (/(^|[\s;|&(])(ba|z|da)?sh(\s+-\w+)*\s*<<|\|\s*(ba|z|da)?sh\b/.test(l)) rodam.push(texto);
      else if (!aspas) rodam.push(...[...texto.matchAll(/\$\(([^()]*)\)|`([^`]*)`/g)].map((m) => m[1] ?? m[2]));
      if (/\b(python3?|node|deno|bun|perl|ruby)\b/.test(l)) programas.push(texto);
    }
  }
  return { resto: fora.join('\n'), gravados, rodam, programas };
}

/** Separa uma linha de shell em comandos, respeitando aspas. Texto entre aspas nunca vira comando. */
export function separar(linha) {
  const cmds = [], dentro = [];
  let atual = [], pal = '', tem = false, aspas = null, pula = false;
  const fechaPal = () => { if (tem) { if (!pula) atual.push(pal); pula = false; } pal = ''; tem = false; };
  const fechaCmd = () => { fechaPal(); pula = false; if (atual.length) cmds.push(atual); atual = []; };
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === aspas) aspas = null;
      else if (aspas === '"' && (c === '`' || (c === '$' && linha[i + 1] === '('))) { // isto roda, mesmo entre aspas
        const ini = i + (c === '`' ? 1 : 2); let n = 1, k = ini;
        for (; k < linha.length && n; k++) { if (c === '`') { if (linha[k] === '`') n = 0; } else if (linha[k] === '(') n++; else if (linha[k] === ')') n--; }
        dentro.push(...separar(linha.slice(ini, k - 1))); pal += '$(...)'; i = k - 1;
      }
      else if (c === '\\' && aspas === '"' && /["\\$`]/.test(linha[i + 1] || '')) pal += linha[++i];
      else pal += c;
    } else if (c === '"' || c === "'") { aspas = c; tem = true; }
    else if (c === '\\') { if (linha[i + 1] === '\n') i++; else { pal += linha[++i] ?? ''; tem = true; } }
    else if (c === '#' && !tem) { while (i + 1 < linha.length && linha[i + 1] !== '\n') i++; }
    else if (c === '&' && linha[i + 1] === '>') fechaPal();
    else if (c === '>') { // o destino da saída não é argumento
      if (/^\d+$/.test(pal)) { pal = ''; tem = false; } else fechaPal();
      while (/[>|]/.test(linha[i + 1] || '')) i++;
      if (linha[i + 1] === '&') { i++; while (/[\d-]/.test(linha[i + 1] || '')) i++; } else if (linha[i + 1] !== '(') pula = true;
    }
    else if (/[;&|\n()`]/.test(c)) fechaCmd();
    else if (/\s/.test(c)) fechaPal();
    else { pal += c; tem = true; }
  }
  fechaCmd();
  return [...dentro, ...cmds.flatMap((c) => {
    let p = c;
    while (p.length && (/^[A-Za-z_]\w*=/.test(p[0]) || ['sudo', 'env', 'command', 'time', 'nohup', 'nice', 'exec', 'xargs', 'then', 'do', 'else', 'if', '!', '{'].includes(p[0]) || p[0] === 'timeout')) p = p.slice(p[0] === 'timeout' ? 2 : 1);
    if (p[0] === 'eval') return separar(p.slice(1).join(' '));
    if (p[0] === 'find') { const i = p.findIndex((x) => /^-(exec|execdir|ok)$/.test(x)); if (i > 0) return [p, ...separar(p.slice(i + 1).filter((x) => x !== ';' && x !== '+').join(' '))]; }
    if (/^(ba|z|da)?sh$/.test(p[0] || '')) { const i = p.findIndex((x) => /^-[a-z]*c$/.test(x)); if (i > 0 && p[i + 1]) return separar(p[i + 1]); }
    return p.length ? [p] : [];
  })];
}

const barrar = (motivo) => ({ decisao: 'deny', motivo });
const perguntar = (motivo) => ({ decisao: 'ask', motivo });
const portao = (motivo) => ({ decisao: 'portao', motivo });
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
    try { if (new RegExp(r[onde], 'i').test(texto)) return ({ barrar, liberar: portao }[r.acao] || perguntar)(`${r.motivo || 'Regra deste projeto.'} (regra do projeto)`); } catch { /* expressão inválida não trava o trabalho */ }
  }
  return null;
}

const escreveArquivo = (linha) => (p) => /(^|[^0-9&])>{1,2}\s*["']?[^&\s]*(\.workflow-ia|frentes(?![\w-])|\.claude\/settings)/.test(linha)
  || /^(tee|rm|mv|cp|truncate|dd|install|ln|chmod|patch|unlink|shred|rsync)$/.test(p[0]) && (p.some((x) => /\.workflow-ia|frentes(?![\w-])|\.claude\/settings/.test(x)) || /\bcd\s+\S*(\.workflow-ia|frentes)/.test(linha))
  || (p[0] === 'git' && /^(checkout|restore|apply|stash|rm|mv)$/.test(semGlobais(p)[0]) && p.some((x) => /\.workflow-ia|frentes(?![\w-])/.test(x)))
  || (p[0] === 'find' && p.some((x) => /^-(delete|exec|execdir|ok)$/.test(x)))
  || (/^(sed|perl|ruby)$/.test(p[0]) && p.some((x) => /^-[a-zA-Z]*i/.test(x)))
  || (/^(node|python3?|deno|bun|perl|ruby)$/.test(p[0]) && p.some((x) => /^(-e|-c|-p|--eval|eval|-)$/.test(x)));

/** No grep, no sed e no awk, a primeira palavra solta é o padrão de busca, e não um arquivo. */
function lidos(p) {
  const a = p.slice(1);
  if (!/^(grep|rg|sed|awk)$/.test(p[0]) || a.some((x) => /^(-e|-f|--regexp|--file)/.test(x))) return a;
  const i = a.findIndex((x) => !x.startsWith('-'));
  return a.filter((_, k) => k !== i);
}

/** O que um script, um atalho do package.json ou um alvo do Makefile roda de verdade. */
function porDentro(p, lerNovo) {
  if (/^(ba|z|da)?sh$/.test(p[0]) && p[1] === '-n') return [];
  const limpar = (t) => t.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  if (/^(npm|pnpm|yarn|bun)$/.test(p[0])) {
    let s = {}; try { s = JSON.parse(lerNovo('package.json') || '{}').scripts || {}; } catch { /* package.json inválido */ }
    const n = p.slice(1).find((x) => !x.startsWith('-') && !/^(run|run-script)$/.test(x));
    return n && typeof s[n] === 'string' ? [s[`pre${n}`], s[n], s[`post${n}`]].filter(Boolean) : [];
  }
  if (p[0] === 'make') {
    const m = lerNovo('Makefile'), alvos = p.slice(1).filter((x) => /^[\w.-]+$/.test(x) && !x.startsWith('-'));
    return alvos.flatMap((a) => { const b = m.match(new RegExp(`^${a.replace(/\./g, '\\.')}[ \\t]*:[^\\n]*\\n((?:\\t[^\\n]*\\n?)*)`, 'm')); return b ? [b[1].replace(/^\t[@-]*/gm, '')] : []; });
  }
  const f = /^((ba|z|da)?sh|source|\.)$/.test(p[0]) ? p.slice(1).find((x) => !x.startsWith('-')) : /^(\.{1,2}\/|\/).*|\.sh$/.test(p[0]) ? p[0] : null;
  const t = f ? lerNovo(f) : '';
  return t && (/\.(sh|bash|zsh)$/.test(f) || /^#!.*\b(ba|z|da)?sh\b/.test(t)) ? [limpar(t)] : [];
}

export function julgarComando(inteira, { git = () => '', lerNovo = () => '', merge = 'barrar', regras = [], conhecidos = '', hostsDeTeste = [], seguros = [], fundo = 0 } = {}) {
  const { resto: linha, gravados, rodam, programas } = tirarTextos(inteira);
  const lerDisco = lerNovo;
  lerNovo = (n) => gravados[n] ?? lerDisco(n);
  const cmds = [...separar(linha), ...rodam.flatMap(separar)];
  const achados = [];
  const vaiAdicionar = cmds.some((p) => p[0] === 'git' && semGlobais(p)[0] === 'add');
  if (/\b(curl|wget)\b[^;&\n]*\|\s*(sudo\s+)?(ba|z|da)?sh\b|\b(ba|z)?sh\s+<\(\s*(curl|wget)/.test(linha)) achados.push(portao('Este comando baixa código da internet e roda sem ninguém ler.'));
  if (cmds.some((p) => p.some((x) => /pessoa\.mjs$/.test(x)) || (/^(claude|crontab|at)$/.test(p[0]) && pareceFrase(p.join(' ')))) || (pareceFrase(linha) && /pessoa\.mjs|\bclaude\b/.test(linha))) achados.push(barrar('Só a pessoa escreve a frase do portão, no teclado dela.'));
  if (/(^|[\s'"=/])(\.workflow-ia|\*?frentes)(?![\w.-])/.test(linha) && cmds.some(escreveArquivo(linha))) achados.push(barrar('A ficha e a trilha não mudam por comando de shell. Use a edição normal na ficha; carimbo, só pelos scripts do fluxo.'));
  if (/\.claude\/settings[^\s'"]*\.json/.test(linha) && cmds.some(escreveArquivo(linha))) achados.push(portao('Este comando mexe na configuração que liga as guardas.'));
  if (programas.some((x) => /frentes\/|\.workflow-ia\b/.test(x) && /['"][wax]\+?b?['"]|write|unlink|remove|rename|rmSync|appendFile/.test(x))) achados.push(barrar('A ficha e a trilha não mudam por programa. Use a edição normal na ficha; carimbo, só pelos scripts do fluxo.'));
  for (const p of cmds) if (fundo < 4) for (const texto of porDentro(p, lerNovo)) {
    const r = julgarComando(texto, { git, lerNovo, merge, regras, conhecidos, hostsDeTeste, seguros, fundo: fundo + 1 });
    if (r) achados.push({ ...r, motivo: `${r.motivo} (dentro de "${p.slice(0, 3).join(' ')}")` });
  }
  for (const p of cmds) if (fundo < 4 && /^(pwsh|powershell)(\.exe)?$/i.test(p[0])) {
    const i = p.findIndex((x) => /^-c(ommand)?$/i.test(x)), r = julgarPowerShell(i > 0 ? p.slice(i + 1).join(' ') : p.join(' '), { git, lerNovo, merge, regras, conhecidos, hostsDeTeste, seguros, fundo: fundo + 1 });
    if (r) achados.push(r);
  }
  for (const p of cmds) {
    const prod = tocaProducao(p, { hostsDeTeste, seguros });
    if (prod) achados.push(prod.nivel === 'portao' ? portao(`Isto ${prod.motivo}.`) : perguntar(prod.motivo));
    if (/^(cat|less|more|head|tail|grep|rg|awk|sed|bat|strings|xxd|base64|cp|scp|nl|tac)$/.test(p[0]) && lidos(p).some((x) => arquivoDeSegredo(x.replace(/^.*[=@](?=.*\.)/, ''))) && !(p[0] === 'cp' && !arquivoDeSegredo(p[1] || ''))) achados.push(barrar('Este comando mostra segredo à IA, e o que ela lê sai desta máquina. Para ver só os nomes, use: cut -d= -f1 arquivo.'));
    if (p[0] === 'printenv') achados.push(perguntar('Este comando mostra todas as variáveis, inclusive senhas.'));
    const daCasa = regrasDoProjeto(regras, 'comando', p.join(' '));
    if (daCasa) achados.push(daCasa);
    const novos = pacotesNovos(p).filter((n) => !conhecidos.toLowerCase().includes(n.toLowerCase()));
    if (novos.length) achados.push(perguntar(`Pacote novo no projeto: ${novos.join(', ')}. A IA pode inventar nome, e alguém pode ter registrado o nome inventado. Confira na página oficial quem publica, desde quando e o repositório.`));
    if (p[0] === 'gh') {
      const api = p[1] === 'api' && p.some((a) => /pulls\/\d+\/merge\b/.test(a) || /mergePullRequest|enablePullRequestAutoMerge/.test(a));
      if ((p[1] === 'pr' && p[2] === 'merge') || api)
        achados.push((merge === 'liberar' ? portao : barrar)('Juntar a PR é decisão de uma pessoa. Teste verde não diz se a regra de negócio está certa. Deixe a PR pronta e peça o aceite.'));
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
          achados.push(portao('Este push vai direto para a branch principal, e muitos projetos publicam a partir dela.'));
        if (a.includes('--delete') || a.includes('-d') || a.includes('--mirror') || refs.some((r) => /^:./.test(r))) achados.push((a.includes('--mirror') || refs.some((r) => /^:?(main|master|production|producao)$/.test(r)) ? portao : perguntar)('Este push apaga branch no servidor.'));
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
  return achados.find((x) => x.decisao === 'deny') || achados.find((x) => x.decisao === 'portao') || achados[0] || null;
}

/** O mesmo julgamento para a ferramenta PowerShell, mais o que só existe nela. */
export function julgarPowerShell(comando, opcoes = {}) {
  const c = comando || '', achados = [julgarComando(dePowerShell(c), opcoes)];
  if (/\[(system\.)?io\.|streamreader|get-item|readall|readlines/i.test(c) && palavras(c).some(arquivoDeSegredo)) achados.push(barrar('Este comando mostra segredo à IA, e o que ela lê sai desta máquina. Peça à pessoa só o nome da variável.'));
  if (/::(write|append|delete|move|copy|create)/i.test(c) && /\.workflow-ia|frentes[\\/]/.test(c)) achados.push(barrar('A ficha e a trilha não mudam por comando de shell. Use a edição normal na ficha; carimbo, só pelos scripts do fluxo.'));
  if (/::(write|append|delete|move|copy|create)/i.test(c) && /\.claude[\\/]settings/.test(c)) achados.push(portao('Este comando mexe na configuração que liga as guardas.'));
  if (/\b(iex|invoke-expression)\b/i.test(c) && /\b(iwr|irm|invoke-webrequest|invoke-restmethod|curl|wget)\b|download(string|file)/i.test(c)) achados.push(portao('Este comando baixa código da internet e roda sem ninguém ler.'));
  if (/\s-e(nc|ncodedcommand|c)?\s+[A-Za-z0-9+/=]{16,}/i.test(c)) achados.push(portao('Este comando está codificado, e ninguém consegue ler o que ele faz.'));
  if (/\b(get-childitem|gci|dir|ls|get-item)\s+(-path\s+)?env:/i.test(c)) achados.push(perguntar('Este comando mostra todas as variáveis, inclusive senhas.'));
  const { fundo = 0, lerNovo = () => '' } = opcoes, roteiro = fundo < 4 && lerNovo(palavras(c).find((x) => /\.ps1$/i.test(x)) || '');
  if (roteiro) achados.push(julgarPowerShell(roteiro.replace(/^\s*#.*$/gm, ''), { ...opcoes, fundo: fundo + 1 }));
  return achados.find((x) => x?.decisao === 'deny') || achados.find((x) => x?.decisao === 'portao') || achados.find(Boolean) || null;
}

const contar = (t, re) => (t.match(re) || []).length;
const SO_PESSOA = ['Aceito por', 'Data', 'Trilha menor aceita por', 'Revisão decidida por'];
const SO_SCRIPT = ['Testes', 'Quebra', 'Revisão'];
export function julgarEdicao(arquivo, antes, depois) {
  const a = arquivo.replace(/\\/g, '/');
  if (/(^|\/)\.workflow-ia\//.test(a)) return barrar('A trilha e os lacres só mudam pelos scripts e pela frase da pessoa.');
  if (/(^|\/)(\.workflow-ia\.json|\.claude\/settings[^/]*\.json)$/.test(a) && antes !== depois) return portao('A IA quer mudar a configuração que manda nas guardas.');
  if (/(^|\/)frentes\/[^/]+\.md$/.test(a)) {
    const campo = (t, c) => [...t.matchAll(new RegExp(`^\\s*-[ \\t]*${c}[ \\t]*:[ \\t]*(.*)$`, 'gmi'))].map((m) => m[1].trim()).filter(Boolean).join('|');
    for (const c of SO_PESSOA) if (campo(depois, c) !== campo(antes, c)) return barrar(`"${c}" só a pessoa preenche, com a frase dela. Mostre a frase e espere.`);
    for (const c of SO_SCRIPT) if (campo(depois, c) !== campo(antes, c)) return barrar(`"${c}" é carimbo do script. Rode o comando do fluxo em vez de escrever.`);
    return null;
  }
  if (!arquivoDeSegredo(a) && acharSegredos(depois).some((x) => !acharSegredos(antes).includes(x))) return perguntar('A IA quer escrever uma chave dentro de um arquivo do projeto. O certo costuma ser uma variável de ambiente.');
  if (!antes || !/(\.(test|spec)\.[cm]?[jt]sx?|_test\.(py|go|rs)|(^|[\\/])test_[^\\/]+\.py|(^|[\\/])(tests?|testes|__tests__)[\\/].+\.([cm]?[jt]sx?|py|rs|go))$/.test(arquivo)) return null;
  const desliga = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\bx(?:it|describe)\(|@pytest\.mark\.skip|#\[ignore\]|\bt\.Skip\(/g;
  const confere = /\b(?:assert\w*!?|expect)\s*[.(]|\bassert\s/g;
  if (contar(depois, desliga) > contar(antes, desliga)) return perguntar('A edição desliga um teste que existia. O certo costuma ser corrigir o código.');
  if (contar(depois, confere) < contar(antes, confere)) return perguntar('A edição tira conferência de um teste que existia. O certo costuma ser corrigir o código.');
  return null;
}

const FRASE = (c) => `Pare e peça à pessoa. Se ela concordar, ela digita sozinha na conversa, sem mais nada: libero ${c} como <nome dela>. Vale uma vez, para este pedido, por 10 minutos. Explique antes o que vai mudar e como voltar.`;

export function julgarPedido(e, raiz) {
  const t = e.tool_input || {}, nome = e.tool_name || '', cwd = e.cwd || process.cwd();
  let config = {};
  const pc = join(raiz, '.workflow-ia.json');
  if (existsSync(pc)) config = JSON.parse(readFileSync(pc, 'utf8')) || {};
  if (['Bash', 'PowerShell', 'Monitor'].includes(nome) && typeof t.command === 'string') {
    const git = (...a) => { try { return execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
    const lerNovo = (n) => { try { const p = resolve(cwd, n); return statSync(p).size < 1 << 20 ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
    const conhecidos = ['package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'Gemfile', 'composer.json'].map(lerNovo).join('\n');
    return (nome === 'PowerShell' ? julgarPowerShell : julgarComando)(t.command, { git, lerNovo, conhecidos, merge: config.merge, regras: config.regras, hostsDeTeste: config.hostsDeTeste, seguros: config.seguros });
  }
  if (nome === 'Read') return arquivoDeSegredo(t.file_path || '') ? barrar('Este arquivo guarda segredo, e o que a IA lê sai desta máquina. Peça à pessoa só o nome da variável.') : null;
  if (nome === 'Skill') {
    const d = drift(raiz).find((x) => x.nome === t.skill);
    return d?.estado === 'mudou depois da aprovação' ? barrar(`A skill "${t.skill}" mudou depois que a pessoa aprovou. Mostre a diferença, rode os casos e peça a frase: aprovo skill ${t.skill} como <nome dela>.`) : null;
  }
  if (nome.startsWith('mcp__')) {
    const c = conectorSensivel(nome, t);
    return c && (c.nivel === 'barrar' ? barrar(c.motivo) : portao(`Isto ${c.motivo}.`));
  }
  const caminho = t.file_path || t.notebook_path;
  if (!caminho) return pareceFrase(JSON.stringify(t)) && !/^(TodoWrite|AskUserQuestion|ExitPlanMode)$/.test(nome) ? barrar('Só a pessoa escreve a frase do portão. Nada de agendar nem mandar por outro agente.') : null;
  const antes = existsSync(caminho) ? readFileSync(caminho, 'utf8') : '';
  let depois = t.content ?? t.new_source ?? antes;
  for (const x of t.edits || (t.old_string !== undefined ? [t] : [])) depois = x.replace_all ? depois.split(x.old_string).join(x.new_string) : depois.replace(x.old_string, () => x.new_string);
  return julgarEdicao(caminho, antes, depois) || regrasDoProjeto(config.regras, 'arquivo', relative(raiz, resolve(cwd, caminho)).split('\\').join('/'));
}

function principal() {
  const e = JSON.parse(readFileSync(0, 'utf8'));
  const t = e.tool_input || {}, raiz = acharRaiz(e.cwd || process.cwd());
  const sozinho = participa(raiz) ? ligado(raiz) : null;
  let r = julgarPedido(e, raiz);
  if (!r && sozinho && /^(AskUserQuestion|ExitPlanMode)$/.test(e.tool_name)) r = perguntar('Não há ninguém na tela para responder.');
  if (!r) return;
  const nota = { sessao: e.session_id, agente: e.agent_type, pedido: e.tool_use_id, ferramenta: e.tool_name, alvo: t.command || t.file_path || t.skill || JSON.stringify(t), motivo: r.motivo };
  if (r.decisao === 'portao') {
    const p = passar(raiz, marca(e.tool_name, t.command ?? t, e.cwd));
    if (p.liberada) { registrar(raiz, { tipo: 'liberada-usada', codigo: p.codigo, pessoa: p.pessoa, ...nota }); return; }
    r = barrar(sozinho ? r.motivo : `${r.motivo} ${FRASE(p.codigo)}`);
    nota.codigo = p.codigo;
  }
  // Pergunta sem ninguém para responder prende o trabalho até de manhã: vira recusa anotada.
  if (sozinho) r = barrar(`${r.motivo} A pessoa saiu da tela, e isto espera por ela. O pedido já está no relatório: não tente outro caminho e siga em outra parte. Se a pessoa voltou e está falando com você, rode "sozinho.mjs fim".`);
  if (participa(raiz)) registrar(raiz, { tipo: r.decisao === 'deny' ? 'barrada' : 'pergunta', ...nota });
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: r.decisao, permissionDecisionReason: `Workflow IA: ${r.motivo}` } }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try { principal(); } catch (erro) { console.error(`Workflow IA: a guarda falhou, então o pedido não roda (${erro.message}). A pessoa pode desligar o plugin em /plugin.`); process.exitCode = 2; }
}
