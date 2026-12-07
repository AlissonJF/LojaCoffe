
CREATE DATABASE IF NOT EXISTS coffee_house
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE coffee_house;

-- 1. USUARIOS
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    telefone VARCHAR(20),
    tipo ENUM('cliente', 'admin') DEFAULT 'cliente',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. ENDERECOS
CREATE TABLE enderecos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    cep VARCHAR(9) NOT NULL,
    logradouro VARCHAR(150) NOT NULL,
    numero VARCHAR(15) NOT NULL,
    complemento VARCHAR(100),
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado CHAR(2) NOT NULL,

    FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. CATEGORIAS
CREATE TABLE categorias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(80) NOT NULL UNIQUE,
    descricao VARCHAR(255)
) ENGINE=InnoDB;

-- 4. PRODUTOS
CREATE TABLE produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    categoria_id INT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    descricao TEXT,
    preco DECIMAL(10,2) NOT NULL,
    estoque INT NOT NULL DEFAULT 0,
    imagem VARCHAR(255),
    ativo BOOLEAN DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (preco > 0),
    CHECK (estoque >= 0),

    FOREIGN KEY (categoria_id)
        REFERENCES categorias(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. PEDIDOS
CREATE TABLE pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    endereco_id INT NOT NULL,

    subtotal DECIMAL(10,2) NOT NULL,
    frete DECIMAL(10,2) NOT NULL DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,

    pagamento ENUM('pix', 'cartao', 'boleto') NOT NULL,

    status_pagamento ENUM(
        'pendente',
        'aprovado',
        'recusado'
    ) DEFAULT 'pendente',

    status_pedido ENUM(
        'aguardando_pagamento',
        'em_preparacao',
        'enviado',
        'entregue',
        'cancelado'
    ) DEFAULT 'aguardando_pagamento',

    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (subtotal >= 0),
    CHECK (frete >= 0),
    CHECK (total >= 0),

    FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (endereco_id)
        REFERENCES enderecos(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. ITENS DO PEDIDO
CREATE TABLE itens_pedido (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    produto_id INT NOT NULL,

    nome_produto VARCHAR(120) NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,

    CHECK (quantidade > 0),
    CHECK (preco_unitario >= 0),
    CHECK (subtotal >= 0),

    FOREIGN KEY (pedido_id)
        REFERENCES pedidos(id)
        ON DELETE CASCADE,

    FOREIGN KEY (produto_id)
        REFERENCES produtos(id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- CATEGORIAS INICIAIS
INSERT INTO categorias (nome, descricao) VALUES
('Cafés em grãos', 'Cafés comercializados em grãos'),
('Cafés moídos', 'Cafés prontos para preparo'),
('Cápsulas', 'Cápsulas de café'),
('Acessórios', 'Utensílios para preparo de café');
