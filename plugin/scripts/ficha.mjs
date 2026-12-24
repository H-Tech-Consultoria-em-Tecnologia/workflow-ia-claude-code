#!/usr/bin/env node
// Ficha da frente: um arquivo por trabalho, com os sete passos do método. Copyright 2026 H.Tech. Apache-2.0.
//   ficha.mjs nova <nome>                 cria frentes/<nome>.md
//   ficha.mjs conferir <nome> [passo]     confere do primeiro passo até o indicado
//   ficha.mjs rodar <nome> -- <comando>   roda o teste e carimba o resultado na ficha
//   ficha.mjs estado                      mostra em que passo cada frente está
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const PASSOS = ['campo', 'lembrar', 'especificar', 'delegar', 'provar', 'assinar', 'ensinar'];

const MODELO = (nome) => `# Frente: ${nome}

## Campo
- Pessoa:
- Tarefa:
- Número de hoje:
- Como foi medido:

## Lembrar
- Reaproveita:

## Especificar
- Problema:
- Fim:
- Número-alvo:
- Fica fora:
- Perguntas abertas:
- R1:

## Delegar
- P1 (R1):
- Falhou antes:

## Provar
- Testes:
- Concluiu sem ajuda:
- Número depois:

## Assinar
- Aceito por:
- Data:

## Ensinar
- Guia:
- Lição:
- Destino:
`;

