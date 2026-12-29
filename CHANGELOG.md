# Mudanças

## 2.7.0

- **Segurança:** até a 2.6.0, a guarda não reconhecia algumas formas de baixar e já rodar, como `curl … | sudo -E bash` e `bash -c "$(curl …)"`. Comando de produção depois de `sudo -E` e escrita na ficha com o `>` colado ao nome também passavam. Atualize.
- **Confira a skill de fora antes de instalar:** `/workflow-ia:alfandega` examina a skill sem rodar nada dela. A resposta é "não instale", "leia antes" ou "só texto". Vale também para plugin e repositório.
- **A guarda confere na hora:** instalar skill de fora pergunta a você. Usar ou rodar uma skill com sinal de golpe espera a sua frase.
- **A guarda lê o comando como o terminal lê:** ela segue pasta, variável, `sudo`, `xargs`, `$(…)` e roteiro.
- **Quem lê não tem terminal:** o agente `fiscal` lê a pasta suspeita sem poder rodar comando nem usar a rede.
- **O que já está instalado:** `alfandega.mjs tudo --guardar <arquivo>` confere skills, plugins e conta. Da segunda vez em diante, diz o que chegou e o que mudou.
- **Forja mais rígida:** skill com sinal grave não recebe aprovação.
- **Medição que dá para repetir:** `dev/medir-golpe.mjs` compara com e sem o kit, e `dev/medir-alfandega.mjs` conta alarme falso.
- **Testes que limpam o que criam:** rodar a suíte não deixa mais pasta temporária na sua máquina, nem quando um teste falha.
- **Prova mais honesta:** se o código mudar durante a prova, a ficha mostra os arquivos alterados e pede outra. Errar o nome do arquivo antes de começar preserva a prova anterior.
- **Quebra sem conclusão:** códigos de saída de 1 a 125 contam como falha do teste. Prazo vencido, erro de execução ou código de 126 em diante deixam o resultado inconclusivo.
- **Conferência da resposta:** ela agora lê caminhos com espaços, acentos e barras do Windows. Avisa se o intervalo de linhas não existe e segue mesmo quando alguém moveu o arquivo.
- **Manual com exemplo de código:** o exemplo fica de fora quando o script confere, atualiza ou carimba uma página. Porcentagem no nome de um arquivo não interrompe mais a busca por links quebrados.

As quatro últimas mudanças são de [Harley Gonçalves Teixeira](https://github.com/Harley062), nas PRs [1](https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/pull/1) e [2](https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/pull/2). Obrigado!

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
