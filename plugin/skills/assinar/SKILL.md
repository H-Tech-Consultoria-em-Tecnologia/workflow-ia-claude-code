---
name: assinar
description: "Sexto passo. Mostra o que mudou e pede o aceite de uma pessoa. A IA nunca assina. Use depois da prova, antes de juntar a PR ou publicar."
user-invocable: false
---

# Assinar: uma pessoa responde pelo resultado

1. Confira se a prova ainda vale: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> provar`.
2. Mostre em até dez linhas: o problema, o que mudou, o número antes e depois, o que ficou fora e o que pode dar errado.
3. Aponte os três trechos que mais merecem leitura humana, com arquivo e linha. Comece por dinheiro, permissão e dado que se apaga.
4. Diga como voltar atrás.
5. **Prova de entendimento.** Peça que a pessoa responda com as palavras dela, uma pergunta por vez:
   - O que muda para quem usa?
   - Qual é o pior caso, e o que o sistema faz nele?
   - Como se volta atrás?

   Na trilha rápida, só a primeira. Não dê a resposta antes. Se ela errar ou não souber, explique com um exemplo e pergunte de novo. Copie a resposta dela para a ficha.
6. Mostre a frase `aceito <frente> como <nome dela>` e espere. Silêncio e "parece bom" não são aceite.
7. A frase confere a ficha inteira e grava nome, data e o código aceito. Você não consegue preencher isso. Se faltar algo, ela diz o quê.

Quem assina sem entender não consegue consertar depois. Juntar a PR e publicar são gestos da pessoa.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> assinar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

