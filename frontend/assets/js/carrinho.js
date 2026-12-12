/* CONFIGURAÇÕES DO CARRINHO */
const CARRINHO_KEY = "coffee_house_carrinho";

/* RECUPERAR CARRINHO */
function obterCarrinho()
{
    try {
        const dados = JSON.parse(localStorage.getItem(CARRINHO_KEY));
        return Array.isArray(dados) ? dados : [];
    } catch {
        return [];
    }
}

/* SALVAR CARRINHO */
function salvarCarrinho(carrinho)
{
    localStorage.setItem(CARRINHO_KEY, JSON.stringify(carrinho));
    atualizarContadorCarrinho();
}

/* ADICIONAR PRODUTO */
function adicionarAoCarrinho(produtoId) {
    const produto = produtos.find(
        item => item.id === Number(produtoId)
    );

    if (!produto || produto.estoque <= 0) {
        return false;
    }

    const carrinho = obterCarrinho();
    const itemExistente = carrinho.find(item => item.id === produto.id);

    if (itemExistente) {
        if (itemExistente.quantidade >= produto.estoque) {
            return false;
        }

        itemExistente.quantidade++;
    } else {
        carrinho.push({ id: produto.id, quantidade: 1 });
    }

    salvarCarrinho(carrinho);
    return true;
}

/* REMOVER PRODUTO */
function removerDoCarrinho(produtoId) {
    const carrinho = obterCarrinho().filter(item => item.id !== Number(produtoId));
    salvarCarrinho(carrinho);
}

/* ALTERAR QUANTIDADE */
function alterarQuantidade(produtoId, quantidade) {
    produtoId = Number(produtoId);
    quantidade = Number(quantidade);
    const carrinho = obterCarrinho();
    const item = carrinho.find(item => item.id === produtoId);
    const produto = produtos.find(produto => produto.id === produtoId);

    if (!item || !produto) {
        return false;
    }

    if (!Number.isInteger(quantidade) || quantidade < 1 ||
        (quantidade > produto.estoque && quantidade >= item.quantidade)) {
        return false;
    }

    item.quantidade = quantidade;
    salvarCarrinho(carrinho);

    return true;
}

/* LIMPAR CARRINHO */
function limparCarrinho() {
    salvarCarrinho([]);
}

/* CONTADOR DO CARRINHO */
function atualizarContadorCarrinho() {
    const contador = document.getElementById("cart-count");

    if (!contador) {
        return;
    }

    const carrinho = obterCarrinho();
    const quantidadeTotal = carrinho.reduce((total, item) => total + item.quantidade,0);

    contador.textContent = quantidadeTotal;
}

/* DETALHES DO CARRINHO */
function obterItensCarrinho() {
    return obterCarrinho().map(item => {
        const produto = produtos.find(
            produto => produto.id === item.id
        );

        if (!produto) {
            return {
                id: item.id,
                nome: "Produto indisponível",
                categoriaNome: "",
                quantidade: item.quantidade,
                preco: 0,
                estoque: 0,
                subtotal: 0,
                indisponivel: true
            };
        }

        return {...produto, quantidade: item.quantidade, subtotal: (Math.round(produto.preco * 100) * item.quantidade) / 100};
    });
}

/* CALCULAR TOTAIS */
function calcularTotaisCarrinho() {
    const itens = obterItensCarrinho();
    const subtotalCentavos = itens.reduce(
        (total, item) =>
            total + Math.round(item.subtotal * 100),
        0
    );

    const freteCentavos = subtotalCentavos === 0 || subtotalCentavos >= 19900 ? 0 : 1500;

    return { subtotal: subtotalCentavos / 100, frete: freteCentavos / 100, total: (subtotalCentavos + freteCentavos) / 100 };
}

/* INICIALIZAÇÃO */
document.addEventListener("DOMContentLoaded", () => {
    atualizarContadorCarrinho();
});

window.addEventListener("storage", event => {
    if (event.key === CARRINHO_KEY || event.key === null) {
        atualizarContadorCarrinho();
    }
});
