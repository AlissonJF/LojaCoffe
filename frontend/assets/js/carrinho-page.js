/* ELEMENTOS DA PÁGINA */
const cartItems = document.getElementById("cart-items");
const cartProductCount = document.getElementById("cart-product-count");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartShipping = document.getElementById("cart-shipping");
const cartTotal = document.getElementById("cart-total");
const clearCartButton = document.getElementById("clear-cart");
const checkoutButton = document.getElementById("checkout-button");
const shippingProgress = document.getElementById("shipping-progress");
const shippingMessage = document.getElementById("shipping-message");
let carrinhoPronto = false;

/* RENDERIZAR CARRINHO */
function renderizarCarrinho() {
    const itens = obterItensCarrinho();
    cartItems.innerHTML = "";
    cartProductCount.textContent = itens.length;
    clearCartButton.disabled = itens.length === 0;
    checkoutButton.disabled = itens.length === 0 || itens.some(item => item.quantidade > item.estoque);

    if (itens.length === 0) {
        renderizarCarrinhoVazio();
        atualizarResumoCarrinho();
        return;
    }

    itens.forEach(item => {
        const card = document.createElement("article");
        card.classList.add("cart-item");

        card.innerHTML = `
            <div class="cart-item-image">
                ${gerarImagemProduto(item, "../assets/images")}
            </div>
            <div class="cart-item-info">
                <span class="cart-item-category">
                    ${escaparHTML(item.categoriaNome)}
                </span>
                <h3>${escaparHTML(item.nome)}</h3>
                <span class="cart-item-price">
                    ${item.indisponivel ? "Remova este item para continuar." : `${formatarPreco(item.preco)} / unidade`}
                </span>
                ${!item.indisponivel && item.quantidade > item.estoque ? `<p>Estoque disponível: ${item.estoque}</p>` : ""}
            </div>
            <div class="cart-item-actions">
                <strong class="cart-item-subtotal">
                    ${formatarPreco(item.subtotal)}
                </strong>
                <div class="quantity-control">
                    <button type="button" class="quantity-btn" data-action="decrease" data-id="${item.id}" aria-label="Diminuir quantidade de ${escaparHTML(item.nome)}" ${item.indisponivel || item.quantidade <= 1 ? "disabled" : ""}>
                        &minus;
                    </button>

                    <span class="quantity-value">
                        ${item.quantidade}
                    </span>

                    <button type="button" class="quantity-btn" data-action="increase" data-id="${item.id}" aria-label="Aumentar quantidade de ${escaparHTML(item.nome)}" ${item.quantidade >= item.estoque ? "disabled" : ""} > + </button>
                </div>
                <button type="button" class="btn-remove-item" data-action="remove" data-id="${item.id}">
                    Remover
                </button>
            </div>
        `;

        cartItems.appendChild(card);
    });

    atualizarResumoCarrinho();
}

/* CARRINHO VAZIO */
function renderizarCarrinhoVazio() {
    cartItems.innerHTML = `
        <div class="empty-cart">
            <svg class="empty-cart-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 7h12l2 14H4L6 7z"></path>
                <path d="M9 9V6a3 3 0 0 1 6 0v3"></path>
            </svg>
            <h3>Seu carrinho está vazio</h3>
            <p>
                Explore nossa seleção de cafés especiais
                e encontre seus produtos favoritos.
            </p>
            <a href="produtos.html" class="btn-primary">
                Explorar produtos
            </a>
        </div>`;
}

/* ATUALIZAR RESUMO */
function atualizarResumoCarrinho() {
    const totais = calcularTotaisCarrinho();
    cartSubtotal.textContent = formatarPreco(totais.subtotal);
    cartShipping.textContent = totais.frete === 0 && totais.subtotal > 0 ? "Grátis" : formatarPreco(totais.frete);
    cartTotal.textContent = formatarPreco(totais.total);
    atualizarProgressoFrete(totais.subtotal);
}

/* PROGRESSO DO FRETE GRÁTIS */
function atualizarProgressoFrete(subtotal) {
    const limiteFreteGratis = 199;
    const progresso = Math.min((subtotal / limiteFreteGratis) * 100, 100);

    shippingProgress.style.width = `${progresso}%`;
    shippingProgress.classList.toggle("completed", subtotal >= limiteFreteGratis);

    if (subtotal === 0) {
        shippingMessage.textContent = "Frete grátis em compras a partir de R$ 199,00.";
        return;
    }

    if (subtotal >= limiteFreteGratis) {
        shippingMessage.textContent = "Parabéns! Você ganhou frete grátis.";
        return;
    }

    const valorRestante = limiteFreteGratis - subtotal;
    shippingMessage.textContent = `Faltam ${formatarPreco(valorRestante)} para ganhar frete grátis.`;
}

/* EVENTOS DOS PRODUTOS */
cartItems.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button || button.disabled) {
        return;
    }

    const produtoId = Number(button.dataset.id);
    const acao = button.dataset.action;
    const item = obterItensCarrinho().find(
        produto => produto.id === produtoId
    );

    if (!item) {
        return;
    }

    switch (acao) {
        case "increase":
            alterarQuantidade(produtoId,item.quantidade + 1);
            break;
        case "decrease":
            alterarQuantidade(produtoId,item.quantidade - 1);
            break;
        case "remove":
            removerDoCarrinho(produtoId);
            break;
        default:
            return;
    }

    renderizarCarrinho();
});

/* LIMPAR CARRINHO */
clearCartButton.addEventListener("click", () => {
    const confirmar = confirm(
        "Deseja remover todos os produtos do carrinho?"
    );

    if (!confirmar) {
        return;
    }

    limparCarrinho();
    renderizarCarrinho();
});

/* FINALIZAR COMPRA */
checkoutButton.addEventListener("click", () => {
    const itens = obterItensCarrinho();

    if (itens.length === 0) {
        return;
    }

    window.location.href = "checkout.html";
});

/* INICIALIZAÇÃO */
clearCartButton.disabled = true;
checkoutButton.disabled = true;
cartItems.textContent = "Carregando carrinho...";

document.addEventListener("DOMContentLoaded", async () => {
    try {
        await carregarProdutos();
        carrinhoPronto = true;
        renderizarCarrinho();
    } catch (erro) {
        cartItems.textContent = mensagemErroAPI(erro);
    }
});

/* SINCRONIZAÇÃO ENTRE ABAS */
window.addEventListener("storage", event => {
    if (carrinhoPronto && (event.key === CARRINHO_KEY || event.key === null)) {
        renderizarCarrinho();
    }
});
