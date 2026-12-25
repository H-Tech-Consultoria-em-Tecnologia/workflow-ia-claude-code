//! Dinheiro inteiro, na menor unidade, com a moeda junto.

use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Moeda {
    Brl,
    Usd,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Dinheiro {
    centavos: i64,
    moeda: Moeda,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErroDeDinheiro {
    MoedasDiferentes,
    ForaDoLimite,
}

impl fmt::Display for ErroDeDinheiro {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self {
            Self::MoedasDiferentes => "não dá para somar moedas diferentes",
            Self::ForaDoLimite => "o valor passou do limite",
        })
    }
}

impl std::error::Error for ErroDeDinheiro {}

impl Dinheiro {
    #[must_use]
    pub const fn novo(centavos: i64, moeda: Moeda) -> Self {
        Self { centavos, moeda }
    }

    #[must_use]
    pub const fn centavos(self) -> i64 {
        self.centavos
    }

    #[must_use]
    pub const fn moeda(self) -> Moeda {
        self.moeda
    }

    /// Soma dois valores da mesma moeda.
    ///
    /// # Errors
    /// Falha com moedas diferentes ou quando o resultado não cabe.
    pub fn somar(self, outro: Self) -> Result<Self, ErroDeDinheiro> {
        if self.moeda != outro.moeda {
            return Err(ErroDeDinheiro::MoedasDiferentes);
        }
        let centavos = self.centavos.checked_add(outro.centavos).ok_or(ErroDeDinheiro::ForaDoLimite)?;
        Ok(Self { centavos, ..self })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn soma_na_mesma_moeda() {
        let soma = Dinheiro::novo(1_050, Moeda::Brl).somar(Dinheiro::novo(250, Moeda::Brl));
        assert_eq!(soma, Ok(Dinheiro::novo(1_300, Moeda::Brl)));
    }

    #[test]
    fn recusa_moeda_diferente_e_estouro() {
        let real = Dinheiro::novo(i64::MAX, Moeda::Brl);
        assert_eq!(real.somar(Dinheiro::novo(1, Moeda::Usd)), Err(ErroDeDinheiro::MoedasDiferentes));
        assert_eq!(real.somar(Dinheiro::novo(1, Moeda::Brl)), Err(ErroDeDinheiro::ForaDoLimite));
    }
}
