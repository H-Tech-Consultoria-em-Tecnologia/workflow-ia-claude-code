/** Soma as encomendas do dia por produto. Pedido repetido, com o mesmo número, conta uma vez. */
export function somarEncomendas(pedidos) {
  const vistos = new Set();
  const total = {};
  for (const { numero, produto, quantidade } of pedidos) {
    if (vistos.has(numero)) continue;
    if (!Number.isInteger(quantidade) || quantidade <= 0) throw new Error(`Pedido ${numero}: quantidade inválida`);
    vistos.add(numero);
    total[produto] = (total[produto] || 0) + quantidade;
  }
  return total;
}
