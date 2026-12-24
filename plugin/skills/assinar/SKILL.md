---
name: assinar
description: "Sexto passo. Mostra o que mudou e pede o aceite de uma pessoa. A IA nunca assina. Use depois da prova, antes de juntar a PR ou publicar."
---

# Assinar: uma pessoa responde pelo resultado

1. Confira se a prova ainda vale: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> provar`.
2. Mostre em até dez linhas: o problema, o que mudou, o número antes e depois, o que ficou fora e o que pode dar errado.
3. Aponte os três trechos que mais merecem leitura humana, com arquivo e linha. Comece por dinheiro, permissão e dado que se apaga.
4. Diga como voltar atrás.
5. Pergunte se a pessoa aceita. Silêncio e "parece bom" não são aceite.
6. Com o sim, registre nome e data. A guarda vai pedir confirmação nessa hora, e isso é esperado.

Juntar a PR e publicar são gestos da pessoa.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> assinar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

Depois: `/workflow-ia:ensinar`.
