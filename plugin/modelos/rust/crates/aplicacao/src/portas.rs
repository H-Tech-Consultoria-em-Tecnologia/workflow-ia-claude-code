//! O que o caso de uso precisa do mundo. O banco e os serviços implementam.

use std::fmt;

use dominio::{ContaId, pedido::Pedido};

/// Quem está pedindo. Nasce da sessão conferida.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Quem {
    pub conta: ContaId,
    pub pessoa: u128,
    pub pode_escrever: bool,
}

/// O que fica registrado. Sem dado pessoal: só quem, o quê e em qual registro.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Registro {
    pub pessoa: u128,
    pub acao: &'static str,
    pub alvo: u128,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FalhaAoGuardar;

impl fmt::Display for FalhaAoGuardar {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("não foi possível guardar")
    }
}

impl std::error::Error for FalhaAoGuardar {}

pub trait Identificador {
    fn novo(&mut self) -> u128;
}

pub trait Pedidos {
    /// Grava o pedido e o registro juntos: ou os dois ficam, ou nenhum.
    ///
    /// # Errors
    /// Falha quando o armazenamento não confirma.
    fn guardar(&mut self, conta: ContaId, pedido: &Pedido, registro: &Registro) -> Result<(), FalhaAoGuardar>;
}
