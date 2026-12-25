# Arquitetura

<!-- vigia: {{VIGIA}} -->

**Um programa só, dividido por assunto, com o negócio no centro.** Separe em mais de um serviço quando um número medido pedir, e registre a decisão.

```mermaid
flowchart LR
  T[Tela] --> P[Porta de entrada]
  I[Ferramenta da IA] --> P
  P --> C[Casos de uso]
  C --> D[Domínio]
  C --> S([Portas de saída])
  B[(Banco)] -.implementa.-> S
  X[Serviço de fora] -.implementa.-> S
```

| Camada | O que faz | O que não pode |
|---|---|---|
| Domínio | Guarda as regras e os tipos que só nascem válidos | Conhecer banco, rede, relógio ou tela |
| Casos de uso | Carregam, aplicam a regra, gravam e registram quem fez | Montar consulta ou resposta de tela |
| Portas de saída | Dizem o que o caso de uso precisa do mundo | Citar o nome do fornecedor |
| Adaptadores | Falam com banco, fila e serviço de fora | Decidir regra de negócio |
| Entrada | Confere a sessão e a forma do pedido | Decidir regra de negócio |

## O que vale desde o primeiro dia

- **Cada empresa ou conta só vê o que é dela.** O banco também impede, e não só o código.
- **Estado e registro de quem fez gravam juntos,** na mesma transação.
- **Chamada para fora** tem limite de tempo, nova tentativa segura e um duplo no teste.
- **Rodar duas vezes** a mesma tarefa não estraga nada.
- **Erro tem código fixo,** que a tela traduz e o registro guarda.

## Mapa

<!-- vivo:mapa -->
<!-- /vivo -->
