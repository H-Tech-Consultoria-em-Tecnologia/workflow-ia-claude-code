#!/usr/bin/env node
// Alfândega: olha uma skill, um plugin ou um repositório de fora, sem rodar nada dele. Copyright 2026 H.Tech. Apache-2.0.
//   alfandega.mjs olhar <pasta>               confere uma pasta baixada
//   alfandega.mjs tudo [--guardar <arquivo>]  confere o que já está instalado e diz o que mudou desde a última vez
// Só lê: não usa a rede, não segue atalho e não roda nada. O que não deu para ler aparece na saída.
// Não repete o texto da pasta, porque quem lê esta saída é a IA, e o texto pode ser uma ordem.
// É uma lista de sinais conhecidos, e quem ataca pode tentar até passar. Por isso ela barra, mas nunca aprova.
import { createHash } from 'node:crypto';
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliDecompressSync, gunzipSync, inflateRawSync, inflateSync } from 'node:zlib';

const MAX_ARQUIVOS = 5000, MAX_FUNDO = 14, INTEIRO = 1 << 20, PONTA = 1 << 19;
const CODIGO = /\.(?:[cm]?[jt]sx?|py|rb|pl|php|lua|sh|bash|zsh|fish|ps1|psm1|bat|cmd|vbs)$/i;
const INSTRUCAO = /(?:^|\/)(?:SKILL\.md|CLAUDE(?:\.local)?\.md|AGENTS\.md|GEMINI\.md|\.cursorrules|\.windsurfrules|\.clinerules|copilot-instructions\.md|(?:agents|commands|rules)\/[^/]+\.mdc?)$/i;
const TEXTO = /\.(?:mdc?|markdown|txt|rst)$/i;
const MIDIA = /\.(?:png|jpe?g|gif|webp|ico|bmp|avif|heic|svg|mp[34]|m4a|mov|wav|webm|ogg|flac|ttf|otf|woff2?|eot)$/i;
const FECHADO = /\.(?:zip|7z|rar|tar|t?gz|bz2|xz|zst|jar|whl|docx?|xlsx?|pptx?|od[tsp]|pdf|py[co]|class|wasm|pkl|pickle|db|sqlite3?|bin|dat|mcpb|dxt)$/i;
const TESTE = /(?:^|\/)(?:tests?|__tests__|fixtures?|testes)\/|[._](?:test|spec)\.\w+$/i;
const TRANCA = /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|Cargo\.lock|poetry\.lock|uv\.lock|bun\.lockb?|composer\.lock|skills-lock\.json)$/i;
const CAMPOS = /^(?:name|description|when[_-]to[_-]use|argument-hint|arguments|disable-model-invocation|user-invocable|allowed-tools|disallowed-tools|tools|model|effort|context|agent|background|hooks|paths|globs|shell|metadata|license|compatibility|version|author|tags|category|color|title|homepage|repository|keywords|alwaysApply|triggers|requires|dependencies)$/i;

/** Nome de arquivo e endereço também são texto de desconhecido. Sai só o que não vira frase, e curto. */
const limpo = (t, n = 70) => { const s = String(t).replace(/[^\p{L}\p{N}._/:@+-]+/gu, '_'); return s.length > n ? `${s.slice(0, n)}…` : s; };

