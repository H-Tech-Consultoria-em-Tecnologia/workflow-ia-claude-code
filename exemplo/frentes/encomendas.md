# Frente: encomendas

<!-- Exemplo inventado: a padaria, a Dona Lia e os números não existem. -->

## Trilha
- Escolha: normal
- Motivo: regra nova, fácil de desfazer
- Quem conduz: não programa

## Campo
- Pessoa: Dona Lia, padeira
- Tarefa: somar as encomendas do caderno antes de ligar o forno
- Número de hoje: 35 minutos por dia
- Como foi medido: relógio, em três madrugadas

## Lembrar
- Reaproveita: nada encontrado; procurei em memoria/, decisoes/ e no código

## Especificar
- Problema: Dona Lia leva 35 minutos por dia para somar encomendas à mão
- Fim: 2026-12-24
- Número-alvo: 5 minutos por dia
- Fica fora: cobrança, entrega e passar o caderno para o arquivo, que a filha dela já faz à noite
- Perguntas abertas: nenhuma
- R1: vê o total por produto; 30 pães mais 20 pães dá 50, e um pedido pode ter dois produtos
- R2: o mesmo produto repetido no mesmo pedido conta uma vez; linha com dado faltando, quantidade zero ou quantidade diferente avisa, e o total só sai depois da correção

## Delegar
- P1 (R1, R2): somar as encomendas · modelo: médio · teste: encomendas.test.mjs
- Falhou antes: Cannot find module encomendas.mjs

## Provar
- Testes: passou em 2026-12-24 14:27 UTC · código 138784a34812 · `node --test encomendas.test.mjs`
- Quebra: 4 de 4 percebidas em 2026-12-24 14:27 UTC · código 138784a34812 · encomendas.mjs
- Quebra explicada:
- Revisão: aprovada em 2026-12-24 14:29 UTC · código 138784a34812 · nada impede; melhoria anotada: número com zero à esquerda
- Concluiu sem ajuda: sim, na segunda madrugada
- Número depois: 4 minutos por dia

## Assinar
- Muda para quem usa: "vejo o total pronto e não somo mais no papel"
- Pior caso: "ele me diz o número do pedido errado e eu olho no caderno"
- Como volta: "somo no caderno, como antes"
- Aceito por: Dona Lia · código 138784a34812 · trilha 1bae6faec4aa
- Data: 2026-12-24

## Ensinar
- Guia: guias/encomendas.md
- Lição: o caderno tinha pedido anotado duas vezes; perguntar "e se repetir?" evitou pão a mais
- Destino: ficou no projeto
