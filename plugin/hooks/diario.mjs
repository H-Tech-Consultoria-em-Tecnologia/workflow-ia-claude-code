#!/usr/bin/env node
// Escreve na trilha o que a IA acabou de fazer. Só em projeto que usa o fluxo. Copyright 2026 H.Tech. Apache-2.0.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { acharRaiz, participa, registrar } from '../scripts/trilha.mjs';

const alvoDe = (t) => t.command || t.file_path || t.notebook_path || t.skill || t.description || `campos: ${Object.keys(t).join(', ')}`;
const commitDe = (t, cwd) => (/\bgit\b[^;&|]*\bcommit\b/.test(t.command || '') ? spawnSync('git', ['log', '-1', '--format=%h'], { cwd }).stdout?.toString().trim() || undefined : undefined);
try {
  const feito = JSON.parse(readFileSync(0, 'utf8'));
  const pasta = feito.cwd || process.cwd(), raiz = acharRaiz(pasta), entrada = feito.tool_input || {};
  const tipo = feito.hook_event_name === 'PostToolUseFailure' ? 'falha' : 'acao';
  if (participa(raiz)) registrar(raiz, { tipo, sessao: feito.session_id, agente: feito.agent_type, pedido: feito.tool_use_id, ferramenta: feito.tool_name, alvo: alvoDe(entrada), commit: commitDe(entrada, pasta) });
} catch (erro) { console.error(`Workflow IA: esta ação ficou fora da trilha (${erro.message}).`); process.exitCode = 2; }
