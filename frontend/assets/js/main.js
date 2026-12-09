/* PRODUTOS EM DESTAQUE */
document.addEventListener("DOMContentLoaded", () => {
    const buttons = document.querySelectorAll(".featured-products .btn-add-cart");

    buttons.forEach(button => {
        button.addEventListener("click", () => {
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
    });
});
