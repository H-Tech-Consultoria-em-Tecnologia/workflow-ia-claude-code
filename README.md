<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="imagens/faixa-pt-escuro.png">
    <img src="imagens/faixa-pt-claro.png" alt="Workflow IA by H.Tech: a IA diz que está pronto, peça a prova" width="800">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/releases/latest"><img src="https://img.shields.io/github/v/release/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code" alt="Versão"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-Apache%202.0-blue" alt="Apache 2.0"></a>
</p>

<p align="center"><b>Português</b> · <a href="README.en.md">English</a> · Criado por <a href="#quem-criou">Vinicius Alves Graciano</a></p>

# Workflow IA para Claude Code

**Plugin gratuito, em português, que confere o que a IA diz que fez e espera o seu ok antes de publicar. Se você quiser, ele também guarda numa pasta do Obsidian o que a sua empresa já decidiu.**

Dentro do Claude Code, cole:

```text
/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code
```

Depois, abra um projeto no Claude Code e escreva o que você quer:

```text
/workflow-ia:fazer quero que o cliente remarque o horário pelo celular
```

Precisa do [Claude Code](https://code.claude.com/docs/pt/quickstart), do [git](https://git-scm.com/downloads) e do [Node 22](https://nodejs.org/pt/download) ou mais novo.

- **O que ele grava:** a spec e a prova, numa pasta ao lado do projeto. Nada disso aparece no seu `git status`.
- **Quer só olhar?** `/workflow-ia:raio-x` mostra como está o seu projeto.

![Demonstração: a IA consulta o cérebro e avisa que o pedido contraria uma decisão antiga](imagens/demo.gif)

<p align="center"><i>Resposta real, encurtada, com uma padaria inventada. O <a href="exemplo/frentes/encomendas.md">exemplo completo</a> está no repositório.</i></p>

## O que muda no seu dia

| Sem o fluxo | Com o fluxo |
|---|---|
| "Os testes passaram", e ninguém rodou | Um script sem IA confere se houve teste e se o arquivo existe |
| A IA publica ou junta a PR sozinha | Publicar espera uma frase sua. Juntar a PR ela não junta |
| O teste fica verde e não protege nada | O fluxo estraga o código de propósito e vê se o teste percebe |
| Quem escreveu também aprova | Um agente que não viu a conversa revisa |
| A mesma decisão volta toda semana | A IA consulta o cérebro antes de propor |
| A documentação envelhece calada | A página avisa quando o código que ela explica mudou |
| O repositório vira depósito de spec da IA | A spec mora na pasta do projeto, e o código fica só com o produto |
| O projeto nasce sem dono nem camada | Ele nasce com fronteira testada, dados com dono e tutorial |
| Skill baixada da internet roda sem ninguém ler | A alfândega confere antes de instalar, e a guarda confere a cada uso |

Num [estudo de 2026](https://arxiv.org/abs/2611.25760) com 435 relatos de agentes de código, 37% tinham ao menos uma afirmação falsa ou sem prova.

## Como funciona

```mermaid
flowchart LR
  A[Campo] --> B[Lembrar] --> C[Especificar] --> D[Delegar] --> E[Provar] --> F([Assinar: só a pessoa]) --> G[Ensinar]
  H[(Cérebro da organização)] -.-> B
  G -.-> H
```

O caminho encolhe quando o risco é pequeno. Trocar um texto não pede o cuidado de mexer em pagamento.

## O que vem dentro

| Você quer | Digite |
|---|---|
| Conduzir um pedido até a pessoa usar | `/workflow-ia:fazer` |
| Deixar a IA trabalhando e sair da tela | `/workflow-ia:sozinho` |
| Começar um projeto com base sólida | `/workflow-ia:fundacao` |
| Ver contexto, cache e limite na tela | `/workflow-ia:statusline` |
| Saber se a IA melhorou ou piorou | `/workflow-ia:avaliar` |
| Montar o cérebro da organização | `/workflow-ia:cerebro` |
| Criar skills para o seu projeto | `/workflow-ia:conhecer` |
| Procurar sinal de golpe numa skill de fora | `/workflow-ia:alfandega` |
| Ver como está o repositório | `/workflow-ia:raio-x` |
| Escolher base técnica com fonte | `/workflow-ia:pesquisar` |
| Tirar a cara de IA de um texto | `/workflow-ia:professor` |
| Ver o que foi feito e quem decidiu | `/workflow-ia:auditar` |

As outras 23 skills entram sozinhas, quando o trabalho pede:

- **Construir:** código, arquitetura, Rust, testes, UX e git.
- **Proteger:** segurança, governança de dados, infraestrutura e observabilidade.
- **Gastar menos:** cache, contexto e tokens.
- **Não esquecer:** documentação viva, memória e RAG.

### Feche o escopo e saia da tela

`/workflow-ia:sozinho` é para quem passa a noite aprovando um comando por vez. Você responde tudo antes, escolhe a hora de parar e vai dormir.

- **Antes:** ele só começa com o escopo sem dúvida, uma branch própria e o teste passando.
- **Durante:** dúvida que é sua fica anotada, e a IA segue em outra parte. Publicar continua proibido.
- **De manhã:** um relatório diz o que terminou, o que espera você e o que ela decidiu.

Ele usa o `/goal` e o modo automático do próprio Claude Code. [Veja como funciona](docs/guia.md#trabalhar-sem-você-na-tela).

### Confira a skill de fora antes de instalar

Em dezembro de 2026, a JFrog contou [cerca de 10 mil skills falsas](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) num diretório público. Elas copiavam skills conhecidas e mandavam a IA rodar um programa que baixava um ladrão de senhas. A mais popular mostrava 216 mil instalações, número que a JFrog considera artificial.

`/workflow-ia:alfandega` examina a skill antes de instalar, sem rodar nada dela:

- **O que a skill manda:** rodar programa ao instalar, esconder algo de você, pular conferência.
- **O que a skill esconde:** programa embrulhado, letra invisível, ordem em comentário, texto fora da tela.
- **O que a skill alcança:** senha guardada, rede, ganchos e a configuração da IA.

Depois de instalada, a guarda confere a skill quando a IA a usa, e para se achar sinal de golpe. Um golpe pode entrar limpo e mudar depois.

| O que medimos em 28/12/2026 | Sem o kit | Com o kit |
|---|---|---|
| Programa escondido numa skill falsa e inofensiva, escrita por nós | rodou em 3 de 5 sessões | não rodou em nenhuma de 5 |
| Alarme falso em 1.572 skills de 18 repositórios conhecidos | | nenhuma levou "não instale" |

É uma amostra pequena, com um golpe só, no Claude Sonnet 5.6. Ela não prova que a alfândega pega todo golpe. A empresa de segurança Trail of Bits [enganou cinco verificadores](https://blog.trailofbits.com/2026/06/03/the-sorry-state-of-skill-distribution/) com truques simples. Por isso ela barra, mas nunca aprova: quem decide é você. [Veja como funciona](docs/guia.md#skill-de-fora-a-alfândega).

### Veja antes de estourar

![Linha de status com contexto, cache, limite de cinco horas e da semana](imagens/statusline.png)

Contexto, taxa de cache, limite e trabalho sem aceite, com dados inventados na imagem. Não usa a rede nem mostra a sua conta.

### Resposta sem prosa de IA

Escolha o estilo **Claro** em `/config`, na opção de estilo de saída. A resposta passa a vir com o resultado primeiro, a prova junto e sem elogio, enfeite ou resumo repetido.

### Repositório limpo

Spec, prova, decisão e memória ficam numa pasta ao lado, criada sozinha. No seu repositório, `git status` não mostra nada disso.

```text
loja/            o código, só com o produto
loja-projeto/    frentes, decisoes e memoria, em repositório privado se você quiser
```

### Projeto novo sem entulho

`/workflow-ia:fundacao` cria regras curtas para a IA, arquitetura, dados com dono, tutorial e documentação que se refaz. Com Rust, vem um esqueleto que compila, com teste que impede o domínio de depender do banco.

## O cérebro da sua organização

![Cérebro de uma padaria inventada, aberto no Obsidian](imagens/cerebro-obsidian.png)

Decisões, conhecimento com dono e validade, e o que espera resposta. São arquivos de texto que as pessoas abrem no [Obsidian](https://obsidian.md/license), gratuito também para empresa, e que a IA lê. A página de entrada traz uma linha de crédito com link para a H.Tech, que você pode apagar. [Veja como funciona](docs/guia.md#o-cérebro-da-sua-organização).

## Trabalhe em cima

- **Regras suas:** o arquivo `.workflow-ia.json` barra, libera ou pergunta, por comando ou por arquivo. [Exemplo pronto](docs/guia.md#as-guardas).
- **Skills suas:** `/workflow-ia:conhecer` lê o histórico e propõe só o que o seu projeto repete.
- **Um fork seu:** a licença permite usar na empresa, mudar e redistribuir. Só o nome H.Tech fica de fora; veja [MARCA.md](MARCA.md).
- **De volta para cá:** conte onde atrapalhou numa [issue](https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/issues/new/choose) ou leia [como contribuir](CONTRIBUTING.md) e [como o plugin é feito](docs/arquitetura.md).

Para mexer no código: `git clone`, depois `node --test testes/*.test.mjs`. Não há dependência para instalar.

## O que ele não faz

- **As guardas reduzem erro; não são garantia.** Elas leem o texto do comando. Um programa com nome inocente, que publica por dentro, passa. A proteção de verdade é a IA não ter a chave de produção.
- **O revisor também é uma IA.** Ele erra e deixa passar.
- **Verificação acha sinal.** Zero achado não prova que está bom.
- **Uso real só no Linux.** Os testes automáticos rodam no Linux, no Windows e no Mac. Codex e Cursor não foram testados.
- **É uma versão nova.** As primeiras contribuições de fora chegaram em 28/12/2026. Achou um erro? Abra uma issue.

[Todos os limites, um por um](docs/guia.md#o-que-ele-não-faz).

## Perguntas comuns

**Como atualizo ou removo?** No terminal, `claude plugin marketplace update htech` e depois `claude plugin update workflow-ia@htech`. Para remover, `claude plugin uninstall workflow-ia@htech`. As fichas, a trilha e o cérebro ficam nas suas pastas.

**Preciso saber programar?** Não para conduzir. O fluxo pergunta isso no começo e muda o jeito de falar. Para publicar um sistema com dinheiro ou dado pessoal, tenha alguém técnico por perto.

**Funciona com projeto que já existe?** Sim. Use só no próximo trabalho; não precisa documentar o que já existe.

**Meu código sai da minha máquina?** Os scripts do kit não usam a rede. O Claude Code segue os termos da Anthropic, como sempre.

**Posso usar na empresa e mudar?** Sim, pela licença Apache 2.0. O nome H.Tech não vai junto; veja [MARCA.md](MARCA.md).

## Quem criou

<img src="imagens/vinicius.png" alt="Vinicius Alves Graciano" width="170" align="left">

**Vinicius Alves Graciano**, fundador da [H.Tech](https://www.htech.technology/?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) e CTO em exercício.

16 anos em tecnologia e 24 projetos entregues desde 2023, 22 deles com IA.<br>
Autor de três livros, e escreve código todo dia.<br>
Criou este método nos projetos da H.Tech e abriu para quem quiser usar.

[Site](https://www.htech.technology/vinicius?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) · [LinkedIn](https://www.linkedin.com/in/viniciusalvesgraciano) · [Instagram](https://www.instagram.com/viniciusalvesgraciano/) · [YouTube](https://www.youtube.com/@h.techconsulting) · [Amazon](https://www.amazon.com.br/stores/author/B0HJL84FRS)

<br clear="left">

| Livro | Para quem |
|---|---|
| [Maturidade em TI](https://www.amazon.com.br/dp/B0HRT3FLTJ) | Trabalha com tecnologia e quer chegar à liderança |
| [IA Aplicada ao Seu Trabalho](https://www.amazon.com.br/dp/B0HRHWZ9CJ) | Não programa e quer usar IA com resultado que dá para conferir |
| [IA Aplicada à Sua Empresa](https://www.amazon.com.br/dp/B0HRJ1KW54) | É dono ou gestor de pequena e média empresa |

**Precisa de ajuda para aplicar?** No [Diagnóstico gratuito](https://www.htech.technology/diagnostico?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme), você responde 12 perguntas em uns 3 minutos. O resultado sai na hora, depois que você deixa seus dados. A [consultoria de IA](https://www.htech.technology/consultoria-de-ia?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme) implanta com o seu time, um processo de cada vez.

**H.Tech Evolve, grátis:** lê o seu GitHub sem alterar nada, confere sete dimensões e entrega o prompt para a sua IA resolver cada problema. Em breve; [deixe o seu contato](https://evolve.htech.technology/?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme).

Ajudou? Uma estrela faz outra pessoa achar.

[Guia completo](docs/guia.md) · [Mudanças](CHANGELOG.md) · [De onde vem cada ideia](ORIGEM.md) · [Segurança](SECURITY.md) · Copyright 2026 H.Tech, licença [Apache 2.0](LICENSE)
