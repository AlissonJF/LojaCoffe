<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../api/helpers/auth.php';

$email = strtolower(trim($argv[1] ?? ''));

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    fwrite(STDERR, "Uso: php admin/criar-administrador.php email@exemplo.com\n");
    exit(1);
}

try {
    $pdo = conectarBanco();
    $temporaria = criarSenhaTemporaria();
    $consulta = $pdo->prepare(
        "INSERT INTO usuarios (nome, email, senha, tipo, ativo)
         VALUES ('Administrador', :email, :senha, 'admin', 1)"
    );
    $consulta->execute(['email' => $email, 'senha' => $temporaria['credencial']]);

    echo json_encode([
        'email' => $email,
        'senha_temporaria' => $temporaria['senha'],
        'validade_horas' => 24
    ], JSON_UNESCAPED_UNICODE), PHP_EOL;
} catch (PDOException $erro) {
    $mensagem = (int) ($erro->errorInfo[1] ?? 0) === 1062
        ? 'Já existe uma conta com esse e-mail.'
        : 'Não foi possível criar a conta de administrador.';
    fwrite(STDERR, $mensagem . PHP_EOL);
    exit(1);
}
