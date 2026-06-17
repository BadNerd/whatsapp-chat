// Catalogo de moveis em MDF.
// - keywords: gatilhos que o bot procura na mensagem do cliente (acentos sao ignorados na comparacao)
// - rows: o que aparece na lista interativa (fallback testavel SEM catalogo)
//   * id: identificador da opcao. Use o prefixo "prod:<categoria>:<modelo>"
//   * title: max 24 caracteres
//   * description: max 72 caracteres
//   * retailer_id: id do produto no catalogo do Commerce Manager (usado no carrossel real)
//
// Troque os textos/precos pelos seus. Quando criar o catalogo no Commerce Manager,
// preencha os retailer_id, ponha USE_CATALOG=true e CATALOG_ID no .env.

export const GREETING =
  'Ola! 👋 Aqui e o atendimento da [Sua Loja] de moveis planejados em MDF.\n\n' +
  'Me conta: que tipo de movel voce esta procurando? ' +
  '(ex.: mesas, racks, guarda-roupas, estantes, comodas, cozinha)';

export const CATEGORIES = {
  mesas: {
    label: 'Mesas',
    menuHint: 'Jantar, centro, lateral, escrivaninha',
    keywords: ['mesa', 'mesas', 'jantar', 'mesa de centro', 'escrivaninha'],
    rows: [
      { id: 'prod:mesas:jantar-4', title: 'Mesa de Jantar 4 lug', description: 'Tampo MDF 15mm, 1,20m - a partir de R$ 549', retailer_id: 'mesa-jantar-4' },
      { id: 'prod:mesas:jantar-6', title: 'Mesa de Jantar 6 lug', description: 'Tampo MDF 15mm, 1,60m - a partir de R$ 749', retailer_id: 'mesa-jantar-6' },
      { id: 'prod:mesas:centro', title: 'Mesa de Centro', description: 'MDF com nicho, 90x50cm - R$ 219', retailer_id: 'mesa-centro' },
      { id: 'prod:mesas:lateral', title: 'Mesa Lateral', description: 'MDF 45x45cm, 1 gaveta - R$ 159', retailer_id: 'mesa-lateral' },
      { id: 'prod:mesas:escrivaninha', title: 'Escrivaninha', description: 'MDF 1,20m, 2 gavetas - R$ 389', retailer_id: 'escrivaninha-120' },
    ],
  },

  racks: {
    label: 'Racks e Paineis',
    menuHint: 'Racks e paineis para TV',
    keywords: ['rack', 'racks', 'painel', 'paineis', 'home', 'home theater'],
    rows: [
      { id: 'prod:racks:1.4m', title: 'Rack 1,40m', description: 'MDF, 2 portas + nicho - R$ 399', retailer_id: 'rack-140' },
      { id: 'prod:racks:1.8m', title: 'Rack 1,80m', description: 'MDF, p/ TV ate 65", LED - R$ 599', retailer_id: 'rack-180' },
      { id: 'prod:racks:painel', title: 'Painel para TV', description: 'MDF ripado, 1,80m - R$ 459', retailer_id: 'painel-180' },
    ],
  },

  guarda_roupas: {
    label: 'Guarda-roupas',
    menuHint: 'Solteiro, casal, modulados',
    keywords: ['guarda-roupa', 'guarda roupa', 'guarda-roupas', 'guarda roupas', 'roupeiro'],
    rows: [
      { id: 'prod:gr:6portas', title: 'Guarda-roupa 6 portas', description: 'MDF, casal, 2 gavetas - R$ 1.099', retailer_id: 'gr-6p' },
      { id: 'prod:gr:8portas', title: 'Guarda-roupa 8 portas', description: 'MDF, casal, espelho - R$ 1.499', retailer_id: 'gr-8p' },
      { id: 'prod:gr:solteiro', title: 'Guarda-roupa Solteiro', description: 'MDF, 3 portas, 2 gavetas - R$ 749', retailer_id: 'gr-solteiro' },
    ],
  },

  estantes: {
    label: 'Estantes',
    menuHint: 'Estantes, prateleiras, nichos',
    keywords: ['estante', 'estantes', 'prateleira', 'prateleiras', 'nicho', 'nichos'],
    rows: [
      { id: 'prod:est:livros', title: 'Estante de Livros', description: 'MDF, 5 prateleiras, 1,80m - R$ 429', retailer_id: 'estante-livros' },
      { id: 'prod:est:nichos', title: 'Kit de Nichos', description: 'MDF, 3 pecas - R$ 129', retailer_id: 'kit-nichos' },
    ],
  },

  comodas: {
    label: 'Comodas',
    menuHint: 'Comodas e gaveteiros',
    keywords: ['comoda', 'comodas', 'gaveteiro', 'gaveteiros'],
    rows: [
      { id: 'prod:com:4gav', title: 'Comoda 4 gavetas', description: 'MDF, 80cm - R$ 359', retailer_id: 'comoda-4g' },
      { id: 'prod:com:6gav', title: 'Comoda 6 gavetas', description: 'MDF, 1,00m - R$ 489', retailer_id: 'comoda-6g' },
    ],
  },

  cozinha: {
    label: 'Cozinha',
    menuHint: 'Armarios, balcoes, aereos',
    keywords: ['cozinha', 'armario de cozinha', 'balcao', 'balcoes', 'aereo', 'gabinete'],
    rows: [
      { id: 'prod:coz:balcao', title: 'Balcao de Pia', description: 'MDF, 1,20m, p/ cuba - R$ 549', retailer_id: 'balcao-pia' },
      { id: 'prod:coz:aereo', title: 'Armario Aereo', description: 'MDF, 2 portas, 80cm - R$ 299', retailer_id: 'aereo-80' },
      { id: 'prod:coz:completa', title: 'Cozinha Compacta', description: 'MDF, 6 modulos - R$ 1.899', retailer_id: 'cozinha-compacta' },
    ],
  },
};
