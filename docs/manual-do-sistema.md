# Manual do sistema Casa do Café

A Casa do Café é uma loja virtual de cafés e acessórios. O sistema reúne catálogo, carrinho, cadastro de clientes, registro de pedidos e administração da loja.

**Ambiente documentado:** aplicação local em `http://localhost:5173`. Os prints foram capturados na interface do projeto. As contas, o endereço e o pedido exibidos são exemplos demonstrativos.

## 1. Perfis e permissões

| Funcionalidade | Visitante | Cliente autenticado | Administrador |
|---|---|---|---|
| Ver os destaques, pesquisar, filtrar e ordenar produtos | Sim | Sim | Sim, pela loja |
| Adicionar produtos ao carrinho e ajustar quantidades | Sim | Sim | Sim, pela loja |
| Criar conta de cliente | Sim | Disponível na tela pública de cadastro | Disponível na tela pública de cadastro |
| Finalizar compra | Requer login | Sim | Sim, pela loja |
| Consultar o próprio histórico de pedidos | Requer login | Sim | Sim, pela loja |
| Listar clientes, gerar senhas temporárias e excluir contas de clientes | — | — | Sim, no painel **Clientes** |
| Visualizar e cadastrar produtos, ajustar estoque e retirar produtos da loja | — | — | Sim, no painel **Produtos** |
| Consultar pedidos de todos os clientes e atualizar o status de um pedido | — | — | Sim, pela API administrativa |

O cadastro público cria contas com o perfil de cliente. Depois do login, o cliente vê os dois primeiros nomes junto ao carrinho. O menu do nome oferece **Meus pedidos** e **Sair**. O administrador é encaminhado para o painel e pode abrir a vitrine pelo link **Ver loja**.

## 2. Vitrine e catálogo

### 2.1 Página inicial

Na página inicial, **Explorar produtos** abre o catálogo. A vitrine também oferece atalhos por categoria e mostra os produtos marcados como destaque.

![Página inicial com a navegação da loja e o botão Explorar produtos](imagens/01-inicio.png)

### 2.2 Pesquisa, filtros e disponibilidade

Na página **Produtos**, use o campo de busca para localizar um item pelo nome. Selecione uma categoria para filtrar a lista. Em **Ordenar por**, é possível ordenar por menor preço, maior preço ou nome.

Os cartões mostram nome, categoria, descrição, preço e estoque. Use **Adicionar** para incluir uma unidade no carrinho. Quando não há estoque, o botão exibe **Esgotado** e fica desabilitado.

![Catálogo com busca, filtros por categoria e cartões dos produtos](imagens/02-catalogo.png)

## 3. Acesso à conta

### 3.1 Entrar

Abra **Minha conta**, informe o e-mail e a senha e selecione **Entrar na minha conta**. Se o login começou no checkout ou em **Meus pedidos**, o sistema retorna à tela de origem após a autenticação do cliente.

![Tela Minha conta com formulário de e-mail e senha](imagens/03-login.png)

### 3.2 Criar uma conta

Na aba **Criar conta**, preencha o nome completo, um e-mail único e a senha com confirmação. O telefone é opcional. A senha deve conter pelo menos oito caracteres, com uma letra e um número. Depois de concluir o cadastro, faça login com os dados informados.

![Formulário de cadastro com nome, e-mail, telefone opcional e confirmação da senha](imagens/04-cadastro.png)

### 3.3 Recuperar o acesso

Se esquecer a senha, solicite uma senha temporária ao administrador. Ela vale por **24 horas**. Entre com seu e-mail e a senha temporária. Na tela **Trocar senha**, cadastre e confirme uma senha nova para liberar o acesso à conta.

![Tela de troca obrigatória da senha temporária](imagens/09-trocar-senha.png)

## 4. Compra e acompanhamento

### 4.1 Carrinho

Em **Meu carrinho**, use **+** e **−** para ajustar as quantidades, **Remover** para tirar um produto ou **Limpar carrinho** para esvaziar a seleção. O resumo exibe subtotal, frete e total. A aplicação usa frete padrão de **R$ 15,00** e oferece frete grátis a partir de **R$ 199,00** em produtos.

O carrinho fica no navegador e, por si só, não reserva estoque. Se o produto ficar indisponível ou a quantidade passar do estoque atual, ajuste a seleção antes de prosseguir. Clique em **Finalizar compra** para seguir ao checkout.

![Carrinho com ajustes de quantidade, resumo, frete e botão Finalizar compra](imagens/05-carrinho.png)

### 4.2 Finalizar compra

1. Confira os dados pessoais preenchidos com as informações da conta.
2. Informe o CEP e complete o endereço, incluindo número e complemento, se houver. O sistema tenta preencher o endereço a partir do CEP. Se a consulta estiver indisponível, preencha os campos manualmente.
3. Selecione Pix, cartão de crédito ou boleto bancário e confira o resumo.
4. Clique em **Confirmar pedido**. O servidor confere a disponibilidade, calcula os valores, registra o pedido e atualiza o estoque.

Os pagamentos são **simulados**. A confirmação apresenta o número do pedido para consulta em **Meus pedidos**.

![Checkout com endereço, formas de pagamento e resumo do pedido](imagens/06-finalizar-compra.png)

![Confirmação de pedido simulado com número e opções de navegação](imagens/07-confirmacao.png)

### 4.3 Meus pedidos

A página **Meus pedidos** mostra os pedidos da conta autenticada. Pesquise pelo número ou filtre por status. Clique em **Ver detalhes** para acompanhar a etapa do pedido e conferir produtos, quantidades, preços registrados na compra, frete e total.

![Histórico com busca, filtro e detalhes de um pedido em preparação](imagens/08-meus-pedidos.png)