export function ler(texto) {
  const f = {};
  let atual = null;
  for (const linha of texto.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    const titulo = linha.match(/^##\s+(.+?)\s*$/);
    if (titulo) { atual = titulo[1].toLowerCase(); f[atual] = {}; continue; }
    const campo = linha.match(/^-\s+([^:]+):\s*(.*)$/);
    if (campo && atual) f[atual][campo[1].trim()] = campo[2].trim();
  }
  return f;
}

const dataValida = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

/** Impressão do código: muda quando qualquer arquivo fora de frentes/ muda. */
export function impressao(raiz) {
  const git = (...a) => execFileSync('git', ['-C', raiz, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  let lista;
  try { lista = git('ls-files', '-co', '--exclude-standard', '-z'); } catch { return null; }
  const h = createHash('sha256');
  for (const nome of [...new Set(lista.split('\0'))].filter((n) => n && !n.startsWith('frentes/')).sort()) {
    const p = join(raiz, nome);
    if (!existsSync(p) || !lstatSync(p).isFile()) continue;
    h.update(nome).update('\0').update(readFileSync(p)).update('\0');
  }
  return h.digest('hex').slice(0, 12);
}

const REGRAS = {
  campo(s, e) {
    for (const c of ['Pessoa', 'Tarefa', 'Como foi medido']) if (!s[c]) e.push(`falta "${c}"`);
    if (!/\d/.test(s['Número de hoje'] || '')) e.push('"Número de hoje" precisa de um número');
  },
  lembrar(s, e) {
    if (!s.Reaproveita) e.push('diga o que se reaproveita, com o caminho, ou escreva "nada encontrado" e onde procurou');
  },
  especificar(s, e) {
    for (const c of ['Problema', 'Fica fora']) if (!s[c]) e.push(`falta "${c}"`);
    if (!dataValida(s.Fim)) e.push('"Fim" precisa de uma data AAAA-MM-DD');
    if (!/\d/.test(s['Número-alvo'] || '')) e.push('"Número-alvo" precisa de um número');
    if (!/^nenhuma\.?$/i.test(s['Perguntas abertas'] || '')) e.push('ainda há pergunta aberta; responda e escreva "nenhuma"');
    if (!Object.entries(s).some(([k, v]) => /^R\d+$/.test(k) && v)) e.push('falta ao menos um resultado (R1, R2...)');
  },
  delegar(s, e, f, raiz) {
    const partes = Object.entries(s).filter(([k]) => /^P\d+\s*\(/.test(k));
    const cobertos = new Set();
    for (const [k, v] of partes) {
      const teste = v.match(/teste:\s*`?([^`·|]+?)`?\s*(?:[·|]|$)/)?.[1]?.trim();
      if (!teste) { e.push(`${k}: falta "teste: caminho/do/arquivo"`); continue; }
      const p = resolve(raiz, teste);
      if (!p.startsWith(resolve(raiz) + sep) || !existsSync(p)) { e.push(`${k}: não achei o teste ${teste}`); continue; }
      for (const r of k.match(/R\d+/g) || []) cobertos.add(r);
    }
    for (const [k, v] of Object.entries(f.especificar || {})) if (/^R\d+$/.test(k) && v && !cobertos.has(k)) e.push(`${k} não tem parte com teste`);
    if (!s['Falhou antes']) e.push('cole em "Falhou antes" o erro do teste antes do código');
  },
  provar(s, e, f, raiz) {
    const m = (s.Testes || '').match(/^(passou|falhou) .*código ([0-9a-f]{12})/);
    if (!m) e.push('falta o carimbo dos testes; use "ficha.mjs rodar"');
    else if (m[1] === 'falhou') e.push('o último teste carimbado falhou');
    else if (m[2] !== impressao(raiz)) e.push('o código mudou depois do teste; rode de novo');
    if (!/^sim\b/i.test(s['Concluiu sem ajuda'] || '')) e.push('a pessoa do Campo ainda não concluiu a tarefa sem ajuda');
    if (!/\d/.test(s['Número depois'] || '')) e.push('"Número depois" precisa de um número');
  },
  assinar(s, e) {
    if (!s['Aceito por']) e.push('falta o aceite de uma pessoa');
    else if (/\b(claude|ia|agente|copilot|gpt|codex)\b/i.test(s['Aceito por'])) e.push('quem aceita é uma pessoa, não a IA');
    if (!dataValida(s.Data)) e.push('"Data" precisa de uma data AAAA-MM-DD');
  },
  ensinar(s, e, f, raiz) {
    const guia = (s.Guia || '').replace(/`/g, '');
    if (!guia || !existsSync(resolve(raiz, guia))) e.push('"Guia" precisa apontar para um arquivo que existe');
    if (!s['Lição']) e.push('falta "Lição"');
    if (!/^(virou produto|ficou no projeto)\b/i.test(s.Destino || '')) e.push('"Destino" é "virou produto" ou "ficou no projeto"');
  },
};

export function conferir(texto, raiz, ate = 'ensinar') {
  const f = ler(texto);
  for (const passo of PASSOS.slice(0, PASSOS.indexOf(ate) + 1)) {
    const erros = [];
    if (!f[passo]) erros.push('a seção não existe na ficha');
    else REGRAS[passo](f[passo], erros, f, raiz);
    if (erros.length) return { passo, erros };
  }
  return null;
}

function principal([cmd, nome, ...resto]) {
  const raiz = process.cwd();
  const pasta = join(raiz, 'frentes');
  const sair = (msg, cod) => { (cod ? console.error : console.log)(msg); process.exitCode = cod; };
  if (cmd === 'estado') {
    const fichas = existsSync(pasta) ? readdirSync(pasta).filter((n) => n.endsWith('.md')) : [];
    if (!fichas.length) return sair('Nenhuma frente aberta. Comece por: ficha.mjs nova <nome>', 0);
    for (const n of fichas) {
      const r = conferir(readFileSync(join(pasta, n), 'utf8'), raiz);
      console.log(r ? `${n.slice(0, -3)}: parou em ${r.passo} (${r.erros[0]})` : `${n.slice(0, -3)}: concluída`);
    }
    return;
  }
  if (!['nova', 'conferir', 'rodar'].includes(cmd) || !/^[a-z0-9][a-z0-9-]*$/.test(nome || ''))
    return sair('Uso: ficha.mjs nova|conferir|rodar <nome-em-minusculas> | estado', 2);
  const arq = join(pasta, `${nome}.md`);
  if (cmd === 'nova') {
    if (existsSync(arq)) return sair(`A ficha já existe: frentes/${nome}.md`, 1);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(arq, MODELO(nome));
    return sair(`Ficha criada: frentes/${nome}.md`, 0);
  }
  if (!existsSync(arq)) return sair(`Não achei frentes/${nome}.md`, 2);
  const texto = readFileSync(arq, 'utf8');
  if (cmd === 'conferir') {
    const ate = resto[0] || 'ensinar';
    if (!PASSOS.includes(ate)) return sair(`Passo desconhecido. Use: ${PASSOS.join(', ')}`, 2);
    const r = conferir(texto, raiz, ate);
    return r ? sair(`Parou em ${r.passo}:\n${r.erros.map((x) => `- ${x}`).join('\n')}`, 1) : sair(`Passou até ${ate}.`, 0);
  }
  const comando = resto[0] === '--' ? resto.slice(1) : resto;
  if (!comando.length) return sair('Diga o comando: ficha.mjs rodar <nome> -- npm test', 2);
  const antes = impressao(raiz);
  if (!antes) return sair('A prova precisa de um repositório git.', 2);
  const r = spawnSync(comando[0], comando.slice(1), { stdio: 'inherit', cwd: raiz });
  const ok = r.status === 0;
  const linha = `- Testes: ${ok ? 'passou' : 'falhou'} em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · código ${impressao(raiz)} · \`${comando.join(' ')}\``;
  if (!/^- Testes:.*$/m.test(texto)) return sair('A ficha não tem a linha "- Testes:" em Provar.', 2);
  writeFileSync(arq, readFileSync(arq, 'utf8').replace(/^- Testes:.*$/m, () => linha));
  sair(ok ? 'Prova carimbada na ficha.' : 'O teste falhou; a falha foi carimbada na ficha.', ok ? 0 : 1);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal(process.argv.slice(2));
