---
name: fundacao
description: "Começa um projeto do jeito certo: camadas, regras para a IA, dados, tutorial e documentação que se atualiza, com esqueleto em Rust testado se a pessoa quiser. Use ao criar sistema novo ou quando um projeto feito com IA virou bagunça."
argument-hint: "o que o sistema vai fazer e para quem"
---

# Fundação: começar sem criar entulho

## Antes de criar

1. Faça só o que falta destas perguntas, uma por vez: que problema resolve, para quem, quem vai manter, que dado pessoal entra e o que não pode falhar.
2. Procure o que já resolve. Planilha, ferramenta pronta ou mudança no processo pode bastar. Diga isso se for o caso.
3. Escolha a base com a skill `pesquisar`. Vale o que o time sabe manter. Rust compensa quando há quem leia Rust e o sistema não pode cair.

## Crie

`node "${CLAUDE_PLUGIN_ROOT}/scripts/fundacao.mjs" criar <pasta> "<nome>"`, com `--rust` se a escolha foi essa. O script não escreve por cima de nada. Decisão e memória nascem na pasta do projeto, ao lado do repositório.

| Nasce | Para quê |
|---|---|
| `CLAUDE.md` curto | As dez regras que toda IA segue ali |
| `docs/arquitetura.md` | Camadas, fronteiras, mapa e decisões |
| `docs/dados.md` | Cada tabela com classe, dono e prazo |
| `docs/tutorial.md` | Quem nunca viu o projeto roda e usa |
| `decisoes/`, `memoria/`, `CHANGELOG.md` | O que foi decidido, aprendido e mudado |
| Esqueleto Rust | Domínio isolado, caso de uso com duplo, banco que separa as contas e um teste que protege a fronteira |

## Depois de criar

1. Preencha com a pessoa o README e a linha de cada tabela. Campo que ninguém sabe fica vazio, e a conferência cobra.
2. Troque o assunto de exemplo pelo primeiro assunto real, com a skill `fazer`.
3. Banco, rede e tela entram quando o primeiro trabalho pedir. Confira a versão de cada biblioteca na fonte.
4. No Rust, siga a skill `rust`. Para tabela, `dados`. Para branch e versão, `git`. Para as páginas, `documentar`.

## Projeto que já virou bagunça

Não reescreva. Rode `verificar.mjs codigo` e `arquitetura`, ache a regra que mais aparece repetida e leve só ela para um lugar, com teste antes e depois. Repita no próximo trabalho. A fundação pode ser criada na pasta existente, porque só acrescenta o que falta.

## O caso que criou esta regra

Os produtos da casa nasceram em quatro bases diferentes. Cada uma pedia regra, ferramenta e cuidado próprios. Hoje todo projeto novo sai da mesma fundação.
