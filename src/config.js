import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 3000),

  // WhatsApp Cloud API
  whatsappToken: process.env.WHATSAPP_TOKEN ?? '',
  phoneNumberId: process.env.PHONE_NUMBER_ID ?? '',
  verifyToken: process.env.VERIFY_TOKEN ?? 'troque-este-token',
  appSecret: process.env.APP_SECRET ?? '',
  graphVersion: process.env.GRAPH_API_VERSION ?? 'v22.0',

  // Catalogo (carrossel real)
  useCatalog: (process.env.USE_CATALOG ?? 'false') === 'true',
  catalogId: process.env.CATALOG_ID ?? '',

  // Banco (Postgres / Supabase)
  databaseUrl: process.env.DATABASE_URL ?? '',

  // IA (Gemini). useAI so liga se USE_AI=true E houver chave.
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
  useAI:
    (process.env.USE_AI ?? 'false') === 'true' &&
    !!(process.env.GEMINI_API_KEY ?? '').trim(),
  storeName: process.env.STORE_NAME ?? 'a loja',

  // Painel (Basic Auth). Se vazios, o painel fica aberto (so use assim em dev).
  panelUser: process.env.PANEL_USER ?? '',
  panelPass: process.env.PANEL_PASS ?? '',

  // Sem token OU DRY_RUN=true => nao chama a API, so loga no console
  dryRun:
    (process.env.DRY_RUN ?? 'false') === 'true' ||
    !(process.env.WHATSAPP_TOKEN ?? '').trim(),
};
