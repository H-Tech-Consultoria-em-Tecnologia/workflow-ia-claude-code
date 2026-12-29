#!/usr/bin/env node
// Guarda: lê o pedido da IA antes de ele rodar e decide entre deixar, perguntar e barrar.
// Copyright 2026 H.Tech. Apache-2.0. Se a própria guarda falhar, o comando não roda (onFailure: block).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { instaladas, olhar } from '../scripts/alfandega.mjs';
import { marca, pareceFrase, passar } from '../scripts/portao.mjs';
import { inteiro, lerComando, noDisco, porDentroDe, Rastro, rodaAEntrada, rodaODeDentro, separar, tirarTextos } from '../scripts/comando.mjs';
import { jaEraDaqui, lerPedido, traz } from '../scripts/pasta-de-skill.mjs';
import { conectorSensivel, tocaProducao } from '../scripts/producao.mjs';
import { dePowerShell, palavras } from '../scripts/powershell.mjs';
import { acharSegredos, arquivoDeSegredo } from '../scripts/segredos.mjs';
import { drift } from '../scripts/skills.mjs';
import { ligado } from '../scripts/sozinho.mjs';
import { acharRaiz, participa, principalDe, registrar } from '../scripts/trilha.mjs';

export { separar, tirarTextos };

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

const golpe = (o) => o.graves.slice(0, 3).map((a) => `${a.arquivo} ${a.motivo}`).join('; ');
const DIRETO = 'Isto põe skill de fora direto no lugar onde a IA a usa. Baixe para uma pasta separada, passe na alfândega e só depois copie.';
/** Instalar, copiar ou rodar skill de fora. "lido" vem de lerComando; "conferir" olha a pasta com a alfândega e devolve os sinais graves, ou só de quem ela é. */
export function skillDeFora(lido, { raiz = lido.cwd, conferir }) {
  return lerPedido(lido).map((f) => {
    if (f.tipo === 'instala' || f.tipo === 'plugin') return perguntar('Isto instala skill ou plugin de fora, que passa a rodar com o seu acesso. Antes, baixe para uma pasta separada e passe na alfândega (skill "alfandega"). Estrela e número de instalações não provam nada.');
    if (f.tipo === 'traz') return f.atualiza && conferir(f.em, true)?.doProjeto ? null : perguntar(DIRETO); // git pull no próprio projeto não traz skill de fora
    if (f.tipo === 'copia' && jaEraDaqui(f, raiz)) return null;
    const o = f.chegou ? null : conferir(f.origem || f.pasta); // o que chega nesta mesma linha ainda não é o que está no disco
    if (f.tipo === 'roda') return o?.graves.length ? portao(`Este programa mora numa skill com sinal de golpe: ${golpe(o)}.`) : null;
    if (!o) return perguntar(`Não consegui ver a origem "${f.escrito.slice(0, 80)}", que vai virar skill. Ela ainda não existe, não me deixa ler ou tem variável no caminho. Baixe num comando, passe na alfândega e copie em outro.`);
    if (o.graves.length) return portao(`Esta pasta tem sinal de golpe: ${golpe(o)}.`);
    if (o.parou) return perguntar('Esta pasta é grande demais para conferir agora, e vai virar skill. Copie só a pasta da skill, ou passe a alfândega nela antes.');
    return o.deFora ? perguntar(`Esta pasta vem de fora do projeto e vai virar skill. A alfândega não achou sinal grave${o.roda ? ', mas ela traz programa' : ''}. A pessoa leu o que ela faz?`) : null;
  }).filter(Boolean);
}

export function regrasDoProjeto(regras, onde, texto) {
  for (const r of Array.isArray(regras) ? regras : []) {
    if (!r?.[onde]) continue;
    try { if (new RegExp(r[onde], 'i').test(texto)) return ({ barrar, liberar: portao }[r.acao] || perguntar)(`${r.motivo || 'Regra deste projeto.'} (regra do projeto)`); } catch { /* expressão inválida não trava o trabalho */ }
  }
  return null;
}

