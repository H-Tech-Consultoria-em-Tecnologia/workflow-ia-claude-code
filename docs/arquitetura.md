# Como o plugin é feito

Para quem vai mexer no código. Quem só usa pode ficar no [guia](guia.md).

**O que precisa ser certo é script. O que pede julgamento é texto para a IA.** Script não conversa, e texto não garante.

```mermaid
flowchart TD
  P[Pessoa] -->|pedido ou frase| C[Claude Code]
  C -->|antes de cada ação| G[guarda.mjs]
  C -->|depois de cada ação| D[diario.mjs]
  C -->|no fim da resposta| F[final.mjs e docs.mjs]
  P -->|frase digitada| H[pessoa.mjs]
  C --> S[skills]
  S --> X[scripts]
  G & D & H --> T[(trilha encadeada)]
  X --> W[(pasta do projeto)]
```

| Pasta | O que tem | Regra |
|---|---|---|
| `plugin/skills/` | Um passo ou uma área por pasta | Até 80 linhas, em português simples |
| `plugin/scripts/` | Conferência que não depende de IA | Sem rede e sem dependência |
| `plugin/hooks/` | Ligação com o Claude Code | A guarda com defeito trava. Os outros avisam, e dois param o turno sozinho na hora marcada |
| `plugin/agents/` | Quem revisa, quem lê sem ver a conversa e quem examina skill de fora | Só leitura; o `fiscal` nem terminal tem |
| `plugin/modelos/` | Arquivos que a fundação copia | Compila e passa nas próprias conferências |
| `plugin/output-styles/` | O estilo Claro | Orienta; não garante |
| `testes/` | Um arquivo por assunto | Todo conserto entra com o teste que falhava |

## Decisões que valem para tudo

1. **Sem rede.** Nenhum script chama endereço de fora.
2. **Sem dependência.** Só o Node 22 ou mais novo.
3. **A IA não assina.** Aceite e liberação só entram por frase digitada, lida fora do alcance dela.
4. **Nada interno no código da pessoa.** Ficha, decisão e memória moram na pasta do projeto.
5. **Sinal não é prova.** Toda verificação diz que zero achado não garante.

## Publicar uma versão

1. Os testes passam nos três sistemas, pelo botão da página Actions.
2. `CHANGELOG.md` e `plugin.json` levam o mesmo número.
3. Uma pessoa da H.Tech junta e cria a versão no GitHub.
