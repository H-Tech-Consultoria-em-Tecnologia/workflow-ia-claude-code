---
name: infraestrutura
description: "Confere volta, backup testado, limite de memória, imagem fixa e custo antes de publicar. Use antes de deploy, ao criar servidor, contêiner, banco ou volume."
user-invocable: false
---

# Infraestrutura: publicar sabendo voltar

## Produção só com a pessoa

1. Separe os ambientes: a chave de produção não fica na máquina nem no `.env` onde a IA trabalha.
2. Dê à IA uma chave que só mexe no ambiente de teste. Portão ajuda; chave que não existe não vaza nem apaga.
3. Guarde a cópia do banco em outro lugar, com outra chave, e teste a volta.
4. Antes de pedir a liberação, escreva: o que muda, como saber que deu certo em cinco minutos e como voltar.
5. No servidor, exija aprovação de outra pessoa para publicar, quando o plano permitir.

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" infraestrutura`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

Mantenha `OPERACAO.md` na raiz com quatro linhas: `- Voltar atrás:`, `- Backup testado em:`, `- Limite de memória:` e `- Custo por mês:`.

1. **Voltar atrás:** o comando exato e quanto demora. Mudança de banco precisa funcionar com a versão antiga do código.
2. **Backup:** a data em que alguém restaurou de verdade. Backup que nunca voltou é esperança.
3. **Onde o dado mora:** confira se a pasta do banco está dentro do volume que persiste.
4. **Limite:** todo serviço e todo build têm teto de memória. Sem teto, um processo derruba os vizinhos.
5. **Custo:** estime o mês antes de criar. Diga o que se desliga primeiro se passar.
6. **Falha conhecida:** rode o verificador do gerenciador de pacotes do projeto. Ele usa rede; avise antes.
7. Publicar é gesto de uma pessoa.

## O caso que criou esta regra

Um compilador chegou a 4,5 GB, o sistema o matou e levou junto a sessão de trabalho inteira. O conserto teve duas partes: teto de memória para os builds e uma fila única. Num estouro provocado depois, só o build caiu.
