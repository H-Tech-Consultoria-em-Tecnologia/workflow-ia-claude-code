#!/usr/bin/env node
// Ficha da frente: um arquivo por trabalho, com os sete passos do método. Copyright 2026 H.Tech. Apache-2.0.
//   ficha.mjs nova <nome>                 cria frentes/<nome>.md
//   ficha.mjs conferir <nome> [passo]     confere do primeiro passo até o indicado
//   ficha.mjs rodar <nome> -- <comando>   roda o teste e carimba o resultado na ficha
//   ficha.mjs estado                      mostra em que passo cada frente está
//   ficha.mjs sugerir <texto do pedido>   sugere a trilha pelo risco
//   ficha.mjs quebrar <nome> <arquivo> -- <comando>   estraga uma linha por vez e vê se o teste percebe
//   ficha.mjs revisar <nome> aprovada|volta <resumo>  carimba o parecer de quem não escreveu o código
//   ficha.mjs onde                        diz onde moram ficha, decisão e memória
//   ficha.mjs projeto [pasta]             leva tudo isso para fora do repositório do código
//   ficha.mjs erro <assunto> <o que a IA fez>         anota o erro; repetido, pede regra ou teste
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { AlvoInvalido, quebrar } from './quebrar.mjs';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync, realpathSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { arquivoDeSegredo, esconderSegredos, semFimDeLinha } from './segredos.mjs';
import { acharRaiz, criarPastaDoProjeto, garantirTrabalho, pastaDeEstado, pastaDeTrabalho, registrar } from './trilha.mjs';

export const PASSOS = ['trilha', 'campo', 'lembrar', 'especificar', 'delegar', 'seguranca', 'provar', 'assinar', 'ensinar'];
export const TRILHAS = {
  rápida: ['trilha', 'especificar', 'provar', 'assinar'],
  normal: PASSOS.filter((p) => p !== 'seguranca'),
  cuidadosa: PASSOS,
};
const SENSIVEL = /(?<!\p{L})(login|senhas?|autentic\p{L}*|permiss\p{L}*|admin\p{L}*|pag(?:a|ar|o|os|ue|uem|am|ou|ando|amentos?)|cobr(?:ar|a|ança|anças|ando)|dinheiro|taxas?|preços?|boletos?|reembols\p{L}*|pix|cart(?:ão|ões)|cpf|cnpj|dados? pessoa\p{L}*|saúde|migra\p{L}*|apaga\p{L}*|exclu(?:ir|são|i)|tokens?)(?!\p{L})/giu;
const CAMINHO = /(^|\/)(auth|login|permissions?|payments?|pagamentos?|billing|migrations?|migracoes)(\/|\.)/i;
export const sinaisDeRisco = (texto) => [...new Set([...texto.matchAll(SENSIVEL)].map((m) => m[1].toLowerCase()))];

