<?php

declare(strict_types=1);
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/request.php';
require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/produtos.php';

validarMetodoHTTP(['GET']);

$categoria = obterParametroGET('categoria', 'todos');
$busca = obterParametroGET('busca', '');
$ordenacao = obterParametroGET('ordenacao', 'default');
$modoAdmin = obterParametroGET('admin') === '1';

if ($modoAdmin) {
    exigirAutenticacao();
}

if (!is_string($categoria) || !is_string($busca) || !is_string($ordenacao)) {
    responderErro('Parâmetros de consulta inválidos.', 400);
}

$categoria = trim($categoria);
$busca = trim($busca);

if (mb_strlen($busca) > 150 || mb_strlen($categoria) > 100) {
    responderErro('Parâmetros de consulta muito extensos.', 400);
}

$ordenacoesPermitidas = [
    'default' => 'p.id ASC',
    'price-asc' => 'p.preco ASC, p.id ASC',
    'price-desc' => 'p.preco DESC, p.id ASC',
    'name-asc' => 'p.nome ASC, p.id ASC'
];

if (!isset($ordenacoesPermitidas[$ordenacao])) {
    responderErro('Ordenação inválida.', 400);
}

try {
    $pdo = conectarBanco();
    if ($modoAdmin) {
        exigirAdministradorAtivo($pdo);
    }

    $sql = '
        SELECT
            p.id,
            p.categoria_id,
            p.nome,
            c.slug AS categoria,
            c.nome AS categoriaNome,
            p.descricao,
            p.preco,
            p.estoque,
            p.imagem,
            p.destaque,
            p.ativo,
            c.ativo AS categoria_ativa
        FROM produtos AS p
        INNER JOIN categorias AS c
            ON c.id = p.categoria_id
    ';
    $sql .= $modoAdmin ? ' WHERE TRUE' : ' WHERE p.ativo = 1 AND c.ativo = 1';

    $parametros = [];

    /* Filtro por categoria. */
    if ($categoria !== '' && $categoria !== 'todos') {
        $sql .= ' AND c.slug = :categoria';
        $parametros['categoria'] = $categoria;
    }

    /* Pesquisa por nome ou descrição. */
    if ($busca !== '') {
        $sql .= ' AND (p.nome LIKE :busca_nome OR p.descricao LIKE :busca_descricao)';
        $parametros['busca_nome'] = '%' . $busca . '%';
        $parametros['busca_descricao'] = '%' . $busca . '%';
    }

    /* Ordenação dos produtos. */
    $sql .= ' ORDER BY ' . $ordenacoesPermitidas[$ordenacao];
    $consulta = $pdo->prepare($sql);
    $consulta->execute($parametros);

    $produtos = array_map('formatarProduto', $consulta->fetchAll());
    foreach ($produtos as &$produto) {
        if ($modoAdmin) {
            $produto['categoria_ativa'] = (bool) $produto['categoria_ativa'];
        } else {
            unset($produto['categoria_ativa']);
        }
    }
    unset($produto);

    responderSucesso(
        'Produtos consultados com sucesso.',
        [
            'total' => count($produtos),
            'produtos' => $produtos
        ]
    );
} catch (Throwable $erro) {
    error_log('Erro ao listar produtos: ' . $erro->getMessage());

    responderErro('Não foi possível consultar os produtos.', 500);
}
