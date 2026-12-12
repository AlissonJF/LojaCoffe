<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/request.php';

validarMetodoHTTP(['POST']);
exigirAutenticacao();
validarTokenCSRF();

$dados = obterDadosJSON();
$senha = $dados['senha'] ?? '';
$confirmacao = $dados['confirmar_senha'] ?? '';

if (!is_string($senha) || strlen($senha) < 8 || strlen($senha) > 72 ||
    str_contains($senha, "\0") || !preg_match('/[A-Za-z]/', $senha) || !preg_match('/[0-9]/', $senha)) {
    responderErro('Use entre 8 e 72 bytes, com pelo menos uma letra e um número.', 422);
}

if ($senha !== $confirmacao) {
    responderErro('As senhas não coincidem.', 422);
}

try {
    $pdo = conectarBanco();
    $usuario = exigirUsuarioAtivo($pdo, true);

    if (!senhaEhTemporaria($usuario['senha'])) {
        responderErro('Sua conta não tem uma troca de senha pendente.', 409);
    }

    if (verificarSenhaConta($senha, $usuario['senha'])) {
        responderErro('Escolha uma senha diferente da senha temporária.', 422);
    }

    $novoHash = password_hash($senha, PASSWORD_DEFAULT);
    $atualizar = $pdo->prepare(
        'UPDATE usuarios SET senha = :nova WHERE id = :id AND ativo = 1 AND BINARY senha = :anterior'
    );
    $atualizar->execute(['nova' => $novoHash, 'id' => $usuario['id'], 'anterior' => $usuario['senha']]);

    if ($atualizar->rowCount() !== 1) {
        responderErro('A senha foi atualizada em outra sessão. Entre novamente.', 409);
    }

    $usuario['senha'] = $novoHash;
    autenticarUsuario($usuario);
    responderSucesso('Senha alterada com sucesso.', ['usuario' => obterUsuarioAutenticado()]);
} catch (Throwable $erro) {
    error_log('Erro ao trocar senha: ' . $erro->getMessage());
    responderErro('Não foi possível alterar a senha.', 500);
}
