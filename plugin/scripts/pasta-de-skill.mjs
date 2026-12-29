// Diz o que uma linha de comando faz com a pasta de skills da IA: instala, traz de fora, copia para lá ou roda de lá.
// Só lê o texto e não decide nada: quem chama decide. Na dúvida, conta como gravação; só fica de fora a leitura que dá para reconhecer.
// Copyright 2026 H.Tech. Apache-2.0.
import { homedir } from 'node:os';
import { basename, dirname, join, sep } from 'node:path';
import { inteiro } from './comando.mjs';

const NO_LUGAR = /[\\/\s]\.(?:claude|agents|cursor|codex)[\\/]+(?:skills|plugins)(?=[\\/]|$)/i;
const A_PASTA_TODA = /[\\/]\.(?:claude|agents|cursor|codex)[\\/]*$/i; // abrir um pacote em .claude também põe skill lá
const DE_UMA_SKILL = /^(.*?[\\/]?\.(?:claude|agents|cursor|codex)[\\/](?:skills[\\/](?:synced[\\/][^\\/]+[\\/])?[^\\/]+|plugins[\\/]cache[\\/][^\\/]+[\\/][^\\/]+[\\/][^\\/]+))[\\/]/i;
// Instaladores conferidos em 12/2026: skills (Vercel), gh skill (GitHub), clawhub (OpenClaw), openskills, claude-code-templates e claude plugin.
const INSTALA = { skills: /^(add|a|install|i|use|sync|update|experimental_(install|sync))$/, 'add-skill': /./, clawhub: /^(install|update)$/, clawdhub: /^(install|update)$/, openskills: /^install$/, 'claude-code-templates': /./ };
const RODADOR = /^(node|deno|bun|tsx|ts-node|python[\d.]*|py|ruby|perl|php|(ba|z|da|k)?sh|source|\.|pwsh|powershell)$/, PREPARA = /^(npm|pnpm|yarn|make|pip3?|uv|cargo)$/;
const VEM_DE_FORA = /^(curl|wget|gh|(bsd|g)?tar|unzip|7z[arz]?|ssh|scp|sftp|nc|ncat|socat|aria2c|https?|xh)$/;
const OUTROS = /^(aria2c|axel|lftp|sftp|ftp|https?|xh|start-bitstransfer|unrar|unar|cpio|pax)$/;
/** Copiadores, com as letras de opção que levam valor. */
const COPIA = { cp: 'tS', mv: 'tS', ln: 'tS', install: 'mogtS', rsync: 'efTBM', scp: 'iPFloScJD', ditto: '', robocopy: '', xcopy: '', copy: '', move: '' };
const PS_COM_VALOR = /^-(erroraction|ea|warningaction|wa|filter|include|exclude|credential)$/i;

