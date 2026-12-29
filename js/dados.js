/* ==========================================================================
   DADOS E CONFIGURAÇÕES DA LOJA — MORAIS & MASSA TORTERIA
   ========================================================================== */

const LOJA_CONFIG = Object.freeze({
  nome: "Morais & Massa Torteria",
  whatsappNumber: "5586995563868",
  taxaParnaiba: 7.00,
  cidadePadrao: "Parnaíba",
  horaAbertura: 8,
  horaFechamento: 22,
  fusoHorario: "America/Fortaleza",
  sinalEncomenda: 0.5,
  clienteKey: "morais_massa_cliente_v1",
  storageKey: "morais_massa_cart_v1"
});

const PRODUTOS = Object.freeze([
  {
    id: "cheesecake-morango",
    nome: "Cheesecake de morango",
    nomeCurto: "Morango",
    secao: "cheesecake",
    categoria: "pronta-entrega",
    preco: 17.00,
    imagem: "img/cheesemorango.webp",
    descricao: "Base de biscoito, creme de cream cheese e geleia de morango."
  },
  {
    id: "cheesecake-chocolate",
    nome: "Cheesecake de chocolate",
    nomeCurto: "Chocolate",
    secao: "cheesecake",
    categoria: "pronta-entrega",
    preco: 17.00,
    imagem: "img/cheesechoc.webp",
    descricao: "Com ganache de chocolate meio amargo."
  },
  {
    id: "pudim-copo",
    nome: "Pudim no copo",
    nomeCurto: "Pudim no copo",
    secao: "pudim",
    categoria: "pronta-entrega",
    preco: 15.00,
    imagem: "img/pudim.webp",
    descricao: "Cremoso, sem furinho, com calda de caramelo."
  },
  {
    id: "torta-inteira-morango",
    nome: "Torta inteira de morango",
    nomeCurto: "Morango",
    secao: "torta",
    categoria: "encomenda",
    preco: 210.00,
    imagem: "img/cheesemorango.webp",
    descricao: "Cheesecake inteiro com geleia de morango."
  },
  {
    id: "torta-inteira-chocolate",
    nome: "Torta inteira de chocolate",
    nomeCurto: "Chocolate",
    secao: "torta",
    categoria: "encomenda",
    preco: 210.00,
    imagem: "img/cheesechoc.webp",
    descricao: "Cheesecake inteiro com ganache."
  }
]);
