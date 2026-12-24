---
name: codigo
description: "Boas práticas para escrever código com IA: pedido claro, reuso, mudança pequena e conferência que roda. Use ao escrever ou revisar código, e quando o projeto estiver cheio de repetição ou remendo."
user-invocable: false
---

# Código: escrever com IA sem criar entulho

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" codigo`. Ele acha bloco repetido, erro engolido, conferência desligada e parte por fazer. Zero achado não prova que está bom.

## Antes de escrever

1. **Ache o comando que diz passou ou falhou.** Se o projeto não tem, monte esse primeiro.
2. **Procure o que já existe.** Busque pelo assunto, e não só pelo nome. Diga o que achou e por que serve ou não.
3. **Copie um exemplo da casa.** Aponte o arquivo que faz algo parecido e siga o jeito dele.
4. **Não chute biblioteca.** Leia a versão instalada e a assinatura no próprio pacote antes de chamar.

## Enquanto escreve

1. Faça uma mudança por vez, do tamanho que uma pessoa revisa.
2. Mude só o que foi pedido. O resto vai para uma lista, e a pessoa escolhe.
3. Não crie camada, opção ou nome genérico para um uso só.
4. Erro sobe com contexto. Valor padrão que esconde a falha é defeito.
5. Conserte a causa. Se só deu para tratar o sintoma, diga.
6. Depois de duas correções que não resolveram, pare. Grave o que aprendeu na ficha e recomece em conversa nova.

## Pare de fazer

O radar guarda o que evitar, com fonte e data: `node "${CLAUDE_PLUGIN_ROOT}/scripts/radar.mjs" ver pratica`. Item vencido pede a skill `pesquisar`.

## O caso que criou esta regra

Dois pedaços de um sistema calculavam a mesma taxa. Um foi corrigido, e o outro continuou cobrando errado. A busca pelo assunto teria achado os dois.
