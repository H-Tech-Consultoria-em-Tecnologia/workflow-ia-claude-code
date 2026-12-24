# Workflow IA by H.Tech

**Método em português para programar com Claude Code: do problema real à prova de que funcionou.**

A IA escreve código rápido. O difícil é saber se era o código certo, se ele aguenta o uso e quem responde por ele. Aqui você diz o que quer, e o fluxo conduz: uma pergunta por vez, do problema até a pessoa usar.

```text
/workflow-ia:fazer quero que o cliente remarque o horário pelo celular
```

![A guarda barra a IA que tenta juntar a própria PR](imagens/guarda.svg)

> **In English:** a Claude Code workflow in Brazilian Portuguese. One command guides AI-assisted development from a real person's task to proof of use: risk-based tracks, tests that must catch deliberate breakage, an independent reviewer and a human sign-off.

## Comece em dois minutos

Você precisa do Claude Code, do git e do Node 20 ou mais novo.

1. No Claude Code, instale: `/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code`
2. Abra um projeto seu e escreva `/workflow-ia:fazer` com o que você quer, nas suas palavras.
3. Não sabe por onde começar? Rode `/workflow-ia:raio-x`. Ele olha o projeto sem usar a rede.

São só esses dois comandos. O resto o fluxo chama sozinho.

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

**3. Ele chama a área certa na hora certa:** segurança, arquitetura, UX e UI, testes, infraestrutura, observabilidade, contexto e tokens, RAG e memória.

**4. Ele retoma.** Fechou o computador? Escreva `/workflow-ia:fazer continuar`.

## O que ele faz de diferente

- **O teste também é testado.** O fluxo estraga uma linha do código por vez. Se o teste continua verde, ele não protege nada.
- **O carimbo vence.** Mudou o código, a prova anterior deixa de valer.
- **Quem escreveu não revisa.** Um agente separado lê a mudança sem ter visto a conversa.
- **Quem assina entende.** Antes do aceite, a pessoa explica com as palavras dela o que muda, o pior caso e como voltar. Num [estudo da Anthropic](https://www.anthropic.com/research/AI-assistance-coding-skills) com 52 programadores, quem usou IA acertou em média 50% das perguntas sobre a biblioteca que tinha acabado de usar; quem não usou, 67%.
- **Ele aprende com o seu projeto.** Erro que a IA repete vira teste ou regra, e a guarda passa a cobrar.

## Aconteceu no nosso exemplo

A pasta [exemplo](exemplo/frentes/encomendas.md) soma as encomendas de uma padaria inventada. A primeira versão tinha três testes verdes. O revisor devolveu: o mesmo pedido, anotado uma vez como `1` e outra como `"1"`, contava em dobro, e pedido sem número sumia do total sem aviso. O código que está lá hoje é o corrigido.

## As guardas

Elas ficam ligadas desde a instalação e julgam o pedido da IA antes de ele rodar.

| A IA tenta | A guarda |
|---|---|
| Juntar ou aprovar a PR | Barra |
| Levar segredo no commit | Barra |
| Forçar push ou apagar a pasta pessoal | Barra |
| Mandar direto para a branch principal | Pergunta |
| Instalar um pacote que o projeto não tinha | Pergunta |
| Pular as conferências, descartar alteração ou apagar tabela | Pergunta |
| Desligar um teste ou tirar uma conferência dele | Pergunta |
| Assinar o aceite no lugar da pessoa | Pergunta |

As suas regras entram no arquivo `.workflow-ia.json`, na raiz do projeto:

```json
{
  "merge": "perguntar",
  "regras": [
    { "comando": "prisma db push", "acao": "barrar", "motivo": "Aqui o banco só muda por migração." },
    { "arquivo": "gerado/", "acao": "perguntar", "motivo": "Arquivo gerado: mude a origem." }
  ]
}
```

## O que ele não faz

- As guardas valem para o que a IA pede ao Claude Code. Elas não cobrem o seu terminal, e um script chamado por outro nome pode passar.
- A guarda de teste e a de aceite olham as ferramentas de edição. Mudança feita por comando de shell não passa por elas.
- A trilha é sugerida por palavras e caminhos. Risco escrito de outro jeito pode escapar; por isso a pessoa confirma.
- A quebra de propósito testa até seis linhas de um arquivo. Ela mostra teste fraco, mas não prova que o teste é completo.
- O revisor também é uma IA. Ele erra e deixa passar.
- As verificações acham sinais. Zero achado não prova que está bom.
- Não foi testado no Codex, no Cursor nem em outras ferramentas.

## Quanto pesa

As descrições que entram em toda conversa somam cerca de 1013 tokens. Uma skill inteira tem, em média, 368 e só entra quando é usada. A conta é uma estimativa de quatro letras por token.

## Perguntas comuns

**Preciso saber programar?** Não para conduzir. O fluxo pergunta isso no começo e muda o jeito de falar. Para publicar um sistema com dinheiro ou dado pessoal, tenha alguém técnico por perto.

**Funciona com projeto que já existe?** Sim. Use só no próximo trabalho; não precisa documentar o que já existe.

**Meu código sai da minha máquina?** Os scripts do kit não usam a rede. O Claude Code segue os termos da Anthropic, como sempre.

**Posso usar na empresa e mudar?** Sim, pela licença Apache 2.0. O nome H.Tech não vai junto; veja [MARCA.md](MARCA.md).

## Kit e Evolve

Este fluxo serve a quem desenvolve e roda na sua máquina. A **H.Tech Evolve** será para quem conduz a operação de tecnologia: ela lerá o repositório e explicará a situação em português simples, de graça. Em breve.

## Para ir além

- **Ler:** os [livros da H.Tech](https://www.htech.technology/livros?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia) contam o porquê do método.
- **Aplicar no seu projeto:** no [Diagnóstico](https://www.htech.technology/diagnostico?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia), a H.Tech lê o projeto com você e aponta o que resolver primeiro.
- **Acompanhar:** [@h.techconsultoria](https://www.instagram.com/h.techconsultoria/) no Instagram.

## Licença e origem

Copyright 2026 H.Tech. Licença [Apache 2.0](LICENSE). [ORIGEM.md](ORIGEM.md) conta de onde veio cada ideia.