| Status | Significado |
|---|---|
| Aguardando pagamento | Pedido registrado e pendente de pagamento. |
| Em preparação | Pedido em processamento. Uma compra simulada confirmada começa nesta etapa. |
| Enviado | Pedido despachado. |
| Entregue | Entrega concluída. |
| Cancelado | Pedido encerrado por cancelamento. |

O **status do pagamento** aparece separadamente e pode ser **Pendente**, **Aprovado** ou **Recusado**.

## 5. Painel administrativo

O painel tem duas áreas independentes. A área **Clientes** controla contas. A área **Produtos** controla o catálogo e o estoque. O primeiro acesso com uma senha temporária exige a troca de senha antes de liberar o painel.

### 5.1 Clientes

A lista mostra nome, e-mail e situação de cada conta de cliente.

- **Gerar senha temporária.** Confirme a ação e entregue a senha exibida ao titular da conta. A redefinição invalida a senha anterior e as sessões existentes. O cliente é obrigado a cadastrar uma nova senha no próximo acesso.
- **Excluir conta.** Confirme a ação para revogar o acesso e retirar os dados de identificação do cadastro. O histórico dos pedidos vinculados é preservado.

![Área Clientes com situações de conta e ações de recuperação e exclusão](imagens/10-administracao-clientes.png)

### 5.2 Produtos e estoque

A lista administrativa mostra categoria, preço, estoque e disponibilidade, incluindo produtos fora da vitrine. Use **Detalhes** para consultar a descrição e o destaque.

- **Salvar estoque.** Digite a nova quantidade ou use **−** e **+**, depois salve. O estoque aceita apenas inteiros não negativos. Se uma compra ou outra alteração atualizar o estoque antes de salvar, a tela informa o saldo atual para que o administrador revise o ajuste.
- **Retirar da loja.** Confirme a retirada para ocultar o produto do catálogo e preservar o histórico de vendas. Se houver um pedido **aguardando pagamento**, **em preparação** ou **enviado** com o produto, aguarde a conclusão ou o cancelamento desse pedido.

![Área Produtos com disponibilidade, ajuste de quantidade e opção de retirar da loja](imagens/11-administracao-produtos.png)

### 5.3 Cadastrar produto

Clique em **Novo produto**. Informe nome, categoria ativa, descrição, preço maior que zero e estoque inicial. O campo de imagem é opcional e recebe o nome de um arquivo já disponível em `frontend/assets/images`, como `cafe-arabica.jpg`. Use **Destaque**, se quiser que o produto apareça na seção de destaques da página inicial.

Clique em **Salvar produto**. O produto cadastrado entra ativo no catálogo. Se for cadastrado com estoque zero, será exibido como esgotado.

![Formulário administrativo com os campos de cadastro do produto](imagens/12-cadastrar-produto.png)

## 6. Referência operacional

A interface utiliza HTML, CSS e JavaScript servidos pelo Vite. A API é implementada em PHP com PDO. O MySQL ou MariaDB mantém usuários, categorias, produtos, endereços, pedidos e itens de pedido.

### 6.1 Executar localmente

Requisitos do ambiente: PHP 8 com `pdo_mysql` e `mbstring`, MySQL ou MariaDB e Node.js compatível com a versão do Vite do projeto.

1. Inicie o MySQL ou MariaDB. Em uma instalação nova, execute [`schema.sql`](../database/schema.sql) e depois [`seed.sql`](../database/seed.sql) para carregar o catálogo inicial.
2. Crie `config/database.local.php` com base em [`database.example.php`](../config/database.example.php) e configure as credenciais do banco local.
3. Na raiz do projeto, inicie o PHP com `php -S localhost:8000 -t api`.
4. Em outro terminal, entre em `frontend`, instale as dependências com `npm ci` e execute `npm run dev`.
5. Abra [a loja local](http://localhost:5173/) ou [o teste de conexão](http://localhost:5173/api/teste-conexao.php). O teste retorna o banco conectado e as contagens de categorias, produtos e estoque.

Para provisionar uma conta administrativa local, execute `php admin/criar-administrador.php email@exemplo.com` na raiz do projeto. O comando gera uma senha temporária. Use um e-mail que ainda não esteja cadastrado.

### 6.2 Operações disponíveis pela API

| Operação | Rota |
|---|---|
| Catálogo público e categorias ativas | `GET /api/produtos/listar.php` e `GET /api/categorias/listar.php` |
| Cadastro, login e troca de senha temporária | `POST /api/auth/cadastro.php`, `POST /api/auth/login.php` e `POST /api/auth/trocar-senha.php` |
| Criar pedido e consultar pedidos da conta | `POST /api/pedidos/criar.php` e `GET /api/pedidos/listar.php` |
| Listar clientes e administrar o acesso | `GET /api/usuarios/listar.php`, `POST /api/usuarios/redefinir-senha.php` e `DELETE /api/usuarios/excluir.php` |
| Listar produtos para administração | `GET /api/produtos/listar.php?admin=1` |
| Cadastrar produto, alterar dados cadastrais, ajustar estoque e retirar da loja | `POST /api/produtos/cadastrar.php`, `PUT /api/produtos/atualizar.php`, `PATCH /api/produtos/estoque.php` e `PATCH /api/produtos/desativar.php` |
| Listar todos os pedidos, consultar um pedido e atualizar seu status como administrador | `GET /api/pedidos/listar.php?admin=1`, `GET /api/pedidos/consultar.php?admin=1&numero=<numero>` e `PATCH /api/pedidos/atualizar-status.php` |

O painel implementa os fluxos apresentados nas seções **Clientes** e **Produtos**. A edição dos dados cadastrais de um produto já existente e a gestão de pedidos da loja são operações da API administrativa.
