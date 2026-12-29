# Como contribuir

Obrigado por usar. O que mais ajuda agora é contar onde o fluxo atrapalhou.

## Achou um erro

Abra uma issue com o modelo "Algo deu errado". Diga o sistema, a versão do Node, o que você pediu e o que apareceu. Tire senha, nome de cliente e código fechado antes de colar.

## Quer mudar o código

1. Abra uma issue antes de mudança grande, para combinar o caminho.
2. Escreva o teste que falha antes do conserto.
3. Rode `node --test testes/*.test.mjs exemplo/*.test.mjs`. Não há dependência para instalar.
4. Conte na PR qual erro real a mudança resolve.

Sinal novo na alfândega pede uma amostra inerte em `testes/alfandega.test.mjs`. Pede também a medição de alarme falso, com `node dev/medir-alfandega.mjs <repositórios>`. Nunca envie golpe de verdade, nem como exemplo.

O texto precisa ser seu, em português simples. Skill copiada de outro projeto não entra, mesmo com licença livre.

O gancho de commit em `.githooks` também roda uma conferência interna da H.Tech, com lista fora do repositório. Você não precisa ligar esse gancho.

## O que acontece com a sua PR

Uma IA nossa ajuda a ler e a testar. Quem decide é uma pessoa da H.Tech.

1. **Leitura.** Lemos o texto e o código antes de rodar qualquer coisa.
2. **Prova.** Rodamos os testes que já existiam e os seus, em ambiente isolado. O teste novo precisa falhar no código antigo.
3. **Uso.** Conferimos se algo que já funcionava deixou de funcionar.
4. **Resposta.** Juntamos, pedimos ajuste com o caso que falhou ou explicamos por que não entra.

Ajuda a andar mais rápido:

- Um assunto por PR, e até duas PRs abertas ao mesmo tempo.
- Uma issue antes de mexer em `.github`, `.githooks`, `plugin/hooks` ou `dev`, ou de criar uma skill.
- Se usou IA para escrever, diga qual e confira tudo antes de enviar.

Não entram dependência nova, acesso à rede, mudança só de estilo e arquivo de spec.

## Licença

Ao enviar uma contribuição, você concorda que ela siga a [Apache 2.0](LICENSE). O nome H.Tech segue o [MARCA.md](MARCA.md).
