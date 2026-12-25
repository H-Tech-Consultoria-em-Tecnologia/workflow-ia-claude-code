-- Fundação. Depois de aplicada num ambiente compartilhado, não se edita: a correção é um arquivo novo.
SET lock_timeout = '3s';
SET statement_timeout = '30s';

-- O programa entra com este papel. Ele não é dono das tabelas e não ignora a trava por conta.
DO $$ BEGIN CREATE ROLE app_uso NOLOGIN NOBYPASSRLS; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- A conta da sessão. Sem conta definida, devolve nulo, e nenhuma linha aparece.
CREATE FUNCTION conta_atual() RETURNS uuid LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.conta', true), '')::uuid $$;

CREATE TABLE pedidos (
  conta_id   uuid        NOT NULL,
  id         uuid        NOT NULL,
  descricao  text        NOT NULL CHECK (char_length(descricao) BETWEEN 1 AND 200),
  centavos   bigint      NOT NULL CHECK (centavos > 0),
  moeda      char(3)     NOT NULL,
  estado     text        NOT NULL CHECK (estado IN ('aberto', 'cancelado')),
  versao     integer     NOT NULL DEFAULT 1,
  criado_em  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conta_id, id)
);
ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedidos FORCE ROW LEVEL SECURITY;
CREATE POLICY so_da_conta ON pedidos USING (conta_id = conta_atual()) WITH CHECK (conta_id = conta_atual());
GRANT SELECT, INSERT, UPDATE ON pedidos TO app_uso;

CREATE TABLE registros (
  conta_id   uuid        NOT NULL,
  id         bigint      GENERATED ALWAYS AS IDENTITY,
  pessoa_id  uuid        NOT NULL,
  acao       text        NOT NULL,
  alvo_id    uuid        NOT NULL,
  em         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conta_id, id)
);
ALTER TABLE registros ENABLE ROW LEVEL SECURITY;
ALTER TABLE registros FORCE ROW LEVEL SECURITY;
CREATE POLICY so_da_conta ON registros USING (conta_id = conta_atual()) WITH CHECK (conta_id = conta_atual());
-- Só entra linha nova: quem usa não muda nem apaga o que ficou registrado.
GRANT SELECT, INSERT ON registros TO app_uso;
