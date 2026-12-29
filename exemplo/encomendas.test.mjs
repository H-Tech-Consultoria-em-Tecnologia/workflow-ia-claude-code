import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { somarEncomendas } from './encomendas.mjs';

test('R1: soma por produto', () => {
  assert.deepEqual(somarEncomendas([{ numero: 1, produto: 'pão', quantidade: 30 }, { numero: 2, produto: 'pão', quantidade: 20 }]), { pão: 50 });
});
test('R2: pedido repetido conta uma vez', () => {
  const p = { numero: 1, produto: 'bolo', quantidade: 1 };
  assert.deepEqual(somarEncomendas([p, p]), { bolo: 1 });
});
test('R2: quantidade zero é recusada', () => {
  assert.throws(() => somarEncomendas([{ numero: 9, produto: 'bolo', quantidade: 0 }]), /Pedido 9/);
});
test('R2: mesmo número como texto, em outra anotação, conta uma vez', () => {
  assert.deepEqual(somarEncomendas([{ numero: 1, produto: 'pão', quantidade: 3 }, { numero: '1', produto: 'pão', quantidade: 3 }]), { pão: 3 });
});
test('R1: um pedido pode ter dois produtos', () => {
  assert.deepEqual(somarEncomendas([{ numero: 1, produto: 'pão', quantidade: 30 }, { numero: 1, produto: 'bolo', quantidade: 2 }]), { pão: 30, bolo: 2 });
});
test('R2: linha sem número ou sem produto avisa em vez de sumir', () => {
  assert.throws(() => somarEncomendas([{ produto: 'pão', quantidade: 5 }]), /linha 1: falta o número/);
  assert.throws(() => somarEncomendas([{ numero: 1, quantidade: 5 }]), /Pedido 1: falta o produto/);
});
test('R1: espaço e maiúscula não separam o mesmo produto', () => {
  assert.deepEqual(somarEncomendas([{ numero: 1, produto: 'pão', quantidade: 30 }, { numero: 2, produto: ' Pão ', quantidade: 20 }]), { pão: 50 });
  assert.deepEqual(somarEncomendas([{ numero: 1, produto: 'pão  doce', quantidade: 1 }, { numero: 2, produto: 'pão doce', quantidade: 1 }]), { 'pão doce': 2 });
  assert.throws(() => somarEncomendas([{ numero: 1, produto: '  ', quantidade: 5 }]), /falta o produto/);
});
test('R2: repetido com quantidade diferente avisa', () => {
  assert.throws(() => somarEncomendas([{ numero: 1, produto: 'pão', quantidade: 30 }, { numero: 1, produto: 'pão', quantidade: 20 }]), /Pedido 1: pão aparece com 30 e com 20/);
});
test('R1 e R2: a lista mostra o total, ou o aviso no lugar dele', (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'padaria-'));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  const listar = (pedidos) => { const p = join(pasta, 'dia.json'); writeFileSync(p, JSON.stringify(pedidos)); return spawnSync('node', [fileURLToPath(new URL('./lista.mjs', import.meta.url)), p], { encoding: 'utf8' }); };
  assert.equal(listar([{ numero: 1, produto: 'pão', quantidade: 30 }]).stdout, 'pão: 30\n');
  const ruim = listar([{ numero: 9, produto: 'bolo', quantidade: 0 }]);
  assert.equal(ruim.stdout, ''); assert.match(ruim.stderr, /Pedido 9/); assert.equal(ruim.status, 1);
});
test('R2: arquivo vazio avisa em vez de mostrar uma lista em branco', () => {
  assert.throws(() => somarEncomendas([]), /vazio/);
});
