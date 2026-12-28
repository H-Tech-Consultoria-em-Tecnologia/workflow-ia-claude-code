#!/usr/bin/env node
// No fim da resposta, para o turno sozinho que passou da hora e devolve à IA a afirmação que o projeto ou a trilha desmentem. Uma vez só. Copyright 2026 H.Tech. Apache-2.0.
import { readFileSync } from 'node:fs';
import { conferirFatos } from '../scripts/fatos.mjs';
import { passouDaHora } from '../scripts/sozinho.mjs';
import { acharRaiz, participa, registrar } from '../scripts/trilha.mjs';
try {
  const e = JSON.parse(readFileSync(0, 'utf8')), raiz = acharRaiz(e.cwd || process.cwd());
  const chega = participa(raiz) && passouDaHora(raiz, e.session_id);
  if (chega) console.log(JSON.stringify({ continue: false, stopReason: chega }));
  else if (!e.stop_hook_active && participa(raiz) && e.last_assistant_message) {
    const erros = conferirFatos(e.last_assistant_message, raiz, { sessao: e.session_id });
    if (erros.length) {
      registrar(raiz, { tipo: 'afirmacao-sem-prova', sessao: e.session_id, motivo: erros.join('; ') });
      console.log(JSON.stringify({ decision: 'block', reason: `Workflow IA: a sua resposta não bate com os fatos: ${erros.join('; ')}. Confira de verdade e corrija para a pessoa, em uma frase, dizendo o que estava errado. Se não der para conferir, diga "não conferi".` }));
    }
  }
} catch (erro) { console.error(`Workflow IA: não conferi a resposta (${erro.message}).`); }
