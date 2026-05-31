-- Rodar isso no phpMyAdmin se o banco já existe
-- Adiciona as colunas financeiras na tabela cards

ALTER TABLE cards
    ADD COLUMN valor         DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER descricao,
    ADD COLUMN valor_cobrado DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER valor,
    ADD COLUMN custo         DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER valor_cobrado,
    ADD COLUMN comissao      DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER custo;

-- Se já rodou a migração anterior e só precisa adicionar as novas colunas:
-- ALTER TABLE cards ADD COLUMN valor_cobrado  DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER valor;
-- ALTER TABLE cards ADD COLUMN valor_comissao DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER custo;
