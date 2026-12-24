#!/usr/bin/env node
// Lê a frase digitada pela pessoa e abre o portão. A IA não consegue digitar aqui. Copyright 2026 H.Tech. Apache-2.0.
import { readFileSync } from 'node:fs';
import { aceitar, decidir } from '../scripts/ficha.mjs';
import { lerFrase, liberar } from '../scripts/portao.mjs';
import { aprovar } from '../scripts/skills.mjs';
import { acharRaiz, registrar } from '../scripts/trilha.mjs';

const IA = /\b(claude|ia|agente|assistente|copilot|gpt|codex|nome)\b/iu;
try {
  const e = JSON.parse(readFileSync(0, 'utf8'));
  const f = lerFrase(e.prompt || '');
  if (f) {
    const raiz = acharRaiz(e.cwd || process.cwd()), [a, b, c, d] = f.partes, extra = { sessao: e.session_id, pedido: e.prompt_id };
    const pessoa = f.tipo === 'decisao' ? c : b;
    let erros = [], feito = '';
    if (e.agent_id) erros = ['a frase veio de um agente, e não da pessoa'];
    else if (IA.test(pessoa)) erros = ['escreva o seu nome no lugar de "<nome dela>"'];
    else if (f.tipo === 'aceite') { erros = aceitar(raiz, a.toLowerCase(), pessoa, extra); feito = `Aceite de ${a} registrado por ${pessoa}.`; }
    else if (f.tipo === 'liberacao') {
      if (!liberar(raiz, a, pessoa)) erros = ['este código não existe ou venceu; peça de novo à IA'];
      else { registrar(raiz, { ...extra, tipo: 'liberacao', codigo: a.toUpperCase(), pessoa }); feito = `Liberado por ${pessoa}: o pedido ${a.toUpperCase()}, uma vez, por 10 minutos. Repita o mesmo pedido, sem mudar nada.`; }
    } else if (f.tipo === 'decisao') { erros = decidir(raiz, /^t/i.test(a) ? 'trilha' : 'revisão', b.toLowerCase(), pessoa, d, extra); feito = `Decisão sobre ${a} de ${b} registrada por ${pessoa}.`; }
    else {
      const nome = f.tipo === 'instrucoes' ? 'instrucoes' : a.toLowerCase();
      erros = aprovar(raiz, nome, pessoa); feito = `"${nome}" aprovada por ${pessoa} nesta versão.`;
      if (!erros.length) registrar(raiz, { ...extra, tipo: 'aprovacao', alvo: nome, pessoa });
    }
    const texto = erros.length ? `Não registrei: ${erros.join('; ')}.` : feito;
    console.log(JSON.stringify({ systemMessage: `Workflow IA: ${texto}`, hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: `Workflow IA: ${texto}` } }));
  }
} catch (erro) { console.error(`Workflow IA: não consegui ler a frase (${erro.message}).`); process.exitCode = 1; }
