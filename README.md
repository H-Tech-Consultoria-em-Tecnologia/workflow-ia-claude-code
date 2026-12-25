# Workflow IA by H.Tech

**Método em português para programar com Claude Code, do problema real à prova de que funcionou. E um cérebro para a sua organização não esquecer o que decidiu.**

A IA escreve código rápido. O difícil é saber se era o código certo, se ele aguenta o uso e quem responde por ele. Aqui você diz o que quer, e o fluxo conduz: uma pergunta por vez, do problema até a pessoa usar.

```text
/workflow-ia:fazer quero que o cliente remarque o horário pelo celular
```

![A guarda barra a IA que tenta juntar a própria PR](imagens/guarda.svg)

> **In English:** a Claude Code workflow in Brazilian Portuguese. One command guides AI-assisted development from a real person's task to proof of use: risk-based tracks, tests that must catch deliberate breakage, an independent reviewer and a human sign-off. It also sets up a company knowledge base in Obsidian that both people and Claude can read.

## Comece em dois minutos

Você precisa do Claude Code, do git e do Node 22 ou mais novo.

1. No Claude Code, instale: `/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code`
2. Abra um projeto seu e escreva `/workflow-ia:fazer` com o que você quer, nas suas palavras.
3. Não sabe por onde começar? Rode `/workflow-ia:raio-x`. Ele olha o projeto sem usar a rede.

O resto o fluxo chama sozinho. Cinco comandos você também pode chamar:

| Comando | Para quê |
|---|---|
| `/workflow-ia:conhecer` | A IA entende o seu projeto e cria skills para ele |
| `/workflow-ia:pesquisar` | Escolher a base técnica ou saber se vale adotar uma novidade |
| `/workflow-ia:professor` | Deixar um texto verdadeiro, claro e sem cara de IA |
| `/workflow-ia:cerebro` | Montar o cérebro da sua organização no Obsidian |
| `/workflow-ia:auditar` | Ver o que foi feito e quem decidiu |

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

## O que ele faz de diferente

