<?php

declare(strict_types=1);
require_once __DIR__ . '/response.php';

/* Retorna o método HTTP utilizado. */
function obterMetodoHTTP(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

/* Verifica se o método HTTP é permitido. */
function validarMetodoHTTP(array $metodosPermitidos): void
{
    $metodo = obterMetodoHTTP();

    if (!in_array($metodo, $metodosPermitidos, true)) {
        header('Allow: ' . implode(', ', $metodosPermitidos));

        responderErro('Método HTTP não permitido.', 405);
    }
}

/* Recupera os dados JSON enviados na requisição. */
function obterDadosJSON(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    $tipo = strtolower(
        trim(explode(';', $contentType, 2)[0])
    );

    if ($tipo !== 'application/json') {
        responderErro('O conteúdo da requisição deve estar no formato JSON.', 415);
    }

    $conteudo = file_get_contents('php://input');

    if ($conteudo === false || trim($conteudo) === '') {
        responderErro('Nenhum dado foi enviado.', 400);
    }

    $dados = json_decode($conteudo, true);

    if (json_last_error() !== JSON_ERROR_NONE || !is_array($dados) || substr(ltrim($conteudo), 0, 1) !== '{') {
        responderErro('JSON inválido. Envie um objeto JSON.', 400);
    }

    return $dados;
}

/* Recupera um parâmetro enviado pela URL. */
function obterParametroGET(string $nome, $padrao = null)
{
    return $_GET[$nome] ?? $padrao;
}