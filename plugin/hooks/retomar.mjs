#!/usr/bin/env node
// No começo da conversa, lembra a frente que ficou aberta. Só fala quando há uma. Copyright 2026 H.Tech. Apache-2.0.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
try {
  const pasta = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), 'frentes');
  const abertas = existsSync(pasta) ? readdirSync(pasta).filter((n) => /^[a-z0-9][a-z0-9-]*\.md$/.test(n) && !/^- Aceito por:[ \t]*\S/m.test(readFileSync(join(pasta, n), 'utf8'))) : [];
  if (abertas.length) console.log(`Workflow IA: frente(s) sem aceite: ${abertas.slice(0, 5).map((n) => n.slice(0, -3)).join(', ')}. Se a pessoa quiser continuar, use a skill workflow-ia:fazer.`);
} catch { /* nunca atrapalha a abertura */ }
