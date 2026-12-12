<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/pedidos.php';

validarMetodoHTTP(['POST']);
exigirAutenticacao();
validarTokenCSRF();

$dados = obterDadosJSON();
$endereco = validarEnderecoPedido(is_array($dados['endereco'] ?? null) ? $dados['endereco'] : []);

$itens = validarItensPedido(
    $dados['itens'] ?? null
);

$pagamento = validarFormaPagamento(
    $dados['pagamento'] ?? null
);

$pdo = null;

try {
    $pdo = conectarBanco();
    $usuario = exigirUsuarioAtivo($pdo);
    $pdo->beginTransaction();
    $subtotal = 0;
    $produtosPedido = [];

    /* Consulta os produtos e bloqueia os registros. */
    $consultaProduto = $pdo->prepare(
        'SELECT
            p.id,
            p.nome,
            p.preco,
            p.estoque,
            p.ativo,
            c.ativo AS categoria_ativa
         FROM produtos AS p
         INNER JOIN categorias AS c
            ON c.id = p.categoria_id
         WHERE p.id = :id
         FOR UPDATE'
    );

    foreach ($itens as $produtoId => $quantidade) {
        $consultaProduto->execute([
            'id' => $produtoId
        ]);

        $produto = $consultaProduto->fetch();
        $consultaProduto->closeCursor();

        if (!$produto || (int) $produto['ativo'] !== 1 || (int) $produto['categoria_ativa'] !== 1) {
            throw new ErroPedido('Um dos produtos não está disponível.');
        }

        if ((int) $produto['estoque'] < $quantidade) {
            throw new ErroPedido('Estoque insuficiente para o produto: ' . $produto['nome']);
        }

        $preco = converterParaCentavos($produto['preco']);
        $subtotalItem = $preco * $quantidade;
        $subtotal += $subtotalItem;

        if ($subtotal > LIMITE_MONETARIO_CENTAVOS) {
            throw new ErroPedido('O valor máximo do pedido foi excedido.');
        }

        $produtosPedido[] = [
            'produto_id' => (int) $produto['id'],
            'nome_produto' => $produto['nome'],
            'quantidade' => $quantidade,
            'preco_unitario' => $preco,
            'subtotal' => $subtotalItem
        ];
    }

    if ($subtotal <= 0) {
        throw new ErroPedido('O valor do pedido deve ser maior que zero.');
    }

    /* Calcula os valores oficiais da compra. */
    $frete = calcularFretePedido($subtotal);
    $total = $subtotal + $frete;

    if ($total > LIMITE_MONETARIO_CENTAVOS) {
        throw new ErroPedido('O valor máximo do pedido foi excedido.');
    }

    /* Registra o endereço. */
    $consultaEndereco = $pdo->prepare(
        'INSERT INTO enderecos (
            usuario_id,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado
        ) VALUES (
            :usuario_id,
            :cep,
            :logradouro,
            :numero,
            :complemento,
            :bairro,
            :cidade,
            :estado
        )'
    );

    $consultaEndereco->execute(array_merge([ 'usuario_id' => $usuario['id'] ], $endereco));
    $enderecoId = (int) $pdo->lastInsertId();

    /* Preserva os dados da entrega no pedido. */
    $enderecoEntrega = array_merge(
        $endereco,
        [
            'nome' => $usuario['nome'],
            'email' => $usuario['email'],
            'telefone' => $usuario['telefone']
        ]
    );

    /* Simula a aprovação do pagamento. */
    $statusPagamento = 'aprovado';
    $statusPedido = 'em_preparacao';
    $numeroPedido = gerarNumeroPedido();

    /* Registra o pedido. */
    $consultaPedido = $pdo->prepare(
        'INSERT INTO pedidos (
            numero,
            usuario_id,
            endereco_id,
            endereco_entrega,
            subtotal,
            frete,
            total,
            forma_pagamento,
            status_pagamento,
            status_pedido,
            simulado
        ) VALUES (
            :numero,
            :usuario_id,
            :endereco_id,
            :endereco_entrega,
            :subtotal,
            :frete,
            :total,
            :forma_pagamento,
            :status_pagamento,
            :status_pedido,
            1
        )'
    );

    $consultaPedido->execute([
        'numero' => $numeroPedido,
        'usuario_id' => $usuario['id'],
        'endereco_id' => $enderecoId,

        'endereco_entrega' => json_encode(
            $enderecoEntrega,
            JSON_UNESCAPED_UNICODE |
            JSON_THROW_ON_ERROR
        ),

        'subtotal' => converterParaDecimal($subtotal),
        'frete' => converterParaDecimal($frete),
        'total' => converterParaDecimal($total),
        'forma_pagamento' => $pagamento,
        'status_pagamento' => $statusPagamento,
        'status_pedido' => $statusPedido
    ]);

    $pedidoId = (int) $pdo->lastInsertId();

    /* Prepara o registro dos itens. */
    $consultaItem = $pdo->prepare(
        'INSERT INTO itens_pedido (
            pedido_id,
            produto_id,
            nome_produto,
            quantidade,
            preco_unitario,
            subtotal
        ) VALUES (
            :pedido_id,
            :produto_id,
            :nome_produto,
            :quantidade,
            :preco_unitario,
            :subtotal
        )'
    );

    /* Prepara a baixa de estoque. */
    $consultaEstoque = $pdo->prepare(
        'UPDATE produtos
         SET estoque = estoque - :quantidade
         WHERE id = :id
         AND estoque >= :quantidade_minima'
    );

    foreach ($produtosPedido as $produto) {
        $consultaItem->execute([
            'pedido_id' => $pedidoId,
            'produto_id' => $produto['produto_id'],
            'nome_produto' => $produto['nome_produto'],
            'quantidade' => $produto['quantidade'],
            'preco_unitario' => converterParaDecimal(
                $produto['preco_unitario']
            ),

            'subtotal' => converterParaDecimal(
                $produto['subtotal']
            )
        ]);

        $consultaEstoque->execute([
            'quantidade' => $produto['quantidade'],
            'id' => $produto['produto_id'],
            'quantidade_minima' => $produto['quantidade']
        ]);

        if ($consultaEstoque->rowCount() !== 1) {
            throw new ErroPedido('Não foi possível atualizar o estoque.');
        }
    }

    /* Confirma todas as operações. */
    $pdo->commit();

    responderSucesso(
        'Pedido realizado com sucesso.',
        [
            'id' => $pedidoId,
            'numero' => $numeroPedido,
            'subtotal' => (float) converterParaDecimal($subtotal),
            'frete' => (float) converterParaDecimal($frete),
            'total' => (float) converterParaDecimal($total),
            'pagamento' => $pagamento,
            'status_pagamento' => $statusPagamento,
            'status_pedido' => $statusPedido,
            'simulado' => true
        ], 201);
} catch (ErroPedido $erro) {
    if ($pdo !== null && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    responderErro($erro->getMessage(), 409);
} catch (Throwable $erro) {
    if ($pdo !== null && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Erro ao criar pedido: ' . $erro->getMessage());

    responderErro('Não foi possível realizar o pedido.', 500);
}