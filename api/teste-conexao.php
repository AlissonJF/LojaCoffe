<?php

declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
require_once __DIR__ . '/../config/database.php';

try {
    // Estabelece a conexão.
    $pdo = conectarBanco();

    // Recupera informações do banco.
    $consulta = $pdo->query(
        'SELECT DATABASE() AS banco'
    );

    $banco = $consulta->fetch();

    // Recupera a quantidade de categorias.
    $totalCategorias = (int) $pdo->query('SELECT COUNT(*) FROM categorias')->fetchColumn();

    // Recupera a quantidade de produtos.
    $totalProdutos = (int) $pdo->query('SELECT COUNT(*) FROM produtos')->fetchColumn();

    // Recupera a quantidade total em estoque.
    $totalEstoque = (int) $pdo->query('SELECT SUM(estoque) FROM produtos')->fetchColumn();

    // Define o código HTTP de sucesso.
    http_response_code(200);

    // Retorna a resposta JSON.
    echo json_encode([
        'sucesso' => true,
        'mensagem' => 'Conexão com o banco de dados estabelecida!',

        'dados' => [
            'banco' => $banco['banco'],
            'total_categorias' => $totalCategorias,
            'total_produtos' => $totalProdutos,
            'total_estoque' => $totalEstoque
        ]
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
} catch (Throwable $erro) {
    // Registra o erro no servidor.
    error_log(
        'Erro de conexão: ' . $erro->getMessage()
    );

    // Define o código HTTP de erro.
    http_response_code(500);

    // Retorna uma mensagem genérica ao cliente.
    echo json_encode([
        'sucesso' => false,
        'mensagem' => 'Não foi possível estabelecer a conexão com o banco de dados.'
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

}