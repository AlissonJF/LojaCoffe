<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';

validarMetodoHTTP(['POST']);
validarTokenCSRF();

$dados = obterDadosJSON();
$email = is_string($dados['email'] ?? null) ? strtolower(trim($dados['email'])) : '';
$senha = is_string($dados['senha'] ?? null) ? $dados['senha'] : '';

$erros = [];

/* Validação dos campos. */
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    $erros['email'] = 'Informe um e-mail válido.';
}

if ($senha === '' || strlen($senha) > 72 || strpos($senha, "\0") !== false) {
    $erros['senha'] = 'Informe uma senha válida.';
}

if (!empty($erros)) {
    responderErro('Verifique os dados informados.', 422, $erros);
}

try {
    $pdo = conectarBanco();

    /* Localiza o usuário. */
    $consulta = $pdo->prepare(
        'SELECT
            id,
            nome,
            email,
            senha,
            tipo,
            ativo
         FROM usuarios
         WHERE email = :email
         LIMIT 1'
    );

    $consulta->execute([ 'email' => $email ]);

    $usuario = $consulta->fetch();

    /* Verifica as credenciais. */
    if (!$usuario || (int) $usuario['ativo'] !== 1 || !verificarSenhaConta($senha, $usuario['senha'])) {
        responderErro('E-mail ou senha incorretos.', 401);
    }

    /* Atualiza o hash, caso necessário. */
    if (!senhaEhTemporaria($usuario['senha']) && password_needs_rehash($usuario['senha'], PASSWORD_DEFAULT)) {

        $novoHash = password_hash($senha, PASSWORD_DEFAULT);

        $consulta = $pdo->prepare(
            'UPDATE usuarios
             SET senha = :senha
             WHERE id = :id AND ativo = 1 AND BINARY senha = :anterior'
        );

        $consulta->execute(['senha' => $novoHash, 'id' => $usuario['id'], 'anterior' => $usuario['senha']]);
        if ($consulta->rowCount() !== 1) {
            responderErro('Entre novamente com sua senha atual.', 401);
        }
        $usuario['senha'] = $novoHash;
    }

    /* Registra o usuário na sessão. */
    autenticarUsuario($usuario);

    responderSucesso(
        'Login realizado com sucesso.',
        [
            'usuario' => obterUsuarioAutenticado(),
            'csrf_token' => obterTokenCSRF()
        ]
    );
} catch (Throwable $erro) {
    error_log(
        'Erro no login: ' . $erro->getMessage()
    );

    responderErro('Não foi possível realizar o login.', 500);
}
