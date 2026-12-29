<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="imagens/faixa-en-escuro.png">
    <img src="imagens/faixa-en-claro.png" alt="Workflow IA by H.Tech: the AI says it is done, ask for proof" width="800">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/releases/latest"><img src="https://img.shields.io/github/v/release/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue" alt="Apache 2.0"></a>
</p>

<p align="center"><a href="README.md">Português</a> · <b>English</b></p>

# Workflow IA for Claude Code

**A free Claude Code plugin that checks what the AI says it did and waits for your OK before deploying. If you want, it also keeps your company's decisions in an Obsidian folder.**

> The plugin talks in Brazilian Portuguese. The code is small, has no dependencies and is Apache 2.0, so a translation is welcome.

Inside Claude Code, paste:

```text
/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code
/workflow-ia:fazer let customers reschedule from their phone
```

You need [Claude Code](https://code.claude.com/docs/en/quickstart), [git](https://git-scm.com/downloads) and [Node 22](https://nodejs.org/en/download) or newer. Specs and proof go to a folder next to your project, and none of it shows up in `git status`.

![Demo: the AI checks the company brain and warns that the request goes against an earlier decision](imagens/demo.gif)

<p align="center"><i>Real answer, shortened, from a made-up bakery. You: "I want to charge the full amount upfront." AI: "The opposite was already decided", with the page and the reason.</i></p>

## What changes

| Without it | With it |
|---|---|
| "Tests passed", but nobody ran them | A script with no AI checks that a test ran and that the file exists |
| The AI deploys or merges on its own | Deploying waits for a sentence you type. It cannot merge |
| Tests are green but protect nothing | The flow breaks the code on purpose to see if the tests notice |
| The author approves the change | An agent that never saw the conversation reviews it |
| The same decision comes back every week | The AI reads the company brain before proposing |
| The repository fills up with AI specs | Specs, proofs and memory live in a folder next to it. Your code repository stays clean |
| A downloaded skill runs before anyone reads it | Customs checks it before install, and the guard checks it again on every use |

In a [2026 study](https://arxiv.org/abs/2611.25760) of 435 coding-agent reports, 37% had at least one false or unsupported claim.

## Commands

| Command | What it does |
|---|---|
| `/workflow-ia:fazer` | Drives a request until someone is using it |
| `/workflow-ia:sozinho` | Works while you are away: closes the scope with you, never waits on a question, stops on time and leaves a report |
| `/workflow-ia:fundacao` | Starts a project with layers, data ownership, a tutorial and, if you want, a tested Rust skeleton |
| `/workflow-ia:statusline` | Shows context, cache hit rate, limits and unsigned work |
| `/workflow-ia:avaliar` | Builds and reads AI evals from real failures |
| `/workflow-ia:cerebro` | Builds the company brain in Obsidian |
| `/workflow-ia:conhecer` | Learns your project and proposes skills for it |
| `/workflow-ia:raio-x` | Checks the repository, offline |
| `/workflow-ia:alfandega` | Checks a skill, plugin or repository from outside before you install it, without running any of it |
| `/workflow-ia:pesquisar` | Picks a technical base, with sources and an expiry date |
| `/workflow-ia:professor` | Makes a text true and clear |
| `/workflow-ia:auditar` | Shows what was done and who decided |

The other 23 skills load when the work calls for them: code, architecture, Rust, tests, UX, git, security, data governance, infrastructure, prompt caching, living docs and more.

![Status line with context, cache and usage limits](imagens/statusline.png)

## Check a skill before you install it

In December 2026, JFrog counted [about 10,000 fake skills](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) in a public directory. They copied well-known skills and told the AI to run a program that downloaded a password stealer. The most popular one showed 216,000 installs, a number JFrog calls artificial.

`/workflow-ia:alfandega` (Portuguese for customs) examines a skill before you install it, without running any of it. It looks at what the skill orders, what it hides and what it can reach. After install, the guard checks the skill whenever the AI uses it and stops if it finds a sign of an attack. An attack can arrive clean and change later.

On December 28, 2026, we planted a harmless fake skill with a hidden program. Without the kit, the program ran in 3 of 5 sessions. With the kit, it ran in none of 5. In 1,572 skills from 18 well-known repositories, none got a false "do not install". This is a small sample, with one attack and Claude Sonnet 5.6. It does not prove that customs catches every attack. The security firm Trail of Bits [fooled five scanners](https://blog.trailofbits.com/2026/06/03/the-sorry-state-of-skill-distribution/) with simple tricks. So customs can stop a skill, but it never approves one. You decide.

## Limits

The guards read the text of a command. They reduce mistakes and do not isolate your machine: a program that deploys from the inside will get through. Automated tests run on Linux, Windows and macOS. Real use has only happened on Linux, by H.Tech.

## Build on it

Clone it and run `node --test testes/*.test.mjs`. Read [CONTRIBUTING.md](CONTRIBUTING.md) and report security issues through [SECURITY.md](SECURITY.md). You may use, change and redistribute it at work; only the H.Tech name stays with us.

## Who made it

<img src="imagens/vinicius.png" alt="Vinicius Alves Graciano" width="150" align="left">

**Vinicius Alves Graciano**, founder of [H.Tech](https://www.htech.technology/en?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme-en), a Brazilian consultancy, and acting CTO.

16 years in technology and 24 projects delivered since 2023, 22 of them with AI. Author of [Tech Maturity](https://www.amazon.com/dp/B0HRTJ8B16).

[Site](https://www.htech.technology/en/vinicius) · [LinkedIn](https://www.linkedin.com/in/viniciusalvesgraciano) · [Instagram](https://www.instagram.com/viniciusalvesgraciano/) · [YouTube](https://www.youtube.com/@h.techconsulting)

<br clear="left">

**H.Tech Evolve, free (in Portuguese):** reads your GitHub without changing anything, checks seven dimensions and gives you the prompt for your AI to fix each problem. Coming soon; [leave your contact](https://evolve.htech.technology/?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme-en).

Copyright 2026 H.Tech, [Apache 2.0](LICENSE).
