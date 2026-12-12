<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/produtos.php';

validarMetodoHTTP(['PATCH']);
exigirAutenticacao();
validarTokenCSRF();

$pdo = null;

try {
    $pdo = conectarBanco();
    exigirAdministradorAtivo($pdo);
    $dados = obterDadosJSON();
    $id = validarIdProduto($dados['id'] ?? null);

    $pdo->beginTransaction();
    $produto = bloquearProduto($pdo, $id);

    if (!$produto) {
        $pdo->rollBack();
        responderErro('Produto não encontrado.', 404);
    }

    if ((int) $produto['ativo'] === 0) {
        $pdo->commit();
        responderSucesso('O produto já está desativado.', ['id' => $id, 'ativo' => false]);
    }

    if (produtoEmPedidoAndamento($pdo, $id)) {
        $pdo->rollBack();
        responderErro('O produto está em um pedido em andamento. Aguarde a conclusão ou o cancelamento do pedido para retirá-lo.', 409);
    }

    $consulta = $pdo->prepare('UPDATE produtos SET ativo = 0 WHERE id = :id');
    $consulta->execute(['id' => $id]);
    $pdo->commit();

    responderSucesso('Produto retirado da loja.', ['id' => $id, 'ativo' => false]);
} catch (Throwable $erro) {
    if ($pdo !== null && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Erro ao desativar produto: ' . $erro->getMessage());
    responderErro('Não foi possível desativar o produto.', 500);
}
