import * as db from './db.js';
import { handleIncomingMessage } from './bot.js';

// Transforma a mensagem crua da Meta em um "intent" simples pro bot
export function extractIntent(msg) {
  if (msg.type === 'text') {
    return { kind: 'text', text: msg.text?.body ?? '' };
  }
  if (msg.type === 'interactive') {
    const i = msg.interactive ?? {};
    if (i.type === 'list_reply') {
      return { kind: 'selection', id: i.list_reply?.id, text: i.list_reply?.title ?? '' };
    }
    if (i.type === 'button_reply') {
      return { kind: 'selection', id: i.button_reply?.id, text: i.button_reply?.title ?? '' };
    }
  }
  if (msg.type === 'button') {
    // resposta rapida de template
    return { kind: 'text', text: msg.button?.text ?? '' };
  }
  // imagem, audio, etc. -> sem texto
  return { kind: 'text', text: '' };
}

// Processa o corpo de um webhook do WhatsApp (pode trazer varias mensagens)
export async function processWebhook(body) {
  if (body?.object !== 'whatsapp_business_account') return;

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};

      // mapeia wa_id -> nome do perfil
      const nameByWaId = {};
      for (const c of value.contacts ?? []) {
        nameByWaId[c.wa_id] = c.profile?.name;
      }

      for (const msg of value.messages ?? []) {
        const waId = msg.from;

        // dedup: a Meta reenvia o webhook se nao receber 200 a tempo
        if (await db.isDuplicate(msg.id)) continue;

        const intent = extractIntent(msg);
        await db.logMessage({
          wamid: msg.id,
          waId,
          direction: 'in',
          body: intent.text || `[${msg.type}]`,
          type: msg.type,
        });

        try {
          await handleIncomingMessage({
            waId,
            name: nameByWaId[waId],
            intent,
            messageId: msg.id,
          });
        } catch (e) {
          console.error('Erro no bot:', e);
        }
      }

      // value.statuses traz recibos de entrega/leitura — util pro dashboard depois.
    }
  }
}
