/* ELEMENTOS DA PÁGINA */
const productList = document.getElementById("product-list");
const productCount = document.getElementById("product-count");
const searchInput = document.getElementById("search-products");
const sortSelect = document.getElementById("sort-products");
const filterButtons = document.querySelectorAll(".filter-btn");
let categoriaAtual = "todos";

/* FORMATAÇÃO DE PREÇOS */
function formatarPreco(valor)
{
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/* RENDERIZAR PRODUTOS */
function renderizarProdutos(lista)
{
    productList.innerHTML = "";
    productCount.textContent = `Exibindo ${lista.length} ${lista.length === 1 ? "produto" : "produtos"}`;

    if (lista.length === 0) {
        productList.innerHTML = `
            <div class="empty-products">
                <h3>Nenhum produto encontrado.</h3>
                <p>Tente pesquisar outro nome ou selecionar uma categoria diferente.</p>
            </div>`;
        
        return;
    }

    lista.forEach(produto => {
        const disponivel = produto.estoque > 0;
        const card = document.createElement("article");
        card.classList.add("product-card");
        card.innerHTML = `
            <div class="product-image">
                <img src="../assets/images/${produto.imagem}" alt="${produto.nome}" loading="lazy">
                ${produto.destaque ? `<span class="product-tag">${produto.destaque}</span>` : ''}
            </div>
            <div class="product-info">
                <span class="product-category">
                    ${produto.categoriaNome}
                </span>
                <h3>${produto.nome}</h3>
                <p>${produto.descricao}</p>
                <span class="product-stock ${disponivel ? "" : "out-of-stock"}">
                    ${disponivel ? `${produto.estoque} unidades disponíveis` : "Produto indisponível"}
                </span>
                <div class="product-footer">
                    <strong>${formatarPreco(produto.preco)}</strong>
                    <button type="button" class="btn-add-cart" data-id="${produto.id}" ${disponivel ? "" : "disabled"}>
                        ${disponivel ? "Adicionar" : "Esgotado"}
                    </button>
                </div>
            </div>`;
        
        productList.appendChild(card);
    });
}

/* FILTRAR PRODUTOS */
function normalizarTexto(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}


function filtrarProdutos() {
    const pesquisa = normalizarTexto(searchInput.value.trim());
    const ordenacao = sortSelect.value;
    let resultado = [...produtos];

    // Filtrar por categoria
    if (categoriaAtual !== "todos") {
        resultado = resultado.filter(produto =>
            produto.categoria === categoriaAtual
        );
    }

    // Filtrar pelo nome
    if (pesquisa !== "") {
        resultado = resultado.filter(produto =>
            normalizarTexto(produto.nome).includes(pesquisa)
        );
    }

    // Ordenar produtos
    switch (ordenacao) {
        case "price-asc":
            resultado.sort((a, b) => a.preco - b.preco);
            break;
        case "price-desc":
            resultado.sort((a, b) => b.preco - a.preco);
            break;
        case "name-asc":
            resultado.sort((a, b) =>
                a.nome.localeCompare(b.nome, "pt-BR")
            );
            break;
    }

    renderizarProdutos(resultado);
}

/* EVENTOS */
function atualizarFiltroAtivo() {
    filterButtons.forEach(button => {
        const ativo = button.dataset.category === categoriaAtual;
        button.classList.toggle("active", ativo);
        button.setAttribute("aria-pressed", String(ativo));
    });
}

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        categoriaAtual = button.dataset.category;
        atualizarFiltroAtivo();
        filtrarProdutos();
    });
});

searchInput.addEventListener("input", filtrarProdutos);
sortSelect.addEventListener("change", filtrarProdutos);

/* CATEGORIA RECEBIDA PELA URL */
function carregarCategoriaURL() {
    const parametros = new URLSearchParams(window.location.search);
    const categoria = parametros.get("categoria");
    const categoriasValidas = ["todos", "graos", "moidos", "acessorios"];

    if (categoriasValidas.includes(categoria)) {
        categoriaAtual = categoria;
    }

    atualizarFiltroAtivo();
}

/* INICIALIZAÇÃO */
carregarCategoriaURL();
filtrarProdutos();

/* ADICIONAR AO CARRINHO */
productList.addEventListener("click", event => {
    const button = event.target.closest(".btn-add-cart");

    if (!button || button.disabled) {
        return;
    }

    const produtoId = Number(button.dataset.id);
    const adicionado = adicionarAoCarrinho(produtoId);

    if (!adicionado) {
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
});