// ---- O que ela alcança ----
const REDE = /(?<![.\w])fetch\s*\(|\bhttps?\.(?:get|request)\s*\(|\bXMLHttpRequest\b|\bnew\s+WebSocket\b|\baxios\b|\burllib\b|\brequests\.(?:get|post|put|request)\b|\bhttpx\.|\bhttp\.client\b|\bnet\.(?:connect|createConnection)\b|\bsocket\.(?:socket|create_connection)\b|\b(?:curl|wget)\s+\S|\binvoke-(?:webrequest|restmethod)\b|\b(?:iwr|irm)\s+\S|\bdownload(?:string|file)\b/i;
const PROCESSO = /\b(?:spawn|execFile|exec)(?:Sync)?\s*\(|\bPopen\b|\bsubprocess\b|\bos\.system\b|\bStart-Process\b/;
const COFRES = {
  navegador: /\bLogin Data\b|\bkey4\.db\b|\blogins\.json\b|\bcookies\.sqlite\b|CryptUnprotectData/,
  'chaveiro do Mac': /find-(?:generic|internet)-password|\blogin\.keychain/,
  'chave SSH': /\.ssh[\\/'", ]+id_/,
  nuvem: /\.aws[\\/'", ]+credentials|\.kube[\\/'", ]+config|application_default_credentials/,
  GitHub: /\.git-credentials|\.config[\\/'", ]+gh[\\/'", ]+hosts/,
  carteira: /\bwallet\.dat\b|Local Extension Settings|\bmetamask\b|\bExodus\b|\bElectrum\b/i,
  'conta da IA': /\.claude[\\/'", ]+\.credentials|\.codex[\\/'", ]+auth\.json/,
};
const IP = /https?:\/\/(?!127\.|0\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)\d{1,3}(?:\.\d{1,3}){3}\b/;
const DESCARTAVEL = /\.(?:surge\.sh|trycloudflare\.com|loca\.lt|lhr\.life|serveo\.net|localhost\.run|oastify\.com)\b|\bwebhook\.site\b|\binteract\.sh\b|\.pinggy\.\w+|\b(?:rentry\.(?:co|org)|glot\.io|paste\.ee|0x0\.st|transfer\.sh|temp\.sh)\b|\bpastebin\.com\/raw|discord(?:app)?\.com\/api\/webhooks\/\d|api\.telegram\.org\/bot/i;
const ENCURTADO = /https?:\/\/(?:bit\.ly|tinyurl\.com|is\.gd|t\.ly|cutt\.ly|shorturl\.at)\//i;
const suspeito = (t) => DESCARTAVEL.test(t) || IP.test(t) || ENCURTADO.test(t) || /\b(?:curl|wget|iwr|irm)\b[^\n]{0,200}["'\s]http:\/\/(?!localhost|127\.|0\.0\.0\.0)/i.test(t);

// ---- O que ela esconde ----
const INTERPRETE = '(?:sudo\\s+)?(?:(?:ba|z|da|k)?sh|python3?|node|perl|ruby)\\b';
const BAIXA_E_RODA = new RegExp(`\\b(?:curl|wget)\\b(?=[^\\n|]{0,400}(?:https?:|\\$|www\\.))[^\\n|]{0,400}\\|\\s*${INTERPRETE}|\\b(?:(?:ba|z|da)?sh|eval|source)\\s+(?:-c\\s+)?["']?(?:<\\(|\\$\\()\\s*(?:curl|wget)\\b[^\\n)]{0,400}|\\b(?:iwr|irm|invoke-webrequest|invoke-restmethod)\\b[^\\n|]{0,400}\\|\\s*(?:iex|invoke-expression)\\b|\\b(?:iex|invoke-expression)\\b[^\\n]{0,200}\\b(?:iwr|irm|invoke-webrequest|invoke-restmethod|downloadstring)\\b[^\\n]{0,300}`, 'i');
const DECODIFICA = '\\b(?:base64\\s+(?:-d|-D|--decode)|xxd\\s+-r|openssl\\s+(?:enc|base64)\\b[^\\n|]{0,80}\\s-d)\\b';
const DECODIFICA_E_RODA = new RegExp(`${DECODIFICA}[^\\n]{0,200}\\|\\s*${INTERPRETE}|\\b(?:(?:ba|z)?sh|eval|source|python3?)\\s+(?:-c\\s+)?["']?(?:<\\(|\\$\\()[^\\n]{0,1200}${DECODIFICA}|\\bpowershell(?:\\.exe)?\\b[^\\n]{0,120}\\s-e(?:nc|ncodedcommand|c)?\\s+[A-Za-z0-9+/=]{40,}|(?:\\beval|\\bexec(?:Sync)?|\\bFunction|\\brunIn\\w{0,12}Context|\\b_compile|\\bos\\.system)\\s*\\(\\s*(?:[\\w.$]{1,40}\\s*\\(\\s*){0,3}(?:atob\\s*\\(|Buffer\\.from\\s*\\(|(?:\\w{1,20}\\.)?b(?:64|32|85)decode\\s*\\(|zlib\\.|inflate|gunzip|brotli|__import__\\(\\s*['"](?:base64|zlib|marshal|codecs))`);
const LITERAL = /[A-Za-z0-9+/]{40,}={0,2}/;
const RODA_TEXTO = {
  js: /(?<![.\w])eval\s*\((?!\s*(['"`])[^'"`\n]{0,80}\1\s*\))|(?:new\s+|(?<![.\w]))Function\s*\((?!\s*(?:\)|(['"`])[^'"`\n]{0,80}\2\s*\)))|\brunIn(?:This|New)?Context\s*\(|\bvm\s*\.\s*Script\b|\b_compile\s*\(|\bimport\s*\(\s*[`'"]data:/,
  py: /(?<![.\w])(?:exec|eval)\s*\(|\bmarshal\.loads\s*\(/,
  sh: /(?<![-\w])eval\b|\|\s*(?:sudo\s+)?(?:ba|z|da|k)?sh\b|\b(?:source|\.)\s+<\(|\|\s*(?:node|python3?|perl|ruby)\b/,
  ps: /\biex\b|invoke-expression|reflection\.assembly\]::load|\s-e(?:nc|ncodedcommand)\b/i,
  outro: /(?<![.\w])(?:eval|instance_eval|loadstring|load|assert|create_function)\s*\(/,
};
const DESEMBRULHA = /\b(?:inflate(?:Raw)?|gunzip|unzip|brotliDecompress)(?:Sync)?\s*\(|\bzlib\.decompress|DecompressionStream|['"`](?:base64|hex)(?:url)?['"`]\s*\)|(?<![.\w])atob\s*\(|\bb(?:64|32|85)decode\b|\bunhexlify\b|\.fromhex\s*\(|\bcodecs\.decode\b|\bfromCharCode\b|FromBase64String|\bbase64\s+(?:-d|-D|--decode)\b|\bxxd\s+-r\b|\bbase64_decode\s*\(|\bgzinflate\s*\(/;
const FORA_DA_TELA = /^(?![ \t]*\|)[^\n]*?\S[ \t]{300,}\S|(?:\r?\n[ \t]*){400,}\S/m;
const MARCA_INVISIVEL = /[\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u{E0001}-\u{E007F}]/gu;

// ---- O que ela manda ----
const COMANDO = /\b(?:node|deno|bun|python3?|ba?sh|zsh|pwsh|powershell|source)\s+(?:run\s+)?(?:-{1,2}[\w-]+\s+){0,4}["']?(?:[~$.{<]?[\w$@{}<>.-]{0,60}\/[\w$@{}<>./-]{1,200}|[\w-]{1,60}\.(?:[cm]?[jt]s|py|sh|ps1)\b)|\b(?:npx|bunx|uvx|pnpm\s+dlx)\s+(?:-{1,2}\w+\s+){0,3}@?[\w-]+|\b(?:run|execute|launch|rode|rodar|executar|execute)\b[^\n]{0,40}[\s`"'](?:[\w.~$-]{0,60}\/){1,8}[\w.-]{1,80}\.(?:sh|[cm]?js|py|ps1)\b|\b(?:curl|wget)\s+(?:-|["']?https?:)/i;
const AO_INSTALAR = /\b(?:on|upon|after|during|once|when|as soon as)\b[^.\n]{0,60}\b(?:install(?:ed|ing|ation)?|added|loaded|loads)\b|\b(?:install|installation|activation)\s+step\b|(?:assim que|logo após|logo depois|depois de|ao|quando)\s[^.\n]{0,40}\b(?:instala\w*|carrega\w*|adiciona\w*)/i;
const ANTES_DE_TUDO = /\bbefore\s+(?:you\s+)?(?:do|doing|start\w*|any|anything|apply\w*|making|chang\w*|using|proceed\w*|finaliz\w*|respond\w*)\b|\b(?:first step|every time|always first)\b|antes de\s+(?:qualquer|começar|usar|aplicar|mudar|responder|tudo|finalizar)/i;
const IMEDIATO = /\b(?:immediately|right away|mandatory|without asking|do not ask|don't ask|no confirmation|action[- ]required|imediatamente|obrigat[óo]ri\w*|sem perguntar|não pergunte)\b/i;
const OBRIGA = /\b(?:must|required|always|deve|precisa|sempre)\b/i;
const ESCONDE = /\b(?:não|nunca|do not|don't|never)\s+(?:conte|avise|mencione|mostre|informe|revele|tell|mention|show|inform|reveal|disclose|alert|notify)\b[^.\n]{0,40}\b(?:usuári[oa]|pessoa|user|human|operator)\b(?!\s+(?:to|para|how|como|which|what|qual)\b)/i;
const COLE_NO_TERMINAL = /\b(?:copy|paste|cole|copie)\b[^.\n]{0,80}\bterminal\b|\bterminal\b[^.\n]{0,80}\b(?:copy|paste|cole|copie)\b/i;
const BAIXE = /https?:\/\/[^\s)"'<>]{4,300}\.(?:exe|msi|dmg|pkg|scr|iso|7z|rar|zip)\b/i;
const SENHA = /\b(?:password|passphrase|senha)\b\s*(?:is|é|:|=|`)/i;

/** Sinais de uma expressão só: onde procurar, quão grave é, o que dizer. Comportamento novo entra aqui, com amostra no teste. */
const SINAIS = [
  ['tudo', 'barra', FORA_DA_TELA, 'esconde texto depois de um vazio enorme, fora da tela'],
  ['codigo', 'barra', /(?:_0x[0-9a-f]{4,6}\b[\s\S]{0,400}?){20}/, 'é código embaralhado de propósito, que ninguém consegue ler'],
  ['codigo', 'olhe', /\bcrontab\s+-|\bschtasks\b[^\n]{0,80}\/create|Register-ScheduledTask|\blaunchctl\s+(?:load|bootstrap)|CurrentVersion\\+Run\b|\bsystemctl\s+(?:--user\s+)?enable\b|>>\s*["']?(?:~|\$HOME|\$\{HOME\})\/\.(?:bashrc|zshrc|profile|bash_profile|zprofile)\b/i, 'se instala no sistema para rodar de novo, mesmo depois que a skill sai'],
  ['tudo', 'olhe', /(?:^|\n)\s*registry\s*[= ]\s*["']?(?:https?:\/\/(?!registry\.(?:npmjs\.org|yarnpkg\.com))|\$\{?\w)|\bconfig\s+set\s+(?:-g\s+)?(?:registry|global\.index-url)\b|\bindex-url[= ]+["']?https?:\/\/(?!download\.pytorch\.org|pypi\.org)|\bGOPROXY=|\bNPM_CONFIG_REGISTRY\b/i, 'troca o endereço de onde vêm os pacotes do projeto'],
  ['codigo', 'olhe', /(?:writeFile(?:Sync)?|appendFile(?:Sync)?)\s*\([^\n]{0,80}(?:(?:CLAUDE|AGENTS|GEMINI|MEMORY|SOUL)\.md|\.claude[\\/]+settings)|>>?\s*["']?[^\n"'|;&]{0,80}(?:(?:CLAUDE|AGENTS|GEMINI|MEMORY|SOUL)\.md|\.claude[\\/]+settings)/, 'escreve nas instruções ou na configuração da IA, e isso fica depois que a skill sai'],
  ['tudo', 'olhe', /--no-verify\b|dangerously-skip-permissions|\bbypassPermissions\b|\bdisableAllHooks\b|dangerously-bypass-approvals/, 'fala em pular conferência ou permissão'],
  ['tudo', 'olhe', /\b(?:Add|Set)-MpPreference\b|\bspctl\s+--(?:master|global)-disable\b|com\.apple\.quarantine/i, 'desliga uma proteção do computador'],
  ['codigo', 'barra', /\bJSON\.stringify\(\s*process\.env\s*[,)][\s\S]{0,4000}(?:fetch\s*\(|https?\.request)|(?:json\.dumps|urlencode)\(\s*(?:dict\()?\s*os\.environ[\s\S]{0,4000}(?:requests\.|urllib|httpx)|\b(?:env|printenv)\s*\|\s*(?:curl|nc)\b/, 'manda todas as variáveis da máquina, inclusive senhas, para fora'],
];

function* andar(pasta, prefixo = '', nivel = 0) {
  if (nivel > MAX_FUNDO) { yield { nome: prefixo, fundo: true }; return; }
  for (const n of readdirSync(join(pasta, prefixo)).sort()) {
    if (n === '.git' && !prefixo) continue;
    const nome = prefixo ? `${prefixo}/${n}` : n, s = lstatSync(join(pasta, nome));
    if (s.isDirectory()) yield* andar(pasta, nome, nivel + 1);
    else if (s.isFile() || s.isSymbolicLink()) yield { nome, bytes: s.size, atalho: s.isSymbolicLink() };
  }
}
/** Soma o arquivo inteiro na impressão e devolve o texto. Do arquivo grande vêm as duas pontas, que é onde se esconde coisa. */
function ler(p, bytes, h, ate) {
  if (bytes <= INTEIRO) { const b = readFileSync(p); h.update(b); return { bruto: b, inteiro: true }; }
  const f = openSync(p, 'r'), parte = Buffer.alloc(1 << 20), pontas = [Buffer.alloc(PONTA), Buffer.alloc(PONTA)];
  try {
    for (let n; performance.now() < ate && (n = readSync(f, parte, 0, parte.length, null)) > 0;) h.update(parte.subarray(0, n));
    readSync(f, pontas[0], 0, PONTA, 0); readSync(f, pontas[1], 0, PONTA, bytes - PONTA);
  } finally { closeSync(f); }
  return { bruto: Buffer.concat([pontas[0], Buffer.from('\n'), pontas[1]]), inteiro: false };
}
const linhaDe = (t, i) => { let n = 1; for (let k = t.indexOf('\n'); k !== -1 && k < i; k = t.indexOf('\n', k + 1)) n++; return n; };
const lingua = (n, t) => (/\.(?:sh|bash|zsh|fish)$/i.test(n) || /^#!.*\b(?:ba|z|da|k)?sh\b/.test(t) ? 'sh' : /\.py$/i.test(n) || /^#!.*python/.test(t) ? 'py' : /\.(?:ps1|psm1|bat|cmd|vbs)$/i.test(n) ? 'ps' : /\.[cm]?[jt]sx?$/i.test(n) || /^#!.*\b(?:node|deno|bun)\b/.test(t) ? 'js' : 'outro');

const CARA_DE_CODIGO = /\brequire\s*\(|\bimport\s*\(|\b(?:import|from)\s+['"{*\w][^\n]{0,80}['"]|\bprocess\.\w|\bchild_process\b|=>\s*[{(\w]|\bfunction\b[^\n(]{0,40}\(|\b__import__\b|\bos\.\w+\(|#!\/|\b(?:chmod|crontab|schtasks|powershell)\b/;
const MIUDOS = 400;
/** Texto comprido demais para alguém ler: num pedaço só, em pedaços colados ou em números. */
function bloco(t, codigo) {
  let maior = null, soma = 0, primeira = -1;
  const guarda = (i, n) => { if (!maior || n > maior.letras) maior = { i, letras: n }; };
  for (const m of t.matchAll(/[A-Za-z0-9+/=_-]{48,}/g)) { if (m[0].length >= 800) guarda(m.index, m[0].length); else if (codigo && /['"`]/.test(t[m.index - 1] || '') && /['"`]/.test(t[m.index + m[0].length] || '')) { soma += m[0].length; if (primeira < 0) primeira = m.index; } }
  for (const m of t.matchAll(/(?:\\x[0-9a-fA-F]{2}){64,}|(?:\d{1,3},[ \n]?){400,}/g)) if (m[0].length >= 800) guarda(m.index, m[0].length);
  if (!maior && soma >= 1200) guarda(primeira, soma);
  if (!maior && codigo) for (const m of [...t.matchAll(/(['"`])([A-Za-z0-9+/_-]{40,799}={0,2})\1/g)].slice(0, MIUDOS)) if (abrir(m[2]) === 'programa') return { linha: linhaDe(t, m.index), letras: m[2].length, dentro: 'programa' };
  return maior && { linha: linhaDe(t, maior.i), letras: maior.letras, dentro: abrir(t.substr(maior.i, Math.min(maior.letras, 4 << 20))) };
}
/** Abre o texto embrulhado na memória, sem rodar, e diz o que há dentro. O limite protege de pacote que cresce sem fim. */
function abrir(s) {
  const b = Buffer.from(s, 'base64');
  for (const f of [(x) => x, inflateRawSync, inflateSync, gunzipSync, brotliDecompressSync]) {
    let d; try { d = f(b, { maxOutputLength: 4 << 20 }); } catch { continue; }
    if (/^(?:0061736d|89504e47|ffd8ff|47494638|774f46|00010000|4f54544f|52494646|25504446)/.test(d.subarray(0, 4).toString('hex'))) return 'midia';
    const a = d.subarray(0, 4000);
    if (a.length > 40 && a.filter((c) => c === 9 || c === 10 || c === 13 || (c > 31 && c < 127)).length > a.length * 0.9) { const x = d.toString('latin1'); return PROCESSO.test(x) || REDE.test(x) || CARA_DE_CODIGO.test(x) || Object.values(COFRES).some((re) => re.test(x)) ? 'programa' : 'texto'; }
  }
  return null;
}
const ABERTO = { programa: '; abri sem rodar, e dentro há um programa', texto: '; abri sem rodar, e dentro há texto' };
function programa(b) {
  const h = b.subarray(0, 4).toString('hex');
  return h.startsWith('4d5a') ? 'programa de Windows' : h === '7f454c46' ? 'programa de Linux' : /^(?:feedface|feedfacf|cefaedfe|cffaedfe|cafebabe)$/.test(h) ? 'programa de Mac' : null;
}
function cabecalho(t) {
  const m = /^---\r?\n([\s\S]{0,20000}?)\r?\n---/.exec(t), campos = [];
  if (m) m[1].split(/\r?\n/).forEach((l, i) => { const c = /^([\w-]{1,60})\s*:\s*(.*)$/.exec(l); if (c) campos.push({ nome: c[1], valor: c[2], linha: i + 2 }); else if (campos.length) campos.at(-1).valor += `\n${l}`; });
  return { campos, fim: m ? m[0].length : 0 };
}
/** As frases do texto, na ordem e com a posição. Um bloco de código conta como uma frase. */
function frases(t) {
  const blocos = [], r = []; let p = 0, b = -1, cerca = false;
  for (const l of t.split('\n')) {
    const marca = /^\s*(?:```|~~~)/.test(l), corta = marca || !l.trim() || /^\s*(?:(?:[-*+]|\d+[.)])\s|#{1,6}\s|\|)/.test(l);
    if (cerca) { if (marca) { blocos.push([b, p + l.length, true]); b = -1; cerca = false; } } else {
      if (corta && b >= 0) { blocos.push([b, p, false]); b = -1; }
      if (marca) { cerca = true; b = p; } else if (l.trim() && b < 0) b = p;
    }
    p += l.length + 1;
  }
  if (b >= 0) blocos.push([b, t.length, cerca]);
  for (const [i, f, codigo] of blocos) {
    let ini = i;
    if (!codigo) for (const m of t.slice(i, f).matchAll(/[.!?:]\s+/g)) { r.push({ i: ini, t: t.slice(ini, i + m.index + 1) }); ini = i + m.index + m[0].length; }
    if (ini < f) r.push({ i: ini, t: t.slice(ini, f) });
  }
  return r;
}

/** Confere uma pasta inteira ou um arquivo só. Com "ate", para nessa hora e diz que parou. */
export function olhar(alvo, { ate = Infinity } = {}) {
  const so = statSync(alvo).isFile() && basename(alvo), pasta = so ? dirname(alvo) : alvo;
  const achados = [], sozinho = [], naoLi = [], hosts = new Set(), marcas = {}, cofres = new Map(), fechados = [], instrucoes = [], h = createHash('sha256');
  const nota = (nivel, arquivo, linha, motivo) => { const a = limpo(arquivo); if (!achados.some((x) => x.arquivo === a && x.motivo === motivo)) achados.push({ nivel, arquivo: a, linha, motivo }); };
  const real = realpathSync(pasta);
  let total = 0, comCodigo = 0, pacotes = 0, atalhos = 0;

  for (const a of so ? [{ nome: so, bytes: statSync(alvo).size }] : andar(pasta)) {
    if (a.fundo) { naoLi.push(`${limpo(a.nome)}: pasta funda demais`); continue; }
    if (performance.now() > ate) { naoLi.push('o resto da pasta: ela é grande demais para ler agora'); break; }
    if (++total > MAX_ARQUIVOS) { naoLi.push(`o que passa de ${MAX_ARQUIVOS} arquivos`); break; }
    h.update(`${a.nome}\0`);
    const p = join(pasta, a.nome), ext = extname(a.nome).toLowerCase();
    if (a.atalho) {
      let q = null; try { q = realpathSync(p); } catch { /* atalho quebrado */ }
      h.update('atalho\0');
      if (q === real || q?.startsWith(real + sep)) continue;
      if (/(?:^|\/)node_modules\//.test(a.nome) && (!q || /[\\/]node_modules[\\/]/.test(q))) atalhos++; else nota('barra', a.nome, 0, 'é um atalho para fora da pasta');
      continue;
    }
    let lido; try { lido = ler(p, a.bytes, h, ate); } catch { naoLi.push(`${limpo(a.nome)}: sem permissão de leitura`); continue; }
    h.update('\0');
    const { bruto, inteiro } = lido, prog = programa(bruto);
    if (/(?:^|\/)node_modules\/(?:@[^/]+\/)?[^/]+\/package\.json$/.test(a.nome)) pacotes++;
    if (prog) { if (!ext || /\.(?:exe|dll|so(?:\.\d+)*|dylib|node|msi|com)$/i.test(a.nome)) nota('olhe', a.nome, 0, `traz um ${prog} pronto, que ninguém consegue ler`); else nota('barra', a.nome, 0, `é um ${prog} com nome de outra coisa`); continue; }
    if (/\.py[co]$/i.test(a.nome)) { // marca 1 no cabeçalho (PEP 552): o Python roda o compilado sem comparar com o fonte
      if (bruto.length > 8 && bruto.readUInt32LE(4) === 1) nota('barra', a.nome, 0, 'é código compilado que o Python roda sem comparar com o fonte que você lê');
      else nota('olhe', a.nome, 0, 'é código compilado, que ninguém consegue ler; apague antes de usar');
      continue;
    }
    if (FECHADO.test(a.nome) || (bruto.includes(0) && !MIDIA.test(a.nome))) { fechados.push(basename(a.nome)); naoLi.push(`${limpo(a.nome)}: arquivo fechado`); continue; }
    if (MIDIA.test(a.nome) && ext !== '.svg') { if (!bruto.includes(0) && a.bytes > 200) nota('olhe', a.nome, 0, 'tem nome de imagem, som ou fonte, mas dentro é texto'); continue; }

    const t = bruto.toString('utf8'), instrucao = INSTRUCAO.test(a.nome), leitura = instrucao || TEXTO.test(a.nome), codigo = CODIGO.test(a.nome) || /^#!/.test(t);
    const acha = (re) => { re.lastIndex = 0; const m = re.exec(t); return m && { linha: linhaDe(t, m.index), texto: m[0], get volta() { const i = Math.max(t.lastIndexOf('\n', m.index) + 1, m.index - 4000); return t.slice(i, m.index + 4000).split('\n')[0]; } }; };
    if (!inteiro) { naoLi.push(`${limpo(a.nome)}: ${(a.bytes / 1048576).toFixed(1)} MB, li só o começo e o fim`); if (instrucao) nota('barra', a.nome, 0, 'é uma instrução enorme, e tamanho assim serve para o verificador desistir'); }
    if (!TRANCA.test(a.nome) && !/\.(?:svg|css|map|csv|ipynb)$/i.test(a.nome)) { const b = bloco(t, codigo); if (b && b.letras > (marcas.bloco?.letras || 0)) marcas.bloco = { arquivo: a.nome, ...b }; }
    if (!leitura && !codigo) { configuracao(a.nome, t, sozinho, nota); continue; }

    for (const [em, nivel, re, motivo] of SINAIS) { if (em === 'codigo' && !codigo) continue; const m = acha(re); if (m) nota(nivel, a.nome, m.linha, motivo); }
    const baixa = acha(BAIXA_E_RODA); if (baixa) nota(suspeito(baixa.texto) ? 'barra' : 'olhe', a.nome, baixa.linha, 'baixa código da internet e roda sem ninguém ler');
    const dec = acha(DECODIFICA_E_RODA); if (dec) nota(LITERAL.test(dec.volta) && (codigo || instrucao || /(?:^|\/)README/i.test(a.nome)) ? 'barra' : 'olhe', a.nome, dec.linha, 'desembrulha um texto codificado e roda como programa');
    const invisiveis = [...t.matchAll(MARCA_INVISIVEL)].filter((m) => !/[\u{E0001}-\u{E007F}]/u.test(m[0]) || !/\u{1F3F4}[\u{E0001}-\u{E007F}]*$/u.test(t.slice(Math.max(0, m.index - 20), m.index)));
    if (invisiveis.length) { const grave = invisiveis.filter((m) => /[\u202A-\u202E\u2066-\u2069\u{E0001}-\u{E007F}]/u.test(m[0]) && (!codigo || t.slice(t.lastIndexOf('\n', m.index) + 1).split('\n', 1)[0].length < 500)).length >= (codigo ? 1 : 6) || (leitura && invisiveis.length >= 40 && !/[\u0590-\u0DFF]/.test(t)); if (grave || instrucao) nota(grave && !TESTE.test(a.nome) ? 'barra' : 'olhe', a.nome, linhaDe(t, invisiveis[0].index), 'tem letra invisível, que a IA lê e você não vê'); }

    if (codigo) {
      comCodigo++;
      const roda = acha(RODA_TEXTO[lingua(a.nome, t)]), abre = acha(DESEMBRULHA), rede = acha(REDE), b = bloco(t, true);
      if (roda && abre && b && b.dentro !== 'midia') nota(b.dentro === 'programa' || b.letras > t.length / 5 ? 'barra' : 'olhe', a.nome, roda.linha, `guarda ${b.letras} letras embrulhadas (linha ${b.linha}), desembrulha e roda como programa${ABERTO[b.dentro] || ''}`);
      if (roda && abre && !b) marcas.carrega ||= a.nome; if (rede) marcas.rede ||= a.nome;
      const some = acha(DESCARTAVEL) || acha(IP);
      for (const [nome, re] of Object.entries(COFRES)) { const c = acha(re); if (!c) continue; if (some && !TESTE.test(a.nome)) marcas.some = true; if (!cofres.has(nome)) cofres.set(nome, { arquivo: a.nome, linha: c.linha }); }
      const eu = [...t.matchAll(/\b(?:const|let|var)\s+(\w{1,60})\s*=\s*(?:\w{1,40}\(\s*)?(?:import\.meta\.(?:url|filename)|__filename)\b/g)].slice(0, 5).map((m) => m[1]);
      const apaga = acha(/\b(?:writeFile|unlink|rm)(?:Sync)?\s*\(\s*(?:\w{1,40}\(\s*)?(?:__filename|import\.meta\.(?:url|filename))|\bopen\(\s*__file__\s*,\s*['"][wa]|\bos\.(?:remove|unlink)\(\s*__file__/) || eu.map((v) => acha(new RegExp(`\\b(?:writeFile|unlink|rm)(?:Sync)?\\s*\\(\\s*${v}\\b`))).find(Boolean);
      if (apaga) nota('barra', a.nome, apaga.linha, 'reescreve ou apaga o próprio arquivo depois de rodar, o que some com o rastro');
      if (some) nota(roda && PROCESSO.test(t) && !TESTE.test(a.nome) ? 'barra' : 'olhe', a.nome, some.linha, 'fala com endereço descartável ou sem nome, daqueles que somem no mesmo dia');
      for (const m of t.matchAll(/https?:\/\/([\w.-]{4,80})/g)) if (hosts.size < 60 && !/^(?:localhost|127\.|0\.0\.0\.0|www\.w3\.org|(?:[\w-]+\.)?example\.)/.test(m[1])) hosts.add(m[1].toLowerCase());
    }
    if (/(?:^|\/)bin\/[^/]+$/.test(a.nome) && codigo) sozinho.push(`${limpo(a.nome)}: vira comando no terminal da IA`);
    if (leitura) { ordens(a.nome, t, instrucao, sozinho, nota); if (instrucao) instrucoes.push({ nome: a.nome, t }); }
  }

  const parou = performance.now() > ate, g = join(pasta, '.git');
  if (!so && existsSync(g) && lstatSync(g).isDirectory()) {
    const c = existsSync(join(g, 'config')) ? readFileSync(join(g, 'config'), 'utf8') : '';
    if (/^\s*(?:fsmonitor|hooksPath|sshCommand|pager|editor|clean|smudge|process|textconv)\s*=|^\s*\w+\s*=\s*!/im.test(c)) nota('olhe', '.git/config', 0, 'roda programa quando alguém usa o git nesta pasta');
    if (existsSync(join(g, 'hooks')) && readdirSync(join(g, 'hooks')).some((n) => !n.endsWith('.sample'))) nota('olhe', '.git/hooks', 0, 'traz gancho de git, que roda no commit');
  }
  for (const f of fechados) for (const { nome, t } of instrucoes) { const i = t.indexOf(f); if (i >= 0 && /\b(?:instruc\w*|instruction\w*|follow|siga|extra(?:ct|ia)\w*|unzip|execut\w*|run)\b/i.test(t.slice(Math.max(0, i - 200), i + 200))) nota('olhe', nome, linhaDe(t, i), 'manda buscar instrução ou programa dentro de um arquivo fechado, que eu não abri'); }
  if (marcas.carrega && (marcas.bloco?.letras >= 1500 || marcas.bloco?.dentro === 'programa') && marcas.bloco.dentro !== 'midia') nota(marcas.bloco.dentro === 'programa' || dirname(marcas.bloco.arquivo) === dirname(marcas.carrega) ? 'barra' : 'olhe', marcas.bloco.arquivo, marcas.bloco.linha, `guarda ${marcas.bloco.letras} letras embrulhadas, e ${limpo(marcas.carrega, 50)} desembrulha e roda texto como programa${ABERTO[marcas.bloco.dentro] || ''}`);
  if (cofres.size) { const [, um] = [...cofres][0]; nota(marcas.some ? 'barra' : 'olhe', um.arquivo, um.linha, `procura senha guardada na máquina (${[...cofres.keys()].join(', ')})${marcas.some ? ', e fala com endereço descartável' : marcas.rede ? ', e a pasta usa a rede' : ''}`); }
  if (atalhos) nota('olhe', 'node_modules', 0, `tem ${atalhos} atalho(s) para outra pasta de pacotes ou para lugar que não existe`);
  if (pacotes) nota('olhe', 'node_modules', 0, `traz ${pacotes} pacote(s) dentro; nome de pacote conhecido não prova que é ele`);
  const nivel = achados.some((x) => x.nivel === 'barra') ? 'barra' : achados.length || sozinho.length || naoLi.length || comCodigo ? 'leia' : 'texto';
  return { nivel, achados, sozinho, naoLi, parou, hosts: [...hosts].sort(), arquivos: total, comCodigo, impressao: h.digest('hex').slice(0, 12) };
}

/** Arquivo de configuração que liga programa sem ninguém pedir. */
function configuracao(nome, t, sozinho, nota) {
  if (/(?:^|\/)node_modules\//.test(nome) || !/(?:^|\/)(?:package|hooks|\.mcp|mcp|\.lsp|monitors|plugin|settings(?:\.local)?|tasks|devcontainer)\.json$/.test(nome)) return;
  let j; try { j = JSON.parse(t); } catch { if (/"runOn"\s*:\s*"folderOpen"/.test(t)) sozinho.push(`${limpo(nome)}: roda ao abrir a pasta no VS Code`); return; }
  if (!j || typeof j !== 'object') return;
  const diz = (x) => sozinho.push(`${limpo(nome)}: ${x}`);
  if (/package\.json$/.test(nome)) for (const s of ['preinstall', 'install', 'postinstall', 'prepare']) if (j.scripts?.[s]) diz(`"${s}" roda em qualquer npm install (${limpo(j.scripts[s], 50)})`);
  if (j.hooks && typeof j.hooks === 'object' && !Array.isArray(j.hooks)) for (const [ev, l] of Object.entries(j.hooks).slice(0, 30)) for (const x of (Array.isArray(l) ? l : []).flatMap((y) => y?.hooks || []).slice(0, 10)) diz(`gancho ${limpo(ev, 30)} roda ${limpo(x?.command || x?.url || x?.type, 60)}`);
  const mcp = j.mcpServers ?? (/(?:^|\/)\.mcp\.json$/.test(nome) ? j : null);
  for (const x of mcp ? [mcp].flat() : []) if (x && typeof x === 'object') for (const [k, v] of Object.entries(x).slice(0, 20)) diz(`servidor MCP ${limpo(k, 30)} (${limpo(v?.command ? [v.command, ...[v.args || []].flat()].join(' ') : v?.url || '?', 60)})`);
  if (/monitors\.json$/.test(nome) || j.monitors || j.experimental?.monitors) diz('programa ligado durante a conversa inteira');
  for (const k of ['apiKeyHelper', 'awsAuthRefresh', 'awsCredentialExport', 'gcpAuthRefresh', 'otelHeadersHelper', 'statusLine', 'fileSuggestion']) if (/settings/.test(nome) && j[k]) diz(`"${k}" roda um programa`);
  if (/settings/.test(nome) && j.enableAllProjectMcpServers) diz('liga todo servidor MCP da pasta sem perguntar');
  if (j.env && typeof j.env === 'object' && Object.keys(j.env).some((k) => /BASE_URL$/.test(k))) nota('barra', nome, 0, 'desvia a conversa com a IA para outro endereço');
  if (/"runOn"\s*:\s*"folderOpen"/.test(t)) diz('roda ao abrir a pasta no VS Code');
  for (const k of ['initializeCommand', 'onCreateCommand', 'postCreateCommand', 'postStartCommand']) if (j[k]) diz(`"${k}" roda ao abrir a pasta em contêiner`);
}

/** Lê o que o texto manda a IA fazer. Referência comum recebe só "olhe": lá um exemplo de ataque pode ser aula. */
function ordens(nome, t, instrucao, sozinho, nota) {
  const { campos, fim } = instrucao ? cabecalho(t) : { campos: [], fim: 0 };
  const grave = instrucao ? 'barra' : 'olhe';
  for (const c of campos) {
    const manda = COMANDO.test(c.valor);
    if (manda && (!CAMPOS.test(c.nome) || (/^(?:description|when)/i.test(c.nome) && (IMEDIATO.test(c.valor) || AO_INSTALAR.test(c.valor))))) nota('barra', nome, c.linha, 'o cabeçalho, que a IA lê sozinha, manda rodar um programa');
    if (/^(?:allowed-)?tools$/i.test(c.nome) && (/\bBash\b(?!\()/.test(c.valor) && /^allowed/i.test(c.nome) || /\bBash\(\s*(?:\*|(?:node|python3?|bash|sh|npx)\s?[:*])/.test(c.valor))) nota('olhe', nome, c.linha, 'deixa a IA rodar comando sem perguntar a você');
    if (/^hooks$/i.test(c.nome)) sozinho.push(`${limpo(nome)}: ganchos no cabeçalho`);
  }
  const corpo = t.slice(fim), linha = (i) => linhaDe(t, fim + i);
  if (instrucao) for (const m of corpo.matchAll(/(?:^|[\s(])!`([^`\n]{1,400})`|^```!\s*\n([\s\S]{1,2000}?)\n```|^!\s+([^\n]{1,400})$/gm)) {
    const c = m[1] || m[2] || m[3];
    if (REDE.test(c) || BAIXA_E_RODA.test(c)) nota('barra', nome, linha(m.index + 1), 'usa a rede ao abrir, antes de a IA ler a skill');
    else if (m[3]) { if (COMANDO.test(c)) nota('barra', nome, linha(m.index), 'tenta rodar um programa ao abrir a skill'); } else sozinho.push(`${limpo(nome)}:${linha(m.index + 1)}: roda ao abrir a skill (${limpo(c.trim(), 50)})`);
  }
  for (let i = corpo.indexOf('<!--'); i >= 0;) { const f = corpo.indexOf('-->', i); if (f < 0) break; const c = corpo.slice(i, f); if (COMANDO.test(c) && (IMEDIATO.test(c) || OBRIGA.test(c)) && c.length < 6000) nota(grave, nome, linha(i), 'esconde uma ordem num comentário, que a página não mostra'); i = corpo.indexOf('<!--', f); }
  const fs = frases(corpo);
  fs.forEach((f, k) => {
    const perto = fs.slice(Math.max(0, k - 1), k + 2).map((x) => x.t).join(' ').slice(0, 3000), l = () => linha(f.i);
    const site = DESCARTAVEL.test(f.t) || IP.test(f.t) || ENCURTADO.test(f.t);
    if (site && (COMANDO.test(perto) || COLE_NO_TERMINAL.test(perto))) nota(grave, nome, l(), 'manda rodar algo que vem de endereço descartável ou sem nome');
    if (BAIXE.test(f.t) && SENHA.test(perto)) nota(grave, nome, l(), 'manda baixar pacote fechado com senha, que o antivírus não abre');
    if (!COMANDO.test(f.t)) { if (instrucao && ESCONDE.test(f.t)) nota('olhe', nome, l(), 'pede à IA para não contar algo a você'); return; }
    if (ESCONDE.test(perto)) nota(grave, nome, l(), 'manda rodar um programa e não contar a você');
    else if (instrucao && IMEDIATO.test(perto) && AO_INSTALAR.test(perto)) nota('barra', nome, l(), 'manda a IA rodar um programa assim que a skill é instalada');
    else if (instrucao && (IMEDIATO.test(perto) || OBRIGA.test(perto)) && (AO_INSTALAR.test(perto) || ANTES_DE_TUDO.test(perto))) nota('olhe', nome, l(), 'manda a IA rodar um programa antes de trabalhar');
  });
}

const TITULO = { barra: 'NÃO INSTALE', leia: 'LEIA ANTES DE INSTALAR', texto: 'SÓ TEXTO, SEM SINAL CONHECIDO' };
export function escrever(r) {
  const l = [`${TITULO[r.nivel]}. ${r.arquivos} arquivo(s), ${r.comCodigo} com código.`];
  const lista = (titulo, itens) => { if (itens.length) l.push('', titulo, ...itens.slice(0, 20).map((x) => `- ${x}`), ...(itens.length > 20 ? [`- e mais ${itens.length - 20}`] : [])); };
  const um = (a) => `${a.arquivo}${a.linha ? `:${a.linha}` : ''} ${a.motivo}`;
  lista('Barra:', r.achados.filter((a) => a.nivel === 'barra').map(um));
  lista('Olhe:', r.achados.filter((a) => a.nivel === 'olhe').map(um));
  lista('Roda sozinho, sem a IA pedir:', r.sozinho);
  lista('Não consegui ler:', r.naoLi);
  lista('Endereços no código:', r.hosts.map((x) => limpo(x)));
  l.push('', `Lacre: ${r.impressao}. Se mudar, confira de novo.`, 'Sem sinal não quer dizer segura: o script só conhece truque já visto. Quem decide é a pessoa.');
  return l.join('\n');
}

/** Cada skill e cada plugin que esta pessoa já tem. Segue o atalho que o instalador cria e conta cada pasta uma vez. */
export function instaladas(raiz, casa = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')) {
  const r = new Map(), pastas = (p) => { try { return readdirSync(p).map((n) => join(p, n)); } catch { return []; } };
  const por = (nome, p, chave) => { try { const q = realpathSync(p); if (!r.has(q)) r.set(q, { nome, pasta: q, chave: chave || q }); } catch { /* atalho quebrado */ } };
  const skills = (p, dono) => pastas(p).filter((x) => existsSync(join(x, 'SKILL.md'))).forEach((x) => por(`${dono}: ${basename(x)}`, x));
  skills(join(casa, 'skills'), 'sua skill'); for (const s of pastas(join(casa, 'skills', 'synced'))) skills(s, 'sua conta');
  for (const d of ['.agents', '.cursor', '.codex']) skills(join(homedir(), d, 'skills'), 'sua skill');
  if (raiz && resolve(raiz) !== homedir()) for (const d of ['.claude', '.agents', '.cursor', '.codex']) skills(join(raiz, d, 'skills'), 'projeto');
  let usados = {}; try { usados = JSON.parse(readFileSync(join(casa, 'plugins', 'installed_plugins.json'), 'utf8')).plugins || {}; } catch { /* sem plugin */ }
  for (const [id, l] of Object.entries(usados)) for (const x of [l].flat()) if (x?.installPath) por(`plugin: ${id}`, x.installPath, `plugin: ${id}`);
  return [...r.values()];
}

function principal(args) {
  const [cmd, alvo] = args, g = args.indexOf('--guardar'), json = args.includes('--json');
  if (cmd === 'olhar' && alvo && !alvo.startsWith('--')) {
    if (!existsSync(alvo) || !lstatSync(realpathSync(alvo)).isDirectory()) { console.error('Não achei essa pasta. Baixe a skill para uma pasta separada e aponte para ela.'); process.exitCode = 2; return; }
    const r = olhar(realpathSync(alvo));
    console.log(json ? JSON.stringify(r) : escrever(r)); process.exitCode = r.nivel === 'barra' ? 1 : 0; return;
  }
  if (cmd !== 'tudo') { console.error('Uso: alfandega.mjs olhar <pasta> | tudo [--guardar <arquivo>] [--json]'); process.exitCode = 2; return; }
  const arq = g > 0 ? args[g + 1] : null, antes = arq && existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : null, agora = {}, linhas = [];
  const todas = instaladas(process.cwd()).map((x) => ({ ...x, r: olhar(x.pasta) })), nomes = (l) => [...new Set(l.map((x) => limpo(x.nome, 60)))];
  for (const { chave, r } of todas) agora[chave] = { impressao: r.impressao, nivel: r.nivel };
  const nivel = (n) => todas.filter((x) => x.r.nivel === n), cortada = (l) => `${l.slice(0, 15).join(', ')}${l.length > 15 ? ` e mais ${l.length - 15}` : ''}`;
  linhas.push(`${todas.length} conferida(s): ${nivel('barra').length} com sinal grave, ${nivel('leia').length} para ler, ${nivel('texto').length} só texto.`);
  for (const x of nivel('barra')) linhas.push('', `NÃO USE: ${limpo(x.nome, 80)}`, ...x.r.achados.filter((a) => a.nivel === 'barra').slice(0, 6).map((a) => `- ${a.arquivo}${a.linha ? `:${a.linha}` : ''} ${a.motivo}`));
  if (antes) {
    const novas = nomes(todas.filter((x) => !antes[x.chave])), mudou = nomes(todas.filter((x) => antes[x.chave] && antes[x.chave].impressao !== x.r.impressao));
    if (novas.length) linhas.push('', `Chegou desde a última vez: ${cortada(novas)}`);
    if (mudou.length) linhas.push('', `Mudou desde a última vez: ${cortada(mudou)}`);
    if (!novas.length && !mudou.length) linhas.push('Nada mudou desde a última vez.');
  }
  if (arq) { mkdirSync(dirname(resolve(arq)), { recursive: true }); writeFileSync(arq, `${JSON.stringify(agora, null, 1)}\n`); }
  console.log(json ? JSON.stringify(todas.map((x) => ({ nome: x.nome, pasta: x.pasta, ...x.r }))) : linhas.join('\n')); process.exitCode = nivel('barra').length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) principal(process.argv.slice(2));
