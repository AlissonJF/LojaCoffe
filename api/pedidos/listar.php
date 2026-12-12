<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/pedidos.php';

validarMetodoHTTP(['GET']);
exigirAutenticacao();

try {
    $pdo = conectarBanco();
    $usuario = exigirUsuarioAtivo($pdo);
    $modoAdmin = obterParametroGET('admin') === '1';

    if ($modoAdmin) {
        exigirAdministradorAtivo($pdo);
    }

    $sql = '
        SELECT
            p.id,
            p.numero,
            p.usuario_id,
            p.subtotal,
            p.frete,
            p.total,
            p.forma_pagamento,
            p.status_pagamento,
            p.status_pedido,
            p.simulado,
            p.criado_em,
            p.atualizado_em
        FROM pedidos AS p';

    $parametros = [];

    if (!$modoAdmin) {

        $sql .= ' WHERE p.usuario_id = :usuario_id';

        $parametros['usuario_id'] = $usuario['id'];
    }

    $sql .= ' ORDER BY p.criado_em DESC, p.id DESC';
    $consulta = $pdo->prepare($sql);
    $consulta->execute($parametros);
    $pedidos = $consulta->fetchAll();

    $consultaItens = $pdo->prepare(
        'SELECT
            produto_id,
            nome_produto,
            quantidade,
            preco_unitario,
            subtotal
         FROM itens_pedido
         WHERE pedido_id = :pedido_id
         ORDER BY id ASC'
    );

    foreach ($pedidos as &$pedido) {
        $pedido = formatarPedido($pedido);

        $consultaItens->execute([
            'pedido_id' => $pedido['id']
        ]);

        $pedido['itens'] = array_map(
            'formatarItemPedido',
            $consultaItens->fetchAll()
        );
    }

    unset($pedido);

    responderSucesso(
        'Pedidos consultados com sucesso.',
        [
            'total' => count($pedidos),
            'pedidos' => $pedidos
        ]
    );
} catch (Throwable $erro) {
    error_log('Erro ao listar pedidos: ' . $erro->getMessage());

    responderErro('Não foi possível consultar os pedidos.', 500);
}