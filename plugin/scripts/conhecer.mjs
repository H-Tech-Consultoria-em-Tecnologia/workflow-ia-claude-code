#!/usr/bin/env node
// Conhecer: lê os fatos do projeto e do histórico para dizer onde uma skill ajudaria. Só lê e não usa a rede.
// Copyright 2026 H.Tech. Apache-2.0. Uso: conhecer.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { esconderSegredos } from './segredos.mjs';
import { drift } from './skills.mjs';
import { acharRaiz, pastaDeTrabalho } from './trilha.mjs';

const FORA = /(^|\/)(node_modules|vendor|dist|build|target|\.next|coverage|\.venv)\//;
const RUIDO = /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|Cargo\.lock|poetry\.lock|uv\.lock|go\.sum|composer\.lock|Gemfile\.lock|CHANGELOG\.md|STATE\.md)$|\.(png|jpe?g|svg|ico|snap|woff2?|pdf)$|^(frentes|memoria|\.workflow-ia)\//i;
const BASES = { next: 'Next.js', react: 'React', 'react-native': 'React Native', expo: 'Expo', vue: 'Vue', '@angular/core': 'Angular', svelte: 'Svelte', astro: 'Astro', express: 'Express', fastify: 'Fastify', '@nestjs/core': 'NestJS', prisma: 'Prisma', '@prisma/client': 'Prisma', 'drizzle-orm': 'Drizzle', vitest: 'Vitest', jest: 'Jest', '@playwright/test': 'Playwright', fastapi: 'FastAPI', django: 'Django', flask: 'Flask', pytest: 'Pytest', sqlalchemy: 'SQLAlchemy', axum: 'Axum', sqlx: 'SQLx', 'actix-web': 'Actix', rails: 'Rails', 'laravel/framework': 'Laravel' };
const AREAS = [
  ['login e permissão', /(^|\/)(auth|login|session|sessao|permiss\w*|roles?)(\/|\.|-)/i],
  ['dinheiro', /(^|\/)(payments?|pagamentos?|billing|checkout|cobranca|invoices?|stripe)(\/|\.|-)/i],
  ['banco', /(^|\/)(migrations?|migracoes|prisma|schema\.\w+$)/i],
  ['publicação', /(^|\/)(\.github\/workflows|Dockerfile|docker-compose\S*|railway\.\w+|vercel\.json|fly\.toml|terraform|k8s)/i],
  ['dado pessoal', /(^|\/)(users?|usuarios?|clientes?|customers?|pacientes?|patients?)(\/|\.)/i],
];
const CONSERTO = /^(fix|hotfix|bugfix|corrige|correção|conserta)\b|^(bug|erro)\s*[:(]/i;

export function conhecer(raiz) {
  const git = (...a) => { const r = spawnSync('git', ['-C', raiz, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : null; };
  const lista = git('ls-files', '-co', '--exclude-standard');
  const arquivos = (lista ?? '').split('\n').filter((n) => n && !FORA.test(n));
  const ler = (n) => { try { const p = join(raiz, n); return statSync(p).size < 1 << 20 ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
  const bases = new Set(), comandos = [];
  for (const n of arquivos.filter((x) => /(^|\/)(package\.json|pyproject\.toml|requirements[\w-]*\.txt|Cargo\.toml|Gemfile|composer\.json|go\.mod|Makefile|justfile)$/.test(x)).slice(0, 40)) {
    const t = ler(n);
    if (/\.json$/.test(n)) {
      let j = {}; try { j = JSON.parse(t); } catch { continue; }
      for (const d of Object.keys({ ...j.dependencies, ...j.devDependencies, ...j.require })) if (Object.hasOwn(BASES, d)) bases.add(BASES[d]);
      if (/package\.json$/.test(n) && j.scripts) comandos.push(`${n}: ${Object.keys(j.scripts).slice(0, 15).join(', ')}`);
    } else if (/(Makefile|justfile)$/.test(n)) comandos.push(`${n}: ${[...t.matchAll(/^([a-z][\w-]*)[^=\n:]*:(?!=)/gm)].map((m) => m[1]).slice(0, 15).join(', ')}`);
    else { if (/go\.mod$/.test(n)) bases.add('Go'); for (const [k, nome] of Object.entries(BASES)) if (new RegExp(`(^|["'\\s])${k.replace(/[/\\]/g, '\\$&')}(["'\\s=<>~[;]|$)`, 'm').test(t)) bases.add(nome); }
  }
  const sensiveis = AREAS.map(([area, re]) => ({ area, arquivos: arquivos.filter((n) => re.test(n) && !RUIDO.test(n)) })).filter((x) => x.arquivos.length);

  const mudou = new Map(), conserto = new Map(), pares = new Map(), desfeitos = [];
  const blocos = (git('log', '--no-merges', '-n', '1000', '--name-only', '--format=%x01%h%x02%s') || '').split('\x01').slice(1);
  const vivos = new Set(arquivos);
  for (const b of blocos) {
    const [cab, ...resto] = b.split('\n'), [h, assunto] = cab.split('\x02');
    const tocados = resto.filter((n) => vivos.has(n) && !RUIDO.test(n)), nome = `${h} ${limpar(assunto)}`;
    if (/^revert\b|^desfaz\b|^reverte\b/i.test(assunto)) desfeitos.push(nome);
    for (const n of tocados) {
      mudou.set(n, (mudou.get(n) || 0) + 1);
      if (CONSERTO.test(assunto)) conserto.set(n, [...(conserto.get(n) || []), nome]);
    }
    if (tocados.length > 1 && tocados.length <= 12) for (let i = 0; i < tocados.length; i++) for (let j = i + 1; j < tocados.length; j++) { const k = [tocados[i], tocados[j]].sort().join('\0'); pares.set(k, (pares.get(k) || 0) + 1); }
  }
  const consertos = [...conserto].filter(([, c]) => c.length >= 3).map(([arquivo, c]) => ({ arquivo, vezes: c.length, de: mudou.get(arquivo), commits: c.slice(0, 5) })).sort((a, b) => b.vezes - a.vezes).slice(0, 10);
  const juntos = [...pares].map(([k, vezes]) => { const par = k.split('\0'); return { par, vezes, taxa: vezes / Math.min(...par.map((p) => mudou.get(p))) }; })
    .filter((x) => semTeste(x.par[0]) !== semTeste(x.par[1])) // código e o próprio teste: óbvio
    .filter((x) => x.vezes >= 4 && x.taxa >= 0.7).sort((a, b) => b.vezes - a.vezes).slice(0, 8);

  const interno = (n) => { try { return readFileSync(join(pastaDeTrabalho(raiz), 'memoria', n), 'utf8'); } catch { return ''; } };
  const retrato = interno('projeto.md').match(/[Ff]eito no commit ([0-9a-f]{7,40})/)?.[1];
  const depois = retrato ? git('rev-list', '--count', `${retrato}..HEAD`) : null;
  const instrucoes = ['CLAUDE.md', 'AGENTS.md', '.mcp.json'].filter((n) => existsSync(join(raiz, n)));
  const regras = existsSync(join(raiz, '.claude', 'rules')) ? readdirSync(join(raiz, '.claude', 'rules')).length : 0;
  return { git: lista !== null, arquivos: arquivos.length, testes: arquivos.filter((n) => /\.(test|spec)\.|_test\.|(^|\/)(tests?|testes|__tests__)\//.test(n)).length, bases: [...bases].sort(), comandos, sensiveis, commits: blocos.length, consertos, desfeitos: desfeitos.slice(0, 8), juntos, instrucoes, regras, skills: drift(raiz), errosDaIa: interno('erros-da-ia.md').split('\n').filter((l) => l.startsWith('- ')).slice(-10).map(limpar), retrato: retrato ? { commit: retrato, atras: depois === null ? null : +depois } : null, hoje: git('rev-parse', '--short=12', 'HEAD')?.trim() };
}
const semTeste = (n) => n.split('/').pop().replace(/[._](test|spec)(?=\.)/, '').replace(/^test_/, '');
const limpar = (t) => esconderSegredos(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').replace(/\s+/g, ' ').slice(0, 110);

function mostrar(x) {
  const l = [], sec = (t, itens, vazio) => { l.push(`\n## ${t}`); l.push(...(itens.length ? itens.map((i) => `- ${i}`) : [`- ${vazio}`])); };
  if (!x.git) return 'Não deu para ver: esta pasta não é um repositório git.';
  l.push(`Commit de hoje: ${x.hoje || 'nenhum'}. Li ${x.arquivos} arquivos e os últimos ${x.commits} commits.`);
  l.push(`Retrato: ${!x.retrato ? 'ainda não existe (memoria/projeto.md)' : x.retrato.atras === null ? 'aponta para um commit que não existe aqui' : x.retrato.atras > 50 ? `${x.retrato.atras} commits atrás; refaça` : `em dia (${x.retrato.atras} commits atrás)`}`);
  sec('Base', [`tecnologias que reconheci: ${x.bases.join(', ') || 'nenhuma da minha lista'}`, `arquivos de teste: ${x.testes}`, ...x.comandos.slice(0, 8)], '');
  sec('Áreas sensíveis', x.sensiveis.map((s) => `${s.area}: ${s.arquivos.length} arquivos, como ${s.arquivos.slice(0, 3).join(', ')}`), 'nenhuma pelo nome dos arquivos');
  sec('Consertado três vezes ou mais', x.consertos.map((c) => `${c.arquivo}: ${c.vezes} consertos em ${c.de} mudanças\n${c.commits.map((k) => `  - ${k}`).join('\n')}`), 'nada; ou os commits não dizem quando é conserto');
  sec('Desfeito', x.desfeitos, 'nada');
  sec('Quase sempre muda junto', x.juntos.map((j) => `${j.par.join(' + ')}: ${j.vezes} vezes (${Math.round(j.taxa * 100)}%)`), 'nada');
  sec('Erros da IA já anotados', x.errosDaIa.map((e) => e.slice(2)), 'nenhum');
  sec('Instruções e skills que já existem', [...x.instrucoes, ...(x.regras ? [`.claude/rules: ${x.regras} arquivos`] : []), ...x.skills.filter((s) => s.nome !== 'instrucoes').map((s) => `${s.nome}: ${s.estado}`)], 'nenhuma');
  return l.join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) console.log(mostrar(conhecer(acharRaiz())));
