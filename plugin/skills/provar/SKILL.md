---
name: provar
description: "Quinto passo. Roda os testes, carimba o resultado na ficha e prepara a prova com a pessoa real. Use quando o código parecer pronto."
---

# Provar: teste carimbado e pessoa usando

1. Rode a suíte do projeto pela ficha: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" rodar <nome> -- <comando de teste>`. O carimbo vale para aquele código. Se um arquivo mudar, ele vence.
2. Falhou? Leia a primeira falha do log antes de dizer a causa.
3. Rode a verificação das áreas que o trabalho tocou, como `/workflow-ia:testes` e `/workflow-ia:seguranca`.
4. Escreva um roteiro de até cinco linhas para a pessoa do Campo. Diga o que ela quer conseguir, e não onde clicar.
5. Quem acompanha fica calado e anota onde ela parou. Se precisou de ajuda, a resposta é "não" e o trabalho volta.
6. Meça de novo o número do Campo, do mesmo jeito.

Você não pode fazer o passo 5 no lugar da pessoa. Entregue o roteiro e espere.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> provar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

Depois: `/workflow-ia:assinar`.
