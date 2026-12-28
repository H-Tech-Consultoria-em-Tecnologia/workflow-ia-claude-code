---
name: sozinho
description: "Deixa a IA trabalhar sem ninguém na tela, dentro de um escopo fechado, e entrega um relatório na volta. Use quando a pessoa quiser deixar trabalhando à noite, sair da tela, dar autonomia ou parar de aprovar cada passo."
argument-hint: "o trabalho, ou: relatório"
---

# Sozinho: escopo fechado, pessoa fora da tela

A autonomia vem do escopo. O que a pessoa responde em vinte minutos agora evita uma noite de perguntas.

`TURNO` abaixo é `node "${CLAUDE_PLUGIN_ROOT}/scripts/sozinho.mjs"`, e `FICHA` é `node "${CLAUDE_PLUGIN_ROOT}/scripts/ficha.mjs"`.

Pediram o relatório, ou a pessoa voltou? Vá para o fim da página.

## Antes: com a pessoa

1. Abra ou continue a ficha com a skill `fazer`, até `FICHA conferir <frente> especificar` passar. Um trabalho por turno.
2. Procure tudo que faria você parar de madrugada e pergunte agora, uma coisa por vez: regra de negócio, texto da tela, pacote novo, senha de teste, dado de exemplo. Instale agora o que ela aprovar.
3. Rode `TURNO preparar <frente>`. Na primeira vez ele cria a seção "Sozinho" na ficha. Preencha com as respostas dela:
   - **Pode decidir:** por exemplo, nome interno, organização do código e texto de erro.
   - **Só a pessoa:** por exemplo, preço, regra nova, apagar dado e publicar.
   - **Teste:** o comando que prova o trabalho.
4. Crie uma branch, guarde o que estiver solto e rode `TURNO preparar <frente> --ate 06:00 --turnos 40`, com a hora e o limite que ela escolher.
5. Passe a ela, nesta ordem:
   - Aperte Shift+Tab até a barra mostrar o modo automático. Não use o modo que pula as permissões.
   - Cole a frase `/goal` que o script mostrou, nesta mesma conversa.
   - Deixe o computador ligado na tomada e sem suspender. Fechar a tampa costuma suspender.
   - Fique cinco minutos. Se aparecer pergunta de permissão, falta o modo automático.
   - Depois disso, pode ir dormir. O turno gasta o limite do plano dela, e o relatório espera de manhã.

## Durante: sem ninguém na tela

Repita até `TURNO conferir <frente>` dizer TERMINOU, ESPERA A PESSOA ou HORA DE PARAR:

1. Pegue a menor parte que falta. Siga `delegar`, `codigo` e `provar`, com o teste antes do código.
2. Faça um commit por parte, na branch do trabalho, só com o teste passando.
3. Surgiu uma dúvida?

| A dúvida | Faça |
|---|---|
| Está em "Pode decidir" | Escolha o caminho mais fácil de desfazer e rode `TURNO anotar escolha "<o que e por quê>"` |
| Está em "Só a pessoa", ou não está na lista | `TURNO anotar espera "<pergunta e a sua sugestão>"` e siga em outra parte |
| Bloqueia todas as partes que faltam | `TURNO anotar trava "<o que falta>"` e pare |

4. A guarda barrou? Não procure outro caminho. O pedido já foi para o relatório. Siga em outra parte.
5. O mesmo erro voltou três vezes? Pare de insistir. Desfaça essa parte, anote o que tentou e vá para outra.
6. Não aumente o escopo. Ideia boa vira `anotar espera`.
7. Termine cada resposta com a saída de `TURNO conferir <frente>`, porque é ela que o `/goal` lê.

Nada disso libera produção, PR juntada ou aceite. Isso continua com a pessoa.

## Depois: a pessoa voltou

1. Rode `TURNO relatorio` e depois `TURNO fim`, para as perguntas voltarem a aparecer.
2. Conte em até dez linhas: terminou ou não, o que espera resposta e o que você decidiu por ela.
3. Faça as perguntas anotadas, uma por vez. Escolha que ela não quis, desfaça.
4. Siga para a skill `assinar`. Trabalho feito de madrugada passa pela mesma leitura.

## O caso que criou esta regra

Alguém contou que, em casa, a noite inteira ia embora na frente da tela, cuidando da IA. Escrever antes o que ela pode decidir devolve essa noite.
