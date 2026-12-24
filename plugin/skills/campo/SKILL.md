---
name: campo
description: "Primeiro passo de qualquer trabalho novo. Registra quem faz a tarefa hoje, como faz e qual é o número de hoje, antes de falar em solução. Use quando alguém pedir para criar um sistema, uma tela, uma automação ou uma função."
---

# Campo: ver o trabalho antes de mexer nele

Um pedido costuma chegar como solução: "quero um painel". Aqui se descobre o trabalho que existe por trás dele.

1. Escolha um nome curto e crie a ficha: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" nova <nome>`.
2. Pergunte quem faz essa tarefa hoje. Vale uma pessoa com nome. "Os usuários" não vale.
3. Peça que essa pessoa conte a última vez que fez a tarefa, do começo ao fim. Anote onde ela para, repete ou pergunta a alguém.
4. Pegue um número de hoje: tempo, erro ou dinheiro. Anote como ele foi medido. Estimativa serve, desde que a ficha diga que é estimativa.
5. Preencha a seção Campo com o que foi dito.

Se ninguém faz essa tarefa e ninguém vai fazer, diga isso. A ideia vai para uma lista e o trabalho para aqui.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> campo` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

Depois: `/workflow-ia:lembrar`.
