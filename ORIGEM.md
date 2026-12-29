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
| Alfândega e agente fiscal | Golpe das skills falsas de dezembro de 2026 e relatos sobre verificador enganado; as regras, o código e as amostras são nossos |
| Conferência da resposta | Estudo sobre relato falso de agente; as regras e o código são nossos |
| Professor e leitor | Lei da Linguagem Simples, estudo de vocabulário de IA e revisões de texto da casa |
| Cérebro da organização | Painel da casa que mostrava como pendente o que já estava resolvido; as pastas e a conferência são nossas |
| Pasta do projeto fora do código | Repositórios que enchem de spec a cada trabalho feito com IA |
| Fundação de projeto | Padrão de projeto da casa; aqui foi escrito de novo, sem o código interno |
| Documentação viva | Índice da casa que ficou parado e escondeu páginas novas; os quatro tipos de página vêm do Diátaxis |
| Cache | Documentação da Anthropic, lida em 25/12/2026 |
| Avaliação de IA | Guia da Anthropic, somado a um teste da casa que saiu viciado |
| Linha de status | A linha que a casa usa, refeita para qualquer máquina e sem dado de conta |
| Governança de dados | LGPD e a regra da casa de classificar cada tabela |
| Git com agentes | Desenvolvimento em uma branch principal, prática conhecida; os limites são nossos |
| Rust | Regras da casa, guia de API do Rust e lista do Clippy |
| Estilo Claro | Revisões de texto da casa |
| Radar com validade | Conselho técnico velho repetido como novo; a ideia de anéis vem da Thoughtworks |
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
- Skills falsas de dezembro de 2026: [JFrog](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/), [SafeDep](https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer) e [Vercel](https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh).
- Verificador de skill enganado: [Trail of Bits](https://blog.trailofbits.com/2026/06/03/the-sorry-state-of-skill-distribution/), [Snyk](https://snyk.io/blog/skill-scanner-false-security/) e [Unit 42](https://unit42.paloaltonetworks.com/openclaw-ai-supply-chain-risk/).
- Python que roda o compilado sem olhar o fonte: [PEP 552](https://peps.python.org/pep-0552/).
- Banco apagado por agente: [The Register](https://www.theregister.com/5224442).
- Como as travas funcionam: [documentação do Claude Code](https://code.claude.com/docs/en/hooks).
- Aprovação no servidor: [GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).
- Pacotes inventados: [InfoWorld](https://www.infoworld.com/article/4200884/top-ais-invent-same-fake-pypl-and-npm-package-names.html).
- Relato falso de agente: [estudo com 435 relatos](https://arxiv.org/abs/2611.25760) e [resultado inventado depois de resumir a conversa](https://arxiv.org/abs/2607.13071).
- Por que a IA inventa: [OpenAI](https://openai.com/index/why-language-models-hallucinate/) e [como reduzir, pela Anthropic](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations).
- Palavras que a IA repete: [estudo com 15 milhões de resumos](https://arxiv.org/abs/2406.07016), em inglês. A lista em português é nossa.
- Linguagem simples: [Lei 15.263 de 2025](https://www2.camara.leg.br/legin/fed/lei/2025/lei-15263-14-novembro-2025-798293-norma-pl.html).
- Práticas com agentes: [Claude Code](https://code.claude.com/docs/en/best-practices) e [Thoughtworks](https://www.thoughtworks.com/en-us/radar/techniques).
- Repetição de código: [GitClear](https://gitclear.com/the_ai_code_quality_maintainability_gap).
- Cache: [API](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) e [Claude Code](https://code.claude.com/docs/en/prompt-caching).
- Avaliação: [Anthropic](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
- Tipos de página: [Diátaxis](https://diataxis.fr/).
- Uma branch principal: [Trunk Based Development](https://trunkbaseddevelopment.com/).
- Versão: [SemVer](https://semver.org/lang/pt-BR/).
- Suporte de versões: [endoflife.date](https://endoflife.date/).
- Riscos de delegar à IA: [Bruno Vicco](https://www.linkedin.com/pulse/spec-driven-development-com-ia-cinco-anti-padr%C3%B5es-e-o-bruno-vicco-0jgef/).
