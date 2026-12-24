---
name: ux-ui
description: "Confere tela com dado ruim, tela pequena, teclado e perda do que foi digitado. Use ao criar ou mudar tela, formulário, lista, janela ou mensagem de erro."
user-invocable: false
---

# UX e UI: a tela no pior dia

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" ux-ui`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

1. **Quatro larguras:** 360, 390, 768 e 1440 pixels. Nada some nem rola para o lado.
2. **Quatro estados:** vazio, carregando, erro e cheio. Cada um diz o que a pessoa faz agora.
3. **Dado ruim:** nome de 60 letras, valor de dez dígitos, lista com 500 linhas e campo sem espaço.
4. **Saída sem querer:** clique fora, aperte Esc e volte a página no meio do formulário. O que foi digitado continua lá?
5. **Sem mouse:** percorra com Tab. O foco aparece e a ordem faz sentido.
6. **Mensagem de erro:** diz o que houve e o próximo passo. Não culpa a pessoa nem afirma causa que o sistema não conferiu.
7. **Resposta atrasada:** abra um item, troque para outro e veja se o dado do primeiro aparece no segundo.

Prove com imagem da tela em cada largura.

## O caso que criou esta regra

Num sistema de mesa, 25 janelas perdiam o texto quando alguém clicava fora ou apertava Esc. O conserto foi uma peça única para todas. Um teste reprova a próxima janela que nascer sem ela.
