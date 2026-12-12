/* ELEMENTOS DA PÁGINA */
const productList = document.getElementById("product-list");
const productCount = document.getElementById("product-count");
const searchInput = document.getElementById("search-products");
const sortSelect = document.getElementById("sort-products");
const catalogFilters = document.querySelector(".catalog-filters");
let categoriaAtual = "todos";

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

    productList.append(...lista.map(produto => criarCardProduto(produto, "../assets/images", true)));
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
    catalogFilters.querySelectorAll(".filter-btn").forEach(button => {
        const ativo = button.dataset.category === categoriaAtual;
        button.classList.toggle("active", ativo);
        button.setAttribute("aria-pressed", String(ativo));
    });
}

catalogFilters.addEventListener("click", event => {
    const button = event.target.closest(".filter-btn");
    if (!button || searchInput.disabled) {
        return;
    }

    categoriaAtual = button.dataset.category;
    atualizarFiltroAtivo();
    filtrarProdutos();
});

searchInput.addEventListener("input", filtrarProdutos);
sortSelect.addEventListener("change", filtrarProdutos);

/* CATEGORIA RECEBIDA PELA URL */
function carregarCategoriaURL(categorias) {
    const parametros = new URLSearchParams(window.location.search);
    const categoria = parametros.get("categoria");
    if (categorias.some(item => item.slug === categoria)) {
        categoriaAtual = categoria;
    }

    atualizarFiltroAtivo();
}

/* INICIALIZAÇÃO */
productList.addEventListener("click", adicionarProdutoPeloBotao);
searchInput.disabled = true;
sortSelect.disabled = true;

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const [categorias] = await Promise.all([carregarCategorias(), carregarProdutos()]);

        categorias.forEach(categoria => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "filter-btn";
            button.dataset.category = categoria.slug;
            button.textContent = categoria.nome;
            catalogFilters.appendChild(button);
        });

        carregarCategoriaURL(categorias);
        filtrarProdutos();
        searchInput.disabled = false;
        sortSelect.disabled = false;
    } catch (erro) {
        productCount.textContent = mensagemErroAPI(erro);
    }
});
