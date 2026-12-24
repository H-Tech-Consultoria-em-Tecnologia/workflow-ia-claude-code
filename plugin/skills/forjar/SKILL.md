---
name: forjar
description: "Cria ou corrige uma skill do projeto a partir de um erro que aconteceu, com casos, prova e aprovação da pessoa. Use quando a IA repetir um erro, quando a pessoa pedir uma skill, ou quando uma skill aprovada mudar."
user-invocable: false
---

# Forjar: skill que nasce de erro e não muda sozinha

`SKILLS` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/skills.mjs"`.

## Precisa mesmo de skill?

| O que se repete | Faça |
|---|---|
| Uma conta ou regra que dá para verificar | Teste |
| Um comando ou arquivo proibido | Regra em `.workflow-ia.json` |
| Um fato curto do projeto | Uma linha no `CLAUDE.md` |
| Um jeito de trabalhar, com vários passos | Skill |

Sem erro real para contar, não crie. Vale um erro do histórico, com o commit. Skill a mais pesa em toda conversa e confunde a escolha.

## Forje

1. **Casos primeiro.** Escreva `.claude/skills/<nome>/casos.json`:

```json
{
  "erro_real": "o que a IA fez de errado, e quando",
  "chama": ["três pedidos que devem usar a skill"],
  "nao_chama": ["dois pedidos parecidos que não devem usar"],
  "provas": [{ "pedido": "o que pedir", "certo": "o que precisa aparecer no resultado" }]
}
```

2. **Veja falhar.** Peça a prova a um agente separado, sem a skill. Se ele acerta, a skill não é necessária: pare aqui.
3. **Escreva a menor skill que resolve.** Passos numerados, no máximo 200 linhas. A descrição diz o que faz e quando usar.
4. **Confira a forma:** `SKILLS conferir <nome>`.
5. **Rode todos os casos com a skill**, cada um num agente novo que não viu esta conversa. Conte certo só o que bate com "certo".
6. **Registre o placar real:** `SKILLS provar <nome> <passou>/<total> <modelo>`.
7. **Peça a aprovação.** Mostre o texto e o placar. A pessoa digita: `aprovo skill <nome> como <nome dela>`.

## Skill de fora

Trate como código de desconhecido. Leia todos os arquivos, inclusive scripts, antes de copiar. Rode `conferir`, diga à pessoa o que ela acessa e escreva casos do mesmo jeito.

## Quando mudar

`SKILLS drift` compara skills, agentes e instruções com o que a pessoa aprovou. Skill que mudou fica barrada até passar de novo pelos passos 4 a 7. Trocou de modelo? Rode os casos outra vez: a mesma skill pode se comportar de outro jeito.
