<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';

validarMetodoHTTP(['GET']);
iniciarSessao();

try {
    $usuario = obterUsuarioAutenticado();

    if ($usuario !== null) {
        $usuarioBanco = consultarUsuarioSessao(conectarBanco());
        $usuario = obterUsuarioAutenticado();

        if ($usuario !== null) {
            $usuario['telefone'] = $usuarioBanco['telefone'];
        }
    }

    responderSucesso(
        'Sessão consultada com sucesso.',
        [
            'autenticado' => $usuario !== null,
            'usuario' => $usuario,
            'csrf_token' => obterTokenCSRF()
        ]
    );

} catch (Throwable $erro) {
    error_log('Erro na consulta de sessão: ' . $erro->getMessage());

    responderErro('Não foi possível consultar a sessão.', 500);
}
