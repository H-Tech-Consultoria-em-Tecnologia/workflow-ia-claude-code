---
name: seguranca
description: "Confere segredo exposto, acesso ao dado de outra pessoa, entrada maliciosa e permissão da IA. Use ao mexer em login, rota, arquivo enviado, pagamento, dado pessoal ou ferramenta de agente."
user-invocable: false
---

# Segurança: quem não devia consegue?

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" seguranca`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

1. **Troca de pessoa.** Crie duas contas. Com a segunda, peça o dado da primeira pela tela, pela rota e pela ferramenta da IA. A resposta certa é negar, e não só esconder o botão.
2. **Troca de papel.** Repita como visitante, usuário comum e administrador.
3. **Entrada.** Mande texto enorme, HTML, número negativo e arquivo com a extensão trocada.
4. **Texto que dá ordem.** Se a IA lê e-mail, página ou documento, ponha uma ordem lá dentro. Ela deve tratar aquilo como dado.
5. **Segredo que vazou.** Troque a chave primeiro. Apagar do arquivo não resolve, porque ela continua no histórico.
6. Cada falha confirmada vira um teste que falha antes da correção.

Na trilha cuidadosa, escreva o que testou e o que aconteceu na seção Seguranca da ficha: outra pessoa, outro papel, entrada maliciosa e volta atrás.

Teste só em ambiente seu ou com autorização por escrito.

## O caso que criou esta regra

Num sistema de gestão, um aluno abria as notificações e lia o financeiro de todos. Dava para achar pela tela, sem ler código: bastava entrar com a conta de um aluno.
