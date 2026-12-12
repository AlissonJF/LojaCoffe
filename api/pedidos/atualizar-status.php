<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/pedidos.php';

validarMetodoHTTP(['PATCH']);
exigirAutenticacao();
validarTokenCSRF();

$dados = obterDadosJSON();
$numero = $dados['numero'] ?? '';
$novoStatus = $dados['status_pedido'] ?? '';

$statusPermitidos = [
    'em_preparacao',
    'enviado',
    'entregue',
    'cancelado'
];

if (!is_string($numero) || !preg_match('/^CH-[A-F0-9]{16}$/', $numero)) {
    responderErro('Número do pedido inválido.', 400);
}

if (!is_string($novoStatus) || !in_array($novoStatus, $statusPermitidos, true)) {
    responderErro('Status do pedido inválido.', 422);
}

$pdo = null;

try {
    $pdo = conectarBanco();
    exigirAdministradorAtivo($pdo);
    $pdo->beginTransaction();

    /* Bloqueia o pedido durante a atualização. */
    $consulta = $pdo->prepare(
        'SELECT
            id,
            numero,
            status_pedido,
            status_pagamento
         FROM pedidos
         WHERE numero = :numero
         FOR UPDATE'
    );

    $consulta->execute([
        'numero' => $numero
    ]);

    $pedido = $consulta->fetch();

    if (!$pedido) {
        $pdo->rollBack();

        responderErro('Pedido não encontrado.', 404);
    }

    $statusAtual = $pedido['status_pedido'];

    /* Impede a repetição de uma operação. */
    if ($statusAtual === $novoStatus) {
        $pdo->commit();

        responderSucesso('O pedido já possui este status.',
            [
                'numero' => $numero,
                'status_pedido' => $novoStatus
            ]
        );
    }

    $transicoes = [
        'aguardando_pagamento' => [
            'cancelado'
        ],
        'em_preparacao' => [
            'enviado',
            'cancelado'
        ],
        'enviado' => [
            'entregue'
        ],
        'entregue' => [],
        'cancelado' => []
    ];

    if (!in_array($novoStatus, $transicoes[$statusAtual] ?? [], true)) {
        throw new ErroPedido('Transição de status não permitida.');
    }

    /* Devolve os produtos ao estoque. */
    if ($novoStatus === 'cancelado' && $pedido['status_pagamento'] === 'aprovado') {
        $consultaItens = $pdo->prepare(
            'SELECT
                produto_id,
                quantidade
             FROM itens_pedido
             WHERE pedido_id = :pedido_id
             ORDER BY produto_id ASC'
        );

        $consultaItens->execute([
            'pedido_id' => $pedido['id']
        ]);

        $itens = $consultaItens->fetchAll();

        $consultaEstoque = $pdo->prepare(
            'UPDATE produtos
             SET estoque = estoque + :quantidade
             WHERE id = :id
             AND estoque <= :limite'
        );

        foreach ($itens as $item) {
            $quantidade = (int) $item['quantidade'];

            $consultaEstoque->execute([
                'quantidade' => $quantidade,
                'id' => $item['produto_id'],
                'limite' => 4294967295 - $quantidade
            ]);

            if ($consultaEstoque->rowCount() !== 1) {
                throw new ErroPedido('Não foi possível devolver o estoque.');
            }
        }
    }

    /* Atualiza o status. */
    $consulta = $pdo->prepare(
        'UPDATE pedidos
         SET status_pedido = :status
         WHERE id = :id'
    );

    $consulta->execute([
        'status' => $novoStatus,
        'id' => $pedido['id']
    ]);

    $pdo->commit();

    responderSucesso('Status do pedido atualizado com sucesso.',
        [
            'numero' => $numero,
            'status_pedido' => $novoStatus
        ]
    );
} catch (ErroPedido $erro) {
    if ($pdo !== null && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    responderErro($erro->getMessage(), 409);
} catch (Throwable $erro) {
    if ($pdo !== null && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Erro ao atualizar status: ' . $erro->getMessage());

    responderErro('Não foi possível atualizar o pedido.', 500);
}