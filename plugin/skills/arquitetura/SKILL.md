---
name: arquitetura
description: "Registra decisão difícil de desfazer, com a alternativa recusada e o custo de voltar atrás. Use ao escolher tecnologia, banco, fronteira entre módulos, fila ou serviço externo."
user-invocable: false
---

# Arquitetura: decidir sabendo como voltar

Os caminhos `frentes/`, `decisoes/` e `memoria/` ficam na pasta que `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs" onde` mostra, fora do repositório do código.

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" arquitetura`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

1. Escreva a decisão em `decisoes/AAAA-MM-DD-nome.md` com quatro linhas: `- Decisão:`, `- Alternativa recusada:`, `- Custo de voltar atrás:` e `- Rever quando:`.
2. Inclua sempre a alternativa de não fazer nada. Para comparar opções na fonte, use a skill `pesquisar`.
3. Prefira o que o time já opera. Peça nova precisa de dono e de quem a conserte de madrugada.
4. Uma regra de negócio mora num lugar só. Tela, rota e ferramenta da IA chamam a mesma função.
5. Para toda tarefa agendada, responda: se falhar hoje, quem refaz amanhã? Rodar duas vezes estraga algo?
6. Projeto do zero, ou sem camada nenhuma, começa pela skill `fundacao`.
7. "Rever quando" pede um sinal concreto, como "passar de mil pedidos por dia".

## O caso que criou esta regra

Uma rotina mensal só olhava o mês seguinte. Se um lote falhasse, nunca mais seria gerado. Ninguém tinha perguntado o que acontece depois da falha. A versão corrigida deixa gerar de novo qualquer mês encerrado.