const MODELO = (nome) => `# Frente: ${nome}

## Trilha
- Escolha:
- Motivo:
- Quem conduz:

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

## Seguranca
- Outra pessoa:
- Outro papel:
- Entrada maliciosa:
- Volta atrás:

## Provar
- Testes:
- Quebra:
- Quebra explicada:
- Revisão:
- Revisão decidida por:
- Concluiu sem ajuda:
- Número depois:

## Assinar
- Muda para quem usa:
- Pior caso:
- Como volta:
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

/** Impressão do código: muda quando qualquer arquivo fora de frentes/ e .workflow-ia/ muda. */
export function impressao(raiz, arquivos) {
  const git = (...a) => execFileSync('git', ['-C', raiz, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  let lista;
  try { lista = git('ls-files', '-co', '--exclude-standard', '-z'); } catch { return null; }
  const h = createHash('sha256');
  for (const nome of [...new Set(lista.split('\0'))].filter((n) => n && !/^(frentes|\.workflow-ia)\//.test(n)).sort()) {
    const p = join(raiz, nome);
    if (!existsSync(p) || !lstatSync(p).isFile()) continue;
    const b = semFimDeLinha(readFileSync(p));
    // O que docs.mjs gera sozinho não vence a prova nem o aceite.
    const conteudo = nome.endsWith('.md') && b.includes('<!-- vivo:') ? b.toString('utf8').replace(/(<!-- vivo:[a-z]+ -->)[\s\S]*?(<!-- \/vivo -->)/g, '$1$2') : b;
    h.update(nome).update('\0').update(conteudo).update('\0');
    arquivos?.set(nome, createHash('sha256').update(conteudo).digest('hex'));
  }
  return h.digest('hex').slice(0, 12);
}

function caminhosMudados(raiz) {
  try { return execFileSync('git', ['-C', raiz, 'status', '--porcelain', '-uall', '--', '.'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((l) => l.slice(3)).filter((n) => CAMINHO.test(n)); } catch { return []; }
}
const trilhaDe = (f) => ({ rapida: 'rápida', 'rápida': 'rápida', normal: 'normal', cuidadosa: 'cuidadosa' })[(f.trilha?.Escolha || '').toLowerCase()];

/** Depois do aceite, a ficha vale para o código que a pessoa aceitou, e não para o de hoje. */
const codigoAceito = (f) => f.assinar?.['Aceito por']?.match(/ · código ([0-9a-f]{12})/)?.[1];
const codigoDe = (f, raiz) => codigoAceito(f) || impressao(raiz);

const REGRAS = {
  trilha(s, e, f, raiz) {
    const escolha = trilhaDe(f);
    if (!escolha) { e.push('"Escolha" é rápida, normal ou cuidadosa'); return; }
    if (!s.Motivo) e.push('falta "Motivo"');
    if (escolha === 'cuidadosa' || s['Trilha menor aceita por']) return;
    const p = f.especificar || {};
    const sinais = [...sinaisDeRisco([f.campo?.Tarefa, p.Problema, ...Object.entries(p).filter(([k]) => /^R\d+$/.test(k)).map(([, v]) => v)].filter(Boolean).join(' ')), ...caminhosMudados(raiz)];
    if (sinais.length) e.push(`há sinal de risco (${sinais.slice(0, 4).join(', ')}); use a trilha cuidadosa ou a pessoa digita "decido trilha <frente> como <nome dela>: motivo"`);
  },
  campo(s, e) {
    for (const c of ['Pessoa', 'Tarefa', 'Como foi medido']) if (!s[c]) e.push(`falta "${c}"`);
    if (!/\d/.test(s['Número de hoje'] || '')) e.push('"Número de hoje" precisa de um número');
  },
  lembrar(s, e) {
    if (!s.Reaproveita) e.push('diga o que se reaproveita, com o caminho, ou escreva "nada encontrado" e onde procurou');
  },
  especificar(s, e, f) {
    for (const c of ['Problema', 'Fica fora']) if (!s[c]) e.push(`falta "${c}"`);
    if (trilhaDe(f) !== 'rápida') {
    if (!dataValida(s.Fim)) e.push('"Fim" precisa de uma data AAAA-MM-DD');
    if (!/\d/.test(s['Número-alvo'] || '')) e.push('"Número-alvo" precisa de um número');
    if (!/^nenhuma\.?$/i.test(s['Perguntas abertas'] || '')) e.push('ainda há pergunta aberta; responda e escreva "nenhuma"');
    }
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
  seguranca(s, e) {
    for (const c of ['Outra pessoa', 'Outro papel', 'Entrada maliciosa', 'Volta atrás']) if (!s[c]) e.push(`falta "${c}": diga o que foi testado e o que aconteceu, ou "não se aplica" e o motivo`);
  },
  provar(s, e, f, raiz) {
    const m = (s.Testes || '').match(/^(passou|falhou) .*código ([0-9a-f]{12})/);
    if (!m) e.push('falta o carimbo dos testes; use "ficha.mjs rodar"');
    else if (m[1] === 'falhou') e.push('o último teste carimbado falhou');
    else if (m[2] !== codigoDe(f, raiz)) e.push('o código mudou depois do teste; rode de novo');
    if (trilhaDe(f) === 'rápida') return;
    const atual = m && codigoDe(f, raiz);
    const q = (s.Quebra || '').match(/^(\d+) de (\d+) percebidas.*código ([0-9a-f]{12})/);
    if (!q) e.push('falta a quebra de propósito; use "ficha.mjs quebrar"');
    else if (q[3] !== atual) e.push('o código mudou depois da quebra de propósito; repita');
    else if ((q[1] !== q[2] || q[2] === '0') && !s['Quebra explicada']) e.push('o teste não percebeu toda quebra; melhore o teste ou escreva o motivo em "Quebra explicada"');
    const r = (s['Revisão'] || '').match(/^(aprovada|volta) .*código ([0-9a-f]{12})/);
    if (!r) e.push('falta o parecer de quem não escreveu o código; use "ficha.mjs revisar"');
    else if (r[1] === 'volta' && !s['Revisão decidida por']?.includes(`código ${r[2]}`)) e.push('a revisão devolveu o trabalho; corrija, ou a pessoa decide seguir em "Revisão decidida por"');
    else if (r[2] !== atual) e.push('o código mudou depois da revisão; peça outra');
    if (!/^sim\b/i.test(s['Concluiu sem ajuda'] || '')) e.push('a pessoa do Campo ainda não concluiu a tarefa sem ajuda');
    if (!/\d/.test(s['Número depois'] || '')) e.push('"Número depois" precisa de um número');
  },
  assinar(s, e, f) {
    for (const c of trilhaDe(f) === 'rápida' ? ['Muda para quem usa'] : ['Muda para quem usa', 'Pior caso', 'Como volta']) if (!s[c]) e.push(`falta a resposta da pessoa em "${c}"`);
    if (!s['Aceito por']) e.push('falta o aceite: a pessoa digita "aceito <frente> como <nome dela>"');
    else if (!/^.+? · código [0-9a-f]{12} · trilha [0-9a-f]{12}$/.test(s['Aceito por'])) e.push('o aceite não veio pela frase da pessoa');
    else if (/\b(claude|ia|agente|copilot|gpt|codex)\b/i.test(s['Aceito por'])) e.push('quem aceita é uma pessoa, não a IA');
    if (!dataValida(s.Data)) e.push('"Data" precisa de uma data AAAA-MM-DD');
  },
  ensinar(s, e, f, raiz) {
    const guia = (s.Guia || '').replace(/`/g, '');
    if (!guia || ![raiz, pastaDeTrabalho(raiz)].some((d) => existsSync(resolve(d, guia)))) e.push('"Guia" precisa apontar para um arquivo que existe');
    if (!s['Lição']) e.push('falta "Lição"');
    if (!/^(virou produto|ficou no projeto)\b/i.test(s.Destino || '')) e.push('"Destino" é "virou produto" ou "ficou no projeto"');
  },
};

