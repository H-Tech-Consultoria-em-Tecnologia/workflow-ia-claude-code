# Frente: encomendas

<!-- Exemplo inventado: a padaria, a Dona Lia e os números não existem. -->

## Campo
- Pessoa: Dona Lia, padeira
- Tarefa: somar as encomendas do caderno antes de ligar o forno
- Número de hoje: 35 minutos por dia
- Como foi medido: relógio, em três madrugadas

## Lembrar
- Reaproveita: nada encontrado; procurei em memoria/, decisoes/ e no código

## Especificar
- Problema: Dona Lia leva 35 minutos por dia para somar encomendas à mão
- Fim: 2027-01-20
- Número-alvo: 5 minutos por dia
- Fica fora: cobrança e entrega
- Perguntas abertas: nenhuma
- R1: vê o total por produto; 30 pães mais 20 pães dá 50
- R2: pedido repetido conta uma vez, e quantidade zero avisa o número do pedido

## Delegar
- P1 (R1, R2): somar as encomendas · modelo: médio · teste: encomendas.test.mjs
- Falhou antes: Cannot find module encomendas.mjs

## Provar
- Testes: passou em 2026-12-24 13:43 UTC · código 73c00ffdeadb · `node --test encomendas.test.mjs`
- Concluiu sem ajuda: sim, na segunda madrugada
- Número depois: 4 minutos por dia

## Assinar
- Aceito por: Dona Lia
- Data: 2027-01-19

## Ensinar
- Guia: guias/encomendas.md
- Lição: o caderno tinha pedido anotado duas vezes; perguntar "e se repetir?" evitou pão a mais
- Destino: ficou no projeto
