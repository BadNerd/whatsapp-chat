// Testa a logica do funil SEM precisar do WhatsApp.
// Precisa de um Postgres (DATABASE_URL). Veja SUPABASE.md ou rode um Postgres local.
// Roda com: npm run simulate
//
// Liga DRY_RUN (nao envia nada pro WhatsApp) e limpa os dados de teste no fim.

process.env.DRY_RUN = 'true';
process.env.PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID || 'TEST';

if (!process.env.DATABASE_URL) {
  console.error('\n⚠️  Defina DATABASE_URL (Postgres/Supabase) pra rodar a simulacao.');
  console.error('   Ex.: DATABASE_URL=postgresql://... npm run simulate\n');
  process.exit(1);
}

const { processWebhook } = await import('../src/webhook.js');
const db = await import('../src/db.js');

const WA_ID = '559299990000';

function makePayload(msg) {
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              contacts: [{ wa_id: WA_ID, profile: { name: 'Cliente Teste' } }],
              messages: [
                {
                  id: `wamid-${Math.random().toString(36).slice(2)}`,
                  from: WA_ID,
                  timestamp: `${Math.floor(Date.now() / 1000)}`,
                  ...msg,
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

const text = (body) => makePayload({ type: 'text', text: { body } });
const listReply = (id, title) =>
  makePayload({ type: 'interactive', interactive: { type: 'list_reply', list_reply: { id, title } } });

await db.init();
await db.removeContact(WA_ID); // comeca limpo

console.log('\n========== 1) Cliente manda "oi" ==========');
await processWebhook(text('oi'));

console.log('\n========== 2) "queria ver umas mesas" ==========');
await processWebhook(text('queria ver umas mesas'));

console.log('\n========== 3) "voces tem guarda-roupas?" ==========');
await processWebhook(text('voces tem guarda-roupas?'));

console.log('\n========== 4) Cliente toca em "Mesa de Jantar 4 lug" ==========');
await processWebhook(listReply('prod:mesas:jantar-4', 'Mesa de Jantar 4 lug'));

console.log('\n========== 5) Webhook duplicado (mesmo id) deve ser ignorado ==========');
const dup = text('mensagem repetida');
await processWebhook(dup);
await processWebhook(dup); // segunda vez: ignorada pelo dedup

console.log('\n\n################ ESTADO FINAL DO FUNIL ################');
const contacts = await db.listContacts();
console.table(
  contacts.map((c) => ({
    wa_id: c.wa_id,
    nome: c.name,
    estagio: c.stage,
    interesse: c.interest,
  }))
);

console.log('\n################ CONTAGEM POR ESTAGIO ################');
console.table(await db.funnelCounts());

console.log('\n(Em producao, cada estagio acima vira uma coluna do seu painel/funil.)');

await db.removeContact(WA_ID); // limpa os dados de teste
await db.close();
