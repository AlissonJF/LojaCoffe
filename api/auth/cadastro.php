<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';

validarMetodoHTTP(['POST']);
validarTokenCSRF();
$dados = obterDadosJSON();

/* Recuperação dos dados. */
$nome = is_string($dados['nome'] ?? null) ? trim($dados['nome']) : '';
$email = is_string($dados['email'] ?? null) ? strtolower(trim($dados['email'])) : '';
$telefone = is_string($dados['telefone'] ?? null) ? preg_replace('/\D/', '', $dados['telefone']) : '';
$senha = is_string($dados['senha'] ?? null) ? $dados['senha'] : '';
$confirmarSenha = is_string($dados['confirmar_senha'] ?? null) ? $dados['confirmar_senha'] : '';
$erros = [];

/* Validação do nome. */
if (mb_strlen($nome) < 3 || mb_strlen($nome) > 120) {
    $erros['nome'] = 'Informe um nome entre 3 e 120 caracteres.';
}

/* Validação do e-mail. */
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    $erros['email'] = 'Informe um e-mail válido.';
}

/* Validação do telefone. */
if ($telefone !== '' && !preg_match('/^\d{10,11}$/', $telefone)) {
    $erros['telefone'] = 'Informe um telefone válido.';
}

/* Validação da senha. */
if (strlen($senha) < 8 || strlen($senha) > 72 || strpos($senha, "\0") !== false || !preg_match('/[A-Za-z]/', $senha) || !preg_match('/[0-9]/', $senha)) {
    $erros['senha'] = 'A senha deve possuir entre 8 e 72 bytes, incluindo letras e números.';
}

/* Confirmação da senha. */
if ($senha !== $confirmarSenha) {
    $erros['confirmar_senha'] = 'As senhas não coincidem.';
}

/* Retorna os erros de validação. */
if (!empty($erros)) {
    responderErro('Verifique os dados informados.', 422, $erros);
}

try {
    $pdo = conectarBanco();

    /* Verifica se o e-mail já está cadastrado. */
    $consulta = $pdo->prepare(
        'SELECT id
         FROM usuarios
         WHERE email = :email
         LIMIT 1'
    );

    $consulta->execute([ 'email' => $email ]);

    if ($consulta->fetch()) {
        responderErro('Este e-mail já está cadastrado.', 409);
    }

    /* Gera o hash da senha. */
    $senhaHash = password_hash($senha, PASSWORD_DEFAULT);

    /* Cadastra o usuário. */
    $consulta = $pdo->prepare(
        'INSERT INTO usuarios
            (nome, email, senha, telefone, tipo, ativo)
        VALUES
            (:nome, :email, :senha, :telefone, :tipo, :ativo)'
    );

    $consulta->execute([
        'nome' => $nome,
        'email' => $email,
        'senha' => $senhaHash,
        'telefone' => $telefone !== '' ? $telefone : null,
        'tipo' => 'cliente',
        'ativo' => 1
    ]);

    $usuarioId = (int) $pdo->lastInsertId();

    responderSucesso(
        'Cadastro realizado com sucesso.',
        [
            'id' => $usuarioId,
            'nome' => $nome,
            'email' => $email,
            'tipo' => 'cliente'
        ], 201);
} catch (PDOException $erro) {
    /* Trata conflitos de e-mail duplicado. */
    if (($erro->errorInfo[1] ?? null) === 1062) {
        responderErro('Este e-mail já está cadastrado.', 409);
    }

    error_log(
        'Erro no cadastro: ' . $erro->getMessage()
    );

    responderErro('Não foi possível realizar o cadastro.', 500);
} catch (Throwable $erro) {

    error_log(
        'Erro no cadastro: ' . $erro->getMessage()
    );

    responderErro('Não foi possível realizar o cadastro.', 500);
}