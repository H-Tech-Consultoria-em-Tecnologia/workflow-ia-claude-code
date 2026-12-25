---
name: git
description: "Fluxo de git para trabalhar com IA: branch curta, uma pasta por agente, commit que passa, PR pequena, versão e volta. Use ao abrir branch, dividir trabalho entre agentes, preparar PR, publicar versão ou desfazer."
user-invocable: false
---

# Git: pouco tempo longe da principal

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" git`. Ele aponta branch parada, PR grande, pasta com alteração solta e falta de cópia remota.

## O fluxo

```mermaid
flowchart LR
  A[main sempre publicável] --> B[branch curta]
  B --> C[commit que passa]
  C --> D[PR pequena]
  D --> E([pessoa junta])
  E --> A
  A --> F[versão marcada]
```

1. **Uma branch principal.** Nada de branch de desenvolvimento que vive meses.
2. **Branch de um trabalho só,** de horas a poucos dias, com o nome da ficha: `feat/sinal-pix`.
3. **Um agente, uma pasta.** Dois agentes na mesma pasta apagam o trabalho um do outro. Use `git worktree add ../projeto-sinal feat/sinal-pix`.
4. **Commit que passa na conferência,** com o motivo na mensagem: `fix: sinal contava duas vezes`. Trabalho pela metade entra como `wip:` e não vai para a principal.
5. **PR de até 400 linhas.** Maior que isso, divida: primeiro a mudança que não altera nada, depois a que altera.
6. **Trabalho grande entra desligado,** atrás de uma chave de configuração com data para sair.
7. **Traga a principal para a branch todo dia,** e rode a conferência de novo depois.

## A PR conta

- que problema resolve e para quem;
- o que mudou e o que ficou de fora;
- a prova: comando, resultado e tela;
- o risco e como voltar.

A spec não vai na PR nem no repositório: ela mora na pasta do projeto. Rode `verificar.mjs projeto` para achar o que vazou.

Quem junta é a pessoa. Conflito em regra de negócio também é dela: mostre os dois lados.

## Versão

1. Quebrou o uso de alguém: sobe o primeiro número. Trouxe algo: o segundo. Só consertou: o terceiro. É o [SemVer](https://semver.org/lang/pt-BR/).
2. Escreva o `CHANGELOG.md` para quem usa, junto com a mudança.
3. Marque a versão no commit exato que passou na conferência e foi publicado.

## Voltar

Em produção, primeiro volte à versão anterior, depois investigue. Desfaça com `git revert`, que guarda a história. Mudança de banco precisa funcionar com o código velho e com o novo.

## O caso que criou esta regra

Um produto da casa existia numa máquina só, sem cópia remota. Uma revisão mensal achou. A primeira linha do sinal nasceu ali.
