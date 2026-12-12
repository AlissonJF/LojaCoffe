<?php

declare(strict_types=1);

/**
 * Retorna uma conexão PDO com o banco de dados.
 */
function conectarBanco(): PDO
{
    static $pdo = null;

    // Reutiliza a conexão durante a mesma requisição.
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    // Localização do arquivo de configuração.
    $arquivoConfig = __DIR__ . '/database.local.php';

    // Verifica se o arquivo existe.
    if (!is_file($arquivoConfig)) {
        throw new RuntimeException(
            'Arquivo de configuração não encontrado.'
        );
    }

    // Carrega as configurações.
    $config = require $arquivoConfig;

    // Monta a string de conexão.
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $config['host'], $config['port'], $config['database'], $config['charset']);

    // Configurações do PDO.
    $opcoes = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_PERSISTENT => false
    ];

    // Estabelece a conexão.
    $pdo = new PDO($dsn, $config['username'], $config['password'], $opcoes);

    return $pdo;
}