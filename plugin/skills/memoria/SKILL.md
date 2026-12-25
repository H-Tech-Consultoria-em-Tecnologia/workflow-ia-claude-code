---
name: memoria
description: "Organiza o que pessoas e IAs guardam e compartilham: o que entra, quem vê e quando vence. Use ao criar memória de projeto, passar trabalho a outra pessoa ou quando a IA usa informação velha."
user-invocable: false
---

# Memória: guardar pouco e manter vivo

Os caminhos `frentes/`, `decisoes/` e `memoria/` ficam na pasta que `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" onde` mostra, fora do repositório do código.

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" memoria`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

Use a pasta `memoria/`, com `INDICE.md` e um arquivo por fato. Separe três tipos:

| Tipo | O que é | Quem escreve | Quem vê |
|---|---|---|---|
| Bruto | Anotação do dia, conversa | Cada pessoa | Só ela |
| Curado | Regra e decisão que duram | Uma pessoa revisa | O time |
| Estado | Em que pé está cada frente | Gerado das fichas | O time |

1. Guarde só o que o código e o histórico não contam.
2. Todo fato leva origem e data. O que pode mudar leva `- Vale até: AAAA-MM-DD`.
3. O índice tem uma linha por página. Toda página está no índice.
4. Antes de compartilhar, tire senha, dado pessoal e nome de cliente.
5. Memória diz o que era verdade no dia. Confira no código antes de agir.
6. Fato errado se corrige na própria página, sem criar outra.
7. Para passar o bastão, entregue a ficha, o próximo passo e o que já foi descartado.

## O caso que criou esta regra

Um time tinha a memória certa e a IA errava mesmo assim. A porta de entrada era um índice parado havia 16 dias, com 13 links para páginas apagadas e sem 23 páginas novas. O conserto foi gerar o índice sozinho.
