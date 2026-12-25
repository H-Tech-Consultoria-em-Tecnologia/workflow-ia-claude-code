---
name: contexto-tokens
description: "Reduz o que a IA lê em toda conversa e escolhe o modelo pelo custo de errar. Use quando a conta sobe, a conversa fica longa, a IA esquece regra ou o CLAUDE.md cresce."
user-invocable: false
---

# Contexto e tokens: carregar só o que serve

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" contexto-tokens`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

1. **Toda conversa paga o arquivo de regras.** Deixe nele o que vale sempre. O resto vira skill ou arquivo lido quando precisa.
2. **Uma regra, um lugar.** Repetida em dois arquivos, ela um dia se contradiz.
3. **Busque e leia o trecho.** Arquivo inteiro só quando o arquivo inteiro importa.
4. **Saída longa vai para arquivo.** Traga para a conversa só as linhas que decidem.
5. **Modelo pelo custo de errar.** A tabela está na skill `delegar`.
6. **Conversa longa termina em ficha.** Grave o estado, abra outra e siga dela.
7. **Meça antes e depois** com a mesma tarefa. Economia que obriga a refazer sai mais cara.

O que se repete pode custar um décimo: veja a skill `cache`. Para acompanhar na tela, a skill `statusline`.

A contagem do script é estimativa: quatro letras por token. Ela serve para comparar versões, não para prever a conta.

## O caso que criou esta regra

Este kit segue a própria regra. As skills só carregam o texto inteiro quando são usadas, e o README publica o tamanho medido por script.
