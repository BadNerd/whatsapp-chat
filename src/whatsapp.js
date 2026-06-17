import { config } from './config.js';
import * as db from './db.js';

const endpoint = () =>
  `https://graph.facebook.com/${config.graphVersion}/${config.phoneNumberId}/messages`;

async function callGraph(payload) {
  if (config.dryRun) {
    console.log('📤 [DRY_RUN] enviaria:\n' + JSON.stringify(payload, null, 2));
    return { messages: [{ id: `dryrun-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }] };
  }

  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.whatsappToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('❌ Graph API erro', res.status, JSON.stringify(data));
    throw new Error(`Graph API ${res.status}`);
  }
  return data;
}

async function logOut(to, body, type, resp) {
  const id = resp?.messages?.[0]?.id ?? `out-${Date.now()}`;
  await db.logMessage({ wamid: id, waId: to, direction: 'out', body, type });
  return id;
}

// Mensagem de texto simples
export async function sendText(to, body) {
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { preview_url: false, body },
  };
  const resp = await callGraph(payload);
  return logOut(to, body, 'text', resp);
}

// Botoes de resposta rapida (max 3). buttons = [{ id, title }]  (title max 20 chars)
export async function sendButtons(to, { body, buttons }) {
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: body },
      action: {
        buttons: buttons.slice(0, 3).map((b) => ({
          type: 'reply',
          reply: { id: b.id, title: b.title.slice(0, 20) },
        })),
      },
    },
  };
  const resp = await callGraph(payload);
  return logOut(to, body, 'interactive.button', resp);
}

// Lista interativa (fallback do "carrossel" sem catalogo).
// Limites da Meta: ate 10 linhas no total; title <=24, description <=72, buttonText <=20.
export async function sendList(to, { header, body, footer, buttonText, sections }) {
  const interactive = {
    type: 'list',
    body: { text: body },
    action: {
      button: (buttonText ?? 'Ver opcoes').slice(0, 20),
      sections: sections.map((s) => ({
        title: s.title?.slice(0, 24),
        rows: s.rows.map((r) => ({
          id: r.id,
          title: r.title.slice(0, 24),
          ...(r.description ? { description: r.description.slice(0, 72) } : {}),
        })),
      })),
    },
  };
  if (header) interactive.header = { type: 'text', text: header.slice(0, 60) };
  if (footer) interactive.footer = { text: footer.slice(0, 60) };

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive,
  };
  const resp = await callGraph(payload);
  return logOut(to, body, 'interactive.list', resp);
}

// Carrossel REAL: Multi-Product Message a partir do catalogo do Commerce Manager.
// Use quando tiver USE_CATALOG=true e CATALOG_ID no .env.
// sections = [{ title, product_items: [{ product_retailer_id }] }]
export async function sendProductList(to, { header, body, catalogId, sections }) {
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'product_list',
      header: { type: 'text', text: (header ?? 'Catalogo').slice(0, 60) },
      body: { text: body },
      action: {
        catalog_id: catalogId,
        sections,
      },
    },
  };
  const resp = await callGraph(payload);
  return logOut(to, body, 'interactive.product_list', resp);
}

// Marca a mensagem do cliente como lida (os "dois tracinhos azuis")
export async function markRead(messageId) {
  if (config.dryRun || !messageId) return;
  try {
    await fetch(endpoint(), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.whatsappToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId,
      }),
    });
  } catch {
    /* nao critico */
  }
}
