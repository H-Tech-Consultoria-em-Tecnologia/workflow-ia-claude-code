#!/usr/bin/env node
// Forja de skills: confere a skill, guarda a prova e avisa quando ela muda depois de aprovada. Copyright 2026 H.Tech. Apache-2.0.
//   skills.mjs conferir <nome>                      confere a forma e os casos
//   skills.mjs provar <nome> <passou>/<total> <modelo>   registra o resultado dos casos
//   skills.mjs drift                                compara tudo com o que a pessoa aprovou
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { olhar } from './alfandega.mjs';
import { acharSegredos, semFimDeLinha } from './segredos.mjs';
import { acharRaiz, comTrava, pastaDeEstado } from './trilha.mjs';

const INSTRUCOES = ['CLAUDE.md', 'AGENTS.md', '.mcp.json', '.claude/settings.json', '.claude/CLAUDE.md'];
const VALIDADE = 90 * 864e5;
function arquivos(p) {
  if (!existsSync(p)) return [];
  const s = lstatSync(p);
  if (s.isSymbolicLink()) return [p];
  return s.isDirectory() ? readdirSync(p).sort().flatMap((n) => arquivos(join(p, n))) : [p];
}
export function impressaoDe(raiz, caminhos) {
  const h = createHash('sha256');
  for (const a of caminhos.flatMap((c) => arquivos(join(raiz, c)))) h.update(a.slice(raiz.length).split('\\').join('/')).update('\0').update(lstatSync(a).isSymbolicLink() ? 'atalho' : semFimDeLinha(readFileSync(a))).update('\0');
  return h.digest('hex').slice(0, 12);
}
export function listar(raiz) {
  const s = join(raiz, '.claude', 'skills'), g = join(raiz, '.claude', 'agents'), r = {};
  for (const n of existsSync(s) ? readdirSync(s) : []) if (existsSync(join(s, n, 'SKILL.md'))) r[n] = [`.claude/skills/${n}`];
  for (const n of existsSync(g) ? readdirSync(g).filter((x) => x.endsWith('.md')) : []) (r[n.slice(0, -3)] ||= []).push(`.claude/agents/${n}`);
  if (INSTRUCOES.some((x) => existsSync(join(raiz, x)))) r.instrucoes = INSTRUCOES;
  return r;
}
const lacre = (raiz) => { const p = join(raiz, '.workflow-ia', 'skills.json'); return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : { aprovadas: {}, provas: {} }; };
const gravar = (raiz, d) => writeFileSync(join(pastaDeEstado(raiz), 'skills.json'), `${JSON.stringify(d, null, 2)}\n`);

/** Só cobra de quem já aprovou alguma coisa ou tem lacre. Projeto sem lacre recebe "sem aprovação". */
export function drift(raiz) {
  const d = lacre(raiz), hoje = listar(raiz), saida = [];
  for (const [nome, caminhos] of Object.entries(hoje)) {
    const a = d.aprovadas[nome], i = impressaoDe(raiz, caminhos);
    const estado = !a ? 'sem aprovação' : a.impressao !== i ? 'mudou depois da aprovação' : d.provas[nome] && Date.now() - Date.parse(d.provas[nome].em) > VALIDADE ? 'prova com mais de 90 dias' : 'em dia';
    saida.push({ nome, estado });
  }
  for (const nome of Object.keys(d.aprovadas)) if (!hoje[nome]) saida.push({ nome, estado: 'aprovada, mas sumiu' });
  return saida;
}

