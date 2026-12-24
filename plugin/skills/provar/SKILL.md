---
name: provar
description: "Quinto passo. Roda os testes, carimba o resultado na ficha e prepara a prova com a pessoa real. Use quando o código parecer pronto."
user-invocable: false
---

# Provar: teste carimbado e pessoa usando

1. Rode a suíte do projeto pela ficha: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" rodar <nome> -- <comando de teste>`. O carimbo vale para aquele código. Se um arquivo mudar, ele vence.
2. Falhou? Leia a primeira falha do log antes de dizer a causa.
3. Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" codigo` e resolva o que esta mudança criou.

Na trilha rápida, pare aqui e siga para o aceite.

4. **Quebra de propósito.** Escolha o arquivo com a regra principal e rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" quebrar <nome> <arquivo> -- <comando de teste curto>`. O script estraga uma linha por vez e devolve o arquivo. Quebra que o teste não percebe pede um caso novo. Se a linha não muda nada para quem usa, explique em "Quebra explicada".
5. **Revisão separada.** Chame o agente `workflow-ia:revisor` e passe só o caminho da ficha. Não conte o que você acha do código. Carimbe o parecer dele, sem suavizar: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" revisar <nome> aprovada|volta "<motivo>"`. Se voltou, corrija e repita desde o teste. Na segunda volta seguida, pare: mostre à pessoa o que resta e o que arrisca. Se ela decidir seguir, ela digita `decido revisão <frente> como <nome dela>: motivo`.
6. **Pessoa usando.** Escreva um roteiro de até cinco linhas para a pessoa do Campo. Diga o que ela quer conseguir, e não onde clicar. Quem acompanha fica calado e anota onde ela parou. Se precisou de ajuda, o trabalho volta.
7. Meça de novo o número do Campo, do mesmo jeito.

Você não pode usar no lugar da pessoa. Entregue o roteiro e espere.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> provar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

