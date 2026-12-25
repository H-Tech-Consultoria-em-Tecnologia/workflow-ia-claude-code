# Guia completo do Workflow IA

A entrada está no [README](../README.md). Aqui fica o detalhe de cada parte.

## O que acontece depois do seu pedido

**1. Ele escolhe o caminho pelo risco.** Trocar um texto não pede o mesmo cuidado que mexer em pagamento.

| Trilha | Quando | O que passa |
|---|---|---|
| Rápida | Ajuste pequeno, fácil de desfazer | Escrever, testar, aceitar |
| Normal | Tela, rota ou regra nova | Os sete passos |
| Cuidadosa | Dinheiro, login, permissão, dado pessoal | Os sete passos e a prova de segurança |

**2. Ele conduz os passos.** Cada um só avança com uma prova.

| Passo | Pergunta | Prova |
|---|---|---|
| Campo | Quem faz isso hoje, e quanto custa? | Pessoa, tarefa e número |
| Lembrar | Já resolvemos algo parecido? | Caminho do que se reaproveita |
| Especificar | Como saberemos que deu certo? | Data, número-alvo e nenhuma pergunta aberta |
| Delegar | Quem faz cada parte? | Teste que falhou antes do código |
| Provar | Funciona mesmo? | Teste, quebra de propósito, revisão separada e a pessoa usando |
| Assinar | Quem responde por isso? | A pessoa explica a mudança e aceita |
| Ensinar | O que fica para o próximo? | Guia, lição e destino |

**3. Ele chama a área certa na hora certa:** código, segurança, arquitetura, UX e UI, testes, infraestrutura, observabilidade, contexto e tokens, RAG e memória.

**4. Ele retoma.** Fechou o computador? Escreva `/workflow-ia:fazer continuar`.

## Aconteceu no nosso exemplo

A pasta [exemplo](../exemplo/frentes/encomendas.md) soma as encomendas de uma padaria inventada. A primeira versão tinha três testes verdes. O revisor devolveu: o mesmo pedido, anotado uma vez como `1` e outra como `"1"`, contava em dobro, e pedido sem número sumia do total sem aviso. O código que está lá hoje é o corrigido.

## O que só uma pessoa faz

