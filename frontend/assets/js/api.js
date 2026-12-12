async function requisitarAPI(rota, { metodo = "GET", dados, token } = {}) {
    const headers = { Accept: "application/json" };

    if (dados !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers["X-CSRF-Token"] = token;
    }

    const resposta = await fetch(`/api/${rota}`, {
        method: metodo,
        credentials: "same-origin",
        headers,
        body: dados === undefined ? undefined : JSON.stringify(dados)
    }).catch(() => {
        throw new Error("Não foi possível acessar a API. Tente novamente.");
    });

    const resultado = await resposta.json().catch(() => null);

    if (!resposta.ok || !resultado?.sucesso) {
        const erro = new Error(resultado?.mensagem || "Não foi possível concluir a solicitação.");
        erro.status = resposta.status;
        erro.campos = resultado?.erros;
        erro.dados = resultado?.dados;
        throw erro;
    }

    return resultado.dados;
}

function mensagemErroAPI(erro) {
    return Object.values(erro.campos ?? {}).flat().join(" ") || erro.message;
}

function escaparHTML(valor) {
    const elemento = document.createElement("div");
    elemento.textContent = String(valor ?? "");
    return elemento.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

let consultaSessao;

function consultarSessao() {
    consultaSessao ??= requisitarAPI("auth/sessao.php").catch(erro => {
        consultaSessao = undefined;
        throw erro;
    });

    return consultaSessao;
}

function destinoAposLogin(usuario) {
    if (usuario?.tipo === "admin") {
        return "admin.html";
    }

    const destino = new URLSearchParams(window.location.search).get("retorno");
    return ["checkout.html", "pedidos.html"].includes(destino) ? destino : "produtos.html";
}

function mostrarNomeNoCabecalho(linkConta, nome) {
    const menu = document.createElement("details");
    menu.className = "header-account";
    const identificacao = document.createElement("summary");
    identificacao.textContent = nome.trim().split(/\s+/).slice(0, 2).join(" ");
    const acoes = document.createElement("div");
    acoes.className = "header-account-actions";
    const pedidos = document.createElement("a");
    pedidos.href = new URL("pedidos.html", linkConta.href).href;
    pedidos.textContent = "Meus pedidos";

    linkConta.before(menu);
    acoes.append(pedidos, linkConta);
    menu.append(identificacao, acoes);

    document.addEventListener("click", event => {
        if (!menu.contains(event.target)) {
            menu.open = false;
        }
    });

    menu.addEventListener("keydown", event => {
        if (event.key === "Escape" && menu.open) {
            menu.open = false;
            identificacao.focus();
        }
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const linkConta = document.querySelector("header a[href$='login.html']");
    if (!linkConta) {
        return;
    }

    try {
        const sessao = await consultarSessao();
        if (!sessao.autenticado) {
            return;
        }

        const paginaSenha = new URL("trocar-senha.html", linkConta.href);
        const paginaAdmin = new URL("admin.html", linkConta.href);

        if (sessao.usuario.troca_senha_obrigatoria && window.location.pathname !== paginaSenha.pathname) {
            paginaSenha.search = window.location.search;
            window.location.replace(paginaSenha.href);
            return;
        }

        if (sessao.usuario.tipo === "cliente" && document.getElementById("cart-count")) {
            mostrarNomeNoCabecalho(linkConta, sessao.usuario.nome);
        }

        if (sessao.usuario.tipo === "admin" && !sessao.usuario.troca_senha_obrigatoria &&
            !document.body.classList.contains("admin-page")) {
            const linkAdmin = document.createElement("a");
            linkAdmin.href = paginaAdmin.href;
            linkAdmin.textContent = "Administração";
            linkConta.before(linkAdmin);
        }

        linkConta.textContent = "Sair";
        linkConta.href = "#sair";
        linkConta.removeAttribute("aria-current");
        linkConta.addEventListener("click", async event => {
            event.preventDefault();

            try {
                await requisitarAPI("auth/logout.php", { metodo: "POST", token: sessao.csrf_token });
                window.location.reload();
            } catch (erro) {
                if (erro.status === 401) {
                    window.location.reload();
                    return;
                }

                alert(mensagemErroAPI(erro));
            }
        });
    } catch {
        // O link de login continua disponível se a sessão estiver indisponível.
    }
});
