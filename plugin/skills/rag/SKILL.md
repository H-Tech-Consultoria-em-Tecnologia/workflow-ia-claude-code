---
name: rag
description: "Mede se a busca traz a página certa antes de culpar o modelo. Use ao montar ou corrigir busca em documentos, base de conhecimento ou assistente que responde com fonte."
user-invocable: false
---

# RAG: medir a busca antes da resposta

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" rag <casos.jsonl>`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

1. Junte de 20 a 50 perguntas que pessoas já fizeram, com as palavras delas.
2. Para cada uma, anote a página certa. Anote também a página que aquela pessoa não pode ver.
3. Rode a busca e grave uma linha por pergunta: `{"pergunta":"...","certa":["pagina-a"],"achou":["pagina-b","pagina-a"],"proibida":[]}`.
4. Leia os três números. Página proibida precisa ser zero.
5. Corrija nesta ordem: documento errado ou velho, corte do texto, busca, reordenação e, por último, o modelo.
6. Separe perguntas novas para a nota final. Quem escreveu os documentos olhando as perguntas não pode usá-las como prova.
7. Teste também a pergunta sem resposta. O certo é dizer que não sabe.

## O caso que criou esta regra

Numa base interna, a página certa aparecia entre as cinco primeiras em 21 de 47 perguntas. Com outro modelo de busca, reordenação e páginas curadas, foram 36 nas mesmas 47. Em 12 perguntas novas, só 6 acertaram. Sem elas, o número bom teria enganado.
