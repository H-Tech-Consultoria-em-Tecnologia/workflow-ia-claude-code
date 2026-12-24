---
name: auditar
description: "Mostra o que a IA fez, o que foi barrado, quem liberou produção, quem aceitou e o que mudou sem aprovação. Use quando a pessoa perguntar o que aconteceu, quiser prestar contas ou desconfiar de uma mudança."
argument-hint: "nome da frente (opcional)"
---

# Auditar: quem fez, quem deixou e o que mudou

`TRILHA` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/trilha.mjs"`.

1. Rode `TRILHA auditar` e mostre a tabela inteira, inclusive "Não deu para ver".
2. Para cada "Atenção", ache o registro com `TRILHA linha <frente>` e explique em uma frase: o que houve, quando e o que isso arrisca.
3. Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" seguranca` e junte o que ele achar.
4. Se a pessoa perguntou de um trabalho só, conte em ordem: pedido, decisões, testes, liberações, aceite e commits.
5. Termine com até três coisas a fazer, da mais arriscada para a menos.

## Regras

- Você audita e não conserta. Correção é outro pedido.
- Nunca complete a trilha nem explique um buraco com suposição. Escreva "não há registro".
- A trilha fica nesta máquina. Outra pessoa do time tem a dela; o aceite, que vai no commit, é o que todos veem.
- Trilha íntegra prova que os registros não foram mexidos depois. Não prova que nada aconteceu fora do Claude Code.
