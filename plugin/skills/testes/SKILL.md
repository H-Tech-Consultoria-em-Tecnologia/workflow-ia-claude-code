---
name: testes
description: "Monta casos fora do caminho feliz com sete lentes e acha teste desligado ou que não confere nada. Use ao testar uma tela, revisar uma suíte ou investigar um defeito que passou."
user-invocable: false
---

# Testes: o defeito não mora no caminho feliz

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" testes`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

Escolha de 5 a 12 casos por tela, usando as sete lentes:

| Lente | Pergunta |
|---|---|
| Borda | E com zero, um, o máximo e um a mais? |
| Segunda vez | E se clicar de novo ou repetir amanhã? |
| Papel | E se for outra pessoa, com outra permissão? |
| Volta atrás | Cancelar, estornar e editar deixam tudo certo? |
| Dado sujo | E com acento, espaço, data antiga ou campo vazio? |
| Interrupção | E se a rede cair ou a aba fechar no meio? |
| Vizinho | O que usa o mesmo dado e ninguém testou? |

1. Comece por "segunda vez" e "papel".
2. Escreva o que se espera antes de rodar.
3. Defeito achado vira teste que falha. Depois vem a correção.
4. Teste que falha às vezes é defeito. Repita sozinho e descubra se o problema é tempo, ordem ou dado dividido.

## O caso que criou esta regra

Três defeitos graves passaram por uma rodada de testes que só andava no caminho feliz. Um deles cobrava a mesma mensalidade duas vezes. Os três apareciam pela tela, sem ler código.
