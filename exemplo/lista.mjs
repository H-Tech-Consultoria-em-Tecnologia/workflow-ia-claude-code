// Mostra a lista do dia: node lista.mjs dia.json
import { readFileSync } from 'node:fs';
import { somarEncomendas } from './encomendas.mjs';
try {
  for (const [produto, quantidade] of Object.entries(somarEncomendas(JSON.parse(readFileSync(process.argv[2], 'utf8'))))) console.log(`${produto}: ${quantidade}`);
} catch (erro) {
  console.error(`A lista não saiu. ${erro.message}`);
  process.exitCode = 1;
}
