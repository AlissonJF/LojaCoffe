const painelAdmin = document.getElementById("admin-panel");
const mensagemAdmin = document.getElementById("admin-message");
const listaUsuarios = document.getElementById("admin-users");
const avisoSenha = document.getElementById("temporary-password");
const campoSenha = document.getElementById("temporary-value");

function ocultarSenhaTemporaria() {
    campoSenha.value = "";
    avisoSenha.hidden = true;
}

document.getElementById("hide-temporary")?.addEventListener("click", ocultarSenhaTemporaria);

function atualizarTotalClientes(quantidade) {
    document.getElementById("empty-users").hidden = quantidade !== 0;
    document.getElementById("users-count").textContent = quantidade + (quantidade === 1 ? " cliente" : " clientes");
}

function renderizarUsuarios(usuarios, token) {
    atualizarTotalClientes(usuarios.length);

    listaUsuarios.replaceChildren(...usuarios.map(usuario => {
        const item = document.createElement("li");
        item.className = "admin-row";

        const dados = document.createElement("div");
        const nome = document.createElement("h3");
        const email = document.createElement("p");
        const status = document.createElement("span");
        status.className = usuario.ativo && !usuario.troca_pendente ? "admin-badge admin-badge-active" : "admin-badge";
        nome.textContent = usuario.nome;
        email.textContent = usuario.email;
        status.textContent = !usuario.ativo ? "Conta inativa" :
            usuario.troca_pendente ? "Troca de senha pendente" : "Conta ativa";
        dados.append(nome, email, status);

        const acoes = document.createElement("div");
        acoes.className = "admin-actions";

        const redefinir = document.createElement("button");
        redefinir.type = "button";
        redefinir.className = "admin-button";
        redefinir.textContent = "Gerar senha temporária";
        redefinir.disabled = !usuario.ativo;

        const excluir = document.createElement("button");
        excluir.type = "button";
        excluir.className = "admin-button admin-danger";
        excluir.textContent = "Excluir conta";

        redefinir.addEventListener("click", async () => {
            if (!confirm("Gerar uma senha temporária para " + usuario.email + "? A senha atual e as sessões desse cliente serão invalidadas.")) {
                return;
            }

            ocultarSenhaTemporaria();
            mensagemAdmin.textContent = "";
            redefinir.disabled = excluir.disabled = true;

            try {
                const dados = await requisitarAPI("usuarios/redefinir-senha.php", {
                    metodo: "POST", token, dados: { id: usuario.id }
                });
                status.textContent = "Troca de senha pendente";
                status.className = "admin-badge";
                document.getElementById("temporary-label").textContent = "Senha temporária de " + usuario.email;
                campoSenha.value = dados.senha_temporaria;
                avisoSenha.hidden = false;
                campoSenha.focus();
                campoSenha.select();
            } catch (erro) {
                mensagemAdmin.textContent = mensagemErroAPI(erro);
            } finally {
                redefinir.disabled = excluir.disabled = false;
            }
        });

        excluir.addEventListener("click", async () => {
            if (!confirm("Excluir a conta " + usuario.email + "? O acesso e os dados do perfil serão removidos. Os pedidos existentes serão preservados.")) {
                return;
            }

            ocultarSenhaTemporaria();
            mensagemAdmin.textContent = "";
            redefinir.disabled = excluir.disabled = true;

            try {
                await requisitarAPI("usuarios/excluir.php", {
                    metodo: "DELETE", token, dados: { id: usuario.id }
                });
                item.remove();
                atualizarTotalClientes(listaUsuarios.children.length);
                document.getElementById("admin-area-title").focus();
                mensagemAdmin.textContent = "Conta excluída com sucesso.";
            } catch (erro) {
                mensagemAdmin.textContent = mensagemErroAPI(erro);
                excluir.disabled = false;
                redefinir.disabled = !usuario.ativo;
            }
        });

        acoes.append(redefinir, excluir);
        item.append(dados, acoes);
        return item;
    }));
}

async function iniciarPainelAdmin(carregarArea) {
    try {
        const sessao = await consultarSessao();

        if (!sessao.autenticado) {
            window.location.replace("login.html");
            return;
        }

        if (sessao.usuario.troca_senha_obrigatoria) {
            window.location.replace("trocar-senha.html");
            return;
        }

        if (sessao.usuario.tipo !== "admin") {
            mensagemAdmin.textContent = "Esta página é restrita a administradores.";
            return;
        }

        document.getElementById("admin-account").textContent = sessao.usuario.email;
        mensagemAdmin.textContent = "";
        painelAdmin.hidden = false;
        await carregarArea(sessao);
    } catch (erro) {
        mensagemAdmin.textContent = mensagemErroAPI(erro);
    }
}

if (listaUsuarios) {
    document.addEventListener("DOMContentLoaded", () => iniciarPainelAdmin(async sessao => {
        mensagemAdmin.textContent = "Carregando clientes...";
        const usuarios = await requisitarAPI("usuarios/listar.php");
        renderizarUsuarios(usuarios, sessao.csrf_token);
        mensagemAdmin.textContent = "";
    }));
}
