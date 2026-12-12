<?php

declare(strict_types=1);
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';

validarMetodoHTTP(['POST']);
exigirAutenticacao();
validarTokenCSRF();
encerrarSessao();
responderSucesso('Logout realizado com sucesso.');