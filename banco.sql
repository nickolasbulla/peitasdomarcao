-- Rodar isso no phpMyAdmin ou via MySQL CLI antes de usar o sistema
-- Menu phpMyAdmin: clica em "SQL" e cola esse código inteiro

CREATE DATABASE IF NOT EXISTS peitasdomarcao CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE peitasdomarcao;

CREATE TABLE IF NOT EXISTS colunas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    ordem INT NOT NULL DEFAULT 0,
    cor VARCHAR(7) NOT NULL DEFAULT '#6366f1',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    coluna_id INT NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    descricao TEXT,
    valor          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    valor_cobrado  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    custo          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    valor_comissao DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    comissao       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ordem INT NOT NULL DEFAULT 0,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (coluna_id) REFERENCES colunas(id) ON DELETE CASCADE
);

-- Colunas iniciais de exemplo (pode deletar depois)
INSERT INTO colunas (nome, ordem, cor) VALUES
('A Fazer', 0, '#6366f1'),
('Em Andamento', 1, '#f59e0b'),
('Concluído', 2, '#10b981');
