const listaAdminProdutos = document.getElementById("admin-products");
const formularioProduto = document.getElementById("admin-product-form");
const cadastroProduto = document.getElementById("product-registration");
const botaoNovoProduto = document.getElementById("open-product-form");
const botaoCancelarProduto = document.getElementById("close-product-form");
const botaoSalvarProduto = formularioProduto.querySelector('button[type="submit"]');
const erroProduto = document.getElementById("product-form-message");
const categoriaProduto = formularioProduto.elements.categoria_id;
const moedaProduto = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function alternarCadastroProduto(aberto) {
    cadastroProduto.hidden = !aberto;
    botaoNovoProduto.setAttribute("aria-expanded", String(aberto));
    erroProduto.hidden = true;

    if (aberto) {
        formularioProduto.elements.nome.focus();
    } else {
        botaoNovoProduto.focus();
    }
}

botaoNovoProduto.addEventListener("click", () => alternarCadastroProduto(cadastroProduto.hidden));
botaoCancelarProduto.addEventListener("click", () => alternarCadastroProduto(false));

async function carregarListaAdminProdutos() {
    const dados = await requisitarAPI("produtos/listar.php?admin=1&ordenacao=name-asc");
    document.getElementById("empty-products").hidden = dados.total !== 0;
    document.getElementById("products-count").textContent = dados.total + (dados.total === 1 ? " produto" : " produtos");

    listaAdminProdutos.replaceChildren(...dados.produtos.map(produto => {
        const item = document.createElement("li");
        item.className = "admin-row admin-product";
        const visivel = produto.ativo && produto.categoria_ativa;
        const status = !visivel ? "Fora da loja" : produto.estoque > 0 ? "Disponível" : "Sem estoque";
        const imagem = produto.imagem
            ? `<img src="../assets/images/${encodeURIComponent(produto.imagem)}" alt="" loading="lazy" width="64" height="64">`
            : "";

        item.innerHTML = `
            <div class="admin-product-info">
                <div class="admin-thumb">${imagem}</div>
                <div>
                    <h3>${escaparHTML(produto.nome)}</h3>
                    <p>${escaparHTML(produto.categoriaNome)}</p>
                    <details class="admin-product-details">
                        <summary>Detalhes</summary>
                        <p>${escaparHTML(produto.descricao)}</p>
                        ${produto.destaque ? `<p>Destaque: ${escaparHTML(produto.destaque)}</p>` : ""}
                    </details>
                </div>
            </div>
            <div class="admin-product-meta">
                <strong>${moedaProduto.format(produto.preco)}</strong>
                <span>Estoque: ${produto.estoque}</span>
                <span class="admin-badge ${visivel && produto.estoque > 0 ? "admin-badge-active" : ""}">${status}</span>
            </div>`;

        item.querySelector("img")?.addEventListener("error", event => event.currentTarget.remove());
        return item;
    }));
}

async function preencherCategoriasProduto() {
    const categorias = await requisitarAPI("categorias/listar.php");
    categoriaProduto.append(...categorias.map(categoria => new Option(categoria.nome, categoria.id)));
    botaoNovoProduto.disabled = categorias.length === 0;

    if (categorias.length === 0) {
        mensagemAdmin.textContent = "Ative uma categoria para cadastrar produtos.";
    }
}

async function salvarProduto(event, token) {
    event.preventDefault();
    if (botaoSalvarProduto.disabled) {
        return;
    }

    erroProduto.hidden = true;
    mensagemAdmin.textContent = "";
    const dados = Object.fromEntries(new FormData(formularioProduto));
    dados.preco = dados.preco.replace(",", ".");
    botaoNovoProduto.disabled = botaoCancelarProduto.disabled = botaoSalvarProduto.disabled = true;

    try {
        const produto = await requisitarAPI("produtos/cadastrar.php", { metodo: "POST", dados, token });
        formularioProduto.reset();
        botaoNovoProduto.disabled = false;
        alternarCadastroProduto(false);
        mensagemAdmin.textContent = produto.nome + " foi cadastrado.";

        try {
            await carregarListaAdminProdutos();
        } catch {
            mensagemAdmin.textContent += " Recarregue a página para atualizar a lista.";
        }
    } catch (erro) {
        erroProduto.textContent = mensagemErroAPI(erro);
        erroProduto.hidden = false;
    } finally {
        botaoNovoProduto.disabled = botaoCancelarProduto.disabled = botaoSalvarProduto.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", () => iniciarPainelAdmin(async sessao => {
    formularioProduto.addEventListener("submit", event => salvarProduto(event, sessao.csrf_token));
    mensagemAdmin.textContent = "Carregando produtos...";

    const [lista, categorias] = await Promise.allSettled([carregarListaAdminProdutos(), preencherCategoriasProduto()]);
    const falhas = [lista, categorias].filter(resultado => resultado.status === "rejected");

    if (falhas.length) {
        mensagemAdmin.textContent = falhas.map(resultado => mensagemErroAPI(resultado.reason)).join(" ");
    } else if (!botaoNovoProduto.disabled) {
        mensagemAdmin.textContent = "";
    }
}));
