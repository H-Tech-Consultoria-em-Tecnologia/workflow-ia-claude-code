// Reconhece o que mexe em produção ou sai desta máquina. Copyright 2026 H.Tech. Apache-2.0.
const PLATAFORMAS = [
  [/^kubectl\b.*\s(apply|delete|create|replace|patch|scale|rollout (restart|undo)|set|drain|exec|edit|cp)\b/, 'muda o cluster', /--dry-run/],
  [/^helm\b.*\s(install|upgrade|uninstall|rollback)\b/, 'muda o cluster', /--dry-run/],
  [/^(terraform|tofu)\b.*\s(apply|destroy|import|taint|state (rm|mv|push))\b/, 'muda a infraestrutura'],
  [/^pulumi\b.*\s(up|destroy|import|refresh)\b/, 'muda a infraestrutura'],
  [/^railway\b.*\s(up|redeploy|restart|down|delete|remove|run|ssh|connect|add|deploy|variables? (--set|set|delete)|volume (add|delete|update|detach)|environment (new|delete))\b/, 'muda ou abre a Railway'],
  [/^railway\b.*\s--set\b/, 'muda a Railway'],
  [/^(railway (variables?|vars)|heroku config|vercel env (pull|ls)|netlify env:(list|get)|(aws|gcloud|az)\b.*\b(get-secret-value|secrets versions access|keyvault secret show)|doppler secrets|op (read|item get))\b/, 'mostra os segredos da plataforma à IA'],
  [/^vercel\b.*(\s--prod\b|\s(promote|rollback|remove|rm|alias|env (add|rm))\b)/, 'muda a Vercel'],
  [/^(fly|flyctl)\b.*\s(deploy|destroy|restart|scale|secrets (set|unset)|ssh|proxy|volumes (destroy|extend))\b/, 'muda ou abre a Fly'],
  [/^heroku\b.*\s(pg:(reset|push|psql|copy|promote)|run|releases:rollback|config:(set|unset)|apps:destroy|ps:(scale|restart)|container:release)\b/, 'muda ou abre o Heroku'],
  [/^netlify\b.*\sdeploy\b.*\s(--prod|-p)\b/, 'publica na Netlify'],
  [/^wrangler\b.*\s(deploy|publish|delete|rollback|secret (put|delete))\b/, 'muda a Cloudflare', /--dry-run/],
  [/^wrangler\b.*\sd1\b.*\s--remote\b/, 'mexe no banco remoto'],
  [/^firebase\b.*\s(deploy|\S+:delete)\b/, 'muda o Firebase'],
  [/^supabase\b.*\s(db push|functions deploy|secrets (set|unset)|projects delete|migration repair)\b/, 'muda o Supabase'],
  [/^(aws|gcloud|az|doctl)\b.*\s(delete|rm|rb|remove|terminate|update|create|deploy|put|modify|stop|start|restart|set|run|reboot|scale|sync|cp|mv|invoke|purge)(-[a-z-]+)?\b/, 'muda a nuvem'],
  [/^(ansible-playbook|eb deploy|cap \S+ deploy|(sls|serverless) (deploy|remove))\b/, 'muda servidores', /--check\b/],
  [/^eas\b.*\s(submit|update)\b/, 'publica o aplicativo'],
  [/^prisma\b.*\s(migrate deploy|db push)\b/, 'muda o banco'],
  [/^((npm|pnpm|yarn|bun|cargo|poetry|uv)\b.*\spublish|twine upload|gem push|docker (image )?push|podman push)\b/, 'publica para fora desta máquina', /--dry-run/],
  [/^gh\b.*\s(release (create|delete|edit)|workflow run|secret (set|delete)|variable (set|delete)|repo (delete|edit|archive|create))\b/, 'muda o GitHub do projeto'],
  [/^gh api\b.*(-X|--method)[ =]?(DELETE|PUT|PATCH)\b/i, 'muda o GitHub do projeto'],
  [/^(ssh|sftp|mosh)\s/, 'abre outra máquina'],
  [/^(scp|rsync)\b.*\s(\S+@)?[\w.-]+:\S*/, 'fala com outra máquina'],
  [/^(npm|pnpm|yarn|bun)( run)? \S*(deploy|release|publish|prod)\S*/, 'roda um script de publicação', /--dry-run|^\S+( run)? (build|test|install|ci)\b/],
  [/^(make|just|task)\b.*\s\S*(deploy|release|publish|prod)\S*/, 'roda um script de publicação'],
  [/^((ba|z|da)?sh |\.\/|node |python3? )?\S*(deploy|publicar|release)\S*\.(sh|m?js|py|ts)\b/, 'roda um script de publicação'],
];
const LEITURA = /^((ba|z|da)?sh -n|cat|less|head|tail|grep|rg|ls|wc|git|echo|printf|sed|awk|find|diff|test|chmod|node --check|bat|eza|file|stat|cp|mkdir|touch)\b/;
const BANCOS = /^(psql|mysql|mariadb|mongosh?|redis-cli|pg_restore|pg_dump|sqlcmd|mysqldump)$/;
const MIGRA = /\b(migrate|migration|db:\w+|alembic|flyway|liquibase|sqlx|knex|typeorm|sequelize|seed)\b/i;
const PROD = /(^|[^a-z])(prod|prd|production|producao|produção)([^a-z]|$)/i;

