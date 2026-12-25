---
name: statusline
description: "Liga no Claude Code uma linha de status com contexto, cache, limite de uso, custo estimado e trabalho sem aceite. Use quando a pessoa pedir a statusline ou quiser ver quanto falta de contexto ou de limite."
argument-hint: "instalar, demonstrar ou remover"
---

# Linha de status: ver antes de estourar

`LINHA` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/statusline.mjs"`.

1. Rode `LINHA demonstrar` e mostre o resultado. Diga que os dados são inventados.
2. Conte o que a instalação muda: copia um arquivo para a pasta do Claude Code e liga a linha no `settings.json` da pessoa. Uma cópia do arquivo antigo fica ao lado.
3. Pergunte se pode instalar e espere.
4. Rode `LINHA instalar`. Se já houver outra linha, mostre qual é e pergunte se troca. Só com o sim, use `LINHA instalar --trocar`.
5. Peça que a pessoa mande uma mensagem e diga se a linha apareceu.

Para desfazer, `LINHA remover` devolve a linha que havia antes.

## O que cada linha diz

| Linha | Leia assim |
|---|---|
| contexto | Quanto da conversa já está ocupado. Vermelho: grave o estado e abra outra |
| cache | Quanto da entrada veio do cache. Verde é alto. Mostra também quando ele vence e a causa da última perda, se for conhecida |
| 5 horas e semana | Quanto do limite do plano já foi. Só aparece em conta que tem limite |
| a última | O aviso mais urgente ou o trabalho que espera aceite |

O custo é a estimativa do próprio Claude Code, e pode diferir da cobrança. A linha não usa a rede e não mostra e-mail nem conta.

Atualizou o plugin? Rode `LINHA instalar` de novo para copiar a versão nova.

## O caso que criou esta regra

A linha antiga da casa chamava mais de cinquenta programas por atualização e levava de 11 a 25 segundos no Windows. Esta chama só o Node e o git.
