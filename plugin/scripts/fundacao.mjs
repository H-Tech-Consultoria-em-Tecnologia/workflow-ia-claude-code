#!/usr/bin/env node
// Cria a fundação de um projeto: regras, documentação viva, dados e, se pedir, o esqueleto em Rust. Sem rede. Copyright 2026 H.Tech. Apache-2.0.
//   fundacao.mjs criar <pasta> "<nome>" [--rust] [--junto]     nunca escreve por cima; decisão e memória vão para a pasta do projeto, ou ficam com --junto
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gerar } from './docs.mjs';
import { garantirTrabalho } from './trilha.mjs';

const MODELOS = fileURLToPath(new URL('../modelos/', import.meta.url));
const andar = (d, p = '') => readdirSync(join(d, p)).flatMap((n) => { const c = p ? `${p}/${n}` : n; return statSync(join(d, c)).isDirectory() ? andar(d, c) : [c]; });
const destino = (n, dia) => (n === 'decisao.md' ? `decisoes/${dia}-arquitetura.md` : n.replace(/(^|\/)_/, '$1.'));
export function criar(pasta, nome, { rust = false, junto = false, dia = new Date().toISOString().slice(0, 10) } = {}) {
  if (!nome || /[\n\r{}<>]/.test(nome) || nome.length > 80) throw new Error('dê um nome curto, sem quebra de linha nem sinais como <>');
  if (rust && existsSync(join(pasta, 'Cargo.toml'))) throw new Error('já existe um Cargo.toml aqui; o esqueleto em Rust é para projeto novo');
  const conferir = rust ? ['`cargo fmt --all --check`', '`cargo clippy --workspace --all-targets`', '`cargo test --workspace`'] : ['Escreva aqui o comando que diz passou ou falhou. Sem ele, nada está pronto.'];
  const troca = {
    NOME: nome, BASE: rust ? ', em Rust com PostgreSQL' : '', VIGIA: rust ? 'crates, migrations' : 'CLAUDE.md', PRECISA: rust ? 'Rust, pela página oficial (`rustup`). A versão certa vem do `rust-toolchain.toml`.' : 'Escreva aqui o que instalar, com a versão.',
    CONFERIR: conferir.map((x, i) => `${i + 1}. ${x}`).join('\n'), CONFERIR_CURTO: rust ? '`cargo test --workspace`' : 'o comando que está no `CLAUDE.md`',
    TABELAS: rust ? '| `pedidos` | O exemplo de assunto | Interno | Atender o pedido | | | Quem é da conta |\n| `registros` | Quem fez o quê, só com números | Interno | Provar o que aconteceu | | | Quem audita a conta |\n' : '',
  };
  mkdirSync(pasta, { recursive: true }); const base = junto ? pasta : garantirTrabalho(pasta);
  const feitos = [], mantidos = [];
  for (const origem of ['fundacao', ...(rust ? ['rust'] : [])]) for (const n of andar(join(MODELOS, origem))) {
    const d = destino(n, dia), p = join(/^(decisoes|memoria)\//.test(d) ? base : pasta, d);
    if (existsSync(p)) { mantidos.push(d); continue; }
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, readFileSync(join(MODELOS, origem, n), 'utf8').replace(/\r\n/g, '\n').replace(/\{\{([A-Z_]+)\}\}/g, (x, k) => troca[k] ?? x)); feitos.push(d);
  }
  gerar(pasta); return { feitos, mantidos, base };
}
function principal([acao, pasta, nome, ...op]) {
  try {
    if (acao !== 'criar' || !pasta) throw new Error('uso: fundacao.mjs criar <pasta> "<nome>" [--rust] [--junto]');
    const { feitos, mantidos, base } = criar(resolve(pasta), nome, { rust: op.includes('--rust'), junto: op.includes('--junto') });
    console.log(`Criei ${feitos.length} arquivo(s):\n${feitos.map((x) => `- ${x}`).join('\n')}${base !== resolve(pasta) ? `\nDecisão e memória ficam em ${base}` : ''}${mantidos.length ? `\nJá existiam, e não mexi:\n${mantidos.map((x) => `- ${x}`).join('\n')}` : ''}`);
  } catch (e) { console.error(`Não criei: ${e.message}.`); process.exitCode = 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
