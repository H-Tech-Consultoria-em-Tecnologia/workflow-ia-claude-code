# Workflow IA by H.Tech

**Método em português para programar com Claude Code: do problema real à prova de que funcionou.**

A IA escreve código rápido. O difícil é saber se era o código certo, se ele aguenta o uso e quem responde por ele. Este plugin conduz o trabalho em sete passos. Cada passo só avança com uma prova.

![A guarda barra a IA que tenta juntar a própria PR](imagens/guarda.svg)

> **In English:** a Claude Code plugin in Brazilian Portuguese. It takes AI-assisted work from a real person's task to proof of use, with seven gated steps, nine engineering areas, guardrail hooks and an offline repo check.

## Comece em dois minutos

Você precisa do Claude Code, do git e do Node 20 ou mais novo.

1. No Claude Code, instale: `/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code`
2. Abra um projeto seu e rode `/workflow-ia:raio-x`.
3. Leia a primeira linha em "Atenção" e rode o comando que ela indica.

O raio-x roda na sua máquina, sem rede. Ele não envia nada.

## Os sete passos

O método une o trabalho em campo, com quem usa, ao ciclo HIC da H.Tech.

| Comando | Pergunta que ele responde | Só avança com |
|---|---|---|
| `/workflow-ia:campo` | Quem faz isso hoje, e quanto custa? | Pessoa, tarefa e número |
| `/workflow-ia:lembrar` | Já resolvemos algo parecido? | Caminho do que se reaproveita |
| `/workflow-ia:especificar` | Como saberemos que deu certo? | Data, número-alvo e nenhuma pergunta aberta |
| `/workflow-ia:delegar` | Quem faz cada parte, e qual teste a prova? | Teste que falhou antes do código |
| `/workflow-ia:provar` | Funciona para a pessoa do primeiro passo? | Teste carimbado e tarefa feita sem ajuda |
| `/workflow-ia:assinar` | Quem responde por isso? | Nome de uma pessoa e data |
| `/workflow-ia:ensinar` | O que fica para o próximo? | Guia, lição e destino |

Tudo mora em um arquivo por trabalho, em `frentes/`. **O carimbo do teste vence quando o código muda.** Teste verde de ontem não vale para o código de hoje.

Veja uma ficha completa em [exemplo/frentes/encomendas.md](exemplo/frentes/encomendas.md). A padaria é inventada; o código e o teste rodam.

## As nove áreas

Cada área tem um script que aponta onde olhar, um roteiro para o que só se vê pensando e o caso real que criou a regra.

| Comando | O que o script confere |
|---|---|
| `/workflow-ia:seguranca` | Arquivo de segredo e padrão de chave |
| `/workflow-ia:arquitetura` | Decisão sem alternativa ou sem custo de volta |
| `/workflow-ia:ux-ui` | Imagem sem texto, foco escondido, letra que não aumenta |
| `/workflow-ia:testes` | Teste desligado ou que não confere nada |
| `/workflow-ia:infraestrutura` | Volta, backup testado, limite, custo e imagem fixa |
| `/workflow-ia:observabilidade` | Erro, queda e uso com dono; erro engolido |
| `/workflow-ia:contexto-tokens` | Arquivo de regras grande ou repetido |
| `/workflow-ia:rag` | Página certa entre as cinco primeiras; página proibida |
| `/workflow-ia:memoria` | Índice com página perdida, fato vencido e segredo |

## As guardas

Elas ficam ligadas desde a instalação e julgam o pedido da IA antes de ele rodar.

| A IA tenta | A guarda |
|---|---|
| Juntar ou aprovar a PR | Barra |
| Levar segredo no commit | Barra |
| Forçar push ou apagar a pasta pessoal | Barra |
| Mandar direto para a branch principal | Pergunta |
| Pular as conferências, descartar alteração ou apagar tabela | Pergunta |
| Desligar um teste ou tirar uma conferência dele | Pergunta |
| Assinar o aceite no lugar da pessoa | Pergunta |

Para que o merge pergunte em vez de barrar, crie `.workflow-ia.json` na raiz com `{ "merge": "perguntar" }`.

## O que ele não faz

- As guardas valem para o que a IA pede ao Claude Code. Elas não cobrem o seu terminal, e um script chamado por outro nome pode passar.
- A guarda de teste e a de aceite olham as ferramentas de edição. Mudança feita por comando de shell não passa por elas.
- As verificações acham sinais. Zero achado não prova que está bom.
- Não foi testado no Codex, no Cursor nem em outras ferramentas.

## Quanto pesa

As descrições que entram em toda conversa somam cerca de 837 tokens. Uma skill inteira tem, em média, 314 e só entra quando é usada. A conta é uma estimativa de quatro letras por token.

## Perguntas comuns

**Preciso saber programar?** Ajuda. O método serve a qualquer pessoa que conduz um projeto, mas as guardas e os testes supõem um repositório de código.

**Funciona com projeto que já existe?** Sim. Comece pelo raio-x e abra uma ficha só para o próximo trabalho.

**Meu código sai da minha máquina?** Os scripts do kit não usam a rede. O Claude Code segue os termos da Anthropic, como sempre.

**Posso usar na empresa e mudar?** Sim, pela licença Apache 2.0. O nome H.Tech não vai junto; veja [MARCA.md](MARCA.md).

## Para ir além

- **Ler:** os [livros da H.Tech](https://www.htech.technology/livros?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) contam o porquê do método.
- **Aplicar no seu projeto:** no [Diagnóstico](https://www.htech.technology/diagnostico?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia), a H.Tech lê o projeto com você e aponta o que resolver primeiro.
- **Acompanhar:** [@h.techconsultoria](https://www.instagram.com/h.techconsultoria/) no Instagram.

## Licença e origem

Copyright 2026 H.Tech. Licença [Apache 2.0](LICENSE). [ORIGEM.md](ORIGEM.md) conta de onde veio cada ideia.
