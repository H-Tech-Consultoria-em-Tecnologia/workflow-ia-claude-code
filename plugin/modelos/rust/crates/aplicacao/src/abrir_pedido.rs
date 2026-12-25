//! Abrir um pedido.

use std::fmt;

use dominio::{
    dinheiro::Dinheiro,
    pedido::{Descricao, ErroDePedido, Pedido},
};

use crate::portas::{FalhaAoGuardar, Identificador, Pedidos, Quem, Registro};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Erro {
    SemPermissao,
    Regra(ErroDePedido),
    Guardar(FalhaAoGuardar),
}

impl fmt::Display for Erro {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::SemPermissao => f.write_str("sem_permissao"),
            Self::Regra(e) => e.fmt(f),
            Self::Guardar(e) => e.fmt(f),
        }
    }
}

impl std::error::Error for Erro {}

impl From<ErroDePedido> for Erro {
    fn from(e: ErroDePedido) -> Self {
        Self::Regra(e)
    }
}

/// Confere a permissão, aplica a regra e grava com o registro.
///
/// # Errors
/// Falha sem permissão, com dado inválido ou quando não consegue gravar.
pub fn abrir_pedido(
    quem: &Quem,
    descricao: &str,
    valor: Dinheiro,
    ids: &mut impl Identificador,
    pedidos: &mut impl Pedidos,
) -> Result<Pedido, Erro> {
    if !quem.pode_escrever {
        return Err(Erro::SemPermissao);
    }
    let pedido = Pedido::abrir(ids.novo(), Descricao::ler(descricao)?, valor)?;
    let registro = Registro { pessoa: quem.pessoa, acao: "pedido.aberto", alvo: pedido.id() };
    pedidos.guardar(quem.conta, &pedido, &registro).map_err(Erro::Guardar)?;
    Ok(pedido)
}