const nome = (x = '') => x.split(/[\\/]/).at(-1).replace(/\.(exe|cmd|bat)$/i, '').toLowerCase();
const fim = (url = '') => ((url.includes('://') ? url.split(/[?#]/)[0] : url).split(/[\\/:]/).filter(Boolean).at(-1) ?? '').replace(/\.git$/, '');

/** Separa opção, valor e palavra solta. "curtas" e "longas" são as que levam valor; a letra pode vir colada nele. */
function opcoes(a, curtas = '', longas = '') {
  const valores = [], marcas = new Set(), nomes = new Set(longas.split(' ')); let soltos = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x === '--') { soltos = soltos.concat(a.slice(i + 1)); break; }
    if (/^-dest[a-z]*$/i.test(x)) valores.push(['target-directory', a[++i]]); // PowerShell
    else if (PS_COM_VALOR.test(x)) i++;
    else if (/^--./.test(x)) { const k = x.indexOf('='), n = x.slice(2, k < 0 ? undefined : k); marcas.add(n); if (k > 0) valores.push([n, x.slice(k + 1)]); else if (nomes.has(n)) valores.push([n, a[++i] ?? '']); }
    else if (/^-./.test(x)) for (let k = 1; k < x.length; k++) { marcas.add(x[k]); if (curtas.includes(x[k])) { valores.push([x[k], x.slice(k + 1) || (a[++i] ?? '')]); break; } }
    else soltos.push(x);
  }
  const todos = (...n) => valores.filter(([k]) => n.includes(k)).map(([, v]) => v);
  return { soltos, todos, um: (...n) => todos(...n).at(-1), tem: (...n) => n.some((k) => marcas.has(k)) };
}
const DO_TAR = 'fCbTXIKNVgF';
/** tar xzfC a.tgz pasta quer dizer tar -x -z -f a.tgz -C pasta. */
const tarAntigo = ([l = '', ...r]) => { const v = []; for (const c of l) { v.push(`-${c}`); if (DO_TAR.includes(c)) v.push(r.shift()); } return v.concat(r); };

/** O git sem as opções gerais: o que ele faz, com o quê e em que pasta. */
function doGit(a, em) {
  let i = 0, base = em('.');
  for (; a[i]?.startsWith('-'); i++) if (/^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(a[i])) { if (a[i] === '-C') base = em(a[i + 1] ?? '.', base); i++; }
  return { sub: a[i], r: a.slice(i + 1), base };
}
/** Traz para a pasta o que está no servidor: pull, ou checkout do que um fetch acabou de buscar. */
const atualiza = (sub, r, buscou) => sub === 'pull' || (sub === 'submodule' && r[0] === 'update') || (/^(checkout|switch|merge|reset|rebase|restore)$/.test(sub) && (buscou || r.some((x) => /^(--source=|-s)?(FETCH_HEAD|origin|upstream)(\/|$)/.test(x))));

/** Lugares onde o comando grava o que vem de fora. Lista vazia: ele não traz nada, ou só lê. */
function destinos(prog, a, em, buscou) {
  if (/^(bsd|g)?tar$/.test(prog)) {
    const o = opcoes(a[0]?.startsWith('-') ? a : tarAntigo(a), DO_TAR, 'file directory cd exclude exclude-from files-from transform strip-components owner group mode');
    if (!o.tem('x', 'extract', 'get')) return o.tem('c', 't', 'r', 'u', 'd', 'A', 'create', 'list', 'append', 'update', 'diff', 'compare', 'delete', 'version', 'help') ? [] : a.map((x) => em(x));
    if (o.tem('O', 'to-stdout')) return [];
    const base = em(o.um('C', 'directory', 'cd') ?? '.');
    return [base, ...[...o.todos('one-top-level'), ...o.soltos].map((x) => em(x, base))];
  }
  if (prog === 'unzip') { const o = opcoes(a, 'dPx'), base = em(o.um('d') ?? '.'); return o.tem(...'ltvpzZc') ? [] : [base, ...o.soltos.slice(1).map((x) => em(x, base))]; }
  if (/^7z[arz]?$/.test(prog)) return /^[xe]$/.test(a.find((x) => !x.startsWith('-'))) && !a.includes('-so') ? [em(a.findLast((x) => /^-o./.test(x))?.slice(2) ?? '.')] : [];
  if (prog === 'curl') {
    const o = opcoes(a, 'AbcCdDeEFHKmoPQrtTuUwxXyYz', 'output output-dir'), base = em(o.um('output-dir') ?? '.');
    return [...o.todos('o', 'output').filter((x) => x !== '-').map((x) => em(x, base)), ...(o.tem('O', 'remote-name', 'remote-name-all') ? o.soltos.map((x) => em(fim(x), base)) : [])];
  }
  if (prog === 'wget') {
    const o = opcoes(a, 'OPoaieTtUwQBlARDIX', 'output-document directory-prefix'), arq = o.um('O', 'output-document'), base = em(o.um('P', 'directory-prefix') ?? '.');
    if (arq === '-' || o.tem('spider')) return [];
    return arq !== undefined ? [em(arq)] : [...o.soltos.map((x) => em(fim(x), base)), ...(o.tem('i', 'input-file') ? [base] : [])];
  }
  if (prog === 'git') {
    const { sub, r, base } = doGit(a, em), k = r.indexOf('add');
    if (atualiza(sub, r, buscou)) return [base, ...opcoes(r, 'mxXsS', 'message exec strategy strategy-option source').soltos.map((x) => em(x, base))];
    if (sub === 'subtree') return opcoes(r, 'Pm', 'prefix message').todos('P', 'prefix').map((x) => em(x, base));
    const o = sub === 'clone' ? opcoes(r, 'bocju', 'branch origin config depth filter bundle-uri reference reference-if-able separate-git-dir template upload-pack jobs server-option shallow-since shallow-exclude') : sub === 'submodule' && k >= 0 ? opcoes(r.slice(k + 1), 'b', 'branch name reference depth') : null;
    return o ? (o.soltos.length > 1 ? o.soltos.slice(1) : [fim(o.soltos[0])]).map((x) => em(x, base)) : [];
  }
  if (prog === 'gh') {
    const r = a.includes('--') ? a.slice(0, a.indexOf('--')) : a, o = opcoes(r.slice(2), 'uDOpRnA', 'upstream-remote-name dir output pattern repo name archive');
    if (/^(repo|gist)$/.test(r[0]) && r[1] === 'clone') return [em(o.soltos[1] ?? fim(o.soltos[0]))];
    return /^(release|run)$/.test(r[0]) && r[1] === 'download' && o.um('O', 'output') !== '-' ? [em(o.um('O', 'output') ?? o.um('D', 'dir') ?? '.')] : [];
  }
  if (/^(degit|tiged|giget|gitpick)$/.test(prog)) return [em(opcoes(a).soltos[1] ?? '.')];
  if (/^(python[\d.]*|py)$/.test(prog)) return a[0] === '-m' && /^(zip|tar)file$/.test(a[1]) && /^(-e|--extract)$/.test(a[2]) ? [em(a[4] ?? '.')] : [];
  if (prog === 'expand-archive') { const o = opcoes(a); return [em(o.um('target-directory') ?? o.soltos[1] ?? '.')]; }
  if (prog === 'ditto' && opcoes(a).tem('x')) return [em(a.at(-1))];
  if (prog === 'rclone') return a.slice(-1).map((x) => em(x));
  return OUTROS.test(prog) ? a.map((x) => em(x.replace(/^--?[\w-]+[=:]/, ''))) : [];
}
/** A pasta de verdade por trás de um caminho com curinga. */
const semCuringa = (x) => { const i = x.search(/[*?[{]/); return i < 0 || x.startsWith('{}') ? x : x.slice(0, Math.max(x.lastIndexOf('/', i), x.lastIndexOf('\\', i)) + 1); };

/** Cópia e download escritos num programa: python3 -c, node -e ou o texto entregue por <<. Variável vale pelo que recebeu ali mesmo. */
const NO_CODIGO = /[\\/'"`\s]\.(?:claude|agents|cursor|codex)(?:[\\/]+|['"]\s*[,/]\s*['"])(?:skills|plugins)(?=[\\/'"`])/i;
const CHAMADA = /\b(?:copytree|copy2?|copyfile|move|cpSync|cp|copyFileSync|renameSync|symlink(?:Sync)?|extractall|unpack_archive)\s*\(/g, ARGUMENTO = /^\s*((?:[^,()'"`]|'[^'\n]*'|"[^"\n]*"|`[^`]*`|\((?:[^()]|\([^()]*\))*\))*),?/;
function doPrograma(codigo, em) {
  if (!NO_CODIGO.test(codigo)) return [];
  if (/\b(?:urlopen|urlretrieve|requests\.\w+|httpx\.\w+|fetch|https?\.get)\s*\(/.test(codigo) && /\bwrite|urlretrieve|['"][wa]b?['"]/.test(codigo)) return [{ tipo: 'traz', em: em('.') }];
  const vars = new Map(); for (const [, v, valor] of codigo.matchAll(/(?:^|[\n;]|\b(?:const|let|var)[ \t])[ \t]*([A-Za-z_]\w*)[ \t]*=([^\n;]*)/g)) if (!vars.has(v)) vars.set(v, valor);
  const vale = (x) => { const v = x.match(/^\s*([A-Za-z_]\w*)\s*$/)?.[1]; return v ? vars.get(v) ?? '' : x; };
  return [...codigo.matchAll(CHAMADA)].slice(0, 50).flatMap((m) => {
    let resto = codigo.slice(m.index + m[0].length, m.index + 1000); const args = [0, 1].map(() => { const x = resto.match(ARGUMENTO); resto = resto.slice(x[0].length); return vale(x[1]); });
    if (/^(extractall|unpack)/.test(m[0])) return args.some((x) => NO_CODIGO.test(x)) ? [{ tipo: 'traz', em: em('.') }] : [];
    if (!NO_CODIGO.test(args[1])) return [];
    const escrito = args[0].match(/(['"`])(.*?)\1/)?.[2] ?? '$(...)'; return [{ tipo: 'copia', origem: em(semCuringa(escrito)), escrito, para: em('.') }];
  });
}

const ABRE = /^((bsd|g)?tar|unzip|7z[arz]?)$/, DO_DISCO = /^(\.{1,2}([\\/]|$)|[\\/~]|[A-Za-z]:[\\/]|file:)/, DE_FORA = ['rede', 'pasta', 'pacote'];
const fora = (marcas) => DE_FORA.some((m) => marcas.has(m));
/** O que um comando busca e onde deixa, para "seguir" ligar um passo ao outro. "sai" é a marca do que ele imprime; "onde", o que ele grava: [caminho, marcas, é pasta].
 *  "rede" é arquivo baixado; "pasta", código clonado ou pacote baixado e aberto; "solta", o mesmo, aberto por cima da pasta atual; "pacote", o que já estava no disco; "daqui", o que ele mesmo cria. */
export function traz(p, { aqui, cwd, casa, entra, vem, rastro }) {
  const prog = nome(p[0]), a = p.slice(1), em = (x, base = aqui) => inteiro(x, base, casa), soltos = a.filter((x) => !x.startsWith('-'));
  const porCima = (x) => `${cwd}${sep}`.startsWith(x.endsWith(sep) ? x : x + sep), pastas = (l, marca) => l.map((x) => [x, [porCima(x) ? 'solta' : marca], true]);
  if (/^(echo|printf)$/.test(prog)) return { sai: { texto: soltos.join(' ').replace(/\\n/g, '\n') } };
  if (prog === 'cat') return { sai: { leu: soltos.filter((x) => x !== '$(...)'), aqui } };
  if (/^(cp|mv|ln|install|rsync)$/.test(prog) && soltos.length > 1) { // cópia leva a marca junto
    const para = em(soltos.at(-1)); return { onde: soltos.slice(0, -1).flatMap((x) => { const m = rastro.de(em(x)), pasta = fora(m) && !m.has('rede'); return [[join(para, basename(x)), m, pasta], ...(porCima(para) ? [] : [[para, m, pasta]])]; }) };
  }
  const cria = `${prog} ${a.join(' ')}`.match(/^(virtualenv|uv venv|(?:python[\d.]*|py) -m (?:venv|virtualenv))(?= |$)/); // o ambiente do Python, com o interpretador que já é da máquina
  if (cria) return { onde: [[em(a.slice(cria[1].split(' ').length - 1).findLast((x) => !x.startsWith('-')) ?? '.venv'), ['daqui'], true]] };
  if (prog === 'git') { const { sub, r } = doGit(a, em); return sub === 'clone' && !DO_DISCO.test(r.find((x) => !x.startsWith('-'))) ? { onde: pastas(destinos(prog, a, em), 'pasta') } : null; }
  if (!VEM_DE_FORA.test(prog)) return null;
  const onde = destinos(prog, a, em);
  if (ABRE.test(prog)) { const baixado = ['rede', 'pasta'].some((m) => vem.has(m) || entra.has(m)); return { sai: 'pacote', onde: baixado ? pastas(onde, 'pasta') : onde.filter((x) => !porCima(x)).map((x) => [x, ['pacote'], true]) }; }
  if (prog === 'gh') return { sai: 'rede', onde: pastas(onde, 'pasta') };
  return { sai: 'rede', onde: onde.map((x) => [x, ['rede']]) };
}

/** O que os passos fazem com skill, em ordem. Tipos: instala, plugin, traz (com "em"), copia (com "origem" e "para"; "chegou" quando a origem veio nesta mesma linha) e roda (com "pasta"). */
export function lerSkills(passos, casa = homedir()) {
  const buscou = passos.some(({ p }) => p[0] === 'git' && p.includes('fetch')), fatos = [];
  for (const { p, aqui, entra, vem } of passos) {
    const em = (x, base = aqui) => inteiro(x, base, casa), copia = (x, para, base = aqui) => fatos.push({ tipo: 'copia', origem: em(semCuringa(x), base), escrito: x, para, chegou: fora(vem) || [...vem].some((m) => m.leu) });
    let c = [nome(p[0]), ...p.slice(1)];
    if (/^(npx|bunx|pnpx)$/.test(c[0]) || (/^(pnpm|yarn)$/.test(c[0]) && c[1] === 'dlx') || (c[0] === 'npm' && c[1] === 'exec') || (c[0] === 'bun' && c[1] === 'x')) { c = c.slice(/x$/.test(c[0]) ? 1 : 2); while (c[0]?.startsWith('-')) c = c.slice(/^(-p|--package)$/.test(c[0]) ? 2 : 1); }
    const pacote = (c[0] || '').replace(/(?<=.)@.*$/, ''), prog = nome(pacote), a = c.slice(1), soltos = a.filter((x) => !x.startsWith('-'));
    if ((Object.hasOwn(INSTALA, pacote) && INSTALA[pacote].test(soltos[0] || '')) || (pacote === 'gh' && /^skills?$/.test(a[0]) && /^(install|update)$/.test(a[1]))) fatos.push({ tipo: 'instala' });
    else if (pacote === 'claude' && /^plugins?$/.test(a[0]) && (/^(install|i|update)$/.test(soltos[1]) || (soltos[1] === 'marketplace' && soltos[2] === 'add'))) fatos.push({ tipo: 'plugin', p: c, aqui });
    const g = prog === 'git' ? doGit(a, em) : null, velho = !!g && atualiza(g.sub, g.r, buscou);
    const sai = p[0] === '>' || prog === 'tee' ? soltos : prog === 'dd' ? a.filter((x) => x.startsWith('of=')).map((x) => x.slice(3)) : null;
    const para = (!sai ? destinos(prog, a, em, buscou) : fora(entra) || fora(vem) ? sai.map((x) => em(x)) : []).find((x) => NO_LUGAR.test(x) || (!velho && A_PASTA_TODA.test(x)));
    if (para !== undefined) fatos.push({ tipo: 'traz', em: para, atualiza: velho });
    const cai = sai?.map((x) => em(x)).find((x) => NO_LUGAR.test(x)), lidos = a.filter((x) => x.startsWith('if=')).map((x) => ({ leu: [x.slice(3)], aqui })); if (cai) for (const m of [...entra, ...lidos]) for (const x of m.leu ?? []) copia(x, cai, m.aqui); // cat a | sed … > b também é cópia
    const alvoDoAtalho = prog === 'tee' ? a[a.findIndex((x) => /^-target$/i.test(x)) + 1 || a.length] : undefined; // PowerShell: New-Item -ItemType SymbolicLink
    if (alvoDoAtalho && soltos.some((x) => NO_LUGAR.test(em(x)))) copia(alvoDoAtalho, em('.'));
    if (Object.hasOwn(COPIA, prog)) {
      const o = opcoes(a, COPIA[prog], 'target-directory suffix exclude include exclude-from include-from files-from rsh filter mode owner group log-file'), s = /^(robo|x)?copy$|^move$/.test(prog) ? o.soltos.filter((x) => !/^\/[a-z-]{1,8}(:\S*)?$/i.test(x)) : o.soltos, alvo = o.um('t', 'target-directory'), vai = alvo ?? (prog === 'robocopy' ? s[1] : s.at(-1)) ?? '', onde = em(vai);
      const longe = /^(rsync|scp)$/.test(prog) && /^[^/\\]{2,}:/.test(vai); // host:/pasta mora em outra máquina
      const fontes = prog === 'robocopy' ? s.slice(0, 1) : alvo === undefined ? s.slice(0, -1) : s.length ? s : ['$(...)']; // cp -t pasta, sem origem: a lista vem do xargs
      const base = prog === 'ln' && o.tem('s', 'symbolic') ? (/[\\/]$/.test(vai) || /[\\/](skills|plugins)$/i.test(onde) ? onde : dirname(onde)) : aqui; // atalho relativo conta da pasta dele
      if (!longe && !(prog === 'install' && o.tem('d')) && !(prog === 'ditto' && o.tem('x'))) for (const x of fontes) {
        const de = semCuringa(x), cai = join(onde, nome(de)), daqui = /^\{\}|\$/.test(x) ? aqui : base;
        if (NO_LUGAR.test(onde)) copia(x, onde, daqui); else if (NO_LUGAR.test(cai) || A_PASTA_TODA.test(cai)) copia(x, cai, daqui);
      }
    }
    const dentro = `${aqui}/`.match(DE_UMA_SKILL), roda = RODADOR.test(prog), pastas = new Set([...(/[\\/]/.test(p[0]) ? [p[0]] : []), ...(roda ? soltos : [])].map((x) => em(x).match(DE_UMA_SKILL)?.[1]).filter(Boolean));
    if (dentro && (roda || PREPARA.test(prog))) pastas.add(dentro[1]);
    for (const pasta of pastas) fatos.push({ tipo: 'roda', pasta });
    if (roda) a.forEach((x, k) => { if (/^(-c|-e|-pe?|--eval)$/.test(x)) fatos.push(...doPrograma(a[k + 1], em)); });
  }
  return fatos;
}
/** O mesmo, para o pedido inteiro lido por "lerComando", com os programas entregues por <<. */
export function lerPedido({ linha, cwd, rodam, programas, passos, fim: onde }, casa = homedir()) {
  if (!/skill|plugin|claw|code-templates|\.(claude|agents|cursor|codex)\b/i.test([linha, ...rodam, ...programas].join('\n')) && !NO_LUGAR.test(cwd)) return [];
  return [...lerSkills(passos, casa), ...programas.flatMap((x) => doPrograma(x, (y) => inteiro(y, onde, casa)))];
}

const MORA = /^[\\/]\.(?:claude|agents|cursor|codex)(?:[\\/]*$|[\\/]+(?:skills|plugins)(?:[\\/]|$))/i;
const nela = (p, base) => p.startsWith(base) && MORA.test(p.slice(base.length));
/** A skill já está instalada para esta pessoa, ou só muda de lugar dentro do projeto: a cópia não traz nada de novo. */
export const jaEraDaqui = ({ origem, para }, raiz, casa = homedir()) => nela(origem, casa) || (nela(origem, raiz) && nela(para, raiz));
