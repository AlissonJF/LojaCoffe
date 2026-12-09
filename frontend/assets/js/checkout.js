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

    confirmOrderButton.disabled = itens.length === 0 || cepEmConsulta || pedidoConfirmado;
    atualizarResumoCheckout();
}

/* RESUMO FINANCEIRO */
function atualizarResumoCheckout() {
    const totais = calcularTotaisCarrinho();
    checkoutSubtotal.textContent = formatarPreco(totais.subtotal);
    checkoutShipping.textContent = totais.frete === 0 && totais.subtotal > 0 ? "Grátis" : formatarPreco(totais.frete);
    checkoutTotal.textContent = formatarPreco(totais.total);
}

/* ELEMENTOS DO ENDEREÇO */
const cepInput = document.getElementById("checkout-cep");
const cepMessage = document.getElementById("cep-message");
const addressInput = document.getElementById("checkout-address");
const numberInput = document.getElementById("checkout-number");
const complementInput = document.getElementById("checkout-complement");
const neighborhoodInput = document.getElementById("checkout-neighborhood");
const cityInput = document.getElementById("checkout-city");
const stateInput = document.getElementById("checkout-state");

/* CONTROLE DA CONSULTA */
let cepController = null;
let ultimoCepConsultado = "";
let cepEmConsulta = false;
let cepNaoEncontrado = false;

/* MENSAGENS DO CEP */
function exibirMensagemCep(mensagem, tipo = "") {
    cepMessage.textContent = mensagem;
    cepMessage.className = "cep-message";

    if (tipo) {
        cepMessage.classList.add(tipo);
    }
}

/* LIMPAR ENDEREÇO */
function limparEndereco() {
    addressInput.value = "";
    numberInput.value = "";
    complementInput.value = "";
    neighborhoodInput.value = "";
    cityInput.value = "";
    stateInput.value = "";
}

/* PREENCHER ENDEREÇO */
function preencherEndereco(dados) {
    addressInput.value = dados.logradouro || "";
    neighborhoodInput.value = dados.bairro || "";
    cityInput.value = dados.localidade || "";
    stateInput.value = dados.uf || "";
}

/* CONSULTAR API VIACEP */
async function consultarCep(cep) {
    // Validar o formato do CEP
    if (!/^\d{8}$/.test(cep)) {
        return;
    }

    // Evitar consultas repetidas
    if (cep === ultimoCepConsultado) {
        return;
    }

    // Cancelar uma consulta anterior
    if (cepController) {
        cepController.abort();
    }

    const controller = new AbortController();
    cepController = controller;
    cepEmConsulta = true;
    cepNaoEncontrado = false;
    confirmOrderButton.disabled = true;
    let tempoEsgotado = false;

    // Limite de 8 segundos para a consulta
    const timeout = setTimeout(() => {
        tempoEsgotado = true;
        controller.abort();
    }, 8000);

    exibirMensagemCep("Buscando endereço...", "loading");

    try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal });

        if (!response.ok) {
            throw new Error("Falha na consulta do CEP.");
        }

        const dados = await response.json();

        // Ignorar respostas de consultas antigas
        if (cepController !== controller) {
            return;
        }

        // Verificar se o CEP existe
        if (dados.erro === true || dados.erro === "true") {
            cepNaoEncontrado = true;
            exibirMensagemCep("CEP não encontrado. Verifique o número informado.", "error");

            return;
        }

        // Preencher os campos do endereço
        preencherEndereco(dados);
        ultimoCepConsultado = cep;

        // Verificar se existem campos incompletos
        if (!dados.logradouro || !dados.bairro) {
            exibirMensagemCep("CEP localizado. Complete os campos restantes.", "warning");
        } else {
            exibirMensagemCep("Endereço localizado com sucesso!", "success");
        }

        // Direcionar o cursor para o campo adequado, desde que o cliente ainda esteja no CEP
        if (document.activeElement === cepInput) {
            if (!addressInput.value) {
                addressInput.focus();
            } else if (!neighborhoodInput.value) {
                neighborhoodInput.focus();
            } else {
                numberInput.focus();
            }
        }
    } catch (erro) {
        // Ignorar consultas que foram substituídas
        if (cepController !== controller) {
            return;
        }

        if (erro.name === "AbortError" && !tempoEsgotado) {
            return;
        }

        console.error("Erro ao consultar ViaCEP:", erro);
        exibirMensagemCep("Não foi possível consultar o CEP. Preencha o endereço manualmente.", "warning");
    } finally {
        clearTimeout(timeout);

        // Finalizar apenas a consulta atual
        if (cepController === controller) {
            cepController = null;
            cepEmConsulta = false;
            confirmOrderButton.disabled = pedidoConfirmado || obterItensCarrinho().length === 0;
        }
    }
}

/* EVENTO E MÁSCARA DO CEP */
let cepAnterior = cepInput.value.replace(/\D/g, "");

cepInput.addEventListener("input", () => {
    // Remover caracteres não numéricos
    const cep = cepInput.value.replace(/\D/g, "").slice(0, 8);

    // Aplicar a máscara
    cepInput.value = cep.replace(/^(\d{5})(\d{1,3})$/, "$1-$2");

    // Verificar se o CEP realmente mudou
    if (cep !== cepAnterior) {
        cepAnterior = cep;

        // Cancelar consultas anteriores
        if (cepController) {
            cepController.abort();
            cepController = null;
        }

        cepEmConsulta = false;
        cepNaoEncontrado = false;
        ultimoCepConsultado = "";
        limparEndereco();
        exibirMensagemCep("");
        confirmOrderButton.disabled = pedidoConfirmado || obterItensCarrinho().length === 0;
    }

    // Consultar somente quando possuir 8 dígitos
    if (cep.length === 8 && !cepEmConsulta) {
        consultarCep(cep);
    }
});

/* CONSULTA AO SAIR DO CAMPO */
cepInput.addEventListener("blur", () => {
    const cep = cepInput.value.replace(/\D/g, "");

    if (cep.length === 0) {
        return;
    }

    if (cep.length !== 8) {
        exibirMensagemCep("Informe um CEP com 8 dígitos.", "error");
        return;
    }

    if (!cepEmConsulta && !cepNaoEncontrado && cep !== ultimoCepConsultado) {
        consultarCep(cep);
    }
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

    if (cepEmConsulta) {
        return "Aguarde a conclusão da consulta do CEP.";
    }

    if (cepNaoEncontrado) {
        return "O CEP informado não foi encontrado. Verifique o endereço.";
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
