<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/request.php';

validarMetodoHTTP(['DELETE']);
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

    // Mantém os vínculos de pedidos e remove a identificação da conta.
    $consulta = $pdo->prepare(
        "UPDATE usuarios
         SET nome = 'Conta excluída', email = :email, telefone = NULL, senha = :senha, ativo = 0
         WHERE id = :id AND tipo = 'cliente' AND senha <> :excluida"
    );
    $consulta->execute([
        'email' => 'excluido-' . bin2hex(random_bytes(16)) . '@contas.invalid',
        'senha' => SENHA_CONTA_EXCLUIDA,
        'excluida' => SENHA_CONTA_EXCLUIDA,
        'id' => $id
    ]);

    if ($consulta->rowCount() !== 1) {
        responderErro('Cliente não encontrado.', 404);
    }

    responderSucesso('Conta excluída com sucesso.');
} catch (Throwable $erro) {
    error_log('Erro ao excluir cliente: ' . $erro->getMessage());
    responderErro('Não foi possível excluir a conta.', 500);
}
