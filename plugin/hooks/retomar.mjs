#!/usr/bin/env node
// No começo da conversa, avisa o que ficou aberto e o que mudou sem aprovação. Copyright 2026 H.Tech. Apache-2.0.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { drift } from '../scripts/skills.mjs';
import { turno } from '../scripts/sozinho.mjs';
import { acharRaiz, lerTrilha, participa, pastaDeTrabalho, registrar } from '../scripts/trilha.mjs';
try {
  let e = {}; try { e = JSON.parse(readFileSync(0, 'utf8')); } catch { /* sem entrada */ }
  const raiz = acharRaiz(e.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd());
  if (participa(raiz)) {
    const pasta = join(pastaDeTrabalho(raiz), 'frentes');
    const abertas = existsSync(pasta) ? readdirSync(pasta).filter((n) => /^[a-z0-9][a-z0-9-]*\.md$/.test(n) && !/^- Aceito por:[ \t]*\S/m.test(readFileSync(join(pasta, n), 'utf8'))) : [];
    if (abertas.length) console.log(`Workflow IA: frente(s) sem aceite: ${abertas.slice(0, 5).map((n) => n.slice(0, -3)).join(', ')}. Se a pessoa quiser continuar, use a skill workflow-ia:fazer.`);
    const t = turno(raiz);
    if (t && (!t.fim || Date.now() - t.fim < 86400000)) console.log(`Workflow IA: houve trabalho sem ninguém na tela em ${t.frente}. Se a pessoa chegou agora, ofereça o relatório da skill workflow-ia:sozinho.`);
    const mudou = drift(raiz).filter((x) => !['em dia', 'sem aprovação'].includes(x.estado));
    if (mudou.length) console.log(`Workflow IA: avise a pessoa antes de seguir. ${mudou.map((x) => `${x.nome}: ${x.estado}`).join('; ')}.`);
    if (lerTrilha(raiz).quebra) console.log('Workflow IA: avise a pessoa. A trilha foi alterada ou cortada; rode a skill workflow-ia:auditar.');
    registrar(raiz, { tipo: 'sessao', sessao: e.session_id, alvo: e.source, modelo: e.model });
  }
} catch (erro) { console.error(`Workflow IA: não consegui conferir o começo (${erro.message}).`); }
