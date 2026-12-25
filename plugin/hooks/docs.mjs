#!/usr/bin/env node
// No fim da resposta, refaz os blocos vivos da documentação e avisa a pessoa sobre página velha. Copyright 2026 H.Tech. Apache-2.0.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gerar, vencidas } from '../scripts/docs.mjs';
import { acharRaiz, participa } from '../scripts/trilha.mjs';
try {
  const e = JSON.parse(readFileSync(0, 'utf8')), raiz = acharRaiz(e.cwd || process.cwd());
  const cfg = join(raiz, '.workflow-ia.json'), liga = existsSync(cfg) && JSON.parse(readFileSync(cfg, 'utf8')).docs === 'vivas';
  if (liga && participa(raiz) && !e.stop_hook_active) {
    const m = gerar(raiz), v = vencidas(raiz), t = [m.length && `atualizei ${m.join(', ')}`, v.length && `para reler: ${v.slice(0, 3).join('; ')}`].filter(Boolean);
    if (t.length) console.log(JSON.stringify({ systemMessage: `Workflow IA, documentação: ${t.join('. ')}.` }));
  }
} catch (erro) { console.error(`Workflow IA: não atualizei a documentação (${erro.message}).`); }
