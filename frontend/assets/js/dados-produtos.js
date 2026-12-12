let produtos = [];

async function carregarProdutos() {
    const dados = await requisitarAPI("produtos/listar.php");
    produtos = dados.produtos;
}

function carregarCategorias() {
    return requisitarAPI("categorias/listar.php");
}

function formatarPreco(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function gerarImagemProduto(produto, pastaImagens) {
    if (!produto.imagem) {
        return "";
    }

    return `<img src="${pastaImagens}/${encodeURIComponent(produto.imagem)}" alt="${escaparHTML(produto.nome)}" loading="lazy">`;
}

function criarCardProduto(produto, pastaImagens, mostrarEstoque = false) {
    const disponivel = produto.estoque > 0;
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
        <div class="product-image">
            ${gerarImagemProduto(produto, pastaImagens)}
            ${produto.destaque ? `<span class="product-tag">${escaparHTML(produto.destaque)}</span>` : ""}
        </div>
        <div class="product-info">
            <span class="product-category">${escaparHTML(produto.categoriaNome)}</span>
            <h3>${escaparHTML(produto.nome)}</h3>
            <p>${escaparHTML(produto.descricao)}</p>
            ${mostrarEstoque ? `
                <span class="product-stock ${disponivel ? "" : "out-of-stock"}">
                    ${disponivel ? `${produto.estoque} unidades disponíveis` : "Produto indisponível"}
                </span>` : ""}
            <div class="product-footer">
                <strong>${formatarPreco(produto.preco)}</strong>
                <button type="button" class="btn-add-cart" data-id="${produto.id}" ${disponivel ? "" : "disabled"}>
                    ${disponivel ? "Adicionar" : "Esgotado"}
                </button>
            </div>
        </div>`;

    return card;
}

function adicionarProdutoPeloBotao(event) {
    const button = event.target.closest(".btn-add-cart");
    if (!button || button.disabled) {
        return;
    }

    if (!adicionarAoCarrinho(Number(button.dataset.id))) {
        alert("Limite de estoque atingido.");
        return;
    }

    button.textContent = "Adicionado!";
    button.classList.add("added");
    button.disabled = true;

    setTimeout(() => {
        button.textContent = "Adicionar";
        button.classList.remove("added");
        button.disabled = false;
    }, 1000);
}
