<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="imagens/faixa-pt-escuro.png">
    <img src="imagens/faixa-pt-claro.png" alt="Workflow IA by H.Tech: a IA diz que está pronto, peça a prova" width="800">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/releases/latest"><img src="https://img.shields.io/github/v/release/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code" alt="Versão"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-Apache%202.0-blue" alt="Apache 2.0"></a>
  <a href="https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/stargazers"><img src="https://img.shields.io/github/stars/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code" alt="Estrelas"></a>
</p>

<p align="center"><b>Português</b> · <a href="README.en.md">English</a></p>

# Workflow IA para Claude Code

**Plugin gratuito, em português, que leva a IA do problema real à prova de que funcionou. E monta um cérebro para a sua organização não esquecer o que decidiu.**

```text
/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code
```

Depois, abra um projeto e escreva o que você quer:

```text
/workflow-ia:fazer quero que o cliente remarque o horário pelo celular
```

Precisa do Claude Code, do git e do Node 22 ou mais novo. Quer só olhar? `/workflow-ia:raio-x` examina o seu projeto sem usar a rede.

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

Num [estudo de 2026](https://arxiv.org/abs/2611.25760) com 435 relatos de agentes de código, 37% tinham ao menos uma afirmação falsa ou sem prova.

## Como funciona

```mermaid
flowchart LR
  A[Campo] --> B[Lembrar] --> C[Especificar] --> D[Delegar] --> E[Provar] --> F([Assinar: só a pessoa]) --> G[Ensinar]
  H[(Cérebro da organização)] -.-> B
  G -.-> H
```

O caminho encolhe quando o risco é pequeno. Trocar um texto não pede o cuidado de mexer em pagamento.

## Comandos

| Comando | Para quê |
|---|---|
| `/workflow-ia:fazer` | Conduzir um pedido até a pessoa usar |
| `/workflow-ia:cerebro` | Montar o cérebro da organização no Obsidian |
| `/workflow-ia:conhecer` | Entender o projeto e criar skills para ele |
| `/workflow-ia:raio-x` | Ver como está o repositório |
| `/workflow-ia:pesquisar` | Escolher base técnica com fonte e validade |
| `/workflow-ia:professor` | Deixar um texto verdadeiro e claro |
| `/workflow-ia:auditar` | Ver o que foi feito e quem decidiu |

As outras 18 skills entram sozinhas: segurança, arquitetura, testes, UX, infraestrutura, observabilidade, RAG e mais.

## O cérebro da sua organização

![Cérebro de uma padaria inventada, aberto no Obsidian](imagens/cerebro-obsidian.png)

Decisões, conhecimento com dono e validade, e o que espera resposta. São arquivos de texto que as pessoas abrem no [Obsidian](https://obsidian.md/license), gratuito também para empresa, e que a IA lê. A página de entrada traz uma linha de crédito com link para a H.Tech, que você pode apagar. [Veja como funciona](docs/guia.md#o-cérebro-da-sua-organização).

## Trabalhe em cima

- **Regras suas:** o arquivo `.workflow-ia.json` barra, libera ou pergunta, por comando ou por arquivo. [Exemplo pronto](docs/guia.md#as-guardas).
- **Skills suas:** `/workflow-ia:conhecer` lê o histórico e propõe só o que o seu projeto repete.
- **Um fork seu:** a licença permite usar na empresa, mudar e redistribuir. Só o nome H.Tech fica de fora; veja [MARCA.md](MARCA.md).
- **De volta para cá:** conte onde atrapalhou numa [issue](https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/issues/new/choose) ou leia [como contribuir](CONTRIBUTING.md).

Para mexer no código: `git clone`, depois `node --test testes/*.test.mjs`. Não há dependência para instalar.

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

## Perguntas comuns

**Como atualizo ou removo?** No terminal, `claude plugin marketplace update htech` e depois `claude plugin update workflow-ia@htech`. Para remover, `claude plugin uninstall workflow-ia@htech`. As fichas, a trilha e o cérebro ficam nas suas pastas.

**Preciso saber programar?** Não para conduzir. O fluxo pergunta isso no começo e muda o jeito de falar. Para publicar um sistema com dinheiro ou dado pessoal, tenha alguém técnico por perto.

**Funciona com projeto que já existe?** Sim. Use só no próximo trabalho; não precisa documentar o que já existe.

**Meu código sai da minha máquina?** Os scripts do kit não usam a rede. O Claude Code segue os termos da Anthropic, como sempre.

**Posso usar na empresa e mudar?** Sim, pela licença Apache 2.0. O nome H.Tech não vai junto; veja [MARCA.md](MARCA.md).

## Quem faz

A [H.Tech](https://www.htech.technology/?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) usa este método nos próprios projetos. O plugin é gratuito; o nosso trabalho é aplicar.

- **Ler:** os [livros da H.Tech](https://www.htech.technology/livros?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) contam o porquê do método.
- **Saber como está o seu sistema:** no [Diagnóstico gratuito](https://www.htech.technology/diagnostico?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme), você responde 12 perguntas em uns 3 minutos. O resultado sai na hora, depois que você deixa seus dados.
- **Levar isto à empresa inteira:** a [consultoria de IA da H.Tech](https://www.htech.technology/consultoria-de-ia?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme) implanta com o seu time, um processo de cada vez.
- **Acompanhar:** [@h.techconsultoria](https://www.instagram.com/h.techconsultoria/) no Instagram.

A **H.Tech Evolve** vai ler o repositório e explicar a situação a quem conduz a operação de tecnologia, de graça. Em breve.

Ajudou? Uma estrela faz outra pessoa achar.

[Guia completo](docs/guia.md) · [Mudanças](CHANGELOG.md) · [De onde vem cada ideia](ORIGEM.md) · [Segurança](SECURITY.md) · Copyright 2026 H.Tech, licença [Apache 2.0](LICENSE)
