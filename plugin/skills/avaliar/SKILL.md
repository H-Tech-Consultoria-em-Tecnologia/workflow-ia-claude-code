---
name: avaliar
description: "Monta e lê avaliação (eval) de IA: casos de erro real, corretor confiável, várias rodadas e comparação entre versões. Use ao mudar prompt, modelo, skill ou agente, e quando alguém disser que a IA piorou ou melhorou."
argument-hint: "o que a IA faz e o que preocupa você"
---

# Avaliar: saber se a IA melhorou, em vez de achar

`PLACAR` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/avaliar.mjs"`.

## Monte os casos

1. **Comece por 20 a 50 casos de erro real.** Olhe chamado, correção da pessoa e `memoria/erros-da-ia.md`.
2. **Escreva a resposta de referência.** Se duas pessoas da área discordam do certo, o caso está mal escrito.
3. **Teste os dois lados:** quando a IA deve agir e quando não deve.
4. **Separe três grupos:**

| Grupo | Para quê | Meta |
|---|---|---|
| regressao | O que já funciona e não pode quebrar | Passar sempre |
| capacidade | O que ainda é difícil | Subir com o tempo |
| reserva | Casos que ninguém olha enquanto ajusta | Mostrar a nota sem vício |

## Escolha quem corrige

1. **Script, sempre que der:** o arquivo existe, o teste passou, o número confere.
2. **Outra IA, para o que é julgamento.** Uma nota por critério, com a saída "não sei". Antes, compare 20 notas dela com as de uma pessoa.
3. **Pessoa, por amostra,** e em todo caso de dinheiro, saúde ou direito.

Corrija o resultado, e não o caminho. A IA pode acertar de um jeito que você não previu.

## Rode

1. Cada rodada começa limpa, sem arquivo nem conversa da anterior.
2. Faça ao menos três rodadas por caso. Diga antes quantas chamadas serão e peça o ok, porque isso custa.
3. Grave uma linha por rodada, neste formato:

`{"caso":"devolucao-1","grupo":"regressao","espera":"faz","rodada":1,"passou":true}`

4. `PLACAR placar depois.jsonl` mostra o que passa sempre, o que oscila e onde a avaliação é fraca.
5. `PLACAR comparar antes.jsonl depois.jsonl` diz o que piorou, caso a caso.

## Antes de acreditar na nota

- Leia as respostas dos casos que falharam. Muitas vezes o erro é do corretor.
- Caso que nunca passa pede revisão da tarefa antes de culpar a IA.
- Mude uma coisa por vez. Duas mudanças juntas não dizem qual funcionou.
- Erro novo em produção vira caso no mesmo dia.

Para plugin e skill, o Claude Code traz o [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals). Leia o que ele publica antes de rodar com dado interno. O método segue o [guia da Anthropic](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), lido em 25/12/2026.

## O caso que criou esta regra

Numa busca da casa, um grupo de perguntas acertou 7 de 8, e as perguntas novas, 6 de 12. Quem escreveu as páginas tinha visto o primeiro grupo. Desde então existe a reserva.
