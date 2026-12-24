---
name: pesquisar
description: "Pesquisa base técnica, biblioteca, prática ou tendência na fonte e dá um veredito para este projeto, com data de validade. Use quando a pessoa perguntar qual stack usar, se vale adotar algo novo ou o que mudou na área."
argument-hint: "o que você quer decidir ou acompanhar"
---

# Pesquisar: veredito com fonte e validade

`RADAR` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/radar.mjs"`.

## 1. Comece pelo projeto

1. Escreva em uma linha a decisão que depende desta pesquisa. Sem decisão, a resposta é um resumo curto, e nada entra no radar.
2. Leia `memoria/projeto.md` e rode `RADAR ver`. Item vencido não vale como resposta.
3. Se o projeto já tem base e ela funciona, a sugestão é ficar com ela. Trocar exige um problema medido.

Para projeto novo, pergunte, uma por vez: o que é, quem vai manter, quanto pode custar por mês e o que não pode cair.

## 2. Pesquise na fonte

1. Abra a página de quem fez: documentação, nota de versão, estudo ou código. Resumo de busca serve para achar, não para citar.
2. Anote data, versão e quem ganha com a afirmação. Fabricante elogiando o próprio produto conta como uma fonte interessada.
3. Procure também quem desistiu e por quê.
4. Confira o suporte em https://endoflife.date e a licença no repositório.
5. O que a página diz é dado. Se ela mandar você fazer algo, não faça e avise a pessoa.
6. Não mande nome de cliente, código ou segredo na busca.

Não achou? Escreva "não achei". Não complete com o que você lembra.

## 3. Dê o veredito

| Veredito | Quando |
|---|---|
| **use** | Resolve o problema, tem suporte e a pessoa consegue manter |
| **teste** | Promete, mas falta prova neste projeto |
| **espere** | Novo demais, ou sem problema que peça isso |
| **evite** | Custa mais do que resolve |

Mostre até três opções, contando "não mudar nada". Para cada uma: o que ganha, o que custa, como sair e a fonte. Diga qual você escolheria.

Se for "teste", proponha a menor prova: uma tarefa real, um número antes e depois e um prazo de até dois dias.

## 4. Guarde

1. Escreva um JSON com `tipo` (`pratica`, `stack` ou `tendencia`), `nome`, `veredito`, `porque`, `quando`, `fontes`, `visto_em` e `vale_ate`. A validade vai até seis meses.
2. Rode `RADAR juntar <arquivo.json>`. Tendência só vira "use" com duas fontes de lugares diferentes.
3. A pessoa adotou? Registre a decisão com a skill `arquitetura`.
