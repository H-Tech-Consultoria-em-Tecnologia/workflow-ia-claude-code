// Lê uma linha de shell sem rodar nada: tira o texto entregue por <<, separa os comandos e diz em que pasta cada um roda.
// Copyright 2026 H.Tech. Apache-2.0.
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';

const MARCA = /(?<!<)<<(-?)[ \t]*(?:\\([\w.-]+)|(["'])([^"'\n]+)\3|([A-Za-z_][\w.-]*))/g;
const NO_SHELL = /(^|[\s;|&(/])(ba|z|da|k)?sh(\s+-\S*|\s+\/dev\/stdin)*(\s+-s\s[^|;&<]{0,200})?\s*<</, NO_PROGRAMA = /\b(python3?|node|deno|bun|perl|ruby|php)\b/;
const semTab = (l) => l.replace(/^\t+/, '');
/** Tira do comando os textos entregues por <<. Devolve o que sobra, os textos, os que um shell roda e os que são programa.
 *  No lugar de cada marca fica "< /dev/null/N", e N é a posição do texto. Marca sem a linha do fim não é texto entregue, como em 1<<n. */
export function tirarTextos(linha) {
  const textos = [], rodam = [], programas = [], fora = [], linhas = linha.split('\n'), ultima = new Map(), ultimaSemTab = new Map();
  linhas.forEach((l, i) => { ultima.set(l, i); ultimaSemTab.set(semTab(l), i); });
  for (let i = 0; i < linhas.length; i++) {
    let l = linhas[i]; const marcas = [];
    while (l.includes('<<') && /[^\\](\\\\)*\\$/.test(l) && i + 1 < linhas.length) l = l.slice(0, -1) + linhas[++i]; // o texto só começa depois da linha inteira
    const daqui = i;
    fora.push(l.replace(MARCA, (m, tab, a, _, b, c) => {
      const fim = a ?? b ?? c; if (!((tab ? ultimaSemTab : ultima).get(fim) > daqui)) return m;
      marcas.push([tab, c === undefined, fim]); return ` < /dev/null/${textos.length + marcas.length - 1} `;
    }));
    for (const [tab, citado, fim] of marcas) {
      const corpo = [];
      for (i++; i < linhas.length && (tab ? semTab(linhas[i]) : linhas[i]) !== fim; i++) corpo.push(linhas[i]);
      const texto = corpo.join('\n'); textos.push({ texto });
      if (NO_SHELL.test(l)) rodam.push(texto);
      else if (!citado) rodam.push(...[...texto.matchAll(/\$\(([^()]*)\)|`([^`]*)`/g)].map((m) => m[1] ?? m[2]));
      if (NO_PROGRAMA.test(l)) programas.push(texto);
    }
  }
  return { resto: fora.join('\n'), textos, rodam, programas };
}

const DA_VALOR = /^[A-Za-z_]\w*=/, DO_SISTEMA = /^\/(?:usr\/(?:local\/)?|opt\/homebrew\/)?s?bin\/(?=[\w+-]+(?:\.\d+)*$)/, E_SHELL = /^(ba|z|da)?sh$/;
/** Quem só abre outro comando, com as letras de opção que levam valor: sudo -u ana cp, xargs -I {} cp. */
const ANTES = { sudo: 'aCcDghpRrTtUu', doas: 'Cu', env: 'CPSu', timeout: 'ks', nice: 'n', ionice: 'cnp', time: 'fo', stdbuf: 'eio', xargs: 'adEIJLnPRSs', exec: 'a', command: '', nohup: '', setsid: '', then: '', do: '', else: '', elif: '', if: '', while: '', until: '', '!': '', '{': '' };
const LONGA_COM_VALOR = /^--(?:user|group|chdir|host|prompt|chroot|signal|kill-after|adjustment|unset|class|classdata|max-args|max-procs|max-chars|delimiter|arg-file)$/;
/** Onde começa o comando de verdade, depois de sudo, env, xargs e das opções deles. */
function comeco(c) {
  let i = 0;
  while (i < c.length) {
    const quem = c[i].replace(DO_SISTEMA, '');
    if (DA_VALOR.test(quem)) { i++; continue; }
    if (!Object.hasOwn(ANTES, quem) || (quem === 'command' && /^-[vV]/.test(c[i + 1]))) break; // command -v só pergunta onde o programa está
    for (i++; /^-./.test(c[i]); i++) if (c[i][1] === '-' ? LONGA_COM_VALOR.test(c[i]) : [...c[i]].findIndex((l) => ANTES[quem].includes(l)) === c[i].length - 1) i++;
    if (quem === 'timeout') i++;
  }
  return i;
}

/** Separa uma linha de shell em comandos, respeitando aspas. Texto entre aspas nunca vira comando; $(…) e crase viram, porque rodam.
 *  Com "ordem", devolve também o que muda o sentido do próximo: "(" e ")", "$(" (a saída vira argumento do seguinte), "<(" (a saída vira arquivo que o seguinte lê),
 *  "{" e "}" (laço, condição ou grupo), ";" (acabou o que corria junto), "=" (variável), "<" e "<<<" (a entrada do seguinte), ">" e ">>" (o destino da saída do anterior). */
export function separar(linha, ordem = false, fundo = 0) {
  let i = 0;
  const abre = (c) => {
    const n = comeco(c), p = c.slice(n), abertos = ordem ? c.slice(0, n).filter((x) => /^(\{|if|while|until)$/.test(x)).map(() => ['{']) : [];
    if (!p.length) return ordem ? [...abertos, ['=', ...c]] : [];
    if (ordem && /^(for|select)$/.test(p[0])) return [['{'], p];
    if (ordem && /^(done|fi)$/.test(p[0])) return [['}']];
    return [...abertos, ...oComando(p)];
  };
  const oComando = (p) => {
    p[0] = p[0].replace(DO_SISTEMA, '');
    if (p[0] === 'eval') return separar(p.slice(1).join(' '), ordem, fundo + 1);
    if (p[0] === 'find') { const k = p.findIndex((x) => /^-(exec|execdir|ok)$/.test(x)); if (k > 0) return [p, ...separar(p.slice(k + 1).filter((x) => x !== '+').map((x) => (ordem && x === '{}' ? p[1] : x)).join(' '), ordem, fundo + 1)]; }
    if (E_SHELL.test(p[0])) { const k = p.findIndex((x) => /^-[a-z]*c$/.test(x)); if (k > 0 && p[k + 1]) { const x = separar(p[k + 1], ordem, fundo + 1); return ordem ? [['('], ...x, [')']] : x; } }
    return [p];
  };
  const le = (ate) => { // lê até "ate" e deixa "i" em cima dele
    if (++fundo > 100) throw new Error('comando dentro de comando mais de 100 vezes');
    const antes = [], cmds = [];
    let atual = [], entradas = [], saidas = [], pal = '', tem = false, aspas = null, pula = '', nivel = 0, tubo = false;
    const pronto = (x, onde = cmds) => onde.push({ pronto: x });
    const fechaPal = () => { if (tem) { if (/^</.test(pula)) { if (!/^\/dev\/null(\/\d+)?$/.test(pal)) atual.push(pal); if (ordem) entradas.push([pula, pal]); } else if (!pula) atual.push(pal); else if (ordem) saidas.push([pula, pal]); pula = ''; } pal = ''; tem = false; };
    const fechaCmd = () => { fechaPal(); pula = ''; pronto(entradas); cmds.push(atual); pronto(saidas); atual = []; entradas = []; saidas = []; };
    const deDentro = (x, texto, abre = '$(') => { if (ordem) pronto([[abre], ...x, [')']]); else pronto(x, antes); if (texto.trim()) pal += /^\s*(pwd|git rev-parse --show-toplevel)\s*$/.test(texto) ? '$PWD' : '$(...)'; tem = true; };
    const parentese = (abre) => { i += 2; const ini = i, x = le(')'); deDentro(x, linha.slice(ini, Math.min(i, ini + 60)), abre); };
    const crase = () => { const ini = ++i; while (i < linha.length && linha[i] !== '`') i += linha[i] === '\\' ? 2 : 1; const x = linha.slice(ini, i).replace(/\\([\\`$])/g, '$1'); deDentro(separar(x, ordem, fundo + 1), x); }; // o shell acha a crase que fecha antes de ler o que há dentro
    for (; i < linha.length; i++) {
      const c = linha[i];
      if (aspas === "'") { if (c === "'") aspas = null; else pal += c; }
      else if (c === '`') crase();
      else if (c === '$' && linha[i + 1] === '(') parentese(); // isto roda, mesmo entre aspas
      else if (aspas) { if (c === '"') aspas = null; else if (c === '\\' && /["\\$`]/.test(linha[i + 1])) pal += linha[++i]; else pal += c; }
      else if (c === '<' && linha[i + 1] === '(') parentese('<(');
      else if (c === '<') { // bash < x.sh roda o arquivo, e bash <<< "texto" roda o texto
        fechaPal(); const ini = i; while (linha[i + 1] === '<') i++;
        if (i - ini === 2 && E_SHELL.test(atual[comeco(atual)])) atual.push('-c'); else pula = i - ini === 2 ? '<<<' : '<';
      }
      else if (c === '"' || c === "'") { aspas = c; tem = true; }
      else if (c === '\\') { if (linha[i + 1] === '\n') i++; else { pal += linha[++i] ?? ''; tem = true; } }
      else if (c === '#' && !tem) { while (i + 1 < linha.length && linha[i + 1] !== '\n') i++; }
      else if (c === '&' && linha[i + 1] === '>') fechaPal();
      else if (c === '>') { // o destino da saída não é argumento
        if (/^\d+$/.test(pal)) { pal = ''; tem = false; } else fechaPal();
        const soma = linha[i + 1] === '>'; while (/[>|]/.test(linha[i + 1])) i++;
        if (linha[i + 1] === '&') { i++; while (/[\d-]/.test(linha[i + 1])) i++; } else pula = soma ? '>>' : '>';
      }
      else if (c === ')' && ate && !nivel) break;
      else if (/[;&|\n()]/.test(c)) {
        if (tubo && !atual.length && !tem && /[&\n]/.test(c)) continue; // |& é um tubo só, e o | no fim da linha continua na de baixo
        fechaCmd(); if (c === '(') nivel++; else if (c === ')') nivel--;
        tubo = c === '|' && linha[i + 1] !== '|';
        if (ordem && !tubo) pronto([[/[()]/.test(c) ? c : ';']]);
      }
      else if (/\s/.test(c)) fechaPal();
      else { pal += c; tem = true; }
    }
    fechaCmd(); fundo--;
    return [...antes, ...cmds].flatMap((c) => c.pronto ?? abre(c));
  };
  return le();
}

/** O que um script, um atalho do package.json ou um alvo do Makefile roda de verdade. */
export function porDentro(p, ler) {
  if (E_SHELL.test(p[0]) && p[1] === '-n') return [];
  const limpar = (t) => t.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  if (/^(npm|pnpm|yarn|bun)$/.test(p[0])) {
    let s = {}; try { s = JSON.parse(ler('package.json')).scripts || {}; } catch { /* package.json inválido */ }
    const n = p.slice(1).find((x) => !x.startsWith('-') && !/^(run|run-script)$/.test(x));
    return typeof s[n] === 'string' ? [s[`pre${n}`], s[n], s[`post${n}`]].filter(Boolean) : [];
  }
  if (p[0] === 'make') {
    const m = ler('Makefile'), alvos = p.slice(1).filter((x) => /^[\w.][\w.-]*$/.test(x));
    return alvos.flatMap((a) => { const b = m.match(new RegExp(`^${a.replace(/\./g, '\\.')}[ \\t]*:[^\\n]*\\n((?:\\t[^\\n]*\\n?)*)`, 'm')); return b ? [b[1].replace(/^\t[@-]*/gm, '')] : []; });
  }
  const f = roteiro(p), t = f ? ler(f) : '';
  return /\.(sh|bash|zsh)$/.test(f) || /^#!.*\b(ba|z|da)?sh\b/.test(t) ? [limpar(t)] : [];
}
/** O arquivo que um shell abre para rodar: bash x.sh, source x, ./x. O programa da pessoa, como ~/bin/x, não é lido por dentro. */
export const roteiro = (p) => (/^((ba|z|da)?sh|source|\.)$/.test(p[0]) ? soltosDe(p)[0] : /^(\.{1,2}\/|\/).*|\.sh$/.test(p[0]) ? p[0] : null);

/** Caminho inteiro, a partir da pasta em que o comando roda. */
export const inteiro = (x, aqui, casa = homedir()) => resolve(aqui, x.replace(/^~(?=[\\/]|$)/, () => casa));

/** O que se sabe dos arquivos que a linha mexeu: de onde vieram e o texto que receberam. O que vale para a pasta vale para o que está nela. */
export class Rastro {
  #arquivos = new Map(); #pastas = new Map();
  anota(x, marcas, pasta = false) { const m = pasta ? this.#pastas : this.#arquivos; m.set(x, soma(m.get(x) ?? new Set(), marcas)); }
  de(x) {
    if (this.#arquivos.has(x)) return this.#arquivos.get(x);
    for (let d = x; d.length < 4096; d = dirname(d)) { if (this.#pastas.has(d)) return this.#pastas.get(d); if (dirname(d) === d) break; } // a pasta marcada mais perto
    return new Set();
  }
  /** O arquivo recebeu isto agora. Quem grava por cima apaga de onde ele tinha vindo; os textos ficam, porque ele pode ter rodado antes. */
  grava(x, marcas, soma_) { this.#arquivos.set(x, soma(new Set([...this.de(x)].filter((m) => soma_ || typeof m !== 'string')), marcas)); }
  texto(x) { return escritos(this.#arquivos.get(x) ?? []).join('\n'); }
}
const escritos = (marcas) => [...marcas].flatMap((m) => m.texto ?? []);
/** Junta as marcas: nomes curtos ("rede", "pasta"), textos da própria linha ({ texto }) e arquivos lidos ({ leu }). Há teto; arquivo lido que não coube vale como o que não dá para ver. */
const soma = (a, b) => { for (const x of b) if (typeof x === 'string' || a.size < 256) a.add(x); else if (x.leu) a.add('pacote'); return a; };

/** Cada comando com a pasta em que ele roda e o que chega a ele. Segue cd, parêntese e variável escrita na própria linha. "cru" é o comando como foi escrito.
 *  "entra" é o que chega pela entrada; "dentro", o que veio por $(…) ou variável; "vem", isso mais o que ele lê dos arquivos que a linha mexeu; "codigos", cada arquivo que ele roda e o que se sabe dele.
 *  "traz" diz o que um comando busca de fora e onde deixa. */
export function seguir(linha, cwd, casa = homedir(), { traz = () => null, rastro = new Rastro(), textos = [] } = {}) {
  const vars = new Map([['HOME', '~'], ['CLAUDE_CONFIG_DIR', '~/.claude']]), veioNa = new Map(), pilha = [], guardadas = [], lista = [];
  const abrir = (pai, tipo) => { const dentro = /^[({]$/.test(tipo) ? pai.dentro : []; return { pai, tem: new Set(), dentro: new Set(dentro), lido: new Set(), grupo: { tipo, recebe: pai ? soma(new Set(pai.grupo.recebe), pai.tem) : new Set(), sempre: tipo === '(' ? [...dentro] : [], saiu: new Set() } }; };
  let aqui = cwd, antes = cwd, canal = abrir(null, ''), minha; // quem corre junto, ligado por |, divide o canal; "minha" é a entrada própria do próximo comando: < arquivo, << ou <<<
  const vale = (n) => { soma(canal.dentro, veioNa.get(n) ?? []); return n === 'PWD' ? aqui : n === 'OLDPWD' ? antes : vars.get(n); };
  const troca = (x) => x.replace(/\$(?:\{([A-Za-z_]\w*)(?::?-([^{}]*))?\}|([A-Za-z_]\w*))/g, (m, a, padrao, b) => vale(a || b) ?? (padrao === undefined ? m : troca(padrao)));
  const recebe = (n, v) => { vars.set(n, v.length > 1024 ? `$${n}` : v); veioNa.set(n, new Set(canal.dentro)); };
  for (const cru of separar(linha, true)) {
    const p = cru.map(troca), c = p[0];
    if (/^([$<]?\(|\{)$/.test(c)) { pilha.push([aqui, antes]); canal = abrir(canal, c); continue; }
    if (/^<+$/.test(c)) {
      const t = textos[p[1].match(/^\/dev\/null\/(\d+)$/)?.[1]], veio = c === '<<<' ? [{ texto: p[1] }, ...canal.dentro] : t ? [t] : /^\/dev\/|^\$\(\.{3}\)$/.test(p[1]) ? [...canal.lido] : [{ leu: [p[1]], aqui }, ...rastro.de(inteiro(p[1], aqui, casa))];
      soma(canal.tem, veio); if (!PELA_ENTRADA.test(p[1])) minha = new Set(veio);
      continue;
    }
    if (c === ')' || c === '}') {
      if (canal.pai && (c === '}') === (canal.grupo.tipo === '{')) { // o ) de um case não fecha nada
        const { pai, grupo, tem } = canal, de = pilha.pop(), sai = soma(grupo.saiu, tem); if (/^[({]$/.test(grupo.tipo)) soma(pai.tem, sai); else { soma(pai.dentro, sai); if (grupo.tipo === '<(') soma(pai.lido, sai); }
        canal = pai; if (c === ')') [aqui, antes] = de;
      }
    } else if (c === ';') { soma(canal.grupo.saiu, canal.tem); canal = { pai: canal.pai, grupo: canal.grupo, tem: new Set(), dentro: new Set(canal.grupo.sempre), lido: new Set() }; }
    else if (/^(?:=|export|local|declare|readonly|typeset)$/.test(c)) { for (const x of p.slice(1)) { const m = x.match(/^([A-Za-z_]\w*)=(.*)$/s); if (m) recebe(m[1], m[2]); } }
    else if (/^(for|select)$/.test(c)) { // um valor só vale por ele; vários nomes soltos valem por "qualquer um da pasta"
      const v = p.slice(3); recebe(p[1], v.length === 1 ? v[0] : v.length && v.every((x) => /^[\w.@-]+$/.test(x)) ? '*' : `$${p[1]}`);
    } else if (/^(?:cd|chdir|pushd|popd|set-location|sl|push-location|pop-location)$/i.test(c)) {
      const x = p.slice(1).find((y) => !/^-./.test(y)), vai = /^pop/i.test(c) ? guardadas.pop() ?? aqui : x === '-' ? antes : inteiro(x ?? '~', aqui, casa);
      if (/^push/i.test(c)) guardadas.push(aqui);
      if (vai.length < 4096) [antes, aqui] = [aqui, vai]; // o sistema recusa caminho maior que isso
    } else {
      if (c === '>>') p[0] = '>';
      const em = (x) => inteiro(x, aqui, casa), sai = /^(>|tee)$/.test(p[0]), entra = minha ?? soma(new Set(canal.grupo.recebe), canal.tem), dentro = sai ? new Set() : new Set(canal.dentro), lido = new Set(canal.lido);
      if (!sai) for (const x of p) soma(lido, rastro.de(em(x.replace(/^-{0,2}[\w-]+=/, ''))));
      const vem = soma(soma(new Set(), dentro), lido); lista.push({ p, cru, aqui, entra, dentro, vem, codigos: arquivosDeCodigo(p).map((x) => [em(x), new Set(rastro.de(em(x)))]) });
      if (sai) { for (const x of p.slice(1)) if (!x.startsWith('/dev/')) rastro.grava(em(x), entra, c === '>>' || /^(-a|--append)$/.test(p[1])); }
      else soma(canal.tem, /^(echo|printf)$/.test(c) ? vem : lido); // argumento só sai pelo outro lado no echo; nos outros, é parâmetro
      const t = traz(p, { aqui, cwd, casa, entra, vem, rastro });
      if (t?.sai) soma(canal.tem, [t.sai]);
      for (const [x, marcas, pasta] of t?.onde ?? []) rastro.anota(x, marcas, pasta);
      if (p[0] !== '>') recebe('_', p.at(-1));
    }
    minha = undefined;
  }
  return lista;
}

const CODIGO = /^(.*[\\/])?((ba|z|da|k)?sh|python[\d.]*|node|deno|bun|perl|ruby|php)$|^(source|\.)$/, PELA_ENTRADA = /^(-|\/dev\/(stdin|fd\/0))$/;
const soltosDe = (p) => p.slice(1).filter((x) => !x.startsWith('-'));
/** O programa roda o código que chega pela entrada: bash, sudo -E bash -s, python3 -, node. */
export function rodaAEntrada(p) {
  const a = p.slice(1), soltos = soltosDe(p); if (!CODIGO.test(p[0])) return false;
  return PELA_ENTRADA.test(a.find((x) => !/^-.|^run$/.test(x))) || (/sh$/.test(p[0]) ? !soltos.length || a.some((x) => /^-[a-z]*s$/.test(x)) : !soltos.length && !a.some((x) => /^-\w*[cempr]|^--(eval|print|version|help)/.test(x)));
}
/** O programa roda o que veio de $(…) ou de variável: $(curl …), bash <(curl …), python3 -c "$X". */
export const rodaODeDentro = (p) => p[0] === '$(...)' || (CODIGO.test(p[0]) && !rodaAEntrada(p) && p.slice(1).find((x) => !/^-./.test(x)) === '$(...)');
/** Só lê ou confere, sem rodar: bash -n, node --check, python3 -m py_compile. Com -c ou -e, o arquivo é dado do programa escrito ali. O que vem depois do arquivo é dele, e não conta. */
const soLe = ([c, ...a]) => {
  const i = a.findIndex((x) => !x.startsWith('-')), antes = a.slice(0, Math.max(i, 0));
  return /sh$/.test(c) ? antes.some((x) => /^-\w*n/.test(x)) : antes.some((x) => /^(-c|-e|-p|-pe|-ne|-r|--check|--eval|--print)$/.test(x)) || (antes.at(-1) === '-m' && !/^(pytest|unittest|runpy|coverage)$/.test(a[i]));
};
/** Os arquivos de código que o comando roda: o programa chamado pelo caminho e o que ele abre, como em .venv/bin/python pasta/x.py. Em python3 - x.json, o programa chega pela entrada, e o arquivo é dado. */
const arquivosDeCodigo = (p) => [/[\\/]/.test(p[0]) ? p[0] : null, !CODIGO.test(p[0]) || rodaAEntrada(p) || soLe(p) ? null : soltosDe(p).find((x, i) => (/(sh|source|\.)$/.test(p[0]) ? !i : /[\\/]|\.([cm]?[jt]sx?|py|rb|pl|php)$/.test(x)))].filter(Boolean);

const aspas = (x) => `'${x.replace(/'/g, "'\\''")}'`;
/** Textos da própria linha que um shell vai rodar: echo … | bash, bash -c "$(cat <<FIM …)" e CMD="…"; $CMD. */
const entregues = ({ p, cru, entra, dentro }) => {
  if (/^((ba|z|da|k)?sh|source|\.|\$\(\.\.\.\))$/.test(p[0])) return [...(rodaAEntrada(p) ? escritos(entra) : []), ...(rodaODeDentro(p) ? escritos(dentro) : [])];
  return cru[0] !== p[0] ? [[p[0], ...p.slice(1).map(aspas)].join(' ')] : [];
};
/** Lê o arquivo do disco na pasta do comando ou, se lá não há, na pasta do projeto. */
export const noDisco = (ler, aqui) => (n) => ler(inteiro(n, aqui)) || ler(n);
/** Tudo que os passos rodam por dentro: roteiro, atalho do package.json, alvo do Makefile e texto da própria linha.
 *  Do arquivo que a linha gravou valem os dois, o texto novo e o que está no disco: >> só acrescenta, e a gravação pode depender de um "||". */
export const porDentroDe = (passos, rastro, ler, ja = []) => passos.flatMap(({ p, aqui, cru, ...e }) => [...new Set([...porDentro(p, (n) => rastro.texto(inteiro(n, aqui))), ...porDentro(p, noDisco(ler, aqui)), ...entregues({ p, cru, ...e }).filter((x) => !ja.includes(x))])].map((texto) => ({ texto, aqui, cru })));

/** Lê o pedido inteiro: o que sobra da linha sem os textos, os passos em ordem e a pasta em que ela termina. */
export function lerComando(inteira, cwd, { casa = homedir(), traz, rastro = new Rastro() } = {}) {
  const { resto, textos, rodam, programas } = tirarTextos(inteira), op = { traz, rastro, textos }, passos = seguir(resto, cwd, casa, op), fim = passos.at(-1)?.aqui ?? cwd;
  for (const x of rodam) passos.push(...seguir(x, fim, casa, op)); // cd pasta && bash <<FIM
  return { linha: resto, cwd, rodam, programas, passos, fim };
}
