-- FINALIDADE: INSERÇÃO DOS DADOS INICIAIS
USE coffee_house;
SET NAMES utf8mb4;
START TRANSACTION;

-- INSERÇÃO DAS CATEGORIAS
INSERT INTO categorias (id, nome, slug, descricao, ativo) VALUES
(1, 'Cafés em grãos', 'graos', 'Cafés especiais em grãos selecionados para diferentes métodos de preparo.', 1),
(2, 'Cafés moídos', 'moidos', 'Cafés moídos com diferentes intensidades, aromas e perfis de sabor.', 1),
(3, 'Acessórios', 'acessorios', 'Acessórios para proporcionar uma experiência completa no preparo do café.', 1);

-- INSERÇÃO DOS PRODUTOS
INSERT INTO produtos (id, categoria_id, nome, descricao, preco, estoque, imagem, destaque, ativo) VALUES
( 1, 1, 'Café Especial Arábica', 'Notas de chocolate, caramelo e frutas amarelas.', 39.90, 25, 'cafe-arabica.jpg', 'Destaque', 1),
(2, 2, 'Café Gourmet Premium', 'Aroma intenso, corpo equilibrado e sabor marcante.', 34.90, 18, 'cafe-gourmet.jpg', 'Popular', 1),
(3, 1, 'Café Colômbia Supremo', 'Notas cítricas, acidez delicada e finalização doce.', 49.90, 12, 'cafe-colombia.jpg', 'Especial', 1),
(4, 2, 'Café Intenso', 'Torra escura com sabor intenso e encorpado.', 29.90, 0, 'cafe-intenso.jpg', NULL, 1),
(5, 3, 'Prensa Francesa', 'Prepare seu café com praticidade e elegância.', 89.90, 8, 'prensa-francesa.jpg', NULL, 1),
(6, 3, 'Moedor Manual de Café', 'Moagem ajustável para diferentes métodos de preparo.', 119.90, 10, 'moedor-manual.jpg', NULL, 1);

-- CONFIRMAÇÃO DA TRANSAÇÃO
COMMIT;