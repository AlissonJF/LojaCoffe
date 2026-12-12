<?php

declare(strict_types=1);

require_once __DIR__ . '/helpers/response.php';
require_once __DIR__ . '/helpers/request.php';

validarMetodoHTTP(['GET']);

responderSucesso(
    'API Coffee House funcionando!',
    [
        'aplicacao' => 'Casa do Café',
        'api' => 'Coffee House API',
        'versao' => '1.0.0',
        'status' => 'online'
    ]
);