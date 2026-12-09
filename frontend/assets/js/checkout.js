/* ELEMENTOS DO CHECKOUT */
const checkoutForm = document.getElementById("checkout-form");
const checkoutItems = document.getElementById("checkout-items");
const checkoutSubtotal = document.getElementById("checkout-subtotal");
const checkoutShipping = document.getElementById("checkout-shipping");
const checkoutTotal = document.getElementById("checkout-total");
const confirmOrderButton = document.getElementById("confirm-order");
const checkoutMessage = document.getElementById("checkout-message");
const paymentDetails = document.getElementById("payment-details");
const selectedPayment = document.getElementById("selected-payment");
const paymentOptions = document.querySelectorAll('input[name="pagamento"]');
const orderConfirmation = document.getElementById("order-confirmation");
let pedidoConfirmado = false;

/* FORMATAÇÃO DE PREÇO */
function formatarPreco(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

/* VERIFICAR CARRINHO */
function verificarCarrinho() {
    const itens = obterItensCarrinho();

    if (itens.length === 0) {
        window.location.replace("carrinho.html");
        return false;
    }

    return true;
}

/* PRODUTOS DO CHECKOUT */
function renderizarProdutosCheckout() {
    const itens = obterItensCarrinho();
    checkoutItems.innerHTML = "";

    itens.forEach(item => {
        const card = document.createElement("article");
        card.classList.add("checkout-item");

        card.innerHTML = `
            <div class="checkout-item-image">
                <img src="../assets/images/${item.imagem}" alt="${item.nome}">
            </div>
            <div class="checkout-item-info">
                <h3>${item.nome}</h3>
                <span>
                    ${item.quantidade}
                    ${item.quantidade === 1 ? "unidade" : "unidades"}
                </span>
                <strong>
                    ${formatarPreco(item.subtotal)}
                </strong>
            </div>`;

        checkoutItems.appendChild(card);
    });

    confirmOrderButton.disabled = itens.length === 0;
    atualizarResumoCheckout();
}

/* RESUMO FINANCEIRO */
function atualizarResumoCheckout() {
    const totais = calcularTotaisCarrinho();
    checkoutSubtotal.textContent = formatarPreco(totais.subtotal);
    checkoutShipping.textContent = totais.frete === 0 && totais.subtotal > 0 ? "Grátis" : formatarPreco(totais.frete);
    checkoutTotal.textContent = formatarPreco(totais.total);
}

/* MÁSCARA DE CEP */
const cepInput = document.getElementById("checkout-cep");

cepInput.addEventListener("input", () => {
    let cep = cepInput.value.replace(/\D/g, "").slice(0, 8);

    if (cep.length > 5) {
        cep = cep.replace(/^(\d{5})(\d{1,3})$/,"$1-$2");
    }

    cepInput.value = cep;
});

/* MÁSCARA DE TELEFONE */
const checkoutPhone = document.getElementById("checkout-phone");

checkoutPhone.addEventListener("input", () => {
    let telefone = checkoutPhone.value.replace(/\D/g, "").slice(0, 11);

    if (telefone.length > 10) {
        telefone = telefone.replace(/^(\d{2})(\d{5})(\d{4})$/,"($1) $2-$3");
    } else if (telefone.length > 6) {
        telefone = telefone.replace(/^(\d{2})(\d{4})(\d{1,4})$/,"($1) $2-$3");
    } else if (telefone.length > 2) {
        telefone = telefone.replace(/^(\d{2})(\d+)$/, "($1) $2");
    }

    checkoutPhone.value = telefone;
});

/* MÉTODOS DE PAGAMENTO */
const metodosPagamento = {
    pix: {
        nome: "PIX",
        titulo: "Pagamento via PIX",
        descricao: "O pagamento será simulado após a confirmação do pedido. Nenhum QR Code real será gerado."
    },

    cartao: {
        nome: "Cartão de crédito",
        titulo: "Pagamento via cartão",
        descricao: "O pagamento será aprovado de forma demonstrativa. Não será necessário informar dados reais de cartão."
    },

    boleto: {
        nome: "Boleto bancário",
        titulo: "Pagamento via boleto",
        descricao: "O pagamento será simulado. Nenhum boleto bancário válido será emitido."
    }
};

/* ATUALIZAR PAGAMENTO */
function atualizarFormaPagamento() {
    const selecionado = document.querySelector('input[name="pagamento"]:checked');

    if (!selecionado) {
        return;
    }

    const metodo = metodosPagamento[selecionado.value];

    if (!metodo) {
        return;
    }

    document.querySelectorAll(".payment-option").forEach(option => {
        const input = option.querySelector("input");
        option.classList.toggle("selected", input.checked);
    });

    selectedPayment.textContent = metodo.nome;

    paymentDetails.innerHTML = `
        <h3>${metodo.titulo}</h3>
        <p>${metodo.descricao}</p>
    `;
}

paymentOptions.forEach(option => {
    option.addEventListener("change", atualizarFormaPagamento);
});

/* MENSAGENS DO CHECKOUT */
function exibirErroCheckout(mensagem) {
    checkoutMessage.textContent = mensagem;
    checkoutMessage.hidden = false;
}

function limparErroCheckout() {
    checkoutMessage.textContent = "";
    checkoutMessage.hidden = true;
}

/* RECUPERAR DADOS DO CHECKOUT */
function obterDadosCheckout() {
    const dados = new FormData(checkoutForm);

    return {
        cliente: {
            nome: dados.get("nome").trim(),
            email: dados.get("email").trim(),
            telefone: dados.get("telefone").replace(/\D/g, "")
        },

        endereco: {
            cep: dados.get("cep").replace(/\D/g, ""),
            logradouro: dados.get("logradouro").trim(),
            numero: dados.get("numero").trim(),
            complemento: dados.get("complemento").trim(),
            bairro: dados.get("bairro").trim(),
            cidade: dados.get("cidade").trim(),
            estado: dados.get("estado")
        },

        pagamento: dados.get("pagamento")
    };
}

/* VALIDAR CHECKOUT */
function validarCheckout(dados) {
    const cliente = dados.cliente;
    const endereco = dados.endereco;

    if (cliente.nome.length < 3) {
        return "Informe um nome válido.";
    }

    if (!cliente.email) {
        return "Informe seu e-mail.";
    }

    if (cliente.telefone.length !== 10 && cliente.telefone.length !== 11) {
        return "Informe um telefone válido.";
    }

    if (endereco.cep.length !== 8) {
        return "Informe um CEP válido.";
    }

    if (!endereco.logradouro || !endereco.numero || !endereco.bairro || !endereco.cidade || !endereco.estado) {
        return "Preencha todos os dados do endereço.";
    }

    if (!Object.hasOwn(metodosPagamento, dados.pagamento)) {
        return "Selecione uma forma de pagamento válida.";
    }

    const itens = obterItensCarrinho();

    if (itens.length === 0) {
        return "Seu carrinho está vazio.";
    }

    const estoqueInvalido = itens.some(item =>
        !Number.isInteger(item.quantidade) ||
        item.quantidade < 1 ||
        item.quantidade > item.estoque
    );

    if (estoqueInvalido) {
        return "Existem produtos com quantidade indisponível no carrinho.";
    }

    return null;
}

/* NÚMERO DO PEDIDO */
function gerarNumeroPedido() {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const codigo = Array.from(bytes).map(byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();

    return `CH-${codigo}`;
}

/* CONFIRMAÇÃO DO PEDIDO */
function exibirConfirmacaoPedido(pedido) {
    document.getElementById("order-number").textContent = pedido.numero;
    document.getElementById("confirmation-details").textContent = `Pagamento simulado via ${metodosPagamento[pedido.pagamento].nome} — ${formatarPreco(pedido.total)}`;

    checkoutForm.hidden = true;
    orderConfirmation.hidden = false;
    const steps = document.querySelectorAll(".checkout-step");
    const lines = document.querySelectorAll(".step-line");

    steps.forEach(step => {
        step.classList.remove("active");
        step.classList.add("completed");
        step.querySelector("span").textContent = "✓";
    });

    lines.forEach(line => { line.classList.add("completed"); });
    orderConfirmation.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* FINALIZAR PEDIDO */
checkoutForm.addEventListener("submit", event => {
    event.preventDefault();

    if (pedidoConfirmado) {
        return;
    }

    limparErroCheckout();
    const dados = obterDadosCheckout();
    const erro = validarCheckout(dados);

    if (erro) {
        exibirErroCheckout(erro);
        return;
    }

    const itens = obterItensCarrinho();
    const totais = calcularTotaisCarrinho();

    const pedido = {
        numero: gerarNumeroPedido(),
        cliente: dados.cliente,
        endereco: dados.endereco,
        pagamento: dados.pagamento,

        itens: itens.map(item => ({
            produto_id: item.id,
            nome_produto: item.nome,
            quantidade: item.quantidade,
            preco_unitario: item.preco,
            subtotal: item.subtotal
        })),

        subtotal: totais.subtotal,
        frete: totais.frete,
        total: totais.total,
        status_pagamento: "aprovado",
        status_pedido: "em_preparacao",
        simulado: true,
        criado_em: new Date().toISOString()
    };

    /*
        FUTURA INTEGRAÇÃO COM A API

        POST /api/pedidos/criar.php

        O servidor deverá validar os dados,
        recalcular os valores, verificar o estoque
        e registrar o pedido no banco de dados.
    */

    /* REGISTRAR PEDIDO */
    try {
        const registrado = registrarPedido(pedido);

        if (!registrado) {
            exibirErroCheckout("Não foi possível registrar o pedido.");
            return;
        }
    } catch (erro) {
        console.error(erro);

        exibirErroCheckout("Não foi possível armazenar o pedido.");
        return;
    }

    /* CONFIRMAR PEDIDO */
    pedidoConfirmado = true;
    confirmOrderButton.disabled = true;
    limparCarrinho();
    exibirConfirmacaoPedido(pedido);
    checkoutForm.reset();
});

/* INICIALIZAÇÃO DO CHECKOUT */
document.addEventListener("DOMContentLoaded", () => {
    if (!verificarCarrinho()) {
        return;
    }

    renderizarProdutosCheckout();
    atualizarFormaPagamento();
});

/* SINCRONIZAÇÃO ENTRE ABAS */
window.addEventListener("storage", event => {
    if (pedidoConfirmado) {
        return;
    }

    if (event.key === CARRINHO_KEY || event.key === null) {
        if (!verificarCarrinho()) {
            return;
        }

        renderizarProdutosCheckout();
    }
});
