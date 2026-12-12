const formularioSenha = document.getElementById("change-password-form");
const camposSenha = document.getElementById("change-password-fields");
const mensagemSenha = document.getElementById("change-password-message");

function mostrarErroSenha(erro) {
    mensagemSenha.textContent = mensagemErroAPI(erro);
    mensagemSenha.classList.add("error");
    mensagemSenha.hidden = false;
}

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const sessao = await consultarSessao();
        if (!sessao.autenticado) {
            window.location.replace("login.html" + window.location.search);
            return;
        }

        if (!sessao.usuario.troca_senha_obrigatoria) {
            window.location.replace(destinoAposLogin(sessao.usuario));
            return;
        }

        camposSenha.disabled = false;
        formularioSenha.addEventListener("submit", async event => {
            event.preventDefault();
            const senha = document.getElementById("new-password").value;
            const confirmacao = document.getElementById("confirm-new-password").value;
            mensagemSenha.hidden = true;
            camposSenha.disabled = true;

            try {
                const dados = await requisitarAPI("auth/trocar-senha.php", {
                    metodo: "POST",
                    token: sessao.csrf_token,
                    dados: { senha, confirmar_senha: confirmacao }
                });
                window.location.replace(destinoAposLogin(dados.usuario));
            } catch (erro) {
                if (erro.status === 401) {
                    window.location.replace("login.html" + window.location.search);
                    return;
                }
                mostrarErroSenha(erro);
                camposSenha.disabled = false;
            }
        });
    } catch (erro) {
        mostrarErroSenha(erro);
    }
});
