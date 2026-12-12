<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';

validarMetodoHTTP(['GET']);

try {
    $pdo = conectarBanco();

    $consulta = $pdo->query(
        'SELECT
            id,
            nome,
            slug,
            descricao
         FROM categorias
         WHERE ativo = 1
         ORDER BY nome ASC'
    );

    $categorias = $consulta->fetchAll();

    foreach ($categorias as &$categoria) {
        $categoria['id'] = (int) $categoria['id'];
    }

    unset($categoria);

    responderSucesso('Categorias consultadas com sucesso.', $categorias);

} catch (Throwable $erro) {
    error_log('Erro ao listar categorias: ' . $erro->getMessage());

    responderErro('Não foi possível consultar as categorias.', 500);
}