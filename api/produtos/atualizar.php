<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/produtos.php';

validarMetodoHTTP(['PUT']);
exigirAutenticacao();
validarTokenCSRF();

try {
    $pdo = conectarBanco();

    exigirAdministradorAtivo($pdo);

    $dadosRecebidos = obterDadosJSON();

    $id = validarIdProduto(
        $dadosRecebidos['id'] ?? null
    );

    $dados = validarDadosProduto(
        $dadosRecebidos
    );

    /* Verifica a existência do produto. */
    $consulta = $pdo->prepare(
        'SELECT id
         FROM produtos
         WHERE id = :id
         LIMIT 1'
    );

    $consulta->execute([
        'id' => $id
    ]);

    if (!$consulta->fetch()) {
        responderErro('Produto não encontrado.', 404);
    }

    /* Verifica a categoria. */
    if (!categoriaValida($pdo, $dados['categoria_id'])) {
        responderErro('Categoria inexistente ou desativada.', 422);
    }

    /* Atualiza os dados. */
    $consulta = $pdo->prepare(
        'UPDATE produtos
         SET
            categoria_id = :categoria_id,
            nome = :nome,
            descricao = :descricao,
            preco = :preco,
            estoque = :estoque,
            imagem = :imagem,
            destaque = :destaque
         WHERE id = :id'
    );

    $dados['id'] = $id;
    $consulta->execute($dados);

    responderSucesso(
        'Produto atualizado com sucesso.',
        [
            'id' => $id,
            'nome' => $dados['nome']
        ]
    );
} catch (Throwable $erro) {
    error_log(
        'Erro ao atualizar produto: ' .
        $erro->getMessage()
    );

    responderErro('Não foi possível atualizar o produto.', 500);
}