<?php

declare(strict_types=1);
require_once __DIR__ . '/response.php';

/* Regras comerciais da aplicação. */
const FRETE_PADRAO_CENTAVOS = 1500;
const FRETE_GRATIS_CENTAVOS = 19900;
const LIMITE_MONETARIO_CENTAVOS = 9999999999;

/* Converte um valor decimal em centavos. */
function converterParaCentavos($valor): int
{
    $valor = (string) $valor;

    if (!preg_match('/^\d{1,8}(\.\d{1,2})?$/', $valor)) {
        throw new RuntimeException('Valor monetário inválido.');
    }

    $partes = explode('.', $valor, 2);
    $inteiro = (int) $partes[0];
    $decimal = str_pad($partes[1] ?? '', 2, '0');

    return ($inteiro * 100) + (int) $decimal;
}

/* Converte centavos em um valor decimal. */
function converterParaDecimal(int $centavos): string
{
    return intdiv($centavos, 100) . '.' . str_pad((string) ($centavos % 100), 2, '0', STR_PAD_LEFT);
}

/* Calcula o valor do frete. */
function calcularFretePedido(int $subtotal): int
{
    if ($subtotal <= 0 || $subtotal >= FRETE_GRATIS_CENTAVOS) {
        return 0;
    }

    return FRETE_PADRAO_CENTAVOS;
}

/* Gera um identificador comercial para o pedido. */
function gerarNumeroPedido(): string
{
    return 'CH-' . strtoupper(bin2hex(random_bytes(8)));
}

/**
 * Valida o endereço de entrega.
 */
function validarEnderecoPedido(array $dados): array
{
    $campos = [
        'cep',
        'logradouro',
        'numero',
        'complemento',
        'bairro',
        'cidade',
        'estado'
    ];

    $endereco = [];

    foreach ($campos as $campo) {

        $endereco[$campo] =
            is_string($dados[$campo] ?? null)
                ? trim($dados[$campo])
                : '';
    }

    $endereco['cep'] = preg_replace(
        '/\D/',
        '',
        $endereco['cep']
    );

    $endereco['estado'] =
        strtoupper($endereco['estado']);

    $estados = [
        'AC', 'AL', 'AP', 'AM', 'BA',
        'CE', 'DF', 'ES', 'GO', 'MA',
        'MT', 'MS', 'MG', 'PA', 'PB',
        'PR', 'PE', 'PI', 'RJ', 'RN',
        'RS', 'RO', 'RR', 'SC', 'SP',
        'SE', 'TO'
    ];

    $erros = [];

    if (!preg_match(
        '/^\d{8}$/',
        $endereco['cep']
    )) {

        $erros['cep'] = 'Informe um CEP válido.';
    }

    $limites = [
        'logradouro' => 200,
        'numero' => 20,
        'bairro' => 100,
        'cidade' => 100
    ];

    foreach ($limites as $campo => $limite) {

        if ($endereco[$campo] === '' || mb_strlen($endereco[$campo]) > $limite) {
            $erros[$campo] = 'Informe um valor válido.';
        }
    }

    if (mb_strlen($endereco['complemento']) > 100) {
        $erros['complemento'] = 'Complemento muito extenso.';
    }

    if (!in_array($endereco['estado'], $estados, true)) {
        $erros['estado'] = 'Informe um estado válido.';
    }

    if (!empty($erros)) {
        responderErro('Verifique o endereço de entrega.', 422, $erros);
    }

    $endereco['complemento'] = $endereco['complemento'] !== '' ? $endereco['complemento'] : null;

    return $endereco;
}

/* Valida os produtos e quantidades solicitados. */
function validarItensPedido($itens): array
{
    if (!is_array($itens) || count($itens) === 0 || count($itens) > 100) {
        responderErro('Informe entre 1 e 100 itens.', 422);
    }

    $produtos = [];

    foreach ($itens as $item) {
        if (!is_array($item)) {
            responderErro('Item do pedido inválido.', 422);
        }

        $produtoId = filter_var($item['produto_id'] ?? null, FILTER_VALIDATE_INT,
            [
                'options' => [
                    'min_range' => 1,
                    'max_range' => 4294967295
                ]
            ]
        );

        $quantidade = filter_var($item['quantidade'] ?? null, FILTER_VALIDATE_INT,
            [
                'options' => [
                    'min_range' => 1,
                    'max_range' => 1000
                ]
            ]
        );

        if ($produtoId === false || $quantidade === false) {
            responderErro('Produto ou quantidade inválida.', 422);
        }

        if (isset($produtos[$produtoId])) {
            $produtos[$produtoId] += $quantidade;
        } else {
            $produtos[$produtoId] = $quantidade;
        }

        if ($produtos[$produtoId] > 1000) {
            responderErro('Quantidade máxima por produto excedida.', 422);
        }
    }

    /* Mantém a ordem de bloqueio dos produtos. */
    ksort($produtos, SORT_NUMERIC);

    return $produtos;
}

/* Valida a forma de pagamento. */
function validarFormaPagamento($pagamento): string
{
    $formasPermitidas = [ 'pix', 'cartao', 'boleto' ];

    if (!is_string($pagamento) || !in_array($pagamento, $formasPermitidas, true)) {
        responderErro('Forma de pagamento inválida.', 422);
    }

    return $pagamento;
}

/**
 * Padroniza os dados retornados pela API.
 */
function formatarPedido(array $pedido): array
{
    $pedido['id'] = (int) $pedido['id'];

    $pedido['usuario_id'] =
        (int) $pedido['usuario_id'];

    $pedido['subtotal'] =
        (float) $pedido['subtotal'];

    $pedido['frete'] =
        (float) $pedido['frete'];

    $pedido['total'] =
        (float) $pedido['total'];

    $pedido['simulado'] =
        (bool) $pedido['simulado'];

    $pedido['pagamento'] =
        $pedido['forma_pagamento'];

    if (isset($pedido['endereco_entrega'])) {

        $pedido['endereco_entrega'] = json_decode(
            $pedido['endereco_entrega'],
            true,
            512,
            JSON_THROW_ON_ERROR
        );
    }

    return $pedido;
}

/* Padroniza os itens de um pedido. */
function formatarItemPedido(array $item): array
{
    $item['produto_id'] = (int) $item['produto_id'];
    $item['quantidade'] = (int) $item['quantidade'];
    $item['preco_unitario'] = (float) $item['preco_unitario'];
    $item['subtotal'] = (float) $item['subtotal'];

    return $item;
}

/* Representa um erro nas regras comerciais do pedido. */
class ErroPedido extends RuntimeException {}