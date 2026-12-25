<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="imagens/faixa-en-escuro.png">
    <img src="imagens/faixa-en-claro.png" alt="Workflow IA by H.Tech: the AI says it is done, ask for proof" width="800">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/releases/latest"><img src="https://img.shields.io/github/v/release/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue" alt="Apache 2.0"></a>
  <a href="https://github.com/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code/stargazers"><img src="https://img.shields.io/github/stars/H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code" alt="Stars"></a>
</p>

<p align="center"><a href="README.md">Português</a> · <b>English</b></p>

# Workflow IA for Claude Code

**A free Claude Code plugin that takes AI-assisted work from a real problem to proof that it works, and builds a company brain in Obsidian so decisions are not forgotten.**

> The plugin talks in Brazilian Portuguese. The code is small, has no dependencies and is Apache 2.0, so a translation is welcome.

```text
/plugin install workflow-ia --marketplace H-Tech-Consultoria-em-Tecnologia/workflow-ia-claude-code
/workflow-ia:fazer let customers reschedule from their phone
```

You need Claude Code, git and Node 22 or newer.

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

In a [2026 study](https://arxiv.org/abs/2611.25760) of 435 coding-agent reports, 37% had at least one false or unsupported claim.

## Commands

| Command | What it does |
|---|---|
| `/workflow-ia:fazer` | Drives a request until someone is using it |
| `/workflow-ia:cerebro` | Builds the company brain in Obsidian |
| `/workflow-ia:conhecer` | Learns your project and proposes skills for it |
| `/workflow-ia:raio-x` | Checks the repository, offline |
| `/workflow-ia:pesquisar` | Picks a technical base, with sources and an expiry date |
| `/workflow-ia:professor` | Makes a text true and clear |
| `/workflow-ia:auditar` | Shows what was done and who decided |

## Limits

The guards read the text of a command. They reduce mistakes and do not isolate your machine: a program that deploys from the inside will get through. Automated tests run on Linux, Windows and macOS. Real use has only happened on Linux, by H.Tech.

## Build on it

Clone it and run `node --test testes/*.test.mjs`. Read [CONTRIBUTING.md](CONTRIBUTING.md) and report security issues through [SECURITY.md](SECURITY.md). You may use, change and redistribute it at work; only the H.Tech name stays with us.

Made by [H.Tech](https://www.htech.technology/en?utm_source=github&utm_medium=kit&utm_campaign=workflow-ia&utm_content=readme-en), a Brazilian consultancy. Copyright 2026 H.Tech, [Apache 2.0](LICENSE).
