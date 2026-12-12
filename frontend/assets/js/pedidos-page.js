/* ELEMENTOS DA PÁGINA */
const ordersList = document.getElementById("orders-list");
const ordersCount = document.getElementById("orders-count");
const searchOrders = document.getElementById("search-orders");
const filterOrders = document.getElementById("filter-orders");
const totalOrders = document.getElementById("total-orders");
const pendingOrders = document.getElementById("pending-orders");
const deliveredOrders = document.getElementById("delivered-orders");
let pedidosCarregados = [];

/* STATUS DOS PEDIDOS */
const statusPedidos = {
    aguardando_pagamento: "Aguardando pagamento",
    em_preparacao: "Em preparação",
    enviado: "Enviado",
    entregue: "Entregue",
    cancelado: "Cancelado"
};


const statusPagamentos = {
    pendente: "Pendente",
    aprovado: "Aprovado",
    recusado: "Recusado"
};


const formasPagamento = {
    pix: "PIX",
    cartao: "Cartão de crédito",
    boleto: "Boleto bancário"
};

/* FORMATAÇÃO DE PREÇOS */
function formatarPreco(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

/* FORMATAÇÃO DE DATA */
function formatarData(data) {
    const dataPedido = new Date(String(data ?? "").replace(" ", "T"));

    if (Number.isNaN(dataPedido.getTime())) {
        return "Data indisponível";
    }

    return dataPedido.toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

/* ESTATÍSTICAS */
function atualizarEstatisticas() {
    const estatisticas = obterEstatisticasPedidos(pedidosCarregados);
    totalOrders.textContent = estatisticas.total;
    pendingOrders.textContent = estatisticas.andamento;
    deliveredOrders.textContent = estatisticas.entregues;
}

/* GERAR STATUS */
function gerarStatusHTML(status, listaStatus) {
    const valido = Object.hasOwn(listaStatus, status);
    const classe = valido ? status : "desconhecido";
    const descricao = valido ? listaStatus[status] : "Desconhecido";

    return `
        <span class="order-status status-${classe}">
            ${escaparHTML(descricao)}
        </span>`;
}

/* ACOMPANHAMENTO DO PEDIDO */
function gerarAcompanhamentoPedido(pedido) {
    if (pedido.status_pedido === "cancelado") {
        return `
            <div class="tracking-cancelled">
                Este pedido foi cancelado.
            </div>
        `;
    }

    const etapas = [
        "Pagamento",
        "Preparação",
        "Envio",
        "Entrega"
    ];

    const progresso = {
        aguardando_pagamento: 0,
        em_preparacao: 1,
        enviado: 2,
        entregue: 4
    };

    const etapaAtual = Object.hasOwn(progresso, pedido.status_pedido) ? progresso[pedido.status_pedido] : -1;

    return `
        <div class="order-tracking">
            ${etapas.map((etapa, index) => {
                let classe = "";

                if (index < etapaAtual) {
                    classe = "completed";
                } else if (index === etapaAtual) {
                    classe = "active";
                }

                return `
                    <div class="tracking-step ${classe}">
                        <span class="tracking-circle">
                            ${index < etapaAtual ? "✓" : index + 1}
                        </span>
                        <p>${etapa}</p>
                    </div>
                `;
            }).join("")}
        </div>
    `;
}

/* PRODUTOS DO PEDIDO */
function gerarProdutosPedido(pedido) {
    return pedido.itens.map(item => `
        <div class="order-product">
            <div class="order-product-info">
                <h5>
                    ${escaparHTML(item.nome_produto)}
                </h5>
                <p>
                    ${escaparHTML(item.quantidade)}
                    unidade(s) ×
                    ${formatarPreco(item.preco_unitario)}
                </p>
            </div>
            <strong>
                ${formatarPreco(item.subtotal)}
            </strong>
        </div>
    `).join("");
}

/* VALORES DO PEDIDO */
function gerarValoresPedido(pedido) {
    return `
        <div class="order-financial">
            <div class="order-financial-row">
                <span>Subtotal</span>
                <strong>
                    ${formatarPreco(pedido.subtotal)}
                </strong>
            </div>
            <div class="order-financial-row">
                <span>Frete</span>
                <strong>
                    ${pedido.frete === 0 ? "Grátis" : formatarPreco(pedido.frete)}
                </strong>
            </div>
            <div class="order-financial-row total">
                <span>Total do pedido</span>
                <strong>
                    ${formatarPreco(pedido.total)}
                </strong>
            </div>
        </div>
    `;
}

/* RENDERIZAR PEDIDOS */
function renderizarPedidos(lista) {
    ordersList.innerHTML = "";
    ordersCount.textContent =
        `Exibindo ${lista.length} ${ lista.length === 1 ? "pedido" : "pedidos" }`;

    if (lista.length === 0) {
        renderizarPedidosVazios();
        return;
    }

    lista.forEach((pedido, index) => {
        const card = document.createElement("article");
        card.classList.add("order-card");
        const detalhesId = `order-details-${index}`;
        const pagamento = Object.hasOwn(formasPagamento, pedido.pagamento) ? formasPagamento[pedido.pagamento] : "Não informado";

        card.innerHTML = `
            <!-- CABEÇALHO -->
            <div class="order-header">
                <div>
                    <h3>
                        Pedido #${escaparHTML(pedido.numero)}
                    </h3>
                    <p>
                        Realizado em ${formatarData(pedido.criado_em)}
                    </p>
                </div>
                ${gerarStatusHTML(pedido.status_pedido, statusPedidos)}
            </div>
            <!-- RESUMO -->
            <div class="order-overview">
                <div class="order-overview-info">
                    <span>Valor total</span>
                    <strong>
                        ${formatarPreco(pedido.total)}
                    </strong>
                </div>
                <div class="order-overview-info">
                    <span>Forma de pagamento</span>
                    <strong>
                        ${escaparHTML(pagamento)}
                    </strong>
                </div>
                <div class="order-overview-info">
                    <span>Status do pagamento</span>
                    <div>
                        ${gerarStatusHTML(pedido.status_pagamento, statusPagamentos)}
                    </div>
                </div>
                <button type="button" class="btn-order-details" aria-expanded="false" aria-controls="${detalhesId}">
                    Ver detalhes
                </button>
            </div>

            <!-- DETALHES -->
            <div class="order-details" id="${detalhesId}" hidden>
                <div class="order-details-section">
                    <h4>Acompanhamento do pedido</h4>
                    ${gerarAcompanhamentoPedido(pedido)}
                </div>
                <div class="order-details-section">
                    <h4>Produtos adquiridos</h4>
                    ${gerarProdutosPedido(pedido)}
                </div>
                <div class="order-details-section">
                    ${gerarValoresPedido(pedido)}
                </div>
            </div>
        `;
        ordersList.appendChild(card);
    });
}

/* EXPANDIR DETALHES */
ordersList.addEventListener("click", event => {
    const button = event.target.closest(
        ".btn-order-details"
    );

    if (!button) {
        return;
    }

    const detalhes = document.getElementById(
        button.getAttribute("aria-controls")
    );

    if (!detalhes) {
        return;
    }

    const aberto = !detalhes.hidden;
    detalhes.hidden = aberto;
    button.textContent = aberto ? "Ver detalhes" : "Ocultar detalhes";
    button.setAttribute("aria-expanded", String(!aberto));
});

/* HISTÓRICO VAZIO */
function renderizarPedidosVazios() {
    const possuiPedidos = pedidosCarregados.length > 0;

    ordersList.innerHTML = `
        <div class="empty-orders">
            <svg class="empty-orders-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="6" width="18" height="15" rx="2"/>
                <path d="M3 10h18"/>
                <path d="M9 14h6"/>
            </svg>
            <h3>
                ${possuiPedidos ? "Nenhum pedido encontrado" : "Você ainda não possui pedidos"}
            </h3>
            <p>
                ${possuiPedidos ?
                    "Tente alterar os filtros ou o número pesquisado." :
                    "Descubra nossa seleção de cafés especiais e realize sua primeira compra."}
            </p>
            ${possuiPedidos ?
                `<button type="button" class="btn-order-details" id="reset-order-filters">
                       Limpar filtros
                </button>` :
                `<a href="produtos.html" class="btn-primary">
                       Explorar produtos
                </a>`
            }
        </div>
    `;

    const resetButton = document.getElementById(
        "reset-order-filters"
    );

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            searchOrders.value = "";
            filterOrders.value = "todos";
            filtrarPedidos();
        });
    }
}

