---
name: especificar
description: "Terceiro passo. Escreve em uma página o problema, a data de fim, o número-alvo, os resultados e o que fica fora. Use antes de escrever código."
---

# Especificar: uma página que dá para cobrar

1. **Problema:** uma frase com a pessoa, a tarefa e o número do Campo.
2. **Resultados:** R1, R2, R3. Cada um diz o que a pessoa vê acontecer, com um exemplo de valor. "Funciona bem" não é resultado.
3. **Para cada resultado, pergunte:** e se vier vazio? E se acontecer duas vezes? Quem não pode ver? Como se desfaz?
4. **Fim e número-alvo:** a data e o número que dirão se valeu.
5. **Fica fora:** o que alguém vai pedir e não entra agora.
6. **Perguntas abertas:** faça uma por vez, com a sua recomendação e o motivo. Só escreva "nenhuma" quando a pessoa tiver respondido todas.

Mostre a página pronta e peça a leitura. Se ela não couber numa tela, há mais de um trabalho ali: divida em duas fichas.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> especificar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

Depois: `/workflow-ia:delegar`.
