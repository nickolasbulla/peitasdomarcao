CREATE TABLE IF NOT EXISTS colunas (
    id        BIGSERIAL PRIMARY KEY,
    nome      VARCHAR(100) NOT NULL,
    ordem     INT NOT NULL DEFAULT 0,
    cor       VARCHAR(7) NOT NULL DEFAULT '#6366f1',
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cards (
    id             BIGSERIAL PRIMARY KEY,
    coluna_id      BIGINT NOT NULL REFERENCES colunas(id) ON DELETE CASCADE,
    titulo         VARCHAR(200) NOT NULL,
    descricao      TEXT,
    valor          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    valor_cobrado  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    custo          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    valor_comissao DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    comissao       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ordem          INT NOT NULL DEFAULT 0,
    criado_em      TIMESTAMP DEFAULT NOW()
);

-- Permite acesso público via anon key (projeto pessoal)
ALTER TABLE colunas ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "acesso_publico_colunas" ON colunas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "acesso_publico_cards"   ON cards   FOR ALL USING (true) WITH CHECK (true);

INSERT INTO colunas (nome, ordem, cor) VALUES
('A Fazer', 0, '#6366f1'),
('Em Andamento', 1, '#f59e0b'),
('Concluído', 2, '#10b981');
