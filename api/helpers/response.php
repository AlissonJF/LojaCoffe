<?php

declare(strict_types=1);

/* Retorna uma resposta JSON padronizada. */
function responderJSON(array $resposta, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');

    echo json_encode($resposta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);

    exit;
}

/* Retorna uma resposta de sucesso. */
function responderSucesso(string $mensagem, $dados = null, int $status = 200): void
{
    $resposta = [
        'sucesso' => true,
        'mensagem' => $mensagem
    ];

    if ($dados !== null) {
        $resposta['dados'] = $dados;
    }

    responderJSON($resposta, $status);
}

/* Retorna uma resposta de erro. */
function responderErro(string $mensagem, int $status = 400, ?array $erros = null): void
{
    $resposta = [
        'sucesso' => false,
        'mensagem' => $mensagem
    ];

    if ($erros !== null) {
        $resposta['erros'] = $erros;
    }

    responderJSON($resposta, $status);
}