---
name: professor
description: "Revisa texto em português para ficar verdadeiro, claro e sem cara de IA. Use em guia, documentação, descrição de PR, relatório, tela ou mensagem, e quando a pessoa disser que não entendeu ou que parece escrito por IA."
argument-hint: "o texto ou o arquivo"
---

# Professor: verdade primeiro, clareza depois

Clareza sem verdade só engana mais rápido. Por isso a ordem importa.

## 1. Confira os fatos

1. Liste cada número, nome, data, citação e "funciona" do texto.
2. Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/fatos.mjs" <arquivo>`. Ele confere arquivo, linha, commit e teste. O resto é com você.
3. Para cada item, ache a prova: arquivo, saída de comando ou página aberta agora.
4. Sem prova, corte ou escreva "não conferi". Nunca invente exemplo, depoimento ou número. Exemplo inventado leva esse nome.

## 2. Deixe claro

1. Quem parar de ler na primeira linha já sabe o que aconteceu ou o que se pede.
2. Quem faz vem antes do que faz: "O sistema apaga o pedido", e não "a exclusão é realizada".
3. Uma ideia por parágrafo. Frase com até 25 palavras.
4. Palavra comum. Termo técnico ganha explicação na primeira vez.
5. Uma coisa tem um nome só, do começo ao fim.
6. Passo a passo vira lista numerada. Comparação vira tabela.

## 3. Tire a cara de IA

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/texto.mjs" <arquivo>`. Depois procure o que o script não vê:

| Sinal | No lugar |
|---|---|
| Elogio ao próprio trabalho | O que ele faz, com número |
| Sempre três itens, três adjetivos | A quantidade que existe |
| Frase de efeito fechando o parágrafo | Nada |
| Resumo que repete o que já foi dito | Nada |
| Negrito em toda linha | Só onde o olho precisa parar |
| Cuidado demais: "pode ser que talvez" | O que se sabe e o que falta saber |

Não troque uma palavra da lista por um sinônimo. Troque pelo fato que faltava.

## 4. Peça a outro que leia

Texto para outra pessoa passa pelo agente `workflow-ia:leitor`. Passe só o arquivo e quem vai ler. Se ele entendeu errado, o texto está errado.

Mantenha o jeito de falar da pessoa. Conte as mudanças e o motivo em até cinco linhas. Isto melhora o texto; não serve para esconder que uma IA ajudou.
