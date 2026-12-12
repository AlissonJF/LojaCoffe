<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/pedidos.php';

validarMetodoHTTP(['GET']);
exigirAutenticacao();

$numero = obterParametroGET('numero');

if (!is_string($numero) || !preg_match('/^CH-[A-F0-9]{16}$/', $numero)) {
    responderErro('Número do pedido inválido.', 400);
}

try {
    $pdo = conectarBanco();
    $usuario = exigirUsuarioAtivo($pdo);
    $modoAdmin = obterParametroGET('admin') === '1';

    if ($modoAdmin) {
        exigirAdministradorAtivo($pdo);
    }

    $sql = '
        SELECT
            id,
            numero,
            usuario_id,
            endereco_entrega,
            subtotal,
            frete,
            total,
            forma_pagamento,
            status_pagamento,
            status_pedido,
            simulado,
            criado_em,
            atualizado_em
        FROM pedidos
        WHERE numero = :numero';

    $parametros = [
        'numero' => $numero
    ];

    if (!$modoAdmin) {
        $sql .= ' AND usuario_id = :usuario_id';

        $parametros['usuario_id'] = $usuario['id'];
    }

    $sql .= ' LIMIT 1';
    $consulta = $pdo->prepare($sql);
    $consulta->execute($parametros);
    $pedido = $consulta->fetch();

    if (!$pedido) {
        responderErro('Pedido não encontrado.', 404);
    }

    $pedido = formatarPedido($pedido);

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

    $consultaItens->execute([
        'pedido_id' => $pedido['id']
    ]);

    $pedido['itens'] = array_map(
        'formatarItemPedido',
        $consultaItens->fetchAll()
    );

    responderSucesso('Pedido consultado com sucesso.', $pedido);
} catch (Throwable $erro) {
    error_log('Erro ao consultar pedido: ' . $erro->getMessage());

    responderErro('Não foi possível consultar o pedido.', 500);
}