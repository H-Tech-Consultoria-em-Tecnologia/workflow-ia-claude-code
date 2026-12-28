#!/usr/bin/env node
// Sozinho: deixa a IA trabalhar sem ninguém na tela, dentro de um escopo fechado. Copyright 2026 H.Tech. Apache-2.0.
//   sozinho.mjs preparar <frente> [--ate 06:00] [--turnos 40]   confere tudo e devolve a frase que a pessoa cola; sem hora, vale por 8 horas
//   sozinho.mjs conferir <frente>                               diz se terminou, o que falta e que horas são
//   sozinho.mjs anotar escolha|espera|trava <texto>             guarda o que a IA decidiu ou deixou para a pessoa
//   sozinho.mjs relatorio                                       o que aconteceu enquanto a pessoa não estava
//   sozinho.mjs fim                                             a pessoa voltou: as perguntas voltam a aparecer
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { conferir, ler } from './ficha.mjs';
import { acharRaiz, lerTrilha, pastaDeEstado, pastaDeTrabalho, principalDe, registrar } from './trilha.mjs';

const HORA = 3600000, MAXIMO = 12 * HORA, FOLGA = HORA / 4;
const PRINCIPAL = /^(main|master|production|producao)$/;
const CAMPOS = { 'Pode decidir': 'o que a IA resolve sem perguntar', 'Só a pessoa': 'o que ela anota e deixa esperando', Teste: 'o comando que prova o trabalho' };
const arq = (raiz) => join(raiz, '.workflow-ia', 'sozinho.json');
const git = (raiz, ...a) => (spawnSync('git', ['-C', raiz, ...a], { encoding: 'utf8' }).stdout || '').trimEnd();
const relogio = (ms) => new Date(ms).toTimeString().slice(0, 5);

/** O turno sem ninguém na tela, se houver. Pasta de worktree enxerga o turno da pasta principal. */
export function turno(raiz) {
  for (const d of new Set([raiz, principalDe(raiz)])) if (existsSync(arq(d))) return { ...JSON.parse(readFileSync(arq(d), 'utf8')), casa: d };
  return null;
}
export const ligado = (raiz) => { const t = turno(raiz); return t && !t.fim && Date.now() < t.ate + FOLGA ? t : null; };
const encerrar = ({ casa, ...t }, porque) => writeFileSync(arq(casa), JSON.stringify({ ...t, fim: Date.now(), porque }, null, 2));

/** Passou da hora combinada? Encerra uma vez, e só a conversa que começou o turno. */
export function passouDaHora(raiz, sessao, folga = 0) {
  const t = turno(raiz);
  if (!t || t.fim || !t.sessao || t.sessao !== sessao || Date.now() < t.ate + folga) return null;
  encerrar(t, 'chegou a hora combinada');
  return `Workflow IA: chegou a hora combinada (${relogio(t.ate)}). O trabalho parou onde estava. Para ver o que foi feito: /workflow-ia:sozinho relatório`;
}
export const FOLGA_DA_HORA = FOLGA;

