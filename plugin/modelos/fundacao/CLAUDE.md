# {{NOME}}

Estas regras valem para qualquer IA que mexer aqui. O detalhe mora nas páginas citadas; leia só a que o trabalho pede.

## Onde está cada coisa

| Preciso de | Leia |
|---|---|
| Camadas, fronteiras e por quê | `docs/arquitetura.md` |
| O que é guardado e quem pode ver | `docs/dados.md` |
| Nome certo de cada coisa | `docs/glossario.md` |
| O que já foi decidido e recusado | `decisoes/` |
| Trabalho aberto, com a prova | `frentes/` |

`frentes/`, `decisoes/` e `memoria/` moram na pasta do projeto, fora deste repositório. O caminho está em `.workflow-ia.local.json`. Nada de lá entra no código, na PR ou na documentação daqui.


## Regras

1. Um trabalho por vez, numa branch curta, com a ficha na pasta do projeto.
2. O critério vira teste antes do código. Teste que já protege algo não se afrouxa.
3. Regra de negócio mora no domínio e num lugar só. Tela, rota e ferramenta da IA chamam a mesma função.
4. O domínio não conhece banco, rede, relógio nem tela.
5. Toda ação que a pessoa faz na tela também existe para a IA, com a mesma permissão e o mesmo registro.
6. Dinheiro é inteiro na menor unidade. Correção é lançamento novo, e não edição.
7. Tabela nova entra em `docs/dados.md` no mesmo commit, com classe, dono e prazo.
8. Dependência nova diz o que quebra sem ela.
9. Segredo e dado real de cliente ficam fora do código, do teste e da conversa.
10. Publicar e juntar a PR é da pessoa.

## Conferir antes de dizer que terminou

{{CONFERIR}}
