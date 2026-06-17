import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { processWebhook } from './webhook.js';
import * as db from './db.js';
import * as wa from './whatsapp.js';

const app = express();

// Guarda o corpo cru pra validar a assinatura (X-Hub-Signature-256)
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Confere a assinatura HMAC enviada pela Meta
function validSignature(req) {
  if (!config.appSecret) return true; // sem App Secret configurado, nao valida
  const signature = req.get('x-hub-signature-256');
  if (!signature || !req.rawBody) return false;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', config.appSecret).update(req.rawBody).digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Comparacao de strings resistente a timing
function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

// Basic Auth pro painel + API. NAO se aplica ao /webhook (registrado antes deste middleware).
function requirePanelAuth(req, res, next) {
  if (!config.panelUser || !config.panelPass) return next(); // sem credenciais => aberto
  const m = (req.get('authorization') || '').match(/^Basic\s+(.+)$/i);
  if (m) {
    const decoded = Buffer.from(m[1], 'base64').toString('utf8');
    const i = decoded.indexOf(':');
    const user = decoded.slice(0, i);
    const pass = decoded.slice(i + 1);
    if (safeEqual(user, config.panelUser) && safeEqual(pass, config.panelPass)) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="Painel MDF", charset="UTF-8"');
  return res.status(401).send('Acesso restrito ao painel.');
}

// Verificacao do webhook (a Meta chama isso 1x quando voce salva a URL)
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === config.verifyToken) {
    console.log('✅ Webhook verificado pela Meta.');
    return res.status(200).send(challenge);
  }
  console.warn('⚠️  Falha na verificacao do webhook (token nao confere).');
  return res.sendStatus(403);
});

// Recebimento de eventos (mensagens dos clientes)
app.post('/webhook', async (req, res) => {
  // Responde rapido pra Meta nao reenviar
  res.sendStatus(200);

  if (!validSignature(req)) {
    console.warn('⚠️  Assinatura invalida — ignorando webhook.');
    return;
  }

  try {
    await processWebhook(req.body);
  } catch (e) {
    console.error('Erro ao processar webhook:', e);
  }
});

// Endpoints simples pra alimentar o dashboard (so leitura, protegidos por senha)
app.get('/api/contacts', requirePanelAuth, async (_req, res) => {
  try {
    res.json(await db.listContacts());
  } catch (e) {
    console.error('Erro ao listar contatos:', e);
    res.status(500).json({ error: 'banco indisponivel' });
  }
});
app.get('/api/funnel', requirePanelAuth, async (_req, res) => {
  try {
    res.json(await db.funnelCounts());
  } catch (e) {
    console.error('Erro ao contar funil:', e);
    res.status(500).json({ error: 'banco indisponivel' });
  }
});

// Mensagens de uma conversa (pro painel de atendimento)
app.get('/api/contacts/:waId/messages', requirePanelAuth, async (req, res) => {
  try {
    res.json(await db.getRecentMessages(req.params.waId, 50));
  } catch (e) {
    console.error('Erro ao buscar mensagens:', e);
    res.status(500).json({ error: 'banco indisponivel' });
  }
});

// Alternar entre bot e atendimento humano
app.post('/api/contacts/:waId/mode', requirePanelAuth, async (req, res) => {
  const mode = req.body?.mode;
  if (mode !== 'bot' && mode !== 'humano') {
    return res.status(400).json({ error: "mode deve ser 'bot' ou 'humano'" });
  }
  try {
    await db.setMode(req.params.waId, mode);
    res.json({ ok: true, mode });
  } catch (e) {
    console.error('Erro ao mudar modo:', e);
    res.status(500).json({ error: 'banco indisponivel' });
  }
});

// Enviar uma resposta manual (atendente). Assume a conversa automaticamente.
app.post('/api/contacts/:waId/reply', requirePanelAuth, async (req, res) => {
  const text = (req.body?.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'texto vazio' });
  try {
    await wa.sendText(req.params.waId, text);
    await db.setMode(req.params.waId, 'humano'); // quem responde assume a conversa
    res.json({ ok: true });
  } catch (e) {
    console.error('Erro ao enviar resposta:', e);
    res.status(500).json({ error: 'falha ao enviar (a janela de 24h pode ter fechado)' });
  }
});

// Painel (front-end) servido da pasta /public -> abre em http://localhost:PORT/
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
app.use(requirePanelAuth, express.static(publicDir));

// Garante que as tabelas existem antes de aceitar requisicoes
try {
  await db.init();
  console.log('🗄️  Banco conectado e tabelas prontas.');
} catch (e) {
  console.error('❌ Nao consegui conectar no banco (DATABASE_URL). Detalhe:', e.message);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`🚀 Servidor ouvindo na porta ${config.port}`);
  console.log(`   Painel:  http://localhost:${config.port}/`);
  console.log(`   Webhook: http://localhost:${config.port}/webhook`);
  if (config.dryRun) {
    console.log('   ⚠️  DRY_RUN ligado (sem token): nao envia pro WhatsApp, so loga no console.');
  }
  if (!config.panelUser || !config.panelPass) {
    console.log('   ⚠️  Painel SEM SENHA (PANEL_USER/PANEL_PASS vazios). Defina antes de publicar!');
  } else {
    console.log('   🔒 Painel protegido por senha (Basic Auth).');
  }
});
