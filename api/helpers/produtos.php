<?php

declare(strict_types=1);

require_once __DIR__ . '/response.php';

/* Padroniza os tipos dos dados de um produto. */
function formatarProduto(array $produto): array
{
    $produto['id'] = (int) $produto['id'];
    $produto['categoria_id'] = (int) $produto['categoria_id'];
    $produto['preco'] = (float) $produto['preco'];
    $produto['estoque'] = (int) $produto['estoque'];
    $produto['ativo'] = (bool) $produto['ativo'];
    $produto['destaque'] = $produto['destaque'] ?? '';
    return $produto;
}

/* Recupera e valida o identificador de um produto. */
function validarIdProduto($valor): int
{
    $id = filter_var($valor, FILTER_VALIDATE_INT,
        [
            'options' => [
                'min_range' => 1,
                'max_range' => 4294967295
            ]
        ]
    );

    if ($id === false) {
        responderErro('Identificador do produto inválido.', 400);
    }

    return $id;
}

/* Serializa mudanças com a baixa de estoque do checkout. */
function bloquearProduto(PDO $pdo, int $id): array|false
{
    $consulta = $pdo->prepare('SELECT ativo, estoque FROM produtos WHERE id = :id FOR UPDATE');
    $consulta->execute(['id' => $id]);
    return $consulta->fetch();
}

/* O produto deve estar bloqueado antes desta consulta. */
function produtoEmPedidoAndamento(PDO $pdo, int $id): bool
{
    $consulta = $pdo->prepare(
        "SELECT 1
         FROM itens_pedido AS item
         INNER JOIN pedidos AS pedido ON pedido.id = item.pedido_id
         WHERE item.produto_id = :id
           AND pedido.status_pedido IN ('aguardando_pagamento', 'em_preparacao', 'enviado')
         LIMIT 1"
    );
    $consulta->execute(['id' => $id]);
    return (bool) $consulta->fetchColumn();
}

/* Verifica se uma categoria existe e está ativa. */
function categoriaValida(PDO $pdo, int $categoriaId): bool
{
    $consulta = $pdo->prepare(
        'SELECT id
         FROM categorias
         WHERE id = :id
         AND ativo = 1
         LIMIT 1'
    );

    $consulta->execute([
        'id' => $categoriaId
    ]);

    return (bool) $consulta->fetch();
}

/* Valida os dados de cadastro e atualização. */
function validarDadosProduto(array $dados): array
{
    $nome = is_string($dados['nome'] ?? null) ? trim($dados['nome']) : '';
    $descricao = is_string($dados['descricao'] ?? null) ? trim($dados['descricao']) : '';

    $categoriaId = filter_var(
        $dados['categoria_id'] ?? null,
        FILTER_VALIDATE_INT,
        [
            'options' => [
                'min_range' => 1,
                'max_range' => 4294967295
            ]
        ]
    );

    $precoInformado = $dados['preco'] ?? null;
    $precoTexto = is_string($precoInformado) || is_int($precoInformado) || is_float($precoInformado) ? (string) $precoInformado : '';
    $precoValido = preg_match('/^\d{1,8}(\.\d{1,2})?$/', $precoTexto);

    $estoque = filter_var(
        $dados['estoque'] ?? null,
        FILTER_VALIDATE_INT,
        [
            'options' => [
                'min_range' => 0,
                'max_range' => 4294967295
            ]
        ]
    );

    $imagem = is_string($dados['imagem'] ?? null) ? trim($dados['imagem']) : '';

    $destaque = is_string($dados['destaque'] ?? null) ? trim($dados['destaque']) : '';

    $erros = [];

    if (mb_strlen($nome) < 3 || mb_strlen($nome) > 150) {
        $erros['nome'] = 'Informe um nome entre 3 e 150 caracteres.';
    }

    if ($descricao === '' || mb_strlen($descricao) > 5000) {
        $erros['descricao'] = 'Informe uma descrição válida.';
    }

    if ($categoriaId === false) {
        $erros['categoria_id'] = 'Informe uma categoria válida.';
    }

    if (!$precoValido || (float) $precoTexto <= 0) {
        $erros['preco'] = 'Informe um preço válido e maior que zero.';
    }

    if ($estoque === false) {
        $erros['estoque'] = 'Informe uma quantidade de estoque válida.';
    }

    if ($imagem !== '' && (strlen($imagem) > 255 || !preg_match('/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i', $imagem))) {
        $erros['imagem'] = 'Informe um nome de arquivo de imagem válido.';
    }

    if (mb_strlen($destaque) > 30) {
        $erros['destaque'] = 'O destaque deve possuir até 30 caracteres.';
    }

    if (!empty($erros)) {
        responderErro('Verifique os dados do produto.', 422, $erros);
    }

    return [
        'nome' => $nome,
        'descricao' => $descricao,
        'categoria_id' => $categoriaId,
        'preco' => $precoTexto,
        'estoque' => $estoque,
        'imagem' => $imagem !== '' ? $imagem : null,
        'destaque' => $destaque !== '' ? $destaque : null
    ];
}
