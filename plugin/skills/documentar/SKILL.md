---
name: documentar
description: "Mantém a documentação viva: blocos que se refazem sozinhos, página que avisa quando o código mudou, tutorial testado e registro de mudanças. Use ao terminar um trabalho, escrever tutorial ou quando a documentação estiver velha."
user-invocable: false
---

# Documentar: página que sabe quando ficou velha

`DOCS` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/docs.mjs"`. Comece por `DOCS conferir`.

## O que se atualiza sozinho

Ponha as marcas fora dos exemplos de código. O script preenche o espaço entre as duas linhas:

`<!-- vivo:comandos -->` e `<!-- /vivo -->`

| Bloco | Mostra |
|---|---|
| mapa | Pastas e a primeira linha do README de cada uma |
| comandos | O que dá para rodar |
| decisoes | Decisões, da mais nova para a mais velha |
| frentes | Trabalhos abertos e aceitos |
| tabelas | Tabelas do banco e onde nascem |
| versao | A última versão publicada |

Com `"docs": "vivas"` no `.workflow-ia.json`, isso roda no fim de cada resposta. Sem essa linha, rode `DOCS gerar`.

## O que precisa de alguém

Explicação não se gera de arquivo. Diga na página o que ela vigia: `<!-- vigia: src/conta, api/rotas.ts -->`. Quando esses arquivos mudam, a página aparece como velha.

1. Leia a diferença do código e a página inteira.
2. Corrija o que deixou de ser verdade. Apague o que não serve mais.
3. Pergunte à pessoa se ela confere, e rode `DOCS carimbar <pagina> <nome dela>`. Não carimbe página que ninguém releu.

## Que página escrever

| A pessoa quer | Escreva |
|---|---|
| Aprender do zero | Tutorial: um caminho só, com o que ela deve ver a cada passo |
| Resolver uma tarefa | Passo a passo curto |
| Consultar | Tabela, de preferência gerada |
| Entender por quê | Arquitetura ou decisão |

Não misture os quatro na mesma página. A divisão é a do [Diátaxis](https://diataxis.fr/).

## Antes de terminar um trabalho

1. O `CHANGELOG.md` diz o que mudou para quem usa.
2. O tutorial foi seguido do zero, numa pasta limpa, e funcionou.
3. `DOCS conferir` passa.
4. O que serve a outros projetos vai para a base da organização, com a skill `cerebro`.

## O caso que criou esta regra

O índice de uma base da casa ficou 17 dias parado, com 13 links para páginas apagadas. A IA lia o índice primeiro e não achava as páginas novas. Hoje ele se refaz sozinho.
