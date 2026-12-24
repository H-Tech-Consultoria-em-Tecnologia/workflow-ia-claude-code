import assert from 'node:assert/strict';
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
