<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/produtos.php';

validarMetodoHTTP(['GET']);

$id = validarIdProduto(obterParametroGET('id'));

try {
    $pdo = conectarBanco();

    $consulta = $pdo->prepare(
        'SELECT
            p.id,
            p.categoria_id,
            p.nome,
            c.slug AS categoria,
            c.nome AS categoriaNome,
            p.descricao,
            p.preco,
            p.estoque,
            p.imagem,
            p.destaque,
            p.ativo
         FROM produtos AS p
         INNER JOIN categorias AS c
            ON c.id = p.categoria_id
         WHERE p.id = :id
         AND p.ativo = 1
         AND c.ativo = 1
         LIMIT 1'
    );

    $consulta->execute([
        'id' => $id
    ]);

    $produto = $consulta->fetch();

    if (!$produto) {
        responderErro('Produto não encontrado.', 404);
    }

    responderSucesso('Produto consultado com sucesso.', formatarProduto($produto));
} catch (Throwable $erro) {
    error_log('Erro ao consultar produto: ' . $erro->getMessage());

    responderErro('Não foi possível consultar o produto.', 500);
}