- **O teste também é testado.** O fluxo estraga uma linha do código por vez. Se o teste continua verde, ele não protege nada.
- **O carimbo vence.** Mudou o código, a prova anterior deixa de valer.
- **Quem escreveu não revisa.** Um agente separado lê a mudança sem ter visto a conversa.
- **Quem assina entende.** Antes do aceite, a pessoa explica com as palavras dela o que muda, o pior caso e como voltar. Num [estudo da Anthropic](https://www.anthropic.com/research/AI-assistance-coding-skills) com 52 programadores, quem usou IA acertou em média 50% das perguntas sobre a biblioteca que tinha acabado de usar; quem não usou, 67%.
- **"Os testes passaram" é conferido.** Se a IA diz isso sem ter rodado, a resposta volta para ela corrigir.
- **Produção tem dono.** Publicar, mudar servidor ou mandar dado para fora espera uma frase sua.
- **Tudo deixa rastro.** O que a IA fez, o que foi barrado e quem decidiu ficam numa trilha que acusa alteração.
- **Ele aprende com o seu projeto.** Erro que a IA repete vira teste, regra ou skill provada.

## Aconteceu no nosso exemplo

A pasta [exemplo](exemplo/frentes/encomendas.md) soma as encomendas de uma padaria inventada. A primeira versão tinha três testes verdes. O revisor devolveu: o mesmo pedido, anotado uma vez como `1` e outra como `"1"`, contava em dobro, e pedido sem número sumia do total sem aviso. O código que está lá hoje é o corrigido.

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

Este README passa pelo mesmo script a cada mudança.

## Base técnica e novidades, com validade

O kit traz um [radar](plugin/referencias/radar.json) de práticas e bases. Cada item tem veredito, motivo, fonte e data, e vence em até seis meses. Vencido, o fluxo pesquisa de novo em vez de repetir conselho velho.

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

![Cérebro de uma padaria inventada, aberto no Obsidian](imagens/cerebro-obsidian.png)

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

## O que ele não faz

- **As guardas reduzem erro; não são garantia.** Elas leem o texto do comando. Um programa com nome inocente, que publica por dentro, passa. A proteção de verdade é a IA não ter a chave de produção: separe a chave, o ambiente e a cópia do banco.
- Elas valem para o que a IA pede ao Claude Code, com o plugin ligado. Não cobrem o seu terminal.
- A guarda de teste olha as ferramentas de edição. Teste mudado por comando de shell não passa por ela.
- A frase registra o nome que foi digitado. Ela não prova quem estava no teclado.
- A trilha acusa mudança no meio. Quem tem acesso à máquina pode refazer o arquivo inteiro; o aceite no commit ajuda a perceber.
- O placar dos casos de uma skill é contado pela IA. Leia os casos antes de aprovar.
- A trilha é sugerida por palavras e caminhos. Risco escrito de outro jeito pode escapar; por isso a pessoa confirma.
- A quebra de propósito testa até seis linhas de um arquivo. Ela mostra teste fraco, mas não prova que o teste é completo.
- O revisor também é uma IA. Ele erra e deixa passar.
- A conferência da resposta pega poucos tipos de afirmação. Causa, número, link e explicação errados passam por ela. Se a IA trabalhou em outra pasta, arquivo e commit não são conferidos. Teste rodado por um comando com outro nome pode gerar aviso à toa.
- O script de texto procura vícios conhecidos em português. Texto limpo pode ser falso, e ele não diz quem escreveu.
- O histórico só ajuda se os commits dizem quando é conserto (`fix:`, `corrige`). Arquivo muito consertado pode ser só arquivo muito usado.
- O cérebro não controla quem vê cada página: quem abre a pasta lê tudo. O que ele não reconhece como senha passa pela conferência.
- As verificações acham sinais. Zero achado não prova que está bom.
- Os testes automáticos rodam no Linux, no Windows e no Mac. O uso real, com o Claude Code aberto, só foi feito no Linux. Codex e Cursor não foram testados.
- No PowerShell, a guarda conhece os comandos comuns. Chamada direta ao .NET e nome abreviado de outro jeito podem passar.
- É uma versão nova. Os testes são automáticos e em sessões nossas; ninguém de fora da H.Tech usou ainda. Achou um erro? Abra uma issue.

## Quanto pesa

As descrições que entram em toda conversa somam cerca de 1525 tokens. Uma skill inteira tem, em média, 446 e só entra quando é usada. A conta é uma estimativa de quatro letras por token.

## Perguntas comuns

**Como atualizo ou removo?** No terminal, `claude plugin marketplace update htech` e depois `claude plugin update workflow-ia@htech`. Para remover, `claude plugin uninstall workflow-ia@htech`. As fichas, a trilha e o cérebro ficam nas suas pastas.

**Preciso saber programar?** Não para conduzir. O fluxo pergunta isso no começo e muda o jeito de falar. Para publicar um sistema com dinheiro ou dado pessoal, tenha alguém técnico por perto.

**Funciona com projeto que já existe?** Sim. Use só no próximo trabalho; não precisa documentar o que já existe.

**Meu código sai da minha máquina?** Os scripts do kit não usam a rede. O Claude Code segue os termos da Anthropic, como sempre.

**Posso usar na empresa e mudar?** Sim, pela licença Apache 2.0. O nome H.Tech não vai junto; veja [MARCA.md](MARCA.md).

## Kit e Evolve

Este fluxo serve a quem desenvolve e roda na sua máquina. A **H.Tech Evolve** será para quem conduz a operação de tecnologia: ela lerá o repositório e explicará a situação em português simples, de graça. Em breve.

## Para ir além

- **Ler:** os [livros da H.Tech](https://www.htech.technology/livros?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) contam o porquê do método.
- **Saber como está o seu sistema:** no [Diagnóstico gratuito](https://www.htech.technology/diagnostico?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme), você responde 12 perguntas em uns 3 minutos. O resultado sai na hora, depois que você deixa seus dados.
- **Levar isto à empresa inteira:** a [consultoria de IA da H.Tech](https://www.htech.technology/consultoria-de-ia?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme) implanta com o seu time, um processo de cada vez.
- **Contribuir ou relatar falha:** veja [CONTRIBUTING.md](CONTRIBUTING.md) e [SECURITY.md](SECURITY.md).
- **Acompanhar:** [@h.techconsultoria](https://www.instagram.com/h.techconsultoria/) no Instagram.

## Licença e origem

Copyright 2026 H.Tech. Licença [Apache 2.0](LICENSE). [ORIGEM.md](ORIGEM.md) conta de onde veio cada ideia.