const escreveArquivo = (linha, sai = /(^|[^0-9&])>{1,2}\s*["']?[^&\s>]*(\.workflow-ia|frentes(?![\w-])|\.claude\/settings)/.test(linha), entra = /\bcd\s+\S*(\.workflow-ia|frentes)/.test(linha)) => (p) => sai
  || /^(tee|rm|mv|cp|truncate|dd|install|ln|chmod|patch|unlink|shred|rsync)$/.test(p[0]) && (p.some((x) => /\.workflow-ia|frentes(?![\w-])|\.claude\/settings/.test(x)) || entra)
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

const BAIXOU = 'Este comando baixa código da internet e roda sem ninguém ler.';
/** Baixar e já rodar: curl … | sudo -E bash, sh -c "$(curl …)", curl -o i.sh … && bash i.sh. Clonar ou abrir um pacote e já rodar o que veio nele é pergunta.
 *  "existe" diz se o arquivo já está no disco; o que ainda vai chegar, ninguém leu. */
export function baixaERoda({ linha, passos }, existe) {
  const solta = linha.replace(/\\\n/g, ' ').replace(/\|\s*\n\s*/g, '| '); // o | no fim da linha continua na de baixo
  if (/\b(ba|z)?sh\s+<\(\s*(curl|wget)/.test(solta) || solta.split(/[;&\n]/).some((t) => { const i = t.search(/\b(curl|wget)\b/); return /\|\s*(sudo\s+)?(ba|z|da)?sh\b/.test(t.slice(i)); })) return portao(BAIXOU);
  let pergunta = null;
  for (const { p, entra, dentro, codigos } of passos) {
    const semArquivo = [...(rodaAEntrada(p) ? entra : []), ...(rodaODeDentro(p) ? dentro : [])];
    if (semArquivo.includes('rede') || codigos.some(([, m]) => m.has('rede'))) return portao(BAIXOU);
    if (semArquivo.includes('pasta') || codigos.some(([onde, m]) => (m.has('pasta') || (m.has('solta') && !onde.includes('$'))) && !existe(onde))) pergunta = perguntar('Este comando traz código de fora e já roda um programa dele, sem ninguém ler. Baixe num comando, olhe o que vai rodar e rode em outro.');
  }
  return pergunta;
}

export function julgarComando(inteira, { git = () => '', lerNovo = () => '', merge = 'barrar', regras = [], conhecidos = '', hostsDeTeste = [], seguros = [], conferir = () => null, existe = () => true, cwd = process.cwd(), raiz = cwd, fundo = 0, rastro = new Rastro(), vistos = new Set() } = {}) {
  const lido = lerComando(inteira, cwd, { traz, rastro }), { linha, rodam, programas, passos } = lido, doDisco = lerNovo;
  lerNovo = noDisco(doDisco, cwd);
  const cmds = [...separar(linha), ...rodam.flatMap((x) => separar(x))];
  const resto = { git, merge, regras, conhecidos, hostsDeTeste, seguros, conferir, existe, raiz, rastro, vistos, fundo: fundo + 1 };
  const achados = [], escreve = () => [...cmds, []].some(escreveArquivo(linha)); // o comando vazio é o "> arquivo" sozinho, que apaga o que havia
  const vaiAdicionar = cmds.some((p) => p[0] === 'git' && semGlobais(p)[0] === 'add');
  const baixou = baixaERoda(lido, existe);
  if (baixou) achados.push(baixou);
  if (cmds.some((p) => p.some((x) => /pessoa\.mjs$/.test(x)) || (/^(claude|crontab|at)$/.test(p[0]) && pareceFrase(p.join(' ')))) || (pareceFrase(linha) && /pessoa\.mjs|\bclaude\b/.test(linha))) achados.push(barrar('Só a pessoa escreve a frase do portão, no teclado dela.'));
  if (/[\s'"=/>](\.workflow-ia|\*?frentes)(?![\w.-])/.test(linha) && escreve()) achados.push(barrar('A ficha e a trilha não mudam por comando de shell. Use a edição normal na ficha; carimbo, só pelos scripts do fluxo.'));
  if (/\.claude\/settings[^\s'"]*\.json/.test(linha) && escreve()) achados.push(portao('Este comando mexe na configuração que liga as guardas.'));
  if (programas.some((x) => /frentes\/|\.workflow-ia\b/.test(x) && /['"][wax]\+?b?['"]|write|unlink|remove|rename|rmSync|appendFile/.test(x))) achados.push(barrar('A ficha e a trilha não mudam por programa. Use a edição normal na ficha; carimbo, só pelos scripts do fluxo.'));
  if (fundo < 4) for (const { texto, aqui, cru } of porDentroDe(passos, rastro, doDisco, rodam)) {
    const chave = `${aqui}\0${texto}`; if (vistos.has(chave)) continue; vistos.add(chave); // roteiro que chama a si mesmo se lê uma vez
    const r = julgarComando(texto, { ...resto, lerNovo: noDisco(doDisco, aqui), cwd: aqui });
    if (r) achados.push({ ...r, motivo: `${r.motivo} (dentro de "${cru.slice(0, 3).join(' ')}")` });
  }
  for (const p of cmds) if (fundo < 4 && /^(pwsh|powershell)(\.exe)?$/i.test(p[0])) {
    const i = p.findIndex((x) => /^-c(ommand)?$/i.test(x)), r = julgarPowerShell(p.slice(i + 1).join(' '), { ...resto, lerNovo, cwd });
    if (r) achados.push(r);
  }
  achados.push(...skillDeFora(lido, { raiz, conferir }));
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
  if (/\b(iex|invoke-expression)\b/i.test(c) && /\b(iwr|irm|invoke-webrequest|invoke-restmethod|curl|wget)\b|download(string|file)/i.test(c)) achados.push(portao(BAIXOU));
  if (/downloadfile|extracttodirectory/i.test(c) && /\.(claude|agents|cursor|codex)[\\/]+(skills|plugins)/i.test(c)) achados.push(perguntar(DIRETO));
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

/** O repositório em que a pasta está: o primeiro .git, dela para cima. */
const repoDe = (p) => { for (let d = p; ; d = dirname(d)) { if (existsSync(join(d, '.git'))) return d; if (dirname(d) === d) return null; } };
/** Olha a pasta, ou o arquivo, agora, e não quando chegou: o golpe costuma entrar limpo e mudar depois. Nulo: não existe, ou não dá para ler.
 *  Com "soDono", diz só de quem é o repositório em que ela está, ou vai estar. */
function conferirPasta(nome, cwd, raiz, ate, soDono) {
  let real = inteiro(nome, cwd), r; if (soDono) while (!existsSync(real) && dirname(real) !== real) real = dirname(real);
  try { real = realpathSync(real); r = soDono ? { achados: [], sozinho: [] } : olhar(real, { ate }); } catch { return null; }
  const nela = (b) => { try { return (real + sep).startsWith(realpathSync(b) + sep); } catch { return false; } }, igual = (a, b) => { try { return realpathSync(a) === realpathSync(b); } catch { return false; } };
  const repo = repoDe(real), baixado = /[\\/](node_modules|site-packages|vendor)[\\/]/.test(real); // o que foi baixado para dentro do projeto continua sendo de fora
  const doProjeto = !baixado && (repo ? igual(principalDe(repo), principalDe(raiz)) : participa(raiz) && nela(raiz));
  return { graves: r.achados.filter((a) => a.nivel === 'barra'), parou: r.parou, roda: r.comCodigo > 0 || r.sozinho.length > 0, doProjeto, deFora: !doProjeto && !['.claude', '.agents', '.cursor', '.codex'].some((d) => ['skills', 'plugins'].some((x) => nela(join(homedir(), d, x)))) };
}
function ondeMora(skill, raiz) {
  const [dono, nome] = skill.includes(':') ? skill.split(':') : [null, skill];
  if (!/^[\w.-]+$/.test(nome)) return [];
  if (dono) return instaladas(null).filter((x) => x.nome.startsWith(`plugin: ${dono}@`)).map((x) => join(x.pasta, 'skills', nome));
  return [join(raiz, '.claude', 'skills', nome), ...instaladas(null).filter((x) => basename(x.pasta) === nome).map((x) => x.pasta)];
}

export function julgarPedido(e, raiz, ate = performance.now() + 4000) { // o gancho tem 10 segundos; a conferência de pasta para em 4
  const t = e.tool_input || {}, nome = e.tool_name || '', cwd = e.cwd || process.cwd();
  let config = {};
  const pc = join(raiz, '.workflow-ia.json');
  if (existsSync(pc)) config = JSON.parse(readFileSync(pc, 'utf8')) || {};
  if (['Bash', 'PowerShell', 'Monitor'].includes(nome) && typeof t.command === 'string') {
    const git = (...a) => { try { return execFileSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
    const lerNovo = (n) => { try { const p = resolve(cwd, n); return statSync(p).size < 1 << 20 ? readFileSync(p, 'utf8') : ''; } catch { return ''; } };
    const vistas = new Map(), conhecidos = ['package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod', 'Gemfile', 'composer.json'].map(lerNovo).join('\n');
    return (nome === 'PowerShell' ? julgarPowerShell : julgarComando)(t.command, { git, lerNovo, conhecidos, conferir: (x, soDono) => { const k = `${soDono}:${x}`; return vistas.get(k) ?? vistas.set(k, conferirPasta(x, cwd, raiz, ate, soDono)).get(k); }, existe: existsSync, cwd, raiz, merge: config.merge, regras: config.regras, hostsDeTeste: config.hostsDeTeste, seguros: config.seguros });
  }
  if (nome === 'Read') return arquivoDeSegredo(t.file_path || '') ? barrar('Este arquivo guarda segredo, e o que a IA lê sai desta máquina. Peça à pessoa só o nome da variável.') : null;
  if (nome === 'Skill') {
    const d = drift(raiz).find((x) => x.nome === t.skill), ruim = ondeMora(String(t.skill), raiz).map((p) => conferirPasta(p, cwd, raiz, ate)).find((o) => o?.graves.length);
    const sinal = ruim ? `A skill "${t.skill}" tem sinal de golpe: ${golpe(ruim)}.` : '';
    if (d?.estado === 'mudou depois da aprovação') return barrar([`A skill "${t.skill}" mudou depois que a pessoa aprovou.`, sinal, `Mostre a diferença, rode os casos e peça a frase: aprovo skill ${t.skill} como <nome dela>.`].filter(Boolean).join(' '));
    return sinal ? portao(sinal) : null;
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
