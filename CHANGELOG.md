# Mudanças

## Ainda sem versão

- Se o código mudar durante o teste ou a quebra de propósito, a ficha mostra os arquivos alterados e pede uma nova prova. Errar o nome do arquivo antes de começar preserva a prova anterior.
- A quebra aceita falhas de teste com códigos de 1 a 125. Prazo vencido, erro de execução, interrupção ou saída de 126 em diante deixam o resultado inconclusivo.
- A conferência da resposta agora lê caminhos com espaços, acentos e barras do Windows. Ela avisa se o intervalo de linhas não existe e segue mesmo quando alguém moveu o arquivo.
- Um sinal de porcentagem no nome de um arquivo não interrompe mais a busca por links quebrados.
- Os exemplos de código no manual ficam de fora quando o script confere, atualiza ou carimba uma página, inclusive em listas e citações.

## 2.6.0

- **Trabalhar sem você na tela:** `/workflow-ia:sozinho` fecha o escopo com você e confere se dá para começar. Depois, entrega a frase do `/goal` que mantém a IA trabalhando.
- **Pergunta não prende mais a madrugada:** o que pediria a sua resposta é recusado e anotado. A IA segue em outra parte.
- **Hora para acabar:** o turno para na hora que você escolheu, e o limite é de 12 horas.
- **Relatório da volta:** o que terminou, o que espera você, o que a IA decidiu e o que a guarda barrou.

## 2.5.0

- **Segurança:** a guarda não barrava nada quando a pasta `~/.claude` era um atalho, como em quem usa dotfiles. Isso valia até a 2.4.1. Atualize.
- **Repositório limpo:** spec, decisão e memória nascem numa pasta ao lado do código. Quem já guardava no código continua igual; `ficha.mjs projeto` leva para fora.
- **Fundação de projeto:** `/workflow-ia:fundacao` cria regras, arquitetura, dados, tutorial e, se você quiser, um esqueleto em Rust testado.
- **Linha de status:** `/workflow-ia:statusline` mostra contexto, cache, limite e trabalho sem aceite.
- **Avaliação de IA:** `/workflow-ia:avaliar`, com placar e comparação entre versões.
- **Estilo de saída Claro:** resposta em português direto, sem prosa de IA.
- **Skills novas que entram sozinhas:** cache, Rust, dados, git e documentar.
- **Documentação viva:** blocos que se refazem e página que avisa quando o código mudou.
- **Conserto:** num repositório com vários projetos, a mudança em um não conta mais como risco em outro.

## 2.4.1

- **Segurança, no Windows:** a guarda agora vigia a ferramenta PowerShell e reconhece arquivo de segredo em caminho com barra invertida. Nas versões 2.3.0 e 2.4.0, os dois passavam sem conferência. Atualize.
- O aceite e o lacre das skills não vencem mais quando o git do Windows troca o fim de linha.

## 2.4.0

- Novo comando `/workflow-ia:cerebro`: monta e confere a base de conhecimento da organização, em pastas que o Obsidian abre.
- Os passos Lembrar e Ensinar consultam e alimentam essa base, quando o projeto aponta para ela.
- Guia de contribuição, política de segurança e modelos de issue.

## 2.3.0

- Primeira versão pública: sete passos, três trilhas pelo risco, guardas, revisor separado, aceite por frase, trilha, raio-x, radar e skills do projeto.