const soltas = (raiz) => git(raiz, 'status', '--porcelain', '-uall').split('\n').filter((l) => l && !/^"?(frentes|decisoes|memoria|\.workflow-ia)[/.]/.test(l.slice(3)));
const abrir = (raiz, nome) => { const p = join(pastaDeTrabalho(raiz), 'frentes', `${nome}.md`); return existsSync(p) ? [p, readFileSync(p, 'utf8')] : []; };
// Estas duas linhas da ficha dependem de gente usando; de madrugada ninguém usa.
const DEPENDE_DE_GENTE = /^(a pessoa do Campo|"Número depois")/;

/** O que ainda falta e a IA consegue fazer sem a pessoa. */
export function falta(raiz, nome) {
  const [, texto] = abrir(raiz, nome);
  if (!texto) return [`não achei frentes/${nome}.md`];
  const r = conferir(texto, raiz, 'provar'), erros = (r?.erros || []).filter((e) => r.passo !== 'provar' || !DEPENDE_DE_GENTE.test(e)).map((e) => `${r.passo}: ${e}`);
  if (soltas(raiz).length) erros.push('há mudança sem commit');
  return erros;
}

async function preparar(raiz, nome, { ate = relogio(Date.now() + 8 * HORA), turnos = '40' }) {
  const [p, texto] = abrir(raiz, nome), erros = [], avisos = [];
  if (!texto) return { erros: [`não achei frentes/${nome}.md; comece por /workflow-ia:fazer`] };
  if (!git(raiz, 'rev-parse', '--verify', 'HEAD')) return { erros: ['o projeto precisa de git com ao menos um commit; é por ele que você volta atrás'] };
  const r = conferir(texto, raiz, 'especificar'), f = ler(texto), s = f.sozinho;
  if (r) erros.push(...r.erros.map((e) => `${r.passo}: ${e}`));
  if (!r && !/^nenhuma\.?$/i.test(f.especificar['Perguntas abertas'] || '')) erros.push('especificar: ainda há pergunta aberta; responda agora e escreva "nenhuma"');
  if (!s) writeFileSync(p, `${texto.trimEnd()}\n\n## Sozinho\n${Object.keys(CAMPOS).map((c) => `- ${c}:\n`).join('')}`);
  for (const [c, que] of Object.entries(CAMPOS)) if (!s?.[c]) erros.push(`sozinho: falta "${c}", ${que}`);
  const branch = git(raiz, 'branch', '--show-current');
  if (!branch || PRINCIPAL.test(branch)) erros.push('crie uma branch para este trabalho; a principal fica intacta');
  if (soltas(raiz).length) erros.push('há mudança sem commit; guarde antes, para o trabalho da noite não se misturar');
  const h = ate.match(/^([01]?\d|2[0-3]):([0-5]\d)$/), fim = new Date();
  if (!h) erros.push('"--ate" é uma hora, como 06:00');
  else { fim.setHours(+h[1], +h[2], 0, 0); if (fim <= Date.now()) fim.setDate(fim.getDate() + 1); if (fim - Date.now() > MAXIMO) erros.push('o turno passa de 12 horas; escolha uma hora mais perto'); }
  if (!/^[1-9]\d{0,2}$/.test(turnos)) erros.push('"--turnos" é um número de 1 a 999');
  if (erros.length) return { erros };
  const { julgarComando } = await import('../hooks/guarda.mjs');
  const barrado = julgarComando(s.Teste.replace(/^`|`$/g, ''), { git: (...a) => git(raiz, ...a), lerNovo: (n) => { try { return readFileSync(join(raiz, n), 'utf8'); } catch { return ''; } } });
  if (barrado) return { erros: [`o comando de teste depende de você: ${barrado.motivo}`] };
  const prova = spawnSync(s.Teste.replace(/^`|`$/g, ''), { cwd: raiz, shell: true, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (prova.status !== 0) return { erros: [`o teste já falha antes de começar; a IA não saberia o que ela quebrou\n${`${prova.stdout}${prova.stderr}`.trim().split('\n').slice(-8).join('\n')}`] };
  if (soltas(raiz).length) return { erros: ['o próprio teste deixa arquivo solto no projeto; ponha esses arquivos no .gitignore'] };
  if (!git(raiz, 'remote')) avisos.push('Este repositório não tem cópia fora desta máquina.');
  if (/^cuidadosa$/i.test(f.trilha.Escolha)) avisos.push('A trilha é cuidadosa. Leia o código inteiro antes de aceitar.');
  if (Object.keys(f.especificar).filter((k) => /^R\d+$/.test(k)).length > 5) avisos.push('São mais de cinco resultados. Uma parte pode sobrar para outro dia.');
  pastaDeEstado(raiz);
  writeFileSync(arq(raiz), JSON.stringify({ frente: nome, inicio: Date.now(), ate: +fim, turnos: +turnos, commit: git(raiz, 'rev-parse', 'HEAD'), branch, sessao: process.env.CLAUDE_CODE_SESSION_ID }, null, 2));
  registrar(raiz, { tipo: 'sozinho', alvo: nome, motivo: `até ${relogio(+fim)}, no máximo ${turnos} turnos` });
  return { avisos, frase: `/goal Conclua a frente ${nome} seguindo a skill workflow-ia:sozinho, sem me perguntar nada. Está cumprido quando a última saída de "sozinho.mjs conferir ${nome}" começar com TERMINOU, ESPERA A PESSOA ou HORA DE PARAR. Pare também depois de ${turnos} turnos.` };
}

const desde = (raiz, t) => lerTrilha(raiz).itens.filter((x) => Date.parse(x.quando) >= t.inicio && (!t.fim || Date.parse(x.quando) <= t.fim + 1000));
export function relatorio(raiz) {
  const t = turno(raiz); if (!t) return 'Nenhum turno sozinho neste projeto.';
  const itens = desde(t.casa, t), notas = (tipo) => [...new Set(itens.filter((x) => x.tipo === tipo).map((x) => x.motivo))], pendente = falta(raiz, t.frente);
  const lista = (titulo, xs, vazio) => `\n## ${titulo}\n${xs.length ? xs.map((x) => `- ${x}`).join('\n') : vazio}`;
  const commits = git(raiz, 'log', '--reverse', '--format=%h %s', `${t.commit}..HEAD`).split('\n').filter(Boolean);
  const barradas = [...new Set(itens.filter((x) => x.tipo === 'barrada').map((x) => `${(x.alvo || '').split('\n')[0].slice(0, 90)}: ${(x.motivo || '').split('. ')[0]}`))];
  return [`# Turno de ${t.frente}`, `Começou às ${relogio(t.inicio)}. ${t.fim ? `Parou às ${relogio(t.fim)}: ${t.porque}.` : `Vai até as ${relogio(t.ate)}.`} Branch \`${t.branch}\`.`,
    pendente.length ? `**Não terminou.** Falta:\n${pendente.map((x) => `- ${x}`).join('\n')}` : '**A parte da IA terminou.** Falta você ler, usar e aceitar.',
    lista('Espera você', [...notas('trava'), ...notas('espera')], 'Nada anotado.'),
    lista('O que a IA decidiu por você', notas('escolha'), 'Nenhuma escolha anotada.'),
    lista('O que a guarda barrou', barradas, 'Nada.'),
    lista('Commits', commits, 'Nenhum.'),
    `\n${git(raiz, 'diff', '--shortstat', t.commit).trim() || 'Nenhum arquivo mudou.'}\nPara ver tudo: \`git diff ${t.commit.slice(0, 9)}\`. O ponto de partida continua em \`${t.commit.slice(0, 9)}\`.`].join('\n');
}

async function principal([cmd, nome, ...resto]) {
  const raiz = acharRaiz(), sair = (msg, cod = 0) => { (cod ? console.error : console.log)(msg); process.exitCode = cod; };
  if (cmd === 'preparar' && nome) {
    const op = {}; for (let i = 0; i < resto.length; i += 2) { if (!['--ate', '--turnos'].includes(resto[i]) || !resto[i + 1]) return sair('Uso: sozinho.mjs preparar <frente> [--ate 06:00] [--turnos 40]', 2); op[resto[i].slice(2)] = resto[i + 1]; }
    const r = await preparar(raiz, nome, op);
    if (r.erros) return sair(`Ainda não dá para sair da tela:\n${r.erros.map((e) => `- ${e}`).join('\n')}`, 1);
    return sair(`Pronto para trabalhar sozinho.${r.avisos.map((a) => `\n- ${a}`).join('')}\n\nA pessoa cola esta frase:\n\n${r.frase}`);
  }
  const t = turno(raiz);
  if (cmd === 'relatorio') return sair(relatorio(raiz));
  if (cmd === 'fim') { if (t && !t.fim) encerrar(t, 'a pessoa voltou'); return sair(t ? 'Turno encerrado. As perguntas voltam a aparecer.' : 'Nenhum turno sozinho neste projeto.'); }
  if (cmd === 'anotar') {
    const texto = resto.join(' ').replace(/\s+/g, ' ').trim();
    if (!['escolha', 'espera', 'trava'].includes(nome) || !texto) return sair('Uso: sozinho.mjs anotar escolha|espera|trava <texto>', 2);
    if (!t || t.fim) return sair('Não há turno sozinho aberto. A pessoa está aqui: pergunte a ela.', 1);
    registrar(t.casa, { tipo: nome, motivo: texto }); return sair('Anotado. Vai aparecer no relatório.');
  }
  if (cmd === 'conferir' && nome) {
    if (!t) return sair('Nenhum turno sozinho neste projeto. Use: sozinho.mjs preparar <frente>', 2);
    const hora = `Agora são ${relogio(Date.now())}; o turno vai até as ${relogio(t.ate)}.`, erros = falta(raiz, nome);
    if (!erros.length) return sair(`TERMINOU a parte da IA. Falta a pessoa ler, usar e aceitar. ${hora}`);
    const lista = erros.map((e) => `- ${e}`).join('\n');
    if (Date.now() >= t.ate) return sair(`HORA DE PARAR. ${hora} Ficou faltando:\n${lista}`);
    const travas = desde(t.casa, t).filter((x) => x.tipo === 'trava');
    if (travas.length) return sair(`ESPERA A PESSOA: ${travas.at(-1).motivo}\n${hora} Falta:\n${lista}`);
    return sair(`CONTINUE. ${hora} Falta:\n${lista}`, 1);
  }
  return sair('Uso: sozinho.mjs preparar <frente> | conferir <frente> | anotar escolha|espera|trava <texto> | relatorio | fim', 2);
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2)).catch((e) => { console.error(`Não segui: ${e.message}.`); process.exitCode = 1; });
