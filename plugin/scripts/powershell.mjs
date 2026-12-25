// PowerShell: escreve o pedido como a guarda já entende, porque no Windows a IA usa esta ferramenta no lugar do Bash. Copyright 2026 H.Tech. Apache-2.0.
const NOMES = {
  cat: 'get-content gc type', grep: 'select-string sls findstr', cp: 'copy-item copy cpi', mv: 'move-item move mi rename-item ren', rm: 'remove-item del erase rd rmdir ri',
  tee: 'set-content add-content out-file clear-content new-item ni sc ac', curl: 'invoke-webrequest iwr invoke-restmethod irm', bash: 'invoke-expression iex', xxd: 'format-hex',
};
const TROCA = Object.fromEntries(Object.entries(NOMES).flatMap(([n, l]) => l.split(' ').map((x) => [x, n])));
const OPCOES = { '-recurse': '-r', '-method': '-X', '-body': '-d', '-infile': '-T', '-outfile': '-o', '-path': '', '-literalpath': '', '-filepath': '', '-uri': '', '-force': '', '-raw': '' };

export function dePowerShell(comando) {
  const partes = comando.replace(/`\r?\n/g, ' ').replace(/`(.)/g, '$1').replace(/\\/g, '/').match(/"[^"]*"|'[^']*'|[^"']+|["']/g) || [];
  // O que está entre aspas é texto; fora delas, bloco e parêntese abrem um comando novo.
  const solto = partes.map((x) => (/^["'].+["']$/s.test(x) ? x : x.replace(/\$env:(userprofile|home)\b/gi, '~').replace(/[{}()]/g, ' ; ').replace(/(^|[;|\n]\s*)&(?!&)\s*/g, '$1').replace(/(^|[;|\n]\s*)\$[\w:]+\s*\+?=\s*/g, '$1'))).join('');
  let inicio = true, saida = '';
  for (const x of solto.match(/"[^"]*"|'[^']*'|\s+|&&|\|\||[;|]|[^\s;|&"']+|./g) || []) {
    if (/^(&&|\|\||[;|&])$/.test(x) || /\n/.test(x)) { inicio = true; saida += x; continue; }
    if (/^\s+$/.test(x)) { saida += x; continue; }
    const k = x.replace(/^["']|["']$/g, '').toLowerCase();
    if (inicio) { const n = k.replace(/\.(exe|cmd)$/, ''); saida += TROCA[n] || (n === k ? x : n); inicio = false; }
    else saida += Object.hasOwn(OPCOES, k) ? OPCOES[k] : x;
  }
  return saida;
}
/** Caminhos e nomes soltos no pedido, para achar arquivo de segredo lido por dentro do .NET. */
export const palavras = (comando) => comando.replace(/\\/g, '/').split(/[\s'"`(),;=|&{}<>]+/).filter(Boolean);