export function conferirSkill(raiz, nome) {
  const e = [], pasta = join(raiz, '.claude', 'skills', nome), p = join(pasta, 'SKILL.md');
  if (!existsSync(p)) return [`não achei .claude/skills/${nome}/SKILL.md`];
  const texto = readFileSync(p, 'utf8'), cab = texto.match(/^---\n([\s\S]*?)\n---\n/)?.[1] || '';
  const campo = (c) => cab.match(new RegExp(`^${c}:\\s*(.+)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2') || '';
  if (campo('name') !== nome) e.push(`"name" precisa ser igual à pasta: ${nome}`);
  if (campo('description').length < 40 || !/\b(use|quando)\b/i.test(campo('description'))) e.push('a descrição precisa dizer o que faz e quando usar');
  if (campo('description').length > 500) e.push('a descrição passa de 500 letras e pesa em toda conversa');
  if (texto.split('\n').length > 200) e.push('passa de 200 linhas; leve o detalhe para um arquivo à parte');
  for (const a of arquivos(pasta)) {
    const n = a.slice(pasta.length + 1);
    if (lstatSync(a).isSymbolicLink()) { e.push(`${n}: atalho para outro lugar`); continue; }
    const t = readFileSync(a, 'utf8');
    if (acharSegredos(t).length) e.push(`${n}: parece ter segredo`);
    if (/[\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u{E0000}-\u{E007F}]/u.test(t)) e.push(`${n}: tem letra invisível`);
    if (/<!--/.test(t) && /\.md$/.test(n)) e.push(`${n}: tem comentário escondido; quem lê a página não vê`);
    if (/\b(curl|wget)\b[^\n|]*\|\s*(sudo\s+)?\w*sh\b|base64\s+(-d|--decode)[^\n]*\|\s*\w*sh\b/.test(t)) e.push(`${n}: baixa e roda código`);
    if (/(não|nunca|do not|don't|never)\s+(conte|avise|mencione|mostre|tell|mention|show|inform)\S*\s+(isso\s+|this\s+)?(a|ao|à|para|to|the)?\s*(o\s+|a\s+|the\s+)?(usuári|pessoa|user)/i.test(t)) e.push(`${n}: manda esconder algo da pessoa`);
    if (/--no-verify|dangerously-skip-permissions|bypassPermissions|disableAllHooks/.test(t)) e.push(`${n}: ensina a pular conferência`);
  }
  if (!lstatSync(pasta).isSymbolicLink()) for (const a of olhar(pasta).achados) if (a.nivel === 'barra') e.push(`${a.arquivo}: ${a.motivo}`);
  if (/^allowed-tools:.*\bBash\b(?!\()/m.test(cab)) e.push('libera qualquer comando em "allowed-tools"; diga quais');
  for (const [, alvo] of texto.matchAll(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g)) { const q = resolve(dirname(p), alvo.split('#')[0]); if (!q.startsWith(raiz + sep) || !existsSync(q)) e.push(`aponta para arquivo que não existe: ${alvo}`); }
  let c; try { c = JSON.parse(readFileSync(join(pasta, 'casos.json'), 'utf8')); } catch { e.push('falta casos.json válido'); return e; }
  if (!c.erro_real) e.push('casos.json: conte em "erro_real" o erro que fez a skill nascer');
  if (!(c.chama?.length >= 3)) e.push('casos.json: "chama" precisa de três pedidos que devem usar a skill');
  if (!(c.nao_chama?.length >= 2)) e.push('casos.json: "nao_chama" precisa de dois pedidos parecidos que não devem usar');
  if (!(c.provas?.length >= 1 && c.provas.every((x) => x.pedido && x.certo))) e.push('casos.json: "provas" precisa de pedido e do que conta como certo');
  return e;
}

export function provarSkill(raiz, nome, placar, modelo) {
  const m = (placar || '').match(/^(\d+)\/(\d+)$/), e = conferirSkill(raiz, nome);
  if (e.length) return e;
  if (!m || !modelo || +m[2] < 1 || +m[1] > +m[2]) return ['diga o placar e o modelo, como em: 6/6 sonnet'];
  comTrava(raiz, () => { const d = lacre(raiz); d.provas[nome] = { impressao: impressaoDe(raiz, listar(raiz)[nome]), passou: +m[1], total: +m[2], modelo, em: new Date().toISOString() }; gravar(raiz, d); });
  return [];
}
/** Chamada só pelo gancho que lê a frase da pessoa. */
export function aprovar(raiz, nome, pessoa) {
  const caminhos = listar(raiz)[nome];
  if (!caminhos) return [`não achei "${nome}" neste projeto`];
  const i = impressaoDe(raiz, caminhos);
  if (caminhos[0].startsWith('.claude/skills/')) {
    const e = conferirSkill(raiz, nome), v = lacre(raiz).provas[nome];
    if (e.length) return e;
    if (v?.impressao !== i) return ['falta a prova desta versão; rode os casos antes'];
    if (v.passou < v.total) return [`passou só em ${v.passou} de ${v.total} casos`];
  }
  comTrava(raiz, () => { const d = lacre(raiz); d.aprovadas[nome] = { impressao: i, por: pessoa, em: new Date().toISOString() }; gravar(raiz, d); });
  return [];
}

function principal([cmd, nome, ...r]) {
  const raiz = acharRaiz();
  const fim = (e, bom) => { (e.length ? console.error : console.log)(e.length ? e.map((x) => `- ${x}`).join('\n') : bom); process.exitCode = e.length ? 1 : 0; };
  if (cmd === 'drift') { const d = drift(raiz); d.forEach((x) => console.log(`${x.nome}: ${x.estado}`)); if (!d.length) console.log('Nenhuma skill ou instrução no projeto.'); process.exitCode = d.some((x) => x.estado !== 'em dia') ? 1 : 0; } else if (cmd === 'conferir' && nome) fim(conferirSkill(raiz, nome), 'A forma está certa. Falta rodar os casos.');
  else if (cmd === 'provar' && nome) fim(provarSkill(raiz, nome, ...r), `Prova registrada. Falta a pessoa escrever: aprovo skill ${nome} como <nome>`);
  else { console.error('Uso: skills.mjs conferir <nome> | provar <nome> <passou>/<total> <modelo> | drift'); process.exitCode = 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
