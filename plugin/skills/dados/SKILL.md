---
name: dados
description: "Governança de dados desde a primeira tabela: classe, motivo, dono, prazo, quem vê e isolamento entre contas. Use ao criar ou mudar tabela, guardar dado pessoal, exportar, integrar ou mandar dado para uma IA."
user-invocable: false
---

# Dados: saber o que se guarda e por quê

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" dados`. Ele compara as tabelas do código com `docs/dados.md`. Se o arquivo não existe, crie com a skill `fundacao`.

## Ao criar ou mudar uma tabela

1. **Precisa mesmo?** O dado mais seguro é o que não foi guardado.
2. **Escreva a linha em `docs/dados.md` no mesmo commit:** o que guarda, classe, por que guarda, dono, prazo e quem vê.
3. **Dono e prazo são decisão de pessoa.** Pergunte. Não invente prazo legal.
4. **Separe as contas no banco,** e não só no código. Teste com duas contas: uma tenta ler a da outra e não acha nada.
5. **Prazo vira rotina que apaga,** com teste. Prazo sem rotina é promessa.

## No caminho do dado

| Lugar | Regra |
|---|---|
| Registro e mensagem de erro | Só número do registro. Sem nome, documento ou e-mail |
| Teste e demonstração | Dado inventado. Cópia de produção não |
| Arquivo exportado | Quem pediu, quando e o quê ficam registrados |
| Cópia de segurança | Segue o mesmo prazo e a mesma permissão |
| Pedido a uma IA de fora | Só o necessário, com o nome trocado, e o serviço listado em `docs/dados.md` |

## Quando a pessoa pede os próprios dados

Teste antes de alguém pedir: ache tudo de uma conta inventada, mostre e apague. O que a lei manda guardar fica, com o motivo.

A [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) pede finalidade, necessidade e segurança. Isto organiza o trabalho, e não substitui o jurídico.

## O erro que passa despercebido

O teste de isolamento roda com o administrador do banco, que ignora a trava. Ele fica verde sem conferir nada. Rode com o mesmo papel que o programa usa.
