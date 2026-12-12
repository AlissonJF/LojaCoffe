<?php

header('Content-Type: application/json; charset=utf-8');

echo json_encode([
    'sucesso' => true,
    'mensagem' => 'API Coffee House funcionando!',
    'php_version' => PHP_VERSION
], JSON_UNESCAPED_UNICODE);