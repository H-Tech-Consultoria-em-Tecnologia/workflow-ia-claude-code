//! Exemplo de assunto. Troque pelo primeiro assunto do seu negócio.

use std::fmt;

use crate::dinheiro::Dinheiro;

/// Descrição que só existe se for válida.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Descricao(String);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErroDePedido {
    DescricaoVazia,
    DescricaoLonga,
    ValorInvalido,
    JaCancelado,
}

impl ErroDePedido {
    /// Código fixo: a tela traduz, o registro guarda, e ele não muda.
    #[must_use]
    pub const fn codigo(self) -> &'static str {
        match self {
            Self::DescricaoVazia => "descricao_vazia",
            Self::DescricaoLonga => "descricao_longa",
            Self::ValorInvalido => "valor_invalido",
            Self::JaCancelado => "pedido_ja_cancelado",
        }
    }
}

impl fmt::Display for ErroDePedido {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.codigo())
    }
}

impl std::error::Error for ErroDePedido {}

impl Descricao {
    /// Limpa e confere o texto.
    ///
    /// # Errors
    /// Falha com texto vazio ou com mais de 200 letras.
    pub fn ler(texto: &str) -> Result<Self, ErroDePedido> {
        let texto = texto.trim();
        match texto.chars().count() {
            0 => Err(ErroDePedido::DescricaoVazia),
            1..=200 => Ok(Self(texto.to_owned())),
            _ => Err(ErroDePedido::DescricaoLonga),
        }
    }

    #[must_use]
    pub fn texto(&self) -> &str {
        &self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Estado {
    Aberto,
    Cancelado,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Pedido {
    id: u128,
    descricao: Descricao,
    valor: Dinheiro,
    estado: Estado,
}

impl Pedido {
    /// Abre um pedido.
    ///
    /// # Errors
    /// Falha quando o valor não é maior que zero.
    pub fn abrir(id: u128, descricao: Descricao, valor: Dinheiro) -> Result<Self, ErroDePedido> {
        if valor.centavos() <= 0 {
            return Err(ErroDePedido::ValorInvalido);
        }
        Ok(Self { id, descricao, valor, estado: Estado::Aberto })
    }

    /// Cancela o pedido aberto.
    ///
    /// # Errors
    /// Falha quando ele já estava cancelado.
    pub fn cancelar(&mut self) -> Result<(), ErroDePedido> {
        match self.estado {
            Estado::Aberto => {
                self.estado = Estado::Cancelado;
                Ok(())
            }
            Estado::Cancelado => Err(ErroDePedido::JaCancelado),
        }
    }

    #[must_use]
    pub const fn id(&self) -> u128 {
        self.id
    }

    #[must_use]
    pub const fn descricao(&self) -> &Descricao {
        &self.descricao
    }

    #[must_use]
    pub const fn valor(&self) -> Dinheiro {
        self.valor
    }

    #[must_use]
    pub const fn estado(&self) -> Estado {
        self.estado
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dinheiro::Moeda;

    #[test]
    fn descricao_so_nasce_valida() {
        assert_eq!(Descricao::ler("  bolo  ").unwrap().texto(), "bolo");
        assert_eq!(Descricao::ler("   "), Err(ErroDePedido::DescricaoVazia));
        assert_eq!(Descricao::ler(&"ã".repeat(201)), Err(ErroDePedido::DescricaoLonga));
        assert!(Descricao::ler(&"ã".repeat(200)).is_ok());
    }

    #[test]
    fn pedido_recusa_valor_zero_e_cancelar_duas_vezes() {
        let bolo = Descricao::ler("bolo").unwrap();
        assert_eq!(Pedido::abrir(1, bolo.clone(), Dinheiro::novo(0, Moeda::Brl)), Err(ErroDePedido::ValorInvalido));
        let mut pedido = Pedido::abrir(1, bolo, Dinheiro::novo(5_000, Moeda::Brl)).unwrap();
        assert_eq!(pedido.cancelar(), Ok(()));
        assert_eq!(pedido.cancelar(), Err(ErroDePedido::JaCancelado));
        assert_eq!(pedido.estado(), Estado::Cancelado);
    }
}
