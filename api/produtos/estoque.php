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
    $estoque = $dados['estoque'] ?? null;
    $anterior = $dados['estoque_anterior'] ?? null;

    if (!is_int($estoque) || !is_int($anterior) ||
        min($estoque, $anterior) < 0 || max($estoque, $anterior) > 4294967295) {
        responderErro('Informe uma quantidade inteira e não negativa.', 422);
    }

    $pdo->beginTransaction();
    $produto = bloquearProduto($pdo, $id);

    if (!$produto || (int) $produto['ativo'] !== 1) {
        $pdo->rollBack();
        responderErro('Produto ativo não encontrado.', 404);
    }

    $atual = (int) $produto['estoque'];

    if ($atual !== $estoque) {
        if ($atual !== $anterior) {
            $pdo->rollBack();
            responderJSON([
                'sucesso' => false,
                'mensagem' => 'O estoque mudou desde a última consulta. Confira a quantidade atual e tente novamente.',
                'dados' => ['estoque' => $atual]
            ], 409);
        }

        $consulta = $pdo->prepare('UPDATE produtos SET estoque = :estoque WHERE id = :id');
        $consulta->execute(['estoque' => $estoque, 'id' => $id]);
    }

    $pdo->commit();
    responderSucesso('Estoque atualizado com sucesso.', ['id' => $id, 'estoque' => $estoque]);
} catch (Throwable $erro) {
    if ($pdo !== null && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Erro ao atualizar estoque: ' . $erro->getMessage());
    responderErro('Não foi possível atualizar o estoque.', 500);
}
