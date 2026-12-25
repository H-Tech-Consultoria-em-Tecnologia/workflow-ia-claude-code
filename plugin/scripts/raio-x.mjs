#!/usr/bin/env node
// Raio-x: sete perguntas sobre o repositório, respondidas nesta máquina, sem rede. Copyright 2026 H.Tech. Apache-2.0.
//   raio-x.mjs [pasta] [--json]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { conferir } from './ficha.mjs';
import { pastaDeTrabalho } from './trilha.mjs';
import { acharSegredos, arquivoDeSegredo } from './segredos.mjs';

const BEM = 'Bem', ATENCAO = 'Atenção', NAO = 'Não deu para ver';
export const CONVITE = 'https://www.htech.technology/diagnostico?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=raio-x';

function guardaLigada(raiz, casa) {
  for (const p of [join(casa, 'settings.json'), join(raiz, '.claude/settings.json'), join(raiz, '.claude/settings.local.json')]) {
    try { if (Object.entries(JSON.parse(readFileSync(p, 'utf8')).enabledPlugins || {}).some(([k, v]) => v && k.startsWith('workflow-ia@'))) return true; } catch { /* arquivo ausente */ }
  }
  return false;
}

export function examinar(raiz, casa = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')) {
  let arqs;
  try { arqs = execFileSync('git', ['-C', raiz, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean); }
  catch { return null; }
  const tem = (re) => arqs.some((a) => re.test(a));
  const ler = (a) => { try { const p = join(raiz, a); return statSync(p).size < 1 << 20 ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
  const nomes = arqs.filter(arquivoDeSegredo);
  const chaves = arqs.filter((a) => !/\.(png|jpe?g|gif|webp|pdf|zip|woff2?|ico|mp4)$/i.test(a) && acharSegredos(ler(a)).length);
  const testes = arqs.filter((a) => /\.(test|spec)\.[cm]?[jt]sx?$|_test\.(py|go|rs)$|(^|\/)test_[^/]+\.py$|(^|\/)(tests?|testes|__tests__)\/.+\.([cm]?[jt]sx?|py|rs|go)$/.test(a)).length;
  const trava = tem(/(^|\/)(package-lock\.json|bun\.lockb?|composer\.lock|yarn\.lock|go\.sum|pnpm-lock\.yaml|uv\.lock|Cargo\.lock|Gemfile\.lock|poetry\.lock)$/);
  const lista = tem(/(^|\/)(package\.json|Cargo\.toml|pyproject\.toml|requirements\.txt|go\.mod|Gemfile|composer\.json)$/);
  let daqui = raiz; try { daqui = pastaDeTrabalho(raiz); } catch { /* pasta do projeto ausente nesta máquina */ }
  const pf = join(daqui, 'frentes'), fichas = existsSync(pf) ? readdirSync(pf).filter((a) => a.endsWith('.md')) : [];
  const prontas = fichas.filter((a) => !conferir(readFileSync(join(pf, a), 'utf8'), raiz, 'especificar')).length;
  const guarda = guardaLigada(raiz, casa);
  const seg = nomes.length + chaves.length;
  return [
    ['Está no ar', NAO, 'O raio-x não usa a rede.', '/workflow-ia:fazer preparar a publicação'],
    testes ? ['É testado', NAO, `Há ${testes} arquivo(s) de teste. Falta saber se passam.`, '/workflow-ia:fazer conferir os testes'] : ['É testado', ATENCAO, 'Não achei arquivo de teste.', '/workflow-ia:fazer conferir os testes'],
    guarda ? ['Alguém confere', NAO, 'A guarda que impede a IA de juntar a PR está ligada. Falta saber se uma pessoa revisa.', '/workflow-ia:fazer definir quem confere'] : ['Alguém confere', ATENCAO, 'Não achei a guarda deste kit ligada. A IA pode juntar a própria PR.', '/workflow-ia:fazer definir quem confere'],
    seg ? ['Senha exposta', ATENCAO, `Confira: ${[...nomes, ...chaves].slice(0, 5).join(', ')}. Pode ser chave pública; só quem conhece o projeto sabe.`, '/workflow-ia:fazer conferir a segurança'] : ['Senha exposta: nenhuma encontrada', BEM, 'Procurei arquivos com nome suspeito e textos com cara de chave no que está versionado. O histórico do git ficou de fora.', '/workflow-ia:fazer conferir a segurança'],
    lista && !trava ? ['Peça com falha conhecida', ATENCAO, 'As versões das dependências não estão travadas.', '/workflow-ia:fazer preparar a publicação'] : ['Peça com falha conhecida', NAO, 'Conferir falha conhecida exige rede.', '/workflow-ia:fazer preparar a publicação'],
    ['Está andando', NAO, 'O raio-x não mede ritmo de entrega.', '/workflow-ia:fazer definir o que medir'],
    prontas ? ['Está escrito', BEM, `${prontas} frente(s) com problema, fim e resultado escritos.`, '/workflow-ia:fazer escrever o próximo trabalho'] : ['Está escrito', ATENCAO, 'Não achei uma frente com problema, fim e resultado escritos.', '/workflow-ia:fazer escrever o próximo trabalho'],
  ].map(([nome, resultado, detalhe, comando]) => ({ nome, resultado, detalhe, comando }));
}

export function relatorio(itens) {
  const ordem = { [ATENCAO]: 0, [NAO]: 1, [BEM]: 2 };
  return ['# Raio-x do repositório', '', '| Pergunta | Resultado | O que foi visto | Para começar |', '|---|---|---|---|',
    ...[...itens].sort((a, b) => ordem[a.resultado] - ordem[b.resultado]).map((i) => `| ${i.nome} | ${i.resultado} | ${i.detalhe} | \`${i.comando}\` |`), '',
    'Tudo foi lido nesta máquina e nada foi enviado. Da sua configuração do Claude Code, só foi lida a lista de plugins ligados.', '',
    `Quer que a H.Tech leia o projeto com você? ${CONVITE}`, 'O link marca só que você veio do kit. O resultado acima não vai junto.', ''].join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const a = process.argv.slice(2);
  const r = examinar(resolve(a.find((x) => !x.startsWith('--')) || '.'));
  if (!r) { console.error('O raio-x precisa de uma pasta com git.'); process.exitCode = 2; }
  else console.log(a.includes('--json') ? JSON.stringify(r, null, 2) : relatorio(r));
}
