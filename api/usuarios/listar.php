<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/request.php';

validarMetodoHTTP(['GET']);
exigirAutenticacao();

try {
    $pdo = conectarBanco();
    exigirAdministradorAtivo($pdo);
    $consulta = $pdo->prepare(
        "SELECT id, nome, email, ativo, senha LIKE :prefixo AS troca_pendente
         FROM usuarios
         WHERE tipo = 'cliente' AND senha <> :excluida
         ORDER BY nome, id"
    );
    $consulta->execute([
        'prefixo' => PREFIXO_SENHA_TEMPORARIA . '%',
        'excluida' => SENHA_CONTA_EXCLUIDA
    ]);
    $usuarios = $consulta->fetchAll();

    foreach ($usuarios as &$usuario) {
        $usuario['id'] = (int) $usuario['id'];
        $usuario['ativo'] = (bool) $usuario['ativo'];
        $usuario['troca_pendente'] = (bool) $usuario['troca_pendente'];
    }
    unset($usuario);

    responderSucesso('Clientes consultados com sucesso.', $usuarios);
} catch (Throwable $erro) {
    error_log('Erro ao listar clientes: ' . $erro->getMessage());
    responderErro('Não foi possível consultar os clientes.', 500);
}
