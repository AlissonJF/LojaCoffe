<?php

declare(strict_types=1);
require_once __DIR__ . '/response.php';

const PREFIXO_SENHA_TEMPORARIA = 'temporaria:';
const SENHA_CONTA_EXCLUIDA = 'excluida';

function criarSenhaTemporaria(): array
{
    $senha = 'Temp' . bin2hex(random_bytes(12));
    $hash = password_hash($senha, PASSWORD_DEFAULT);

    return [
        'senha' => $senha,
        'credencial' => PREFIXO_SENHA_TEMPORARIA . (time() + 86400) . ':' . $hash
    ];
}

function senhaEhTemporaria(string $credencial): bool
{
    return str_starts_with($credencial, PREFIXO_SENHA_TEMPORARIA);
}

function verificarSenhaConta(string $senha, string $credencial): bool
{
    if (senhaEhTemporaria($credencial)) {
        $partes = explode(':', $credencial, 3);
        return senhaTemporariaValida($credencial) && password_verify($senha, $partes[2] ?? '');
    }

    return password_verify($senha, $credencial);
}

function senhaTemporariaValida(string $credencial): bool
{
    $partes = explode(':', $credencial, 3);
    return count($partes) === 3 && (int) $partes[1] >= time();
}

/* Inicializa a sessão da aplicação. */
function iniciarSessao(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');

    session_name('COFFEEHOUSE_SESSION');

    $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);

    if (!session_start()) {
        responderErro('Não foi possível iniciar a sessão.', 500);
    }
}

/* Verifica se existe um usuário autenticado. */
function usuarioAutenticado(): bool
{
    iniciarSessao();

    return isset($_SESSION['usuario']['id']);
}

/* Recupera o usuário autenticado. */
function obterUsuarioAutenticado(): ?array
{
    iniciarSessao();

    if (!usuarioAutenticado()) {
        return null;
    }

    return $_SESSION['usuario'];
}

/* Exige que o usuário esteja autenticado. */
function exigirAutenticacao(): array
{
    $usuario = obterUsuarioAutenticado();

    if ($usuario === null) {
        responderErro('É necessário estar autenticado.', 401);
    }

    return $usuario;
}

/* Registra o usuário na sessão. */
function autenticarUsuario(array $usuario): void
{
    iniciarSessao();

    if (!session_regenerate_id(true)) {
        responderErro('Não foi possível autenticar o usuário.', 500);
    }

    atualizarUsuarioSessao($usuario);
    $_SESSION['versao_credencial'] = hash('sha256', $usuario['senha']);

    $_SESSION['csrf_token'] = bin2hex(
        random_bytes(32)
    );
}

function atualizarUsuarioSessao(array $usuario): void
{
    $_SESSION['usuario'] = [
        'id' => (int) $usuario['id'],
        'nome' => $usuario['nome'],
        'email' => $usuario['email'],
        'tipo' => $usuario['tipo'],
        'troca_senha_obrigatoria' => senhaEhTemporaria($usuario['senha'])
    ];
}

/* Recupera ou gera o token CSRF da sessão. */
function obterTokenCSRF(): string
{
    iniciarSessao();

    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['csrf_token'];
}

/* Valida o token CSRF enviado na requisição. */
function validarTokenCSRF(): void
{
    iniciarSessao();

    $tokenSessao = $_SESSION['csrf_token'] ?? '';
    $tokenRecebido = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if ($tokenSessao === '' || $tokenRecebido === '' || !hash_equals($tokenSessao, $tokenRecebido)) {

        responderErro('Token de segurança inválido.', 403);
    }
}

/* Encerra a sessão do usuário. */
function encerrarSessao(): void
{
    iniciarSessao();
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $parametros = session_get_cookie_params();

        setcookie(session_name(), '',
            [
                'expires' => time() - 3600,
                'path' => $parametros['path'],
                'domain' => $parametros['domain'],
                'secure' => $parametros['secure'],
                'httponly' => $parametros['httponly'],
                'samesite' => $parametros['samesite']
            ]
        );
    }

    session_destroy();
}

/* Confere a conta e invalida sessões abertas com uma senha anterior. */
function consultarUsuarioSessao(PDO $pdo): ?array
{
    $usuario = obterUsuarioAutenticado();

    if ($usuario === null) {
        return null;
    }

    $consulta = $pdo->prepare(
        'SELECT id, nome, email, telefone, tipo, ativo, senha
         FROM usuarios
         WHERE id = :id
         LIMIT 1'
    );
    $consulta->execute(['id' => $usuario['id']]);
    $usuarioBanco = $consulta->fetch();
    $versao = $_SESSION['versao_credencial'] ?? '';

    if (!$usuarioBanco || (int) $usuarioBanco['ativo'] !== 1 ||
        !hash_equals(hash('sha256', $usuarioBanco['senha']), $versao) ||
        (senhaEhTemporaria($usuarioBanco['senha']) && !senhaTemporariaValida($usuarioBanco['senha']))) {
        unset($_SESSION['usuario'], $_SESSION['versao_credencial']);
        session_regenerate_id(true);
        unset($_SESSION['csrf_token']);
        return null;
    }

    atualizarUsuarioSessao($usuarioBanco);
    $usuarioBanco['id'] = (int) $usuarioBanco['id'];

    return $usuarioBanco;
}

/* Revalida a conta antes de acessar uma rota protegida. */
function exigirUsuarioAtivo(PDO $pdo, bool $permitirSenhaTemporaria = false): array
{
    $usuario = consultarUsuarioSessao($pdo);

    if ($usuario === null) {
        responderErro('É necessário entrar na sua conta.', 401);
    }

    if (!$permitirSenhaTemporaria && senhaEhTemporaria($usuario['senha'])) {
        responderErro('Troque a senha temporária para continuar.', 403);
    }

    return $usuario;
}

/* Revalida as permissões administrativas no banco. */
function exigirAdministradorAtivo(PDO $pdo): array
{
    $usuario = exigirUsuarioAtivo($pdo);

    if ($usuario['tipo'] !== 'admin') {
        responderErro('Você não possui permissão para realizar esta operação.', 403);
    }

    return $usuario;
}
