---
name: rust
description: "Boas práticas de Rust para sistema com banco e dinheiro: tipos que só nascem válidos, erro sem queda, consulta conferida, camadas e testes. Use ao escrever ou revisar Rust, ou ao começar um serviço nessa linguagem."
user-invocable: false
---

# Rust: deixar o compilador revisar a IA

## Primeiro, o sinal

Rode `node "${CLAUDE_PLUGIN_ROOT}/scripts/verificar.mjs" rust` e depois `cargo clippy --workspace --all-targets`. Aviso é erro.

## Tipos

1. **Entrada vira tipo na porta.** `Descricao::ler(texto)` devolve o tipo ou o erro. Depois dela, ninguém confere de novo.
2. **Estado impossível não compila.** Prefira `enum` a duas variáveis que se contradizem.
3. **Dinheiro é `i64` na menor unidade,** com a moeda junto e conta com `checked_*`.
4. **Número de conta e de pedido são tipos diferentes,** para um não entrar no lugar do outro.

## Erro

1. Nada de `unwrap`, `expect`, `panic!` ou índice direto fora de teste.
2. Cada assunto tem o seu `enum` de erro, com código fixo. A tela traduz o código.
3. Erro de banco não chega à tela. Ele vai para o registro, sem dado pessoal.

## Camadas

1. O domínio não tem dependência de banco, rede ou relógio. Um teste lê o `Cargo.toml` e protege isso.
2. O caso de uso recebe portas (`trait`) e grava o estado e o registro na mesma transação.
3. Biblioteca de rota fica só na entrada, e a de banco, só no adaptador.

## Banco

1. Com SQLx, use `query!` e `query_as!`, que conferem a consulta na compilação. Nunca monte consulta com `format!`.
2. O programa entra com papel que não é dono da tabela. Teste o isolamento com esse papel: o administrador ignora a trava, e o teste passaria à toa.
3. Migração aplicada não se edita. Tirar coluna leva duas publicações: primeiro parar de usar, depois remover.

## Assíncrono

1. Não segure trava de memória enquanto espera (`await`).
2. Toda espera por fora tem limite de tempo e cancelamento.
3. Trabalho pesado de processador vai para `spawn_blocking`.

## Com IA

1. O compilador reclamou? Leia o erro inteiro. `clone`, `Arc<Mutex>` e `'static` postos só para calar o erro são sinal de desenho errado.
2. Confira a assinatura na versão do `Cargo.lock`, com `cargo doc`, antes de chamar.
3. `#[allow]` não entra. Exceção usa `#[expect(..., reason = "...")]`.

O esqueleto da skill `fundacao` já nasce assim. Referências: [regras de API do Rust](https://rust-lang.github.io/api-guidelines/) e [lista do Clippy](https://doc.rust-lang.org/clippy/).
