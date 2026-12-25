//! A fronteira é um teste: o domínio não ganha dependência sem alguém decidir.

use std::fs;

/// Biblioteca que o domínio pode usar. Aumentar esta lista é decisão de arquitetura.
const PERMITIDAS: [&str; 0] = [];
const PROIBIDAS_NO_CODIGO: [&str; 5] = ["sqlx", "axum", "reqwest", "SystemTime::now", "std::env"];

#[test]
fn dominio_nao_depende_do_mundo_de_fora() {
    let raiz = env!("CARGO_MANIFEST_DIR");
    let manifesto = fs::read_to_string(format!("{raiz}/Cargo.toml")).unwrap();
    let usadas = manifesto
        .lines()
        .skip_while(|l| l.trim() != "[dependencies]")
        .skip(1)
        .take_while(|l| !l.starts_with('['))
        .filter_map(|l| l.split(['=', '.']).next())
        .map(str::trim)
        .filter(|l| !l.is_empty() && !l.starts_with('#'));
    for nome in usadas {
        assert!(PERMITIDAS.contains(&nome), "{nome} entrou no domínio sem decisão");
    }
    for arquivo in fs::read_dir(format!("{raiz}/src")).unwrap() {
        let caminho = arquivo.unwrap().path();
        let codigo = fs::read_to_string(&caminho).unwrap();
        for proibida in PROIBIDAS_NO_CODIGO {
            assert!(!codigo.contains(proibida), "{} usa {proibida}", caminho.display());
        }
    }
}
