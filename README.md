# Casa do Café

Loja virtual de cafés e acessórios com catálogo, carrinho, checkout e acompanhamento de pedidos. A aplicação também inclui um painel para administrar clientes, produtos e estoque.

**HTML, CSS e JavaScript** · **Vite** · **PHP com PDO** · **MySQL / MariaDB**

[Funcionalidades](#funcionalidades) · [Executar localmente](#executar-localmente) · [Manual ilustrado](docs/manual-do-sistema.md)

![Página inicial da Casa do Café, com a navegação da loja e o botão Explorar produtos](docs/imagens/01-inicio.png)

## Funcionalidades

| Perfil | O que pode fazer |
| --- | --- |
| **Visitante** | Explorar o catálogo, buscar e filtrar produtos, montar o carrinho e criar uma conta. |
| **Cliente** | Finalizar compras, consultar os próprios pedidos e recuperar o acesso com uma senha temporária emitida pelo administrador. |
| **Administrador** | Gerenciar contas de clientes, cadastrar produtos, ajustar o estoque e retirar itens da loja. A API administrativa também permite consultar pedidos de todos os clientes e atualizar seus status. |

O servidor valida preços e disponibilidade ao confirmar a compra, atualiza o estoque e guarda o preço de cada item no histórico do pedido. A retirada de um produto preserva as vendas registradas e fica bloqueada enquanto houver pedidos em andamento que incluam o item.

> **Pagamento demonstrativo.** Pix, cartão e boleto são simulados no checkout.

## Telas do sistema

| Catálogo | Administração de produtos |
| --- | --- |
| [![Catálogo com busca, filtros e cartões de produtos](docs/imagens/02-catalogo.png)](docs/imagens/02-catalogo.png) | [![Painel administrativo com ajustes de estoque e opção de retirar produtos da loja](docs/imagens/11-administracao-produtos.png)](docs/imagens/11-administracao-produtos.png) |

O [manual do sistema](docs/manual-do-sistema.md) reúne 12 capturas, as permissões por perfil e os fluxos de compra e administração.

## Executar localmente

**Pré-requisitos** · PHP 8 com `pdo_mysql` e `mbstring`, MySQL ou MariaDB e Node.js 20.19+ na série 20 ou 22.12+.

### 1. Preparar o banco de dados

Inicie o MySQL ou MariaDB. Na primeira instalação, execute [`database/schema.sql`](database/schema.sql) para criar o banco `coffee_house` e suas tabelas. Em seguida, execute [`database/seed.sql`](database/seed.sql) para carregar as categorias e os produtos iniciais.

Crie `config/database.local.php` a partir de [`config/database.example.php`](config/database.example.php) e preencha as credenciais do seu banco local. O arquivo local está no `.gitignore`.

### 2. Iniciar a API PHP

Inicie o servidor PHP na raiz do repositório.

```sh
php -S localhost:8000 -t api
```

### 3. Iniciar a loja

Em outro terminal, instale as dependências e inicie o Vite.

```sh
cd frontend
npm ci
npm run dev
```

- [Loja](http://localhost:5173/)
- [Painel administrativo](http://localhost:5173/pages/admin.html)
- [Teste de conexão com o banco](http://localhost:5173/api/teste-conexao.php)

### Criar o primeiro administrador

Execute na raiz do repositório com um e-mail ainda não cadastrado. O comando gera uma senha temporária que deve ser trocada no primeiro acesso.

```sh
php admin/criar-administrador.php admin@exemplo.com
```

## Estrutura do projeto

| Diretório | Conteúdo |
| --- | --- |
| [`frontend/`](frontend/) | Páginas da loja e da administração, estilos, scripts e imagens. |
| [`api/`](api/) | Rotas PHP de autenticação, catálogo, clientes e pedidos. |
| [`database/`](database/) | Esquema e dados iniciais do banco. |
| [`config/`](config/) | Configuração da conexão PDO e modelo para o ambiente local. |
| [`admin/`](admin/) | Comando para provisionar contas administrativas. |
| [`docs/`](docs/) | Manual, permissões por perfil e capturas de tela. |
