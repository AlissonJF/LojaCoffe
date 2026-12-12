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

function atualizarStatusProduto(item, produto) {
    item.querySelector(".admin-stock-current").textContent = "Estoque: " + produto.estoque;
    const badge = item.querySelector(".admin-stock-badge");
    const visivel = produto.ativo && produto.categoria_ativa;
    badge.textContent = !visivel ? "Fora da loja" : produto.estoque > 0 ? "Disponível" : "Sem estoque";
    badge.classList.toggle("admin-badge-active", visivel && produto.estoque > 0);
}

function prepararAcoesProduto(item, produto, token) {
    const formulario = item.querySelector(".admin-stock-form");
    const campo = formulario.elements.estoque;
    const botaoSalvar = formulario.querySelector('button[type="submit"]');
    const retirar = item.querySelector(".admin-remove-product");
    const feedback = item.querySelector(".admin-product-feedback");
    let ocupado = false;

    function atualizarControles() {
        campo.disabled = retirar.disabled = ocupado;
        const quantidade = campo.valueAsNumber;
        const valido = campo.validity.valid;
        botaoSalvar.disabled = ocupado || !valido || quantidade === produto.estoque;
        formulario.querySelector('[data-passo="-1"]').disabled = ocupado || !valido || quantidade <= 0;
        formulario.querySelector('[data-passo="1"]').disabled = ocupado || !valido || quantidade >= Number(campo.max);
    }

    campo.addEventListener("input", atualizarControles);
    formulario.querySelectorAll("[data-passo]").forEach(botao => {
        botao.addEventListener("click", () => {
            campo.valueAsNumber += Number(botao.dataset.passo);
            atualizarControles();
        });
    });

    formulario.addEventListener("submit", async event => {
        event.preventDefault();
        if (botaoSalvar.disabled) {
            return;
        }

        ocupado = true;
        atualizarControles();
        feedback.textContent = "";

        try {
            const resultado = await requisitarAPI("produtos/estoque.php", {
                metodo: "PATCH", token,
                dados: { id: produto.id, estoque: campo.valueAsNumber, estoque_anterior: produto.estoque }
            });
            produto.estoque = resultado.estoque;
            atualizarStatusProduto(item, produto);
            feedback.textContent = "Estoque atualizado.";
        } catch (erro) {
            if (erro.status === 409 && Number.isInteger(erro.dados?.estoque)) {
                produto.estoque = erro.dados.estoque;
                campo.value = String(produto.estoque);
                atualizarStatusProduto(item, produto);
            }
            feedback.textContent = mensagemErroAPI(erro);
        } finally {
            ocupado = false;
            atualizarControles();
        }
    });

    retirar.addEventListener("click", async () => {
        if (!confirm("Retirar “" + produto.nome + "” da loja? O histórico de pedidos será preservado.")) {
            return;
        }

        ocupado = true;
        atualizarControles();
        feedback.textContent = "";

        try {
            await requisitarAPI("produtos/desativar.php", {
                metodo: "PATCH", token, dados: { id: produto.id }
            });
            produto.ativo = false;
            atualizarStatusProduto(item, produto);
            item.querySelector(".admin-product-actions").remove();
            feedback.textContent = "Produto retirado da loja.";
            item.querySelector("h3").focus();
        } catch (erro) {
            feedback.textContent = mensagemErroAPI(erro);
            ocupado = false;
            atualizarControles();
        }
    });

    atualizarControles();
}

async function carregarListaAdminProdutos(token) {
    const dados = await requisitarAPI("produtos/listar.php?admin=1&ordenacao=name-asc");
    document.getElementById("empty-products").hidden = dados.total !== 0;
    document.getElementById("products-count").textContent = dados.total + (dados.total === 1 ? " produto" : " produtos");

    listaAdminProdutos.replaceChildren(...dados.produtos.map(produto => {
        const item = document.createElement("li");
        item.className = "admin-row admin-product";
        const imagem = produto.imagem
            ? `<img src="../assets/images/${encodeURIComponent(produto.imagem)}" alt="" loading="lazy" width="64" height="64">`
            : "";

        item.innerHTML = `
            <div class="admin-product-info">
                <div class="admin-thumb">${imagem}</div>
                <div>
                    <h3 tabindex="-1">${escaparHTML(produto.nome)}</h3>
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
                <span class="admin-stock-current"></span>
                <span class="admin-badge admin-stock-badge"></span>
            </div>
            ${produto.ativo ? `
                <div class="admin-product-actions">
                    <form class="admin-stock-form" method="post">
                        <label for="estoque-${produto.id}">Novo estoque</label>
                        <div class="admin-stock-input">
                            <button type="button" class="admin-button" data-passo="-1" aria-label="Diminuir estoque">−</button>
                            <input id="estoque-${produto.id}" name="estoque" type="number" inputmode="numeric"
                                value="${produto.estoque}" min="0" max="4294967295" step="1" required>
                            <button type="button" class="admin-button" data-passo="1" aria-label="Aumentar estoque">+</button>
                        </div>
                        <button type="submit" class="admin-button">Salvar estoque</button>
                    </form>
                    <button type="button" class="admin-button admin-danger admin-remove-product">Retirar da loja</button>
                </div>
                <p class="admin-product-feedback" role="status"></p>` : ""}`;

        item.querySelector("img")?.addEventListener("error", event => event.currentTarget.remove());
        atualizarStatusProduto(item, produto);

        if (produto.ativo) {
            prepararAcoesProduto(item, produto, token);
        }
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
            await carregarListaAdminProdutos(token);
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

    const [lista, categorias] = await Promise.allSettled([
        carregarListaAdminProdutos(sessao.csrf_token), preencherCategoriasProduto()
    ]);
    const falhas = [lista, categorias].filter(resultado => resultado.status === "rejected");

    if (falhas.length) {
        mensagemAdmin.textContent = falhas.map(resultado => mensagemErroAPI(resultado.reason)).join(" ");
    } else if (!botaoNovoProduto.disabled) {
        mensagemAdmin.textContent = "";
    }
}));
