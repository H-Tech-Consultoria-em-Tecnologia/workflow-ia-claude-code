//! O caso de uso inteiro, com um duplo no lugar do banco.

use aplicacao::{
    abrir_pedido::{Erro, abrir_pedido},
    portas::{FalhaAoGuardar, Identificador, Pedidos, Quem, Registro},
};
use dominio::{
    ContaId,
    dinheiro::{Dinheiro, Moeda},
    pedido::{ErroDePedido, Pedido},
};

struct Fixo(u128);
impl Identificador for Fixo {
    fn novo(&mut self) -> u128 {
        self.0
    }
}

#[derive(Default)]
struct Duplo {
    guardados: Vec<(ContaId, Pedido, Registro)>,
    falha: bool,
}
impl Pedidos for Duplo {
    fn guardar(&mut self, conta: ContaId, pedido: &Pedido, registro: &Registro) -> Result<(), FalhaAoGuardar> {
        if self.falha {
            return Err(FalhaAoGuardar);
        }
        self.guardados.push((conta, pedido.clone(), registro.clone()));
        Ok(())
    }
}

fn ana(pode_escrever: bool) -> Quem {
    Quem { conta: ContaId(7), pessoa: 3, pode_escrever }
}

const DEZ: Dinheiro = Dinheiro::novo(1_000, Moeda::Brl);

#[test]
fn guarda_na_conta_de_quem_pediu_com_o_registro() {
    let mut banco = Duplo::default();
    let pedido = abrir_pedido(&ana(true), "bolo", DEZ, &mut Fixo(42), &mut banco).unwrap();
    let registro = Registro { pessoa: 3, acao: "pedido.aberto", alvo: 42 };
    assert_eq!(banco.guardados, vec![(ContaId(7), pedido, registro)]);
}

#[test]
fn nao_guarda_nada_quando_recusa() {
    let mut banco = Duplo::default();
    assert_eq!(abrir_pedido(&ana(false), "bolo", DEZ, &mut Fixo(1), &mut banco), Err(Erro::SemPermissao));
    let vazio = abrir_pedido(&ana(true), " ", DEZ, &mut Fixo(1), &mut banco);
    assert_eq!(vazio, Err(Erro::Regra(ErroDePedido::DescricaoVazia)));
    assert!(banco.guardados.is_empty());
}

#[test]
fn falha_do_banco_chega_a_quem_chamou() {
    let mut banco = Duplo { falha: true, ..Duplo::default() };
    let r = abrir_pedido(&ana(true), "bolo", DEZ, &mut Fixo(1), &mut banco);
    assert_eq!(r, Err(Erro::Guardar(FalhaAoGuardar)));
}
