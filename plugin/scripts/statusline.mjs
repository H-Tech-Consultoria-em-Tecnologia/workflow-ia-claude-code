#!/usr/bin/env node
// Linha de status do Claude Code: contexto, cache, limite, custo e a frente aberta. Sem rede. Copyright 2026 H.Tech. Apache-2.0.
//   (sem argumento)           lê o JSON do Claude Code e desenha
//   demonstrar                desenha com dados inventados
//   instalar [--trocar]       copia para a pasta do Claude Code e liga no settings.json, com cópia de segurança
//   remover                   desliga e devolve a linha que havia antes
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const semCor = !!process.env.NO_COLOR, c = (n, t) => (semCor ? t : `\x1b[38;5;${n}m${t}\x1b[0m`);
const VERDE = 40, AMARELO = 220, VERMELHO = 196, CINZA = 245, FRACO = 240, CLARO = 255, ROXO = 141;
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null), limpa = (t) => String(t ?? '').replace(/[\x00-\x1f\x7f-\x9f]/g, '');
const alto = (p) => (p >= 80 ? VERMELHO : p >= 50 ? AMARELO : VERDE), baixo = (p) => (p < 50 ? VERMELHO : p < 80 ? AMARELO : VERDE);
export function barra(p, larg = 10) {
  const o = Math.round((Math.min(100, Math.max(0, p)) * larg * 8) / 100), cheias = Math.floor(o / 8), resto = o % 8;
  return ['█'.repeat(cheias) + (resto ? ' ▏▎▍▌▋▊▉'[resto] : ''), '░'.repeat(larg - cheias - (resto ? 1 : 0))];
}
const mil = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
function falta(seg, agora) { const m = Math.max(0, Math.round((seg * 1000 - agora) / 60000)); return m >= 1440 ? `${Math.floor(m / 1440)}d${Math.floor((m % 1440) / 60)}h` : m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m}min`; }
const CAUSAS = [[/^tools_changed$/, 'as ferramentas mudaram'], [/^system_prompt_changed$/, 'as instruções mudaram'], [/^ttl_expired/, 'ficou parado e venceu'], [/^likely_server_side$/, 'provável causa no servidor']];
const causaDe = (k) => { const x = String(k?.last_miss_cause?.causes?.[0] || ''), a = CAUSAS.find(([re]) => re.test(x)); return a ? `: ${a[1]}` : ''; };

export function frenteAberta(pasta) {
  try {
    let o; for (const n of ['.workflow-ia.local.json', '.workflow-ia.json']) if (o === undefined && existsSync(join(pasta, n))) o = JSON.parse(readFileSync(join(pasta, n), 'utf8')).pastaDoProjeto;
    const d = join(o ? resolve(pasta, o) : pasta, 'frentes'); if (!existsSync(d)) return '';
    const n = readdirSync(d).filter((x) => /^[a-z0-9][a-z0-9-]*\.md$/.test(x) && !/^- Aceito por:[ \t]*\S/m.test(readFileSync(join(d, x), 'utf8')));
    return n.length ? `${n[0].slice(0, -3)}${n.length > 1 ? ` e mais ${n.length - 1}` : ''}` : '';
  } catch { return ''; }
}
export function desenhar(e, { agora = Date.now(), galho = '', frente = '' } = {}) {
  const linhas = [], pasta = limpa(e.workspace?.current_dir || e.cwd), px = c(FRACO, '│'), ponto = c(FRACO, ' · ');
  const linha = (nome, p, cor, resto) => { const [a, b] = barra(p); linhas.push(`${px} ${c(CINZA, nome.padEnd(9))}${c(cor, a)}${c(FRACO, b)} ${c(CLARO, `${Math.round(p)}%`.padStart(4))}  ${resto.filter(Boolean).map((x) => c(CINZA, x)).join(ponto)}`); };
  const pr = e.pr?.number ? `PR ${e.pr.number}${{ approved: ' aprovada', changes_requested: ' devolvida', pending: ' em revisão', draft: ' rascunho' }[e.pr.review_state] || ''}` : '';
  linhas.push(`${c(FRACO, '╭─')} ${[c(CLARO, basename(pasta.replace(/\\/g, '/')) || pasta), galho && c(VERDE, `⎇ ${limpa(galho)}`), c(ROXO, limpa(e.model?.display_name || e.model?.id || 'modelo?')), e.effort?.level && c(CINZA, `esforço ${limpa(e.effort.level)}`), pr && c(CINZA, pr)].filter(Boolean).join(ponto)}`);
  const ctx = num(e.context_window?.used_percentage), custo = num(e.cost?.total_cost_usd);
  if (ctx === null) linhas.push(`${px} ${c(CINZA, 'contexto  esperando a primeira resposta')}`);
  else linha('contexto', ctx, alto(ctx), [num(e.context_window.total_input_tokens) !== null && num(e.context_window.context_window_size) !== null && `${mil(e.context_window.total_input_tokens)} de ${mil(e.context_window.context_window_size)}`, custo !== null && `US$ ${custo.toFixed(2)} estimado`]);
  const k = e.prompt_cache, taxa = num(k?.hit_ratio);
  if (taxa !== null) linha('cache', taxa * 100, baixo(taxa * 100), [k.warm && num(k.expires_at) ? `quente por ${falta(k.expires_at, agora)}` : 'frio', k.misses ? `${k.misses} perda(s)${causaDe(k)}` : '']);
  for (const [nome, l] of [['5 horas', e.rate_limits?.five_hour], ['semana', e.rate_limits?.seven_day]]) { const p = num(l?.used_percentage); if (p !== null) linha(nome, p, alto(p), [num(l.resets_at) && `renova em ${falta(l.resets_at, agora)}`]); }
  const dica = ctx >= 80 ? 'contexto cheio: grave o estado e abra outra conversa' : k && k.warm === false && num(k.recache_tokens_if_cold) > 50000 ? `cache frio: a próxima mensagem relê ${mil(k.recache_tokens_if_cold)}` : frente ? `sem aceite: ${limpa(frente)}` : '';
  linhas.push(`${c(FRACO, '╰─')}${dica ? ` ${c(AMARELO, dica)}` : ''}`);
  return linhas.join('\n');
}
const EXEMPLO = (t) => ({ workspace: { current_dir: '/projetos/padaria-sol' }, model: { display_name: 'Opus' }, effort: { level: 'high' }, pr: { number: 12, review_state: 'pending' }, context_window: { used_percentage: 38, total_input_tokens: 76000, context_window_size: 200000 }, cost: { total_cost_usd: 1.84 }, prompt_cache: { warm: true, hit_ratio: 0.91, expires_at: t / 1000 + 2820, misses: 1, last_miss_cause: { causes: ['tools_changed'] } }, rate_limits: { five_hour: { used_percentage: 42, resets_at: t / 1000 + 7800 }, seven_day: { used_percentage: 63, resets_at: t / 1000 + 266400 } } });
const casa = () => process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), NOME = 'workflow-ia-statusline.mjs', ANTES = 'workflow-ia-statusline.antes.json';
const nossa = (s) => typeof s?.command === 'string' && s.command.includes(NOME);
function lerConfig(p) { if (!existsSync(p)) return {}; try { return JSON.parse(readFileSync(p, 'utf8')); } catch { throw new Error(`${p} não é um JSON válido; não mexi nele`); } }
export function instalar(trocar = false) {
  const d = casa(), p = join(d, 'settings.json'), s = lerConfig(p), alvo = join(d, NOME);
  if (s.statusLine && !nossa(s.statusLine) && !trocar) throw new Error('você já tem uma linha de status; para trocar, use instalar --trocar. A antiga fica guardada');
  mkdirSync(d, { recursive: true });
  if (existsSync(p)) copyFileSync(p, `${p}.antes-da-statusline`);
  if (!nossa(s.statusLine)) writeFileSync(join(d, ANTES), JSON.stringify(s.statusLine ?? null));
  if (fileURLToPath(import.meta.url) !== alvo) copyFileSync(fileURLToPath(import.meta.url), alvo);
  s.statusLine = { type: 'command', command: `node "${alvo.split('\\').join('/')}"`, refreshInterval: 30 };
  writeFileSync(p, `${JSON.stringify(s, null, 2)}\n`); return p;
}
export function remover() {
  const d = casa(), p = join(d, 'settings.json'), s = lerConfig(p); if (!nossa(s.statusLine)) throw new Error('a linha de status ligada não é esta');
  const a = join(d, ANTES), antes = existsSync(a) ? JSON.parse(readFileSync(a, 'utf8')) : null;
  if (antes) s.statusLine = antes; else delete s.statusLine;
  writeFileSync(p, `${JSON.stringify(s, null, 2)}\n`); rmSync(a, { force: true }); rmSync(join(d, NOME), { force: true }); return p;
}
function principal([acao, extra]) {
  try {
    if (acao === 'demonstrar') return console.log(desenhar(EXEMPLO(Date.now()), { galho: 'feat/sinal-pix', frente: 'sinal-pix' }));
    if (acao === 'instalar') return console.log(`Linha de status ligada em ${instalar(extra === '--trocar')}. Ela aparece na próxima mensagem.`);
    if (acao === 'remover') return console.log(`Linha de status desligada em ${remover()}.`);
    const e = JSON.parse(readFileSync(0, 'utf8')), pasta = e.workspace?.current_dir || e.cwd || process.cwd();
    let galho = e.worktree?.branch || ''; if (!galho) try { galho = execFileSync('git', ['-C', pasta, '--no-optional-locks', 'branch', '--show-current'], { encoding: 'utf8', timeout: 800, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* pasta sem git */ }
    console.log(desenhar(e, { galho, frente: frenteAberta(e.workspace?.project_dir || pasta) }));
  } catch (e) { if (acao) { console.error(`Não fiz: ${e.message}.`); process.exitCode = 2; } else console.log('Workflow IA: sem dados para a linha de status'); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
