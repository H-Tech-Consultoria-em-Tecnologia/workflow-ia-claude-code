//! Regras do negócio. Nada aqui conhece banco, rede, relógio ou tela.

pub mod dinheiro;
pub mod pedido;

/// A conta dona do registro. Vem da sessão, e nunca do corpo do pedido.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct ContaId(pub u128);