export function conferir(texto, raiz, ate = 'ensinar') {
  const f = ler(texto);
  const meus = TRILHAS[trilhaDe(f)] || PASSOS;
  for (const passo of meus.filter((p) => PASSOS.indexOf(p) <= PASSOS.indexOf(ate))) {
    const erros = [];
    if (!f[passo]) erros.push('a seção não existe na ficha');
    else REGRAS[passo](f[passo], erros, f, raiz);
    if (erros.length) return { passo, erros };
  }
  return null;
}

const hoje = () => new Date().toISOString().slice(0, 10);
const porCampo = (t, secao, campo, valor) => {
  const re = new RegExp(`^- ${campo}:.*$`, 'm');
  return re.test(t) ? t.replace(re, () => `- ${campo}: ${valor}`) : t.replace(new RegExp(`^## ${secao}[ \\t]*$`, 'm'), (x) => `${x}\n- ${campo}: ${valor}`);
};
const abrir = (raiz, nome) => { const p = join(pastaDeTrabalho(raiz), 'frentes', `${nome}.md`); return existsSync(p) ? [p, readFileSync(p, 'utf8')] : null; };

/** Estas duas só são chamadas pelo gancho que lê a frase digitada pela pessoa. */
export function aceitar(raiz, nome, pessoa, extra = {}) {
  const x = abrir(raiz, nome);
  if (!x) return [`não achei frentes/${nome}.md`];
  const codigo = impressao(raiz);
  if (!codigo) return ['o aceite precisa de um repositório git'];
  const com = (trilha) => porCampo(porCampo(x[1], 'Assinar', 'Data', hoje()), 'Assinar', 'Aceito por', `${pessoa} · código ${codigo} · trilha ${trilha}`);
  const r = conferir(com('0'.repeat(12)), raiz, 'assinar');
  if (r) return r.erros.map((m) => `${r.passo}: ${m}`);
  writeFileSync(x[0], com(registrar(raiz, { ...extra, tipo: 'aceite', alvo: nome, frente: nome, pessoa, codigo })));
  return [];
}
export function decidir(raiz, qual, nome, pessoa, motivo, extra = {}) {
  const x = abrir(raiz, nome);
  if (!x) return [`não achei frentes/${nome}.md`];
  const trilha = qual === 'trilha', codigo = impressao(raiz);
  registrar(raiz, { ...extra, tipo: 'decisao', alvo: `${qual} de ${nome}`, frente: nome, pessoa, motivo, codigo });
  writeFileSync(x[0], porCampo(x[1], trilha ? 'Trilha' : 'Provar', trilha ? 'Trilha menor aceita por' : 'Revisão decidida por', `${pessoa} em ${hoje()} · código ${codigo} · ${motivo}`));
  return [];
}

