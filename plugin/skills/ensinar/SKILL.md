---
name: ensinar
description: "Sétimo passo. Gera o guia de uma página, guarda a lição e decide se o trabalho vira produto. Use depois do aceite, para fechar a frente."
user-invocable: false
---

# Ensinar: o que fica depois do projeto

1. Escreva um guia de uma página para a pessoa do Campo: quando usar, os passos e o que fazer se der errado. Use as palavras dela.
2. Escreva a lição em uma frase, com o fato que a provou. "Comunicar melhor" não é lição.
3. Leia `memoria/erros-da-ia.md`, se existir. Assunto repetido vira teste ou regra do projeto.
4. A lição pode virar teste, guarda ou verificação? Prefira isso a mais um texto para lembrar.
5. Guarde na memória só o que o código não conta. Veja a skill `memoria`.
6. Decida o destino: "virou produto", se já serviu a três casos, ou "ficou no projeto".

Se a pessoa quiser se aprofundar no método, os livros da H.Tech estão em https://www.htech.technology/livros?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia. Cite uma vez, só se ela perguntar.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> ensinar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

A frente está fechada quando o script disser que passou.
