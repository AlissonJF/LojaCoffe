/* CONFIGURAÇÕES DOS PEDIDOS */
const PEDIDOS_KEY = "coffee_house_pedidos";

/* RECUPERAR PEDIDOS */
function obterPedidos() {
    try {
        const dados = JSON.parse(localStorage.getItem(PEDIDOS_KEY));

        return Array.isArray(dados) ? dados : [];
    } catch {
        return [];
    }
}

/* SALVAR PEDIDOS */
function salvarPedidos(pedidos) {
    localStorage.setItem(PEDIDOS_KEY, JSON.stringify(pedidos));
}

/* REGISTRAR PEDIDO */
function registrarPedido(pedido) {
    const pedidos = obterPedidos();
    const pedidoExistente = pedidos.some(item => item.numero === pedido.numero);

    if (pedidoExistente) {
        return false;
    }

    const novoPedido = {
        numero: pedido.numero,

        itens: pedido.itens.map(item => ({
            produto_id: item.produto_id,
            nome_produto: item.nome_produto,
            quantidade: item.quantidade,
            preco_unitario: item.preco_unitario,
            subtotal: item.subtotal
        })),

        subtotal: pedido.subtotal,
        frete: pedido.frete,
        total: pedido.total,
        pagamento: pedido.pagamento,
        status_pagamento: pedido.status_pagamento,
        status_pedido: pedido.status_pedido,
        criado_em: pedido.criado_em,
        simulado: true
    };

    pedidos.unshift(novoPedido);
    salvarPedidos(pedidos);

    return true;
}

/* CONSULTAR PEDIDO */
function obterPedido(numero) {
    return obterPedidos().find(pedido => pedido.numero === numero) || null;
}

/* ESTATÍSTICAS DOS PEDIDOS */
function obterEstatisticasPedidos() {
    const pedidos = obterPedidos();

    return {
        total: pedidos.length,
        andamento: pedidos.filter(pedido => ["aguardando_pagamento", "em_preparacao", "enviado"].includes(pedido.status_pedido)).length,
        entregues: pedidos.filter(pedido => pedido.status_pedido === "entregue").length
    };
}
