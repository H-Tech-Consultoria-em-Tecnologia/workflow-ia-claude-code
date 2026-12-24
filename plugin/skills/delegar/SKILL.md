---
name: delegar
description: "Quarto passo. Divide o trabalho em partes pequenas, escolhe o modelo de cada uma e escreve o teste que falha antes do código. Use depois da especificação aprovada."
user-invocable: false
---

# Delegar: partes pequenas, teste primeiro

1. Corte o trabalho em partes que cabem numa revisão. Cada parte cobre um ou mais resultados.
2. Escreva cada parte assim: `- P1 (R1): somar os pedidos · modelo: médio · teste: caminho/do/teste`.
3. Escolha o modelo pelo custo de errar:

| Tipo de parte | Modelo |
|---|---|
| Mecânica: renomear, mover, conferir | Pequeno |
| Comum: tela, rota, regra com teste | Médio |
| Cara de errar: dinheiro, permissão, migração | Grande |

4. Escreva o teste e rode. Ele precisa falhar pelo motivo certo. Cole a linha do erro em "Falhou antes".
5. Só então escreva o código, com a skill `codigo`. Se o teste parecer errado, pergunte; não o afrouxe.

Para outro agente, entregue quatro coisas: a ficha, os arquivos certos, o que já foi descartado e o formato da resposta.

## Só avance com

`node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" conferir <nome> delegar` sem erro. Se parar, mostre à pessoa o que falta, com as palavras do script. Não preencha a ficha com suposição.

