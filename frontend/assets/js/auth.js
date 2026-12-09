/* VISIBILIDADE DA SENHA */
const togglePasswordButtons = document.querySelectorAll(
    ".toggle-password"
);

togglePasswordButtons.forEach(button => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);

        if (!input) {
            return;
        }

        const mostrar = input.type === "password";
        input.type = mostrar ? "text" : "password";
        button.textContent = mostrar ? "Ocultar" : "Mostrar";
        button.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
        button.setAttribute("aria-pressed", String(mostrar));
    });
});

/* MÁSCARA DE TELEFONE */
const phoneInput = document.getElementById("register-phone");

if (phoneInput) {
    phoneInput.addEventListener("input", () => {
        let telefone = phoneInput.value.replace(/\D/g, "").slice(0, 11);

        if (telefone.length > 10) {
            telefone = telefone.replace(/^(\d{2})(\d{5})(\d{4})$/,"($1) $2-$3");
        } else if (telefone.length > 6) {
            telefone = telefone.replace(/^(\d{2})(\d{4})(\d{1,4})$/,"($1) $2-$3");
        } else if (telefone.length > 2) {
            telefone = telefone.replace(/^(\d{2})(\d+)$/, "($1) $2");
        }

        phoneInput.value = telefone;
    });
}

/* VALIDAÇÃO DA SENHA */
const registerPassword = document.getElementById("register-password");
const confirmPassword = document.getElementById("register-confirm-password");
const requirementLength = document.getElementById("requirement-length");
const requirementLetter = document.getElementById("requirement-letter");
const requirementNumber = document.getElementById("requirement-number");

function validarSenha(senha) {
    return { tamanho: senha.length >= 8, letra: /[a-zA-Z]/.test(senha), numero: /[0-9]/.test(senha) };
}

function atualizarRequisitosSenha() {
    const requisitos = validarSenha(registerPassword.value);
    requirementLength.classList.toggle("valid", requisitos.tamanho);
    requirementLetter.classList.toggle("valid", requisitos.letra);
    requirementNumber.classList.toggle("valid", requisitos.numero);
}

/* CONFIRMAÇÃO DA SENHA */
function verificarConfirmacaoSenha() {
    const mensagem = document.getElementById("password-match");
    const senha = registerPassword.value;
    const confirmacao = confirmPassword.value;
    mensagem.classList.remove("success", "error");
    confirmPassword.classList.remove("input-success", "input-error");
    confirmPassword.setCustomValidity("");

    if (confirmacao === "") {
        mensagem.textContent = "";

        return false;
    }

    if (senha === confirmacao) {
        mensagem.textContent = "As senhas coincidem.";
        mensagem.classList.add("success");
        confirmPassword.classList.add("input-success");

        return true;
    }

    mensagem.textContent = "As senhas não coincidem.";
    mensagem.classList.add("error");
    confirmPassword.classList.add("input-error");
    confirmPassword.setCustomValidity("As senhas não coincidem.");

    return false;
}

/* EVENTOS DE VALIDAÇÃO */
if (registerPassword && confirmPassword) {
    registerPassword.addEventListener("input", () => {
        atualizarRequisitosSenha();
        verificarConfirmacaoSenha();
    });

    confirmPassword.addEventListener("input", verificarConfirmacaoSenha);
}

/* MENSAGENS DOS FORMULÁRIOS */
function exibirMensagem(elemento, texto, tipo) {
    if (!elemento) {
        return;
    }

    elemento.textContent = texto;
    elemento.classList.remove("success", "error");
    elemento.classList.add(tipo);
    elemento.hidden = false;
}

/* FORMULÁRIO DE LOGIN */
const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", event => {
        event.preventDefault();
        const email = document.getElementById("login-email").value.trim();
        const senha = document.getElementById("login-password").value;
        const mensagem = document.getElementById("login-message");

        if (!email || !senha) {
            exibirMensagem(mensagem, "Preencha todos os campos obrigatórios.", "error");

            return;
        }

        if (!loginForm.checkValidity()) {
            loginForm.reportValidity();
            return;
        }

        /*
            FUTURA INTEGRAÇÃO COM A API

            POST /api/auth/login.php

            Dados:
            {
                email,
                senha
            }
        */

        exibirMensagem(mensagem, "Formulário validado. A autenticação será integrada à API.", "success");
    });
}

/* FORMULÁRIO DE CADASTRO */
const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", event => {
        event.preventDefault();
        const nome = document.getElementById("register-name").value.trim();
        const email = document.getElementById("register-email").value.trim();
        const telefone = document.getElementById("register-phone").value.replace(/\D/g, "");
        const senha = registerPassword.value;
        const mensagem = document.getElementById("register-message");

        // Validar campos obrigatórios
        if (nome.length < 3 || !email || !senha) {
            exibirMensagem(mensagem, "Preencha corretamente os campos obrigatórios.", "error");

            return;
        }

        // Validar telefone, caso informado
        if (telefone !== "" && telefone.length !== 10 && telefone.length !== 11) {
            exibirMensagem(mensagem, "Informe um telefone válido.", "error");

            return;
        }

        // Validar requisitos da senha
        const requisitos = validarSenha(senha);

        if (!Object.values(requisitos).every(Boolean)) {
            exibirMensagem(mensagem, "A senha não atende aos requisitos mínimos.", "error");

            return;
        }

        // Validar confirmação da senha
        if (!verificarConfirmacaoSenha()) {
            exibirMensagem(mensagem, "As senhas informadas não coincidem.", "error");

            return;
        }

        /*
            FUTURA INTEGRAÇÃO COM A API

            POST /api/auth/cadastro.php

            Dados:
            {
                nome,
                email,
                telefone,
                senha
            }
        */

        exibirMensagem(mensagem,"Formulário validado. O cadastro será integrado à API.","success");
    });
}
