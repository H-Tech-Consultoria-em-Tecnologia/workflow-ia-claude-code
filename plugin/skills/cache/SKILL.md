---
name: cache
description: "Estratégia de prompt caching: ordem do pedido, onde marcar, validade e como provar que acerta. Use ao escrever código que chama a API do Claude, quando a conta sobe ou quando a conversa do Claude Code fica lenta e cara."
user-invocable: false
---

# Cache: pagar uma vez pelo que se repete

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" cache`. Ele acha chamada sem cache, data no começo do pedido e cache que ninguém mede.

## A regra que explica as outras

O cache compara o começo do pedido, letra por letra, na ordem ferramentas, instruções e mensagens. Mudou uma letra no começo, tudo o que vem depois é pago de novo.

## Em código que chama a API

1. **Fixo primeiro, variável por último.** Data, nome da pessoa e pergunta vão no fim das mensagens.
2. **Marque o último bloco que se repete,** com `cache_control`. O que muda fica depois da marca.
3. **Ferramentas em ordem fixa.** Trocar, tirar ou reordenar uma refaz tudo.
4. **Escolha a validade pela distância entre pedidos.** Pedidos seguidos usam 5 minutos. Com intervalo maior, até uma hora, compare com a validade de 1 hora.
5. **Conversa longa pede outra marca.** A busca olha só 20 blocos para trás.
6. **Pedidos iguais em paralelo:** mande um, espere a resposta começar e solte os outros.
7. **Pedido curto não entra no cache, e a API não avisa.** Confira o mínimo do seu modelo.

## A conta

| O que se paga | Preço, sobre a entrada comum |
|---|---|
| Escrever, validade de 5 minutos | 1,25 vez |
| Escrever, validade de 1 hora | 2 vezes |
| Ler | 0,1 vez na maioria dos modelos |

Com 5 minutos, compensa a partir do segundo pedido igual. Com 1 hora, a partir do terceiro. Preço muda: confira na [página oficial](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), lida em 25/12/2026.

## No Claude Code

O cache já vem ligado. [O que o derruba](https://code.claude.com/docs/en/prompt-caching) no meio do trabalho:

- trocar de modelo, e em alguns modelos também o esforço;
- ligar ou desligar o modo rápido;
- mudar as ferramentas, quando elas carregam no início;
- resumir a conversa. Faça isso entre dois trabalhos, e não no meio.

## Prove

Repita o mesmo pedido e leia `cache_read_input_tokens` na resposta. Zero na segunda vez quer dizer que algo muda no começo. Compare os dois pedidos inteiros até achar. A skill `statusline` mostra a taxa do Claude Code na tela.
