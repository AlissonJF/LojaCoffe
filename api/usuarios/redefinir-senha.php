<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/request.php';

validarMetodoHTTP(['POST']);
exigirAutenticacao();
validarTokenCSRF();

$dados = obterDadosJSON();
$id = filter_var($dados['id'] ?? null, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 1, 'max_range' => 4294967295]
]);

if ($id === false) {
    responderErro('Informe um cliente válido.', 422);
}

try {
    $pdo = conectarBanco();
    exigirAdministradorAtivo($pdo);
    $temporaria = criarSenhaTemporaria();
    $consulta = $pdo->prepare(
        "UPDATE usuarios SET senha = :senha WHERE id = :id AND tipo = 'cliente' AND ativo = 1"
    );
    $consulta->execute(['senha' => $temporaria['credencial'], 'id' => $id]);

    if ($consulta->rowCount() !== 1) {
        responderErro('Cliente ativo não encontrado.', 404);
    }

    responderSucesso('Senha temporária criada.', ['senha_temporaria' => $temporaria['senha']]);
} catch (Throwable $erro) {
    error_log('Erro ao redefinir senha: ' . $erro->getMessage());
    responderErro('Não foi possível redefinir a senha.', 500);
}
