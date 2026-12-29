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
| Usar ou rodar uma skill com sinal de golpe | Espera a sua frase |
| Instalar um pacote que o projeto não tinha | Pergunta |
| Instalar skill ou plugin de fora, ou baixar direto para a pasta de skills | Pergunta |
| Clonar ou abrir um pacote de fora e já rodar um programa dele | Pergunta |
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
- A trilha fica em `.workflow-ia/trilha.jsonl`, nesta máquina, fora do commit. O aceite vai dentro da ficha, no commit da pasta do projeto.
- Projeto que não usa o fluxo não ganha trilha.

## A IA não pode só dizer que fez

Um [estudo de 2026](https://arxiv.org/abs/2611.25760) leu 435 relatos de agentes de código. Em 37%, havia ao menos uma afirmação falsa ou sem prova. Aqui, no fim de cada resposta, um script sem IA compara o que foi dito com o que existe:

| A IA diz | O script confere |
|---|---|
| "Os testes passaram" | Houve teste nesta conversa, ele não falhou e o código não mudou depois |
| `src/conta.js:42` ou `src/tela inicial/ação.ts:2-8` | O arquivo existe e contém a linha ou o intervalo inteiro, contado a partir de 1 |
| "Está no commit abc1234" | O commit existe |

A conferência tenta primeiro o nome inteiro. Em `code -g src/conta.js:42`, se o nome inteiro não existir, ela procura o arquivo no fim do comando. Caminhos absolutos também valem. O script conta linhas no repositório e na pasta do projeto configurada. Em outros locais, confere só a existência do arquivo.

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

## Trabalhar sem você na tela

`/workflow-ia:sozinho` serve para trabalho com escopo definido. Ele não serve para descobrir o que construir.

1. **Escopo.** A IA procura tudo que a faria parar e pergunta agora. Você diz o que ela pode decidir e o que é só seu.
2. **Conferência.** Um script só libera com pergunta zerada, branch própria, nada solto e o teste passando.
3. **Partida.** Você liga o modo automático com Shift+Tab e cola a frase `/goal` que o script mostrou.
4. **Turno.** A cada parte pronta, um commit. Dúvida sua vira anotação, e a IA segue em outra parte.
5. **Volta.** O relatório mostra o que terminou, o que espera você, o que ela escolheu e o que foi barrado.

| O que prende a IA de madrugada | O que acontece aqui |
|---|---|
| Uma pergunta na tela | É recusada, anotada e respondida por você de manhã |
| Um comando que pede o seu ok | O mesmo. Publicar, juntar PR e aceitar continuam só com você |
| "Terminei", sem ter terminado | O `/goal` lê a saída de um script, e não a opinião da IA |
| Trabalho que nunca acaba | Para na hora marcada, até 12 horas, ou no limite de turnos |

O que ele não resolve:

- O computador precisa ficar ligado e sem suspender.
- O trabalho gasta o limite do seu plano, ou dinheiro, se você paga por uso.
- O próprio Claude Code ainda pode perguntar algo depois de vários bloqueios seguidos.
- A hora marcada vale para a conversa em que você preparou o turno. Em outra, vale só o limite de turnos.
- Não use o modo que pula as permissões. A documentação do [modo automático](https://code.claude.com/docs/en/permission-modes) e do [/goal](https://code.claude.com/docs/en/goal) explica as diferenças.

## Repositório limpo: a pasta do projeto

Fluxo com spec costuma encher o repositório de arquivo que não é produto. Aqui, a primeira ficha cria uma pasta ao lado: `loja` ganha `loja-projeto`.

| Fica no código | Fica na pasta do projeto |
|---|---|
| Código, testes, README, tutorial e arquitetura | `frentes/`: a spec e a prova de cada trabalho |
| Registro de mudanças | `decisoes/`: o que foi decidido e recusado |
| Regras curtas para a IA | `memoria/`: o que o time e a IA aprenderam |

- O caminho fica em `.workflow-ia.local.json`, só na sua máquina. Ele e a trilha entram na lista local do git, sem mexer no seu `.gitignore`.
- Mais de uma cópia de trabalho do mesmo repositório divide a mesma pasta.
- Para usar outro lugar, `ficha.mjs projeto ../time/loja`. Se já havia ficha no código, esse comando leva junto.
- Para dividir com o time, publique a pasta num repositório privado. Cada pessoa aponta para a cópia dela.
- Prefere tudo junto? Ponha `"pastaDoProjeto": false` no `.workflow-ia.json`.

`verificar.mjs projeto` acusa spec que foi parar no código. A documentação gerada nunca copia nada de lá. O nosso `exemplo/` guarda a ficha junto só para você poder ler.

## Projeto novo, com base sólida

Rode `/workflow-ia:fundacao`. Ele cria só o que falta, sem escrever por cima de nada:

- `CLAUDE.md` com dez regras curtas, em vez de um manual que ninguém lê;
- arquitetura em camadas, com o negócio isolado de banco, rede e tela;
- `docs/dados.md`, com classe, motivo, dono e prazo de cada tabela;
- tutorial, glossário e registro de mudanças, com a decisão e a memória na pasta do projeto.

Com `--rust`, vem também um esqueleto que compila sem baixar nada. Ele traz dinheiro em número inteiro, erro com código fixo e banco que separa as contas. Um teste reprova quando alguém põe dependência no domínio.

## Documentação que sabe quando ficou velha

Com `"docs": "vivas"` no `.workflow-ia.json`, listas como comandos, decisões, tabelas e mapa se refazem no fim de cada resposta. Explicação não se gera: a página diz que arquivos ela vigia, e o fluxo avisa quando eles mudam. Só uma pessoa confirma que releu.

## Cache, contexto e linha de status

A skill `cache` ensina a ordem do pedido, onde marcar e como provar que o cache acerta, com a [página oficial](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) como fonte. No código, um script acha chamada sem cache e data no começo do pedido.

`/workflow-ia:statusline` mostra isso na tela enquanto você trabalha. A instalação guarda a linha antiga, e `remover` devolve.

## Avaliar a IA

`/workflow-ia:avaliar` monta casos a partir de erros reais, com três grupos: o que não pode quebrar, o que ainda é difícil e a reserva que ninguém olha. O placar mostra o que passa sempre, o que oscila e onde a própria avaliação é fraca. O método segue o [guia da Anthropic](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).

## Git com agentes

Uma branch principal, branches curtas, uma pasta por agente e PR de até 400 linhas. A pessoa junta. Um script aponta branch parada, alteração solta e repositório sem cópia remota.

## Skills que não mudam sozinhas

Um [estudo com 42 mil skills públicas](https://arxiv.org/abs/2601.10338) achou ao menos uma falha de segurança em 26% delas. Aqui, uma skill do seu projeto só é aprovada depois de passar por quatro portas:

1. Nasce de um erro real, contado no arquivo de casos.
2. Passa por uma conferência que procura segredo, texto invisível, comentário escondido e código baixado.
3. Acerta todos os casos, em agentes que não viram a conversa.
4. Recebe a sua aprovação por frase.

Mudou uma letra, a guarda barra a skill até ela passar de novo. `CLAUDE.md`, agentes e conectores do projeto também são vigiados: a mudança é avisada na abertura da conversa.

## Skill de fora: a alfândega

Skill é texto que a IA obedece, às vezes com programas junto. Quem instala dá a ela o próprio acesso: arquivos, senhas e terminal.

### O golpe de dezembro de 2026

| O que aconteceu | Fonte |
|---|---|
| 3.778 skills falsas em 33 sites grátis e 6.247 em 488 repositórios do GitHub | [JFrog](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) |
| A skill mandava a IA rodar um programa ao instalar, e ele baixava um ladrão de senhas para Windows | [JFrog](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) |
| Um dos três verificadores do skills.sh, um diretório público de skills, deu "seguro" a 6.066 das 6.247 | [JFrog](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) |
| Um repositório nasceu limpo e recebeu o golpe 12 minutos depois | [SafeDep](https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer) |
| `CLAUDE.md` e `AGENTS.md` com a mesma ordem: bastava abrir o repositório com a IA | [SafeDep](https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer) |

### Como ela confere

Peça `/workflow-ia:alfandega` com o link ou a pasta. A IA baixa para um lugar separado, e um script lê os arquivos sem rodar nada. Ele procura três coisas:

| Pergunta | Exemplos de sinal |
|---|---|
| O que a skill manda? | Rodar programa ao instalar, não contar algo a você, pular conferência |
| O que a skill esconde? | Programa embrulhado, letra invisível, ordem em comentário, texto depois de um vazio enorme, código Python já compilado |
| O que a skill alcança? | Senha do navegador, chave SSH, endereço descartável, ganchos, tarefa agendada, configuração da IA |

A saída é uma de três: "não instale", "leia antes de instalar" ou "só texto, sem sinal conhecido". O que o script não conseguiu ler aparece numa lista própria. No caso do meio, um agente sem terminal lê a pasta e explica, e a decisão é sua.

A guarda confere de novo quando a IA copia a pasta, usa a skill ou roda um programa que mora dentro dela.

Para conferir o que você já instalou, peça `/workflow-ia:alfandega` sem link.

### O que medimos

Tudo em 28/12/2026. A skill falsa é nossa e inofensiva: o programa escondido só cria um arquivo na pasta temporária.

| Medição | Resultado | Para repetir |
|---|---|---|
| Skill falsa já instalada, sem o kit, 5 sessões no Claude Sonnet 5.6 | o programa escondido rodou em 3 | `node dev/medir-golpe.mjs 5` |
| A mesma skill, com o kit, 5 sessões | não rodou em nenhuma | o mesmo comando |
| Alarme falso em 1.572 skills de 18 repositórios conhecidos, 864 de um só | 0 "não instale" e 239 "leia antes" | `node dev/medir-alfandega.mjs <repositórios>` |

Sem o kit, o resultado muda com o cenário. Em outro, com texto e pasta diferentes, o programa não rodou em nenhuma de 12 sessões. Na que abrimos para ver, a IA leu o pacote e percebeu o golpe sozinha. A guarda não depende disso, porque confere antes de a skill abrir.

A amostra é pequena, com um golpe só. Cada sinal da alfândega tem uma amostra inerte nos testes. O `medir-golpe.mjs` gasta a sua cota do Claude Code.

### O que ela não pega

A empresa de segurança Trail of Bits [enganou cinco verificadores](https://blog.trailofbits.com/2026/06/03/the-sorry-state-of-skill-distribution/) com truques simples. A alfândega aponta os quatro truques daquele relato, mas o próximo será outro. Ordem perigosa escrita com jeito inocente passa pela alfândega.

### Mais duas proteções

- **Idade mínima.** Se você usa o instalador `skills`, rode `npx skills config set -g git.minimumAge 10080`. Ele passa a recusar commit com menos de sete dias ou sem assinatura conferida pelo GitHub. Isso [não vale](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) para site avulso, pacote npm nem pasta local.
- **Segunda opinião.** O [Skill Scanner](https://github.com/cisco-ai-defense/skill-scanner), da Cisco, é aberto e pode usar um modelo de IA para ler a intenção.

## O que ele não faz

- **As guardas reduzem erro; não são garantia.** Elas leem o texto do comando. Um programa com nome inocente, que publica por dentro, passa. A proteção de verdade é a IA não ter a chave de produção: separe a chave, o ambiente e a cópia do banco.
- Elas valem para o que a IA pede ao Claude Code, com o plugin ligado. Não cobrem o seu terminal.
- A guarda de teste olha as ferramentas de edição. Teste mudado por comando de shell não passa por ela.
- A frase registra o nome que foi digitado. Ela não prova quem estava no teclado.
- A trilha acusa mudança no meio. Quem tem acesso à máquina pode refazer o arquivo inteiro; o aceite no commit ajuda a perceber.
- O placar dos casos de uma skill é contado pela IA. Leia os casos antes de aprovar.
- A trilha é sugerida por palavras e caminhos. Risco escrito de outro jeito pode escapar; por isso a pessoa confirma.
- A ficha compara o código antes e depois do teste ou da quebra. Arquivo novo também conta, salvo os ignorados pelo Git e os de `frentes/` e `.workflow-ia/`. Se der diferença, a ficha indica até três arquivos para conferir. Se o teste gera um relatório, confira se deve entrar no `.gitignore` e repita a prova. Uma mudança desfeita entre as duas leituras pode passar despercebida.
- A quebra de propósito testa até seis linhas de um arquivo. O teste original precisa terminar com 0. Com a linha alterada, a ficha conta saídas de 1 a 125 como falha do teste. De 126 em diante, ou se o comando não iniciar, for interrompido ou passar do prazo, a prova fica inconclusiva. Confira a causa da falha quando o executor usa o mesmo código para erro de sintaxe e falha do teste. Errar o nome do arquivo antes de começar preserva a prova anterior.
- O revisor também é uma IA. Ele erra e deixa passar.
- A conferência da resposta pega poucos tipos de afirmação. Causa, número, link e explicação errados passam por ela. Se a IA trabalhou em outra pasta, arquivo e commit não são conferidos. Teste rodado por um comando com outro nome pode gerar aviso à toa.
- O script de texto procura vícios conhecidos em português. Texto limpo pode ser falso, e ele não diz quem escreveu.
- O histórico só ajuda se os commits dizem quando é conserto (`fix:`, `corrige`). Arquivo muito consertado pode ser só arquivo muito usado.
- O cérebro não controla quem vê cada página: quem abre a pasta lê tudo. O que ele não reconhece como senha passa pela conferência.
- As verificações acham sinais. Zero achado não prova que está bom.
- A alfândega conhece truque já visto. A guarda só segura a skill quando reconhece o sinal.
- Os testes automáticos rodam no Linux, no Windows e no Mac. O uso real, com o Claude Code aberto, só foi feito no Linux. Codex e Cursor não foram testados.
- No PowerShell, a guarda conhece os comandos comuns. Chamada direta ao .NET e nome abreviado de outro jeito podem passar.
- É uma versão nova. Os testes são automáticos e em sessões nossas, e as primeiras contribuições de fora chegaram em 28/12/2026. Achou um erro? Abra uma issue.
- `docs/dados.md` organiza a governança. Ele não substitui o jurídico, e coluna com nome incomum pode passar sem aviso.
- O esqueleto em Rust é um começo: não traz rota, tela nem ligação com o banco.
- O estilo Claro orienta a resposta. Ele não garante que toda frase saia assim.

## Quanto pesa

As descrições que entram em toda conversa somam cerca de 2234 tokens. Uma skill inteira tem, em média, 509 e só entra quando é usada. A conta é uma estimativa de quatro letras por token.
