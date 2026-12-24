// Padrões de chave usados pela guarda, pelo raio-x e pela verificação de segurança. Nunca devolvem o valor achado.
const PADROES = [
  ['chave da AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token do GitHub', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['chave da Anthropic', /\bsk-ant-[A-Za-z0-9_-]{24,}/],
  ['chave da OpenAI', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/],
  ['chave de produção da Stripe', /\b[rs]k_live_[A-Za-z0-9]{16,}/],
  ['chave do Google', /\bAIza[A-Za-z0-9_-]{35}/],
  ['token do Slack', /\bxox[abprs]-[A-Za-z0-9-]{12,}/],
  ['chave privada', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
  ['senha dentro de endereço de banco', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:/@]+:(?!\$|<|senha@|password@)[^\s@$<]{6,}@(?!localhost|127\.)/],
];
export const acharSegredos = (texto) => PADROES.filter(([, re]) => re.test(texto)).map(([nome]) => nome);
export const arquivoDeSegredo = (nome) =>
  /(^|\/)\.env(\.[^/]+)?$/.test(nome) && !/\.(example|exemplo|sample|template)$/.test(nome) || /\.(pem|p12|pfx|key)$|(^|\/)id_(rsa|ed25519)$/.test(nome);
