---
name: observabilidade
description: "Define erro, queda e uso, com dono e aviso, antes de publicar. Use ao preparar lançamento, criar rotina agendada ou quando alguém perguntar se estão usando."
user-invocable: false
---

# Observabilidade: saber antes do cliente

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" observabilidade`. O script aponta onde olhar. Zero achado não prova que está bom.

## Depois, o que só se vê pensando

Mantenha `MEDIR.md` na raiz com cinco linhas: `- Erro:`, `- Queda:`, `- Uso:`, `- Quem recebe o aviso:` e `- Quem olha toda semana:`.

1. **Erro:** onde ele aparece e como achar o pedido que falhou. Sem senha nem dado pessoal no registro.
2. **Queda:** quem confere de fora se o sistema responde e de quanto em quanto tempo.
3. **Uso:** a ação que prova valor, contada por dia. Visita e login não bastam.
4. **Silêncio também avisa:** toda rotina registra que terminou. Se o registro não veio, alguém fica sabendo.
5. **Teste o aviso:** provoque um erro e veja se a mensagem chega.
6. **Um dono:** número sem alguém que olhe não muda nada.

## O caso que criou esta regra

Um piloto ficou 24 dias sem nenhum dado novo de uso. Quem mostrou isso foi uma leitura do banco, feita à mão. Se o uso tivesse um aviso, a conversa com o cliente começaria na primeira semana.
