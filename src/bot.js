import * as wa from './whatsapp.js';
import * as db from './db.js';
import * as gemini from './gemini.js';
import { config } from './config.js';
import { CATEGORIES, GREETING } from './catalog.js';

// Remove acentos e baixa pra minuscula, pra comparar "comoda" == "cômoda"
function normalize(s) {
  return (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Procura uma categoria pelas palavras-chave. Retorna { key, ...categoria } ou null.
export function detectCategory(text) {
  const t = normalize(text);
  if (!t) return null;
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    for (const kw of cat.keywords) {
      const k = normalize(kw);
      const re = new RegExp(`(^|[^a-z0-9])${escapeRe(k)}([^a-z0-9]|$)`);
      if (re.test(t)) return { key, ...cat };
    }
  }
  return null;
}

// Menu de categorias (quando nao entendemos o que a pessoa quer)
function categoryMenu() {
  const rows = Object.entries(CATEGORIES).map(([key, cat]) => ({
    id: `cat:${key}`,
    title: cat.label,
    description: cat.menuHint ?? '',
  }));
  return {
    header: 'Nossos moveis',
    body: 'Nao entendi bem 🙂 Toque pra escolher uma categoria:',
    buttonText: 'Ver categorias',
    sections: [{ title: 'Categorias', rows }],
  };
}

// Envia o "carrossel" de uma categoria: produto real (catalogo) ou lista (fallback)
async function sendCategory(waId, key) {
  const cat = CATEGORIES[key];
  if (!cat) {
    await wa.sendText(waId, 'Nao encontrei essa categoria, pode repetir?');
    return;
  }

  await db.setInterest(waId, key);
  await db.setStage(waId, 'interessado', `interesse: ${key}`);

  const intro = `Temos otimas opcoes de ${cat.label.toLowerCase()}! 👇 Toque pra ver os detalhes:`;

  if (config.useCatalog && config.catalogId) {
    // Carrossel real a partir do catalogo
    await wa.sendProductList(waId, {
      header: cat.label,
      body: intro,
      catalogId: config.catalogId,
      sections: [
        {
          title: cat.label,
          product_items: cat.rows.map((r) => ({ product_retailer_id: r.retailer_id })),
        },
      ],
    });
  } else {
    // Fallback testavel sem catalogo: lista interativa
    await wa.sendList(waId, {
      header: cat.label,
      body: intro,
      buttonText: 'Ver modelos',
      sections: [
        {
          title: cat.label,
          rows: cat.rows.map(({ id, title, description }) => ({ id, title, description })),
        },
      ],
    });
  }
}

// ---------- Instruções e ferramentas da IA (Gemini) ----------

function categoryListForPrompt() {
  return Object.entries(CATEGORIES)
    .map(([key, c]) => `${key} (${c.label})`)
    .join(', ');
}

function buildSystemInstruction() {
  return [
    `Você é o atendente virtual da ${config.storeName}, uma loja que vende móveis planejados em MDF.`,
    `Fale em português do Brasil, de forma simpática, breve e objetiva (estilo WhatsApp, poucas linhas).`,
    `Seu papel é entender o que o cliente procura, mostrar os produtos e ajudar a fechar a venda.`,
    `Categorias disponíveis (use a CHAVE ao chamar funções): ${categoryListForPrompt()}.`,
    `Quando o cliente demonstrar interesse numa dessas categorias, chame a função mostrar_produtos com a chave correta — não liste os modelos você mesmo.`,
    `Não invente preços, prazos, modelos ou medidas que você não tenha certeza; se não souber, diga que vai confirmar com a equipe.`,
    `Se o cliente pedir para falar com uma pessoa/atendente/humano, ou estiver claramente insatisfeito, ou for um caso complexo, chame a função chamar_atendente.`,
    `Só fale sobre a loja e os móveis. Se perguntarem algo fora disso, redirecione com gentileza.`,
  ].join(' ');
}

function buildTools() {
  return [
    {
      name: 'mostrar_produtos',
      description: 'Mostra ao cliente os modelos de uma categoria de móveis (carrossel/lista).',
      parameters: {
        type: 'OBJECT',
        properties: {
          categoria: {
            type: 'STRING',
            enum: Object.keys(CATEGORIES),
            description: 'A chave da categoria de móveis a mostrar.',
          },
        },
        required: ['categoria'],
      },
    },
    {
      name: 'chamar_atendente',
      description: 'Aciona um atendente humano e silencia o bot nessa conversa.',
      parameters: {
        type: 'OBJECT',
        properties: {
          motivo: { type: 'STRING', description: 'Motivo resumido do encaminhamento.' },
        },
      },
    },
  ];
}

// Conversa usando o Gemini (modo IA). Pode lancar erro -> quem chama faz fallback.
async function handleWithAI(contact) {
  const waId = contact.wa_id;
  const history = await db.getRecentMessages(waId, 12);
  const contents = history
    .map((m) => ({ role: m.direction === 'in' ? 'user' : 'model', parts: [{ text: m.body || '' }] }))
    .filter((c) => c.parts[0].text);

  if (contents.length === 0) return;

  const { text, functionCalls } = await gemini.generate({
    contents,
    systemInstruction: buildSystemInstruction(),
    tools: buildTools(),
  });

  let didAction = false;
  for (const call of functionCalls) {
    if (call.name === 'mostrar_produtos') {
      const cat = call.args?.categoria;
      if (CATEGORIES[cat]) {
        await sendCategory(waId, cat);
        didAction = true;
      }
    } else if (call.name === 'chamar_atendente') {
      await db.setMode(waId, 'humano');
      await wa.sendText(
        waId,
        text || 'Claro! Já estou chamando um atendente pra continuar com você. Um instante 🙂'
      );
      return; // conversa entregue ao humano
    }
  }

  if (text) await wa.sendText(waId, text);
  else if (!didAction)
    await wa.sendText(waId, 'Pode me contar um pouco mais do que você procura? 🙂');

  if (!didAction && contact.stage === 'novo') {
    await db.setStage(waId, 'aguardando_interesse', 'primeira resposta (IA)');
  }
}

// Conversa por palavras-chave (modo sem IA, ou fallback se a IA falhar)
async function handleWithKeywords(contact, intent) {
  const waId = contact.wa_id;

  if (contact.stage === 'novo') {
    await wa.sendText(waId, GREETING);
    await db.setStage(waId, 'aguardando_interesse', 'saudacao enviada');
    const first = detectCategory(intent.text);
    if (first) await sendCategory(waId, first.key);
    return;
  }

  const cat = detectCategory(intent.text);
  if (cat) {
    await sendCategory(waId, cat.key);
    return;
  }

  if (contact.stage === 'aguardando_interesse') {
    await wa.sendList(waId, categoryMenu());
    return;
  }

  await wa.sendText(
    waId,
    'Entendi! Me diz qual movel te interessa ou manda sua duvida que eu te ajudo. 🙂'
  );
}

/**
 * Trata uma mensagem recebida.
 * intent = { kind: 'text' | 'selection', text, id? }
 */
export async function handleIncomingMessage({ waId, name, intent, messageId }) {
  const contact = await db.getOrCreateContact(waId, name);
  await db.touch(waId);

  // Modo humano: o bot fica em SILÊNCIO (a conversa é do atendente)
  if (contact.mode === 'humano') return;

  wa.markRead(messageId).catch(() => {});

  // Toques em botões/listas são sempre tratados de forma determinística
  if (intent.kind === 'selection' && intent.id?.startsWith('cat:')) {
    await sendCategory(waId, intent.id.slice(4));
    return;
  }
  if (intent.kind === 'selection' && intent.id?.startsWith('prod:')) {
    const catKey = intent.id.split(':')[1];
    await db.setInterest(waId, catKey);
    await db.setStage(waId, 'negociando', `selecionou ${intent.id}`);
    await wa.sendText(
      waId,
      'Boa escolha! ✅ Ja anotei aqui. Um atendente vai te passar o orcamento ' +
        'e o prazo de entrega. Quer que eu ja reserve esse modelo pra voce?'
    );
    return;
  }

  // Conversa em texto livre: IA (se ligada) com fallback pra palavras-chave
  if (config.useAI) {
    try {
      await handleWithAI(contact);
      return;
    } catch (e) {
      console.error('IA (Gemini) falhou, usando palavras-chave:', e.message);
    }
  }
  await handleWithKeywords(contact, intent);
}
