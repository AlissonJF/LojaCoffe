/* PRODUTOS EM DESTAQUE */
document.addEventListener("DOMContentLoaded", async () => {
    const listaDestaques = document.getElementById("featured-products");
    listaDestaques.addEventListener("click", adicionarProdutoPeloBotao);

    try {
        await carregarProdutos();
        const destaques = produtos.filter(produto => produto.destaque);
        const cards = destaques.map(produto => criarCardProduto(produto, "assets/images"));
        listaDestaques.replaceChildren(...cards);

        if (cards.length === 0) {
            listaDestaques.textContent = "Nenhum produto em destaque.";
        }
    } catch (erro) {
        listaDestaques.textContent = mensagemErroAPI(erro);
    }
});
