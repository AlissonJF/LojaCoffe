function registrarPedido(dados, token) {
    return requisitarAPI("pedidos/criar.php", { metodo: "POST", dados, token });
}

async function obterPedidos() {
    const dados = await requisitarAPI("pedidos/listar.php");
    return dados.pedidos;
}

function obterEstatisticasPedidos(pedidos) {
    return {
        total: pedidos.length,
        andamento: pedidos.filter(pedido => ["aguardando_pagamento", "em_preparacao", "enviado"].includes(pedido.status_pedido)).length,
        entregues: pedidos.filter(pedido => pedido.status_pedido === "entregue").length
    };
}
