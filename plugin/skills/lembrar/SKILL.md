---
name: lembrar
description: "Segundo passo. Procura o que já foi decidido, construído ou tentado antes de propor algo novo. Use depois do campo e sempre que alguém disser que isso já foi feito."
user-invocable: false
---

# Lembrar: procurar antes de criar

Os caminhos `frentes/`, `decisoes/` e `memoria/` ficam na pasta que `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" onde` mostra, fora do repositório do código.

1. Procure, nesta ordem: `memoria/`, `decisoes/`, `frentes/`, o código e o histórico do git.
2. Se o `.workflow-ia.json` tem `cerebro`, abra o `INDICE.md` daquela pasta e leia só as páginas do assunto. Página vencida serve de pista, e não de regra. Se a pasta não abre, diga isso na ficha.
3. Use as palavras da pessoa e também as do código. A mesma coisa costuma ter dois nomes.
4. Abra o que achou. Título parecido não prova que serve.
5. Em Lembrar, escreva o caminho do que se reaproveita e o que muda. Se não achou nada, escreva "nada encontrado" e onde procurou.
6. Decisão antiga que contraria o pedido vai para a pessoa resolver, com o caminho do arquivo.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> lembrar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