Pergunta com botão de "sim" cansa. A Anthropic mediu que as pessoas aceitam [93% dos pedidos de permissão](https://www.anthropic.com/engineering/claude-code-auto-mode) do Claude Code. Por isso, aqui a decisão importante é uma frase que você digita, e que a guarda não deixa a IA escrever.

| Decisão | Você digita |
|---|---|
| Aceitar o trabalho | `aceito encomendas como Ana` |
| Liberar produção | `libero K7QX2 como Ana` |
| Usar uma trilha menor que o risco | `decido trilha encomendas como Ana: só muda o texto` |
| Seguir com a revisão devolvida | `decido revisão encomendas como Ana: motivo` |
| Aprovar uma skill | `aprovo skill conta como Ana` |

A liberação vale uma vez, para aquele pedido exato, por 10 minutos. O aceite fica preso ao código que você aceitou.

## As guardas

Elas ficam ligadas desde a instalação e julgam o pedido da IA antes de ele rodar. Se a guarda quebra, o pedido não roda.

| A IA tenta | A guarda |
|---|---|
| Juntar ou aprovar a PR | Barra |
| Ler, mostrar ou levar segredo no commit | Barra |
| Forçar push ou apagar a pasta pessoal | Barra |
| Escrever o aceite, o carimbo ou a trilha | Barra |
| Usar uma skill que mudou depois de aprovada | Barra |
| Publicar, mudar servidor, nuvem ou banco remoto | Espera a sua frase |
| Mandar dado para fora, ou baixar e rodar código | Espera a sua frase |
| Enviar direto para a branch principal | Espera a sua frase |
| Mudar a configuração das guardas | Espera a sua frase |
| Apagar ou publicar por um conector (MCP) | Espera a sua frase |
| Instalar um pacote que o projeto não tinha | Pergunta |
| Pular conferência, descartar alteração ou apagar tabela local | Pergunta |
| Desligar um teste ou tirar uma conferência dele | Pergunta |

As suas regras entram no arquivo `.workflow-ia.json`, na raiz do projeto:

```json
{
  "merge": "liberar",
  "hostsDeTeste": ["teste.minhaempresa.com"],
  "seguros": ["^kubectl --context kind-"],
  "regras": [
    { "comando": "prisma db push", "acao": "barrar", "motivo": "Aqui o banco só muda por migração." },
    { "arquivo": "^gerado/", "acao": "perguntar", "motivo": "Arquivo gerado: mude a origem." }
  ]
}
```

`acao` é `barrar`, `liberar` ou `perguntar`. Sem `"merge": "liberar"`, juntar a PR fica sempre barrado.

## Rastro do que foi feito

Rode `/workflow-ia:auditar`. Ele mostra o que a IA fez, o que foi barrado, quem liberou, quem aceitou e o que mudou sem aprovação.

- Cada registro leva a marca do anterior. Se alguém muda ou apaga um no meio, a conta não fecha.
- Senha e chave conhecidas são escondidas antes de gravar.
- A trilha fica em `.workflow-ia/trilha.jsonl`, nesta máquina, fora do commit. O aceite vai no commit, dentro da ficha.
- Projeto que não usa o fluxo não ganha trilha.

## A IA não pode só dizer que fez

Um [estudo de 2026](https://arxiv.org/abs/2611.25760) leu 435 relatos de agentes de código. Em 37%, havia ao menos uma afirmação falsa ou sem prova. Aqui, no fim de cada resposta, um script sem IA compara o que foi dito com o que existe:

| A IA diz | O script confere |
|---|---|
| "Os testes passaram" | Houve teste nesta conversa, ele não falhou e o código não mudou depois |
| `src/conta.js:42` | O arquivo existe e tem essa linha |
| "Está no commit abc1234" | O commit existe |

Se não bate, a IA recebe a resposta de volta uma vez, para corrigir na sua frente. O caso entra na trilha.

## Texto que a pessoa entende

A skill `professor` começa pela verdade: afirmação sem prova sai ou vira "não conferi". Depois vem a clareza, com técnicas que a [Lei da Linguagem Simples](https://www2.camara.leg.br/legin/fed/lei/2025/lei-15263-14-novembro-2025-798293-norma-pl.html) pede aos órgãos públicos, como frase curta e palavra comum. Por fim, um script aponta vício de IA, e um agente que não viu a conversa conta o que entendeu.

Este guia passa pelo mesmo script a cada mudança.

## Base técnica e novidades, com validade

O kit traz um [radar](../plugin/referencias/radar.json) de práticas e bases. Cada item tem veredito, motivo, fonte e data, e vence em até seis meses. Vencido, o fluxo pesquisa de novo em vez de repetir conselho velho.

| Você vai fazer | Ponto de partida em dezembro de 2026 |
|---|---|
| Algo num projeto que já existe | A base que ele já tem |
| Site e conteúdo | Astro |
| Sistema com login e cadastro | TypeScript, Next.js 16 e PostgreSQL 18 |
| Dados e IA | Python 3.14, FastAPI e PostgreSQL 18 |
| Aplicativo de celular | Expo com TypeScript |
| API que não pode cair, com quem leia Rust | Rust, Axum, SQLx e PostgreSQL 18, com teste pequeno antes |

É a escolha da H.Tech, e não um ranking. Não achamos estudo que diga qual linguagem dá menos erro com IA. O que manda é quem vai manter.

## Skills feitas para o seu projeto

Skill genérica repete o que a IA já sabe. Rode `/workflow-ia:conhecer`, e ele:

1. Lê o código e até mil commits, sem usar a rede. Procura o que já foi consertado três vezes, o que foi desfeito e os arquivos que sempre mudam juntos.
2. Pergunta só o que o código não conta, como o que não pode quebrar.
3. Escreve um retrato do projeto, com a origem de cada afirmação.
4. Propõe até três melhorias, cada uma com a prova. Pode ser um teste ou uma regra, se resolver mais barato que uma skill.
5. Cria com você a que escolher.

Se nada se repete, ele diz que o projeto não precisa de skill agora.

## O cérebro da sua organização

A mesma pergunta volta toda semana, e só uma pessoa sabe responder. Rode `/workflow-ia:cerebro`, e ele monta uma pasta que as pessoas abrem no [Obsidian](https://obsidian.md/license), gratuito também para empresa, e que a IA lê direto.

| Pasta | O que guarda |
|---|---|
| `00 Painel` | O que espera decisão e em que pé está cada trabalho |
| `10 Dias` | A anotação do dia |
| `20 Ideias` | O que ainda não é compromisso |
| `30 Decisoes` | O que foi decidido, por quê e o que foi recusado |
| `40 Conhecimento` | Como se faz, com dono, origem e validade |
| `90 Modelos` | O formato das páginas novas |

![Cérebro de uma padaria inventada, aberto no Obsidian](../imagens/cerebro-obsidian.png)

1. Ele pergunta o que as pessoas mais repetem e quem responde hoje.
2. Escreve com você as três primeiras páginas, sem importar tudo.
3. Confere se uma IA que não viu a conversa acha a resposta e diz de que página tirou.
4. Toda semana, um comando aponta página vencida ou sem dono, link quebrado, decisão parada, senha conhecida e cópia de conflito.

**Ele trabalha junto com os projetos.** Ponha o caminho no `.workflow-ia.json`, como `"cerebro": "../cerebro-da-empresa"`:

- No passo Lembrar, a IA consulta o que já foi decidido antes de propor.
- No passo Ensinar, a lição que serve a outros projetos volta para lá, depois do seu sim.

São arquivos de texto na sua pasta. Se você deixar de usar o plugin ou o Obsidian, eles continuam abrindo. A página de entrada traz uma linha de crédito com link para a H.Tech, que você pode apagar.

## Skills que não mudam sozinhas

Um [estudo com 42 mil skills públicas](https://arxiv.org/abs/2601.10338) achou ao menos uma falha de segurança em 26% delas. Aqui, uma skill do seu projeto só é aprovada depois de passar por quatro portas:

1. Nasce de um erro real, contado no arquivo de casos.
2. Passa por uma conferência que procura segredo, texto invisível, comentário escondido e código baixado.
3. Acerta todos os casos, em agentes que não viram a conversa.
4. Recebe a sua aprovação por frase.

Mudou uma letra, a guarda barra a skill até ela passar de novo. `CLAUDE.md`, agentes e conectores do projeto também são vigiados: a mudança é avisada na abertura da conversa.

## Quanto pesa

As descrições que entram em toda conversa somam cerca de 1525 tokens. Uma skill inteira tem, em média, 446 e só entra quando é usada. A conta é uma estimativa de quatro letras por token.
