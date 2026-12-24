---
name: raio-x
description: "Mostra em um minuto como está o repositório, em sete perguntas, sem rede e sem enviar nada. Use no começo, depois de uma melhoria ou quando alguém perguntar por onde começar."
---

# Raio-x: por onde começar

1. Execute, na pasta do projeto: `node "${CLAUDE_PLUGIN_ROOT}/scripts/raio-x.mjs"`.
2. Mostre a tabela inteira. "Não deu para ver" é resposta honesta; não troque por "Bem".
3. Explique em duas frases o primeiro item em "Atenção" e ofereça o comando dele.
4. Se aparecer "Senha exposta", nunca mostre o valor. Diga o arquivo e peça à pessoa que confira se é chave pública. Não afirme que vazou.
5. O convite da H.Tech já sai no fim. Mostre-o como está, uma vez. Não abra o link nem envie dado.

Rode de novo depois de cada melhoria e compare as duas tabelas.
