<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/produtos.php';

validarMetodoHTTP(['PATCH']);
exigirAutenticacao();
validarTokenCSRF();

try {
    $pdo = conectarBanco();

    exigirAdministradorAtivo($pdo);

    $dados = obterDadosJSON();

    $id = validarIdProduto(
        $dados['id'] ?? null
    );

    $consulta = $pdo->prepare(
        'SELECT
            id,
            nome,
            ativo
         FROM produtos
         WHERE id = :id
         LIMIT 1'
    );

    $consulta->execute([
        'id' => $id
    ]);

    $produto = $consulta->fetch();

    if (!$produto) {
        responderErro('Produto não encontrado.', 404);
    }

    if ((int) $produto['ativo'] === 0) {
        responderSucesso('O produto já está desativado.',
            [
                'id' => $id,
                'ativo' => false
            ]
        );
    }

    $consulta = $pdo->prepare(
        'UPDATE produtos
         SET ativo = 0
         WHERE id = :id'
    );

    $consulta->execute([
        'id' => $id
    ]);

    responderSucesso(
        'Produto desativado com sucesso.',
        [
            'id' => $id,
            'ativo' => false
        ]
    );
} catch (Throwable $erro) {
    error_log(
        'Erro ao desativar produto: ' .
        $erro->getMessage()
    );

    responderErro('Não foi possível desativar o produto.', 500);
}