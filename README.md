# 1. Definição do Projeto
## Casa do Café
### Sistema de E-commerce - Loja de Café
Uma plataforma de comércio eletrônico para comercialização de produtos relacionados ao universo do café, permitindo gerenciamento administrativo, navegação pelo catálogo, realização de compras e consulta de pedidos.

## 2. Tecnologias usadas

| Camada | Tecnologia |
|---|---|
| Front-end | HTML5, CSS3 e JavaScript |
| Estilização | Bootstrap 5 ou CSS próprio |
| Back-end | PHP 8+ |
| API | PHP (REST API) |
| Banco de Dados | MySQL |
| Ambiente Local | Extensão do VSCode (ou XAMPP) |
| Gerenciamento do Banco | phpMyAdmin |
| Versionamento | GitHub |

## Regras de Negócio
- Produtos:
  - Todo produto deverá possuir um identificador único.
  - Todo produto deverá possuir nome, descrição, preço, categoria e quantidade em estoque.
  - O preço deverá ser maior que zero.
  - Não será permitido vender produtos sem estoque disponível.
  - Produtos poderão ser desativados sem que seus registros sejam excluídos do banco de dados.
  - Toda alteração de estoque deverá ser refletida no banco de dados.
 
- Clientes:
  - O cliente deverá possuir cadastro para realizar a compra.
  - O e-mail deverá ser único.
  - As senhas deverão ser armazenadas utilizando hash seguro.
  - O cliente poderá consultar somente seus próprios pedidos.
  - O administrador poderá consultar os pedidos de todos os clientes.
 
- Carrinho de compras
  - O cliente poderá adicionar produtos ao carrinho.
  - Poderá alterar a quantidade de cada produto.
  - Poderá remover produtos.
  - O sistema deverá calcular automaticamente o subtotal.
  - Não será permitido adicionar quantidade superior ao estoque disponível.
  - O carrinho deverá apresentar o valor total da compra.

- Registro de vendas:
  - Uma venda deverá estar associada a um cliente.
  - Uma venda poderá conter vários produtos.
  - O sistema deverá registrar o preço de cada produto no momento da compra.
  - O sistema deverá calcular automaticamente o valor total.
  - O estoque deverá ser atualizado após a confirmação da compra.
  - Cada venda deverá possuir um identificador único.
  - O sistema deverá registrar a data e o horário da operação.
 

**Uma observação importante:** os valores dos produtos devem ser armazenados nos itens do pedido no momento da compra. Assim, se o preço de um café mudar posteriormente, o histórico da venda continuará apresentando o preço original.

## Status do Pedido
| Status | Descrição |
|---|--- |
| Aguardando pagamento | Compra registrada, aguardando confirmação |
| Pago | Pagamento confirmado |
| Em preparação | Pedido sendo preparado |
| Enviado | Pedido despachado |
| Entregue | Pedido concluído |
| Cancelado | Pedido cancelado |
