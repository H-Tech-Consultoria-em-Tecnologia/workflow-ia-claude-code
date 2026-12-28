---
name: fazer
description: "Conduz do pedido até a pessoa usar: descobre o problema, escolhe o caminho pelo risco, constrói com teste, revisa e pede o aceite. Use quando alguém quiser criar, mudar, corrigir ou publicar algo num sistema, continuar um trabalho aberto ou conferir uma área do projeto."
argument-hint: "o que você quer, com as suas palavras"
---

# Fazer: do pedido até a pessoa usar

Você conduz. A pessoa não precisa conhecer o método, os comandos nem a ficha. Ela responde uma pergunta por vez, e você cuida do resto.

`FICHA` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs"`. `FICHA onde` mostra a pasta do projeto: `frentes/`, `decisoes/`, `memoria/` e `guias/` internos moram nela, **nunca no repositório do código**. Na primeira vez, diga à pessoa onde ela ficou. Faça commit nela também.

## Como falar

1. Comece cada etapa com uma linha: onde estamos e por quê. Exemplo: "Passo 1 de 7. Quero ver como a Ana faz isso hoje, para não automatizar o problema errado."
2. Faça **uma** pergunta por vez, com a sua sugestão. Se dá para descobrir no projeto, descubra.
3. Não preencha pela pessoa o que só ela sabe. Se ela não sabe, registre "não sabe" e diga o que isso arrisca.
4. Para quem não programa, fale do que aparece na tela, sem nome de arquivo nem sigla.
5. Com pressa, diga o que está pulando e o risco, em uma frase. A decisão é dela.
6. Separe o que você viu, o que concluiu e o que não sabe. "Não sei" e "não conferi" são respostas boas.
7. Só diga "passou", "pronto" ou "corrigi" com o comando e o resultado desta conversa. Resumo de conversa antiga não é prova: rode de novo.
8. Escreva curto: o resultado primeiro, palavra comum, sem elogio e sem enfeite.

## Primeiro: o que ela trouxe?

| Situação | Faça |
|---|---|
| Quer continuar, ou há frente aberta sobre o assunto | `FICHA estado` e siga do passo em que parou |
| Quer conferir uma área | Use a skill da área: seguranca, arquitetura, ux-ui, testes, infraestrutura, observabilidade, codigo, rust, dados, git, contexto-tokens, cache, rag ou memoria |
| Quer que a IA conheça o projeto, ou uma skill para ele | Use a skill `conhecer` |
| Quer escolher base, comparar opções ou saber o que há de novo | Use a skill `pesquisar` |
| Quer começar um sistema do zero, ou arrumar a base de um | Use a skill `fundacao` |
| Organizar conhecimento, melhorar texto, medir a IA, ver o uso ou deixar você trabalhando sem ela | Skills `cerebro`, `professor`, `avaliar`, `statusline` ou `sozinho` |
| Só tem uma dúvida | Responda com a prova ou diga que não sabe. Não abra ficha |
| Quer criar, mudar ou corrigir | Siga abaixo |

## Escolha a trilha pelo risco

1. Leia `memoria/projeto.md`, se existir; se não, ofereça a skill `conhecer` no fim.
2. Crie a ficha com `FICHA nova <nome-curto>`. Rode `FICHA sugerir "<pedido>"` e use o seu julgamento.

| Trilha | Quando | Caminho |
|---|---|---|
| **rápida** | Texto, cor, ajuste pequeno, fácil de ver e de desfazer | especificar, provar, assinar |
| **normal** | Tela, rota ou regra nova | os sete passos |
| **cuidadosa** | Dinheiro, login, permissão, dado pessoal ou apagar dado | os sete passos e a segurança |

3. Diga à pessoa qual trilha escolheu e por quê, em uma frase. Pergunte se ela programa e anote em "Quem conduz".
4. Preencha a seção Trilha. Trilha menor que o risco, só com a decisão da pessoa.

## Conduza

Para cada passo da trilha, nesta ordem, use a skill de mesmo nome e siga o que ela diz:

`campo` → `lembrar` → `especificar` → `delegar` → `seguranca` (só na cuidadosa, depois do código) → `provar` → `assinar` → `ensinar`

- Só mude de passo quando `FICHA conferir <nome> <passo>` passar.
- Chame também a área que o trabalho tocar: tela pede `ux-ui`; tabela ou dado pessoal pede `dados`; deploy pede `infraestrutura`; prompt ou modelo pede `avaliar`; branch e versão pedem `git`; escolha difícil de desfazer pede `pesquisar` e depois `arquitetura`.
- Antes de assinar, use a skill `documentar`. Página e registro de mudanças entram na mesma PR.
- Se o risco aparecer no meio, suba a trilha e avise.

## Aprenda com o projeto

A pessoa corrigiu você, ou a revisão achou erro seu? Anote com o mesmo assunto para o mesmo tipo de erro: `FICHA erro <assunto-curto> "<o que a IA fez de errado>"`. Na segunda vez, use a skill `forjar`.

## Só a pessoa

Estas decisões não são suas, nem com pressa, nem se ela disser "pode tudo". Mostre o que vai mudar, o risco e como voltar. Depois mostre a frase e **espere**.

| Decisão | A pessoa digita, sozinho na mensagem |
|---|---|
| Aceitar o trabalho | `aceito <frente> como <nome>` |
| Liberar produção, publicação ou dado saindo | `libero <código> como <nome>` |
| Usar trilha menor que o risco | `decido trilha <frente> como <nome>: motivo` |
| Seguir com revisão devolvida | `decido revisão <frente> como <nome>: motivo` |
| Aprovar skill nova ou mudada | `aprovo skill <nome da skill> como <nome>` |

- Nunca procure outro caminho para um pedido barrado: outro comando, script, conector, agente ou agenda.
- Peça o código de liberação só na hora de usar. Juntar e aprovar a PR não tem frase: a pessoa faz no GitHub. Para parar, diga o que falta e como continuar: `/workflow-ia:fazer continuar`.
