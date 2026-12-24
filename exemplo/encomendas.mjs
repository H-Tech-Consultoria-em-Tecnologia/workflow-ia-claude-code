/** Soma as encomendas do dia por produto. O mesmo produto, no mesmo pedido, conta uma vez. */
export function somarEncomendas(linhas) {
  if (!linhas.length) throw new Error('O arquivo do dia está vazio');
  const vistos = new Map();
  const total = new Map();
  linhas.forEach(({ numero, produto, quantidade }, i) => {
    const pedido = String(numero ?? '').trim();
    const nome = String(produto ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!pedido) throw new Error(`Anotação da linha ${i + 1}: falta o número do pedido`);
    if (!nome) throw new Error(`Pedido ${pedido}: falta o produto`);
    if (!Number.isInteger(quantidade) || quantidade <= 0) throw new Error(`Pedido ${pedido}: quantidade inválida`);
    const chave = JSON.stringify([pedido, nome]);
    if (vistos.has(chave)) {
      if (vistos.get(chave) !== quantidade) throw new Error(`Pedido ${pedido}: ${nome} aparece com ${vistos.get(chave)} e com ${quantidade}`);
      return;
    }
    vistos.set(chave, quantidade);
    total.set(nome, (total.get(nome) || 0) + quantidade);
  });
  return Object.fromEntries(total);
}
