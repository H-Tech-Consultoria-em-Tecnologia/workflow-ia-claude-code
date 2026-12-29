# Segurança

Achou um jeito de passar pelas guardas ou de expor segredo? Não abra issue pública. Na aba **Security** deste repositório, use **Report a vulnerability**. O relato chega só à H.Tech.

Conte o comando ou arquivo usado, o que a guarda devia fazer e o que ela fez.

## O que já sabemos

As guardas leem o texto do pedido e reduzem erro. Elas não isolam a máquina. Programa que publica por dentro e comando digitado no seu terminal passam por fora. A lista completa está em "O que ele não faz", no [README](README.md).

## Confira este kit também

Plugin é código de desconhecido até você conferir, inclusive este.

- **Endereço único:** `github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code`. Cópia em outro endereço não é nossa.
- **O que roda sozinho:** os ganchos listados em [`plugin/hooks/hooks.json`](plugin/hooks/hooks.json), todos em texto que dá para ler.
- **O que não existe aqui:** pacote de terceiros, programa compilado, `npm install` e script que use a rede.

Baixe sem instalar e passe o kit na alfândega dele. Esse passo roda um script do próprio kit, então ele não substitui um verificador de outra casa:

```bash
git clone --depth 1 https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code
node workflow-ia-claude-code/plugin/scripts/alfandega.mjs olhar workflow-ia-claude-code/plugin
```

O esperado é "LEIA ANTES DE INSTALAR", com os ganchos na lista e nada em "Barra". A alfândega aponta o próprio script, porque a lista de sinais está escrita nele.

## Atualização

A correção sai sempre na versão mais nova. Para receber, atualize o plugin.