/* FILTRAR PEDIDOS */
function filtrarPedidos() {
    const pesquisa = searchOrders.value.trim().replace(/^#/, "").toLowerCase();
    const status = filterOrders.value;
    let pedidos = pedidosCarregados;

    if (status !== "todos") {
        pedidos = pedidos.filter(pedido => pedido.status_pedido === status);
    }

    if (pesquisa !== "") {
        pedidos = pedidos.filter(pedido =>
            String(pedido.numero).toLowerCase().includes(pesquisa)
        );
    }

    renderizarPedidos(pedidos);
}

/* EVENTOS DOS FILTROS */
searchOrders.addEventListener("input",filtrarPedidos);
filterOrders.addEventListener("change",filtrarPedidos);

/* INICIALIZAÇÃO */
searchOrders.disabled = true;
filterOrders.disabled = true;

document.addEventListener("DOMContentLoaded", async () => {
    try {
        pedidosCarregados = await obterPedidos();
        atualizarEstatisticas();
        filtrarPedidos();
        searchOrders.disabled = false;
        filterOrders.disabled = false;
    } catch (erro) {
        ordersCount.textContent = mensagemErroAPI(erro);
        if (erro.status === 401) {
            ordersCount.textContent = "Entre na sua conta para ver seus pedidos.";
            ordersList.innerHTML = `
                <div class="empty-orders">
                    <a href="login.html?retorno=pedidos.html" class="btn-primary">Entrar</a>
                </div>`;
        }
    }
});
