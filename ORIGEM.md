# De onde vem cada peça

Todo o texto e o código foram escritos para este repositório. As ideias vêm de casos da casa, contados sem nome, e das fontes abaixo.

| Peça | O que a originou |
|---|---|
| Sete passos | Método H.Tech: HIC (Lembrar, Especificar, Delegar, Provar, Assinar, Ensinar) somado ao trabalho em campo |
| Carimbo de teste que vence | Regra da casa: a prova vale para o código exato que foi testado |
| Guarda de merge e de aprovação | Regra da casa, reforçada pela leitura do artigo de Bruno Vicco |
| Guarda de teste enfraquecido | Conferência afrouxada pela IA, percebida só na revisão |
| Quebra de propósito | Teste de mutação, técnica conhecida; o código é nosso e bem menor |
| Revisor separado | Texto da Anthropic sobre separar quem faz de quem julga |
| Prova de entendimento | Estudo da Anthropic sobre aprendizado com IA |
| Guarda de pacote novo | Pesquisas sobre nomes de pacote inventados por IA |
| Frase no lugar do clique | Medição da Anthropic sobre cansaço de aprovar; a frase é nossa |
| Portão de produção | Casos públicos de agente que apagou banco de produção |
| Trilha encadeada | Registro com resumo do anterior, técnica conhecida; o código é nosso |
| Conhecer o projeto pelo histórico | Análise de histórico de código, técnica conhecida; as perguntas e o critério são nossos |
| Forja e lacre de skill | Estudos sobre falhas em skills públicas e a lista da OWASP para agentes |
| Trilhas pelo risco | Queixa comum sobre fluxos que pesam em mudança pequena |
| Aceite só por pessoa | Passo Assinar do método |
| Sete lentes de teste | Três defeitos graves que um roteiro de caminho feliz não achou |
| Raio-x com "Não deu para ver" | Presença de arquivo tratada como prova |
| Verificações por área | O caso contado no fim de cada skill |

## Leituras que ajudaram

- Trabalho em campo, ou *forward deployed engineering*: [The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers).
- Quem faz e quem julga: [Anthropic](https://www.anthropic.com/engineering/harness-design-long-running-apps).
- Aprender usando IA: [Anthropic](https://www.anthropic.com/research/AI-assistance-coding-skills).
- Teste de mutação: [Thoughtworks](https://www.thoughtworks.com/en-us/radar/techniques/mutation-testing).
- Cansaço de aprovar: [Anthropic](https://www.anthropic.com/engineering/claude-code-auto-mode).
- Riscos de agentes: [OWASP](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/).
- Falhas em skills: [Agent Skills in the Wild](https://arxiv.org/abs/2601.10338) e [estudo de skills maliciosas](https://arxiv.org/abs/2602.06547).
- Banco apagado por agente: [The Register](https://www.theregister.com/5224442).
- Como as travas funcionam: [documentação do Claude Code](https://code.claude.com/docs/en/hooks).
- Aprovação no servidor: [GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).
- Pacotes inventados: [InfoWorld](https://www.infoworld.com/article/4200884/top-ais-invent-same-fake-pypl-and-npm-package-names.html).
- Riscos de delegar à IA: [Bruno Vicco](https://www.linkedin.com/pulse/spec-driven-development-com-ia-cinco-anti-padr%C3%B5es-e-o-bruno-vicco-0jgef/).
