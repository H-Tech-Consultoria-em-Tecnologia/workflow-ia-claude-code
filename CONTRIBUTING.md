# Como contribuir

Obrigado por usar. O que mais ajuda agora é contar onde o fluxo atrapalhou.

## Achou um erro

Abra uma issue com o modelo "Algo deu errado". Diga o sistema, a versão do Node, o que você pediu e o que apareceu. Tire senha, nome de cliente e código fechado antes de colar.

## Quer mudar o código

1. Abra uma issue antes de mudança grande, para combinar o caminho.
2. Escreva o teste que falha antes do conserto.
3. Rode `node --test testes/*.test.mjs exemplo/*.test.mjs`. Não há dependência para instalar.
4. Conte na PR qual erro real a mudança resolve.

O texto precisa ser seu, em português simples. Skill copiada de outro projeto não entra, mesmo com licença livre.

O gancho de commit em `.githooks` também roda uma conferência interna da H.Tech, com lista fora do repositório. Você não precisa ligar esse gancho.

## Licença

Ao enviar uma contribuição, você concorda que ela siga a [Apache 2.0](LICENSE). O nome H.Tech segue o [MARCA.md](MARCA.md).