export const local = (h) => !h || /^(localhost|127\.[\d.]+|0\.0\.0\.0|\[?::1\]?|host\.docker\.internal)$/i.test(h) || /\.(local|test|localhost)$/i.test(h) || !h.includes('.');
function hospedeiro(u) {
  const m = u.match(/^(?:[a-z][\w+.-]*:\/\/)?(?:[^@/\s]*@)?(\[[^\]]+\]|[^:/?#\s]+)/i);
  return m ? m[1] : '';
}

/** Devolve { nivel: 'portao' | 'perguntar', motivo } ou null. p é o comando já separado em palavras. */
export function tocaProducao(p, { hostsDeTeste = [], seguros = [] } = {}) {
  while (/^(npx|bunx|pnpx)$/.test(p[0]) || (/^(pnpm|yarn|npm)$/.test(p[0]) && /^(dlx|exec|x)$/.test(p[1]))) {
    p = p.slice(/^(npx|bunx|pnpx)$/.test(p[0]) ? 1 : 2);
    while (p[0]?.startsWith('-')) p = p.slice(1);
    if (!p.length) return null;
    p = [p[0].replace(/(?<=.)@.*$/, ''), ...p.slice(1)];
  }
  p = [p[0].replace(/^.*\/(?=[^/]+$)/, (m) => (/\.(sh|m?js|py|ts)$/.test(p[0]) ? m : '')), ...p.slice(1)];
  const t = p.join(' ');
  for (const s of seguros) { try { if (new RegExp(s, 'i').test(t)) return null; } catch { /* expressão inválida */ } }
  if (/(^|\s)(--help|--version|help)(\s|$)/.test(t)) return null;
  if (!LEITURA.test(t)) for (const [re, motivo, fora] of PLATAFORMAS) if (re.test(t) && !fora?.test(t)) return { nivel: 'portao', motivo };
  const externo = (h) => !local(h) && !hostsDeTeste.some((x) => h === x || h.endsWith(`.${x}`));
  if (p[0] === 'curl' || p[0] === 'wget' || p[0] === 'http' || p[0] === 'https') {
    const metodo = t.match(/(?:-X|--request|--method)[ =]?([A-Za-z]+)/)?.[1]?.toUpperCase() || (/^https?$/.test(p[0]) ? p.find((x) => /^(POST|PUT|PATCH|DELETE)$/.test(x)) : '');
    const manda = p.some((a) => /^(-d|--data.*|-F|--form.*|-T|--upload-file|--json|--post-data.*|--post-file.*|--body-.*)$/.test(a) || /^-[a-zA-Z]*[dFT].*/.test(a) && !a.startsWith('--')) && !/^GET$/.test(metodo || '') && !p.some((a) => a === '--get' || /^-[a-zA-Z]*G/.test(a));
    if (!manda && !/^(POST|PUT|PATCH|DELETE)$/.test(metodo || '')) return null;
    const alvos = p.slice(1).filter((x) => /^[a-z]+:\/\//i.test(x) || /^\$\{?\w/.test(x) || /^[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/.test(x));
    if (alvos.some((x) => /^([a-z]+:\/\/)?[^/]*\$/i.test(x))) return { nivel: 'portao', motivo: 'manda dado para um endereço que está numa variável' };
    if (alvos.some((x) => externo(hospedeiro(x)))) return { nivel: 'portao', motivo: 'manda dado ou ordem para fora desta máquina' };
    return null;
  }
  if (BANCOS.test(p[0])) {
    const urls = p.filter((x) => /:\/\//.test(x)).map(hospedeiro);
    p.forEach((x, i) => { if (/^(-h|--host)$/.test(x)) urls.push(p[i + 1] || ''); const m = x.match(/^(?:--host=|-h(?=.))(.+)/); if (m) urls.push(m[1]); });
    if (urls.some(externo) || PROD.test(t)) return { nivel: 'portao', motivo: 'abre um banco fora desta máquina' };
    if (/\$\{?\w*(URL|HOST|DSN|URI)/i.test(t)) return { nivel: 'perguntar', motivo: 'O endereço do banco está numa variável. Confira se não é o de produção.' };
    return null;
  }
  if (MIGRA.test(t) && PROD.test(t) && !LEITURA.test(t)) return { nivel: 'portao', motivo: 'muda o banco de produção' };
  return null;
}

/** Ferramentas de conector (MCP) que apagam, publicam ou mudam dado. */
export function conectorSensivel(nome, entrada = {}) {
  const f = nome.split('__').slice(2).join('__').toLowerCase().replace(/-/g, '_');
  if (/merge_pull|pull_request_merge|approve_pull|merge_pr\b/.test(f) || (/review/.test(f) && /approve/i.test(entrada.event || ''))) return { nivel: 'barrar', motivo: 'Juntar ou aprovar a PR é decisão de uma pessoa.' };
  const sql = entrada.sql ?? entrada.query;
  if (/(execute|run|query).*sql|^(execute|query)$/.test(f) && typeof sql === 'string') return /^\s*(select|show|explain)\b/i.test(sql) && !/;\s*\S|\b(insert|update|delete|drop|alter|truncate|into)\b/i.test(sql) ? null : { nivel: 'portao', motivo: 'muda dado por um conector' };
  return /(^|_)(delete|remove|drop|destroy|deploy|redeploy|publish|apply|migrate|migration|restart|rollback|purge|trash|execute_sql|send)(_|$)/.test(f) ? { nivel: 'portao', motivo: 'apaga, publica ou envia algo por um conector' } : null;
}
