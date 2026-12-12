<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/produtos.php';
validarMetodoHTTP(['POST']);
exigirAutenticacao();
validarTokenCSRF();

try {
    $pdo = conectarBanco();
    exigirAdministradorAtivo($pdo);

    $dados = validarDadosProduto(
        obterDadosJSON()
    );

    if (!categoriaValida($pdo, $dados['categoria_id'])) {
        responderErro('Categoria inexistente ou desativada.', 422);
    }

    $consulta = $pdo->prepare(
        'INSERT INTO produtos (
            categoria_id,
            nome,
            descricao,
            preco,
            estoque,
            imagem,
            destaque,
            ativo
         ) VALUES (
            :categoria_id,
            :nome,
            :descricao,
            :preco,
            :estoque,
            :imagem,
            :destaque,
            1
         )'
    );

    $consulta->execute($dados);
    $produtoId = (int) $pdo->lastInsertId();

    responderSucesso('Produto cadastrado com sucesso.',
        [
            'id' => $produtoId,
            'nome' => $dados['nome']
        ], 201);

} catch (Throwable $erro) {
    error_log('Erro ao cadastrar produto: ' . $erro->getMessage());

    responderErro('Não foi possível cadastrar o produto.', 500);
}