function principal([cmd, nome, ...resto]) {
  const raiz = acharRaiz();
  const sair = (msg, cod) => { (cod ? console.error : console.log)(msg); process.exitCode = cod; };
  let base; try { base = cmd === 'projeto' ? criarPastaDoProjeto(raiz, nome) : ['nova', 'erro', 'onde'].includes(cmd) ? garantirTrabalho(raiz) : pastaDeTrabalho(raiz); } catch (e) { return sair(`Não segui: ${e.message}.`, 2); }
  const pasta = join(base, 'frentes');
  if (cmd === 'onde' || cmd === 'projeto') return sair(base === raiz ? `${base}\nSpec, decisão e memória ficam junto do código. Para tirar daqui: ficha.mjs projeto` : base, 0);
  if (cmd === 'estado') {
    const fichas = existsSync(pasta) ? readdirSync(pasta).filter((n) => n.endsWith('.md')) : [];
    if (!fichas.length) return sair('Nenhuma frente aberta. Comece por: ficha.mjs nova <nome>', 0);
    for (const n of fichas) {
      const r = conferir(readFileSync(join(pasta, n), 'utf8'), raiz);
      console.log(r ? `${n.slice(0, -3)}: parou em ${r.passo} (${r.erros[0]})` : `${n.slice(0, -3)}: concluída`);
    }
    return;
  }
  if (cmd === 'sugerir') {
    const sinais = sinaisDeRisco([nome, ...resto].filter(Boolean).join(' '));
    return sair(sinais.length ? `cuidadosa: o pedido fala de ${sinais.join(', ')}` : 'normal: não vi sinal de risco no texto. Use a rápida só para mudança pequena, fácil de ver e de desfazer.', 0);
  }
  if (cmd === 'erro') {
    const oque = resto.join(' ').trim();
    if (!nome || !oque) return sair('Uso: ficha.mjs erro <assunto> <o que a IA fez>', 2);
    const p = join(base, 'memoria', 'erros-da-ia.md');
    mkdirSync(join(base, 'memoria'), { recursive: true });
    const antes = existsSync(p) ? readFileSync(p, 'utf8') : '# Erros da IA neste projeto\n\n';
    writeFileSync(p, `${antes}- ${new Date().toISOString().slice(0, 10)} · ${nome}: ${oque.replace(/\s+/g, ' ')}\n`);
    const vezes = antes.split('\n').filter((l) => l.includes(` · ${nome}: `)).length + 1;
    return sair(vezes > 1 ? `É a ${vezes}ª vez em "${nome}". Transforme em teste ou em regra no .workflow-ia.json.` : `Anotado em memoria/erros-da-ia.md, assunto "${nome}".`, 0);
  }
  if (!['nova', 'conferir', 'rodar', 'quebrar', 'revisar'].includes(cmd) || !/^[a-z0-9][a-z0-9-]*$/.test(nome || ''))
    return sair('Uso: ficha.mjs nova|conferir|rodar|quebrar|revisar <nome-em-minusculas> | onde | projeto | estado | sugerir | erro', 2);
  const arq = join(pasta, `${nome}.md`);
  if (cmd === 'nova' || existsSync(arq)) writeFileSync(join(pastaDeEstado(raiz), 'atual'), nome);
  if (cmd === 'nova') {
    if (existsSync(arq)) return sair(`A ficha já existe: frentes/${nome}.md`, 1);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(arq, MODELO(nome));
    return sair(`Ficha criada: ${base === raiz ? `frentes/${nome}.md` : arq}`, 0);
  }
  if (!existsSync(arq)) return sair(`Não achei frentes/${nome}.md`, 2);
  const texto = readFileSync(arq, 'utf8');
  if (cmd === 'conferir') {
    const ate = resto[0] || 'ensinar';
    if (!PASSOS.includes(ate)) return sair(`Passo desconhecido. Use: ${PASSOS.join(', ')}`, 2);
    const r = conferir(texto, raiz, ate);
    return r ? sair(`Parou em ${r.passo}:\n${r.erros.map((x) => `- ${x}`).join('\n')}`, 1) : sair(`Passou até ${ate}.`, 0);
  }
  const carimbar = (campo, valor) => {
    registrar(raiz, { tipo: 'carimbo', alvo: campo, motivo: valor });
    const t = readFileSync(arq, 'utf8'), re = new RegExp(`^- ${campo}:.*$`, 'm');
    if (!re.test(t)) { sair(`A ficha não tem a linha "- ${campo}:".`, 2); return false; }
    writeFileSync(arq, t.replace(re, () => `- ${campo}: ${valor}`));
    return true;
  };
  const agora = () => `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  if (cmd === 'revisar') {
    const [parecer, ...resumo] = resto;
    if (!['aprovada', 'volta'].includes(parecer) || !resumo.length) return sair('Uso: ficha.mjs revisar <nome> aprovada|volta <resumo>', 2);
    const c = impressao(raiz);
    if (!c) return sair('A revisão precisa de um repositório git.', 2);
    return carimbar('Revisão', `${parecer} em ${agora()} · código ${c} · ${resumo.join(' ').replace(/\s+/g, ' ')}`) && sair('Parecer carimbado na ficha.', 0);
  }
  const arquivos = new Map(), antes = impressao(raiz, arquivos);
  const mudanca = (durante) => {
    const depois = new Map(), codigo = impressao(raiz, depois);
    if (!codigo) return 'Não consegui conferir o código após a execução. Rode de novo.';
    if (antes === codigo) return '';
    const nomes = [...new Set([...arquivos.keys(), ...depois.keys()])].filter((n) => arquivos.get(n) !== depois.get(n));
    const exemplos = nomes.slice(0, 3).map((n) => arquivoDeSegredo(n) ? '[arquivo privado]' : esconderSegredos(JSON.stringify(n)));
    return `O código mudou durante ${durante}. Confira ${exemplos.join(', ')}${nomes.length > 3 ? ' e outros arquivos' : ''} e rode de novo.`;
  };
  if (!antes) return sair('A prova precisa de um repositório git.', 2);
  const inconclusiva = (campo, motivo) => carimbar(campo, `inconclusiva em ${agora()}`) && sair(motivo, 2);
  if (cmd === 'quebrar') {
    const i = resto.indexOf('--'), alvo = resto[0], teste = resto.slice(i + 1);
    if (i !== 1 || !teste.length) return sair('Uso: ficha.mjs quebrar <nome> <arquivo> -- <comando de teste>', 2);
    let r;
    try { r = quebrar(raiz, alvo, teste); } catch (erro) {
      if (erro instanceof AlvoInvalido) return sair(erro.message, 2);
      return inconclusiva('Quebra', erro.message);
    }
    const aviso = mudanca('a quebra');
    if (aviso) return inconclusiva('Quebra', aviso);
    r.passaram.forEach((x) => console.log(`- o teste não percebeu: ${x}`));
    return carimbar('Quebra', `${r.total - r.passaram.length} de ${r.total} percebidas em ${agora()} · código ${antes} · ${alvo}`)
      && sair(`${r.total - r.passaram.length} de ${r.total} quebras percebidas. O arquivo voltou ao que era.`, r.total && !r.passaram.length ? 0 : 1);
  }
  const comando = resto[0] === '--' ? resto.slice(1) : resto;
  if (!comando.length) return sair('Diga o comando: ficha.mjs rodar <nome> -- npm test', 2);
  const r = spawnSync(comando[0], comando.slice(1), { stdio: 'inherit', cwd: raiz });
  const aviso = mudanca('o teste');
  if (aviso) return inconclusiva('Testes', aviso);
  const ok = r.status === 0;
  const carimbo = `${ok ? 'passou' : 'falhou'} em ${agora()} · código ${antes} · \`${comando.join(' ')}\``;
  if (!carimbar('Testes', carimbo)) return;
  sair(ok ? 'Prova carimbada na ficha.' : 'O teste falhou; a falha foi carimbada na ficha.', ok ? 0 : 1);
